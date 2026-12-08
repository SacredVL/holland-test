// Настройки из переменных окружения Vercel.
import crypto from 'node:crypto';
import { CONFIG } from '../../lib/content.js';

export function env() {
  const apiKey = process.env.RESEND_API_KEY || '';
  const testMode = process.env.DRIP_TEST_MODE === '1';
  return {
    apiKey,
    from: process.env.MAIL_FROM || `${CONFIG.brand} <onboarding@resend.dev>`,
    replyTo: process.env.MAIL_REPLY_TO || '',
    segmentId: process.env.RESEND_SEGMENT_ID || '',
    siteUrl: (process.env.SITE_URL || CONFIG.siteUrl || '').replace(/\/+$/, ''),
    allowedOrigin: process.env.ALLOWED_ORIGIN || '',
    // Секрет для ссылок отписки. Если не задан, берём производный от ключа Resend.
    secret: process.env.UNSUBSCRIBE_SECRET || crypto.createHash('sha256').update('unsub:' + apiKey).digest('hex'),
    testMode,
    // Когда уходят письма 2 и 3: в тестовом режиме через минуты, иначе через дни.
    drip: testMode
      ? [{ step: 2, ms: 2 * 60e3, label: 'за кілька хвилин' }, { step: 3, ms: 4 * 60e3, label: 'за кілька хвилин' }]
      : [{ step: 2, ms: 2 * 864e5, label: 'через два дні' }, { step: 3, ms: 5 * 864e5, label: 'через три дні' }],
  };
}

// Базовый адрес сайта: из SITE_URL, из CONFIG.siteUrl, из адреса продакшена Vercel или из заголовков запроса.
export function siteUrlFrom(req, cfg) {
  if (cfg.siteUrl) return cfg.siteUrl;
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  const proto = req.headers['x-forwarded-proto'] || (String(host).startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
