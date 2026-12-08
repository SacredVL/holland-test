// Общие кирпичики писем: каркас, заголовки, списки, полосы. Таблицы и инлайн-стили,
// чтобы письма одинаково выглядели в Gmail, Outlook и Apple Mail.
import { CONFIG } from '../../lib/content.js';
import { typoHtml } from '../../lib/typo.js';

export const FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
export const INK = '#1A2130';
export const INK2 = '#465062';
export const MUTED = '#6B7484';
export const RULE = '#D8DEE6';
export const MIST = '#EEF1F4';
export const OK = { ink: '#2C724D', soft: '#DCEFE3' };
export const WARN = { ink: '#AD3A24', soft: '#F7E2DC' };
export const UP = { ink: '#285792', soft: '#DDE7F4' };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const hello = (name) => (name ? `Вітаємо, ${esc(name)}!` : 'Вітаємо!');
export const strip = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&#8250;/g, '>');

// logo: HTML маленького логотипа (таблица, потому что SVG в Gmail не показывается)
export function layout({ preheader, content, unsubUrl, siteUrl, logo = '' }) {
  return typoHtml(`<!DOCTYPE html>
<html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(CONFIG.brand)}</title></head>
<body style="margin:0;padding:0;background:${MIST};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MIST};">
<tr><td align="center" style="padding:28px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr><td style="padding:0 6px 16px;font-family:${FONT};font-size:16px;font-weight:700;color:${INK};">${logo}${esc(CONFIG.brand)}</td></tr>
    <tr><td style="background:#ffffff;border-radius:20px;padding:34px 30px;font-family:${FONT};color:${INK2};font-size:16px;line-height:1.55;">
      ${content}
    </td></tr>
    <tr><td style="padding:20px 6px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${MUTED};">
      Ви отримали цей лист, бо пройшли ${esc(CONFIG.mailFooter)} на <a href="${esc(siteUrl)}" style="color:${MUTED};">${esc(siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a> і залишили пошту.<br>
      <a href="${esc(unsubUrl)}" style="color:${MUTED};">Відписатися</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`);
}

export const h1 = (t) => `<h1 style="margin:0 0 6px;font-size:30px;line-height:1.15;color:${INK};font-weight:700;letter-spacing:-0.5px;">${t}</h1>`;
export const h2 = (t) => `<h2 style="margin:30px 0 12px;font-size:20px;line-height:1.25;color:${INK};font-weight:700;">${t}</h2>`;
export const h3 = (t) => `<div style="margin:18px 0 6px;font-size:17px;line-height:1.3;color:${INK};font-weight:700;">${t}</div>`;
export const p = (t, extra = '') => `<p style="margin:0 0 14px;${extra}">${t}</p>`;
export const note = (t) => p(t, `font-size:14px;color:${MUTED};margin-top:18px;`);
export const hr = () => `<div style="height:1px;background:${RULE};margin:28px 0 4px;line-height:1px;font-size:1px;">&nbsp;</div>`;
export const box = (t, bg = MIST) => `<div style="background:${bg};border-radius:14px;padding:16px 18px;margin:6px 0 14px;">${t}</div>`;
export const small = (t, color = MUTED) => `<div style="font-size:13px;color:${color};font-weight:700;margin-bottom:4px;">${t}</div>`;
export const button = (href, label) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 6px;"><tr><td style="background:${INK};border-radius:12px;">
  <a href="${esc(href)}" style="display:inline-block;padding:15px 26px;font-family:${FONT};font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;">${label}</a></td></tr></table>`;
export const list = (items, mark, color, bg) => `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 6px;">${items.map((s) => `
  <tr><td valign="top" style="width:34px;padding:2px 0 10px;"><div style="width:24px;height:24px;line-height:24px;border-radius:7px;background:${bg};color:${color};font-weight:700;font-size:14px;text-align:center;">${mark}</div></td>
  <td style="padding:2px 0 10px;color:${INK2};">${s}</td></tr>`).join('')}</table>`;
export const twoBoxes = (a, b) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;"><tr>
  <td valign="top" width="50%" style="padding-right:6px;">${box(a)}</td>
  <td valign="top" width="50%" style="padding-left:6px;">${box(b)}</td></tr></table>`;

// Горизонтальная полоса 0-100%
export function bar(pct, color) {
  const w = Math.max(2, Math.min(100, Math.round(pct)));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MIST};border-radius:6px;"><tr>
    <td width="${w}%" style="height:10px;line-height:10px;font-size:1px;background:${color};border-radius:6px;">&nbsp;</td>
    ${w < 100 ? '<td style="font-size:1px;line-height:1px;">&nbsp;</td>' : ''}
  </tr></table>`;
}
// Строка профиля: название, значение справа, полоса под ними
export function barRow({ label, hint = '', value, pct, color }) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
    <tr>
      <td style="font-size:15px;color:${INK};padding-bottom:7px;">${label}${hint ? ` <span style="color:${MUTED};font-size:13px;">${hint}</span>` : ''}</td>
      <td align="right" style="font-size:16px;font-weight:700;color:${INK};padding-bottom:7px;white-space:nowrap;">${value}</td>
    </tr>
    <tr><td colspan="2">${bar(pct, color)}</td></tr>
  </table>`;
}
// Цветная полоска слева и текст справа
export const accent = (color, inner) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;"><tr>
  <td style="width:4px;background:${color};border-radius:4px;font-size:1px;">&nbsp;</td>
  <td style="padding:2px 0 4px 16px;">${inner}</td></tr></table>`;
