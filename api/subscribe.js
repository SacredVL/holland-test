// POST /api/subscribe
// body: { email, name?, code, consent: true, website: '' (honeypot) }
// 1) добавляет контакт в Resend (Contacts, по желанию в сегмент)
// 2) планирует письма 2 и 3 (scheduled_at)
// 3) сразу отправляет письмо 1 с результатом
import { decodeResult, buildResult } from '../lib/content.js';
import { env, siteUrlFrom } from './_lib/config.js';
import { createResend } from './_lib/resend.js';
import { signToken } from './_lib/token.js';
import { emailResult, emailSecond, emailThird } from './_lib/emails.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Простой лимит запросов (живёт, пока жив инстанс функции).
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now);
  hits.set(key, arr);
  return false;
}

export default async function handler(req, res) {
  const cfg = env();

  if (cfg.allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', cfg.allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(204).end();
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (cfg.allowedOrigin && req.headers.origin && req.headers.origin !== cfg.allowedOrigin) {
    return res.status(403).json({ ok: false, error: 'Forbidden' });
  }
  if (!cfg.apiKey) return res.status(500).json({ ok: false, error: 'Сервер не налаштовано: немає RESEND_API_KEY.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // Бот заполнил скрытое поле: делаем вид, что всё хорошо.
  if (body.website) return res.status(200).json({ ok: true });

  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim().replace(/[\r\n<>]/g, '').slice(0, 60);
  if (!EMAIL_RE.test(email) || email.length > 254) return res.status(400).json({ ok: false, error: 'Перевірте адресу пошти: схоже, в ній помилка.' });
  if (body.consent !== true) return res.status(400).json({ ok: false, error: 'Позначте згоду, щоб ми могли надіслати листи.' });
  const scores = decodeResult(String(body.code || ''));
  if (!scores) return res.status(400).json({ ok: false, error: 'Результат тесту не розпізнано. Пройдіть тест ще раз.' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'ip?';
  if (limited('ip:' + ip, 5, 10 * 60e3)) {
    return res.status(429).json({ ok: false, error: 'Забагато запитів. Спробуйте за кілька хвилин.' });
  }
  if (limited('e:' + email, 1, 60e3)) {
    return res.status(429).json({ ok: false, error: 'Лист уже надіслано. Якщо його немає, спробуйте за хвилину.' });
  }

  const resend = createResend(cfg.apiKey);
  const r = buildResult(scores);
  const site = siteUrlFrom(req, cfg);
  const resultUrl = `${site}/?r=${r.code}`;
  // Если сайт живёт в подпапке чужого домена (SITE_URL=https://hr-mind.com/tests/...), ссылка сразу со слешем:
  // там включён trailingSlash, и без слеша был бы редирект, по которому отписка в один клик из Gmail не пойдёт.
  const inSubfolder = new URL(site).pathname.replace(/\/+$/, '') !== '';
  const unsubBase = `${site}/api/unsubscribe${inSubfolder ? '/' : ''}?t=`;
  const tags = [{ name: 'result', value: String(r.key).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 256) }];

  const message = (tpl, token, extra = {}) => {
    const unsubUrl = unsubBase + token;
    const m = tpl({ r, name, resultUrl, siteUrl: `${site}/`, unsubUrl, ...extra });
    return {
      from: cfg.from,
      to: [email],
      ...(cfg.replyTo ? { reply_to: cfg.replyTo } : {}),
      subject: m.subject,
      html: m.html,
      text: m.text,
      headers: {
        'List-Unsubscribe': `<${unsubUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    };
  };

  // 1. Контакт
  try {
    await upsertContact(resend, cfg, email, name);
  } catch (e) {
    console.error('contact error', e.status, e.message);
  }

  // 2. Письма 3 и 2 ставим в очередь в обратном порядке, чтобы ссылка отписки
  //    в каждом письме знала id следующих писем и могла их отменить.
  const [d2, d3] = cfg.drip;
  const scheduled = [];
  try {
    const at3 = new Date(Date.now() + d3.ms).toISOString();
    const m3 = await resend.sendEmail({ ...message(emailThird, signToken({ e: email, i: [] }, cfg.secret)), scheduled_at: at3, tags: [...tags, { name: 'step', value: '3' }] });
    scheduled.unshift(m3.id);
    const at2 = new Date(Date.now() + d2.ms).toISOString();
    const m2 = await resend.sendEmail({ ...message(emailSecond, signToken({ e: email, i: [m3.id] }, cfg.secret), { nextLabel: d3.label }), scheduled_at: at2, tags: [...tags, { name: 'step', value: '2' }] });
    scheduled.unshift(m2.id);
  } catch (e) {
    console.error('schedule error', e.status, e.message);
  }

  // 3. Письмо с результатом прямо сейчас
  try {
    await resend.sendEmail({ ...message(emailResult, signToken({ e: email, i: scheduled }, cfg.secret), { nextLabel: d2.label }), tags: [...tags, { name: 'step', value: '1' }] });
  } catch (e) {
    console.error('send error', e.status, e.message);
    await Promise.allSettled(scheduled.map((id) => resend.cancelEmail(id)));
    hits.delete('e:' + email);
    const hint = e.status === 403 || e.status === 422
      ? 'Лист не надіслався: перевірте домен відправника в Resend.'
      : 'Лист не надіслався. Спробуйте ще раз за хвилину.';
    return res.status(502).json({ ok: false, error: hint });
  }

  return res.status(200).json({ ok: true, scheduled: scheduled.length });
}

async function upsertContact(resend, cfg, email, name) {
  const patch = { unsubscribed: false, ...(name ? { first_name: name } : {}) };
  try {
    // Контакт уже есть: снова подписываем, человек только что дал согласие.
    await resend.updateContact(email, patch);
    if (cfg.segmentId) await resend.addToSegment(email, cfg.segmentId).catch(() => {});
  } catch (e) {
    if (e.status !== 404) throw e;
    await resend.createContact({
      email,
      ...patch,
      ...(cfg.segmentId ? { segments: [{ id: cfg.segmentId }] } : {}),
    });
  }
}
