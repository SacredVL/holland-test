// Подписанный токен для ссылки отписки: email + id запланированных писем.
import crypto from 'node:crypto';

const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function signToken(payload, secret) {
  const body = b64(JSON.stringify(payload));
  const sig = b64(crypto.createHmac('sha256', secret).update(body).digest()).slice(0, 32);
  return `${body}.${sig}`;
}

export function verifyToken(token, secret) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = b64(crypto.createHmac('sha256', secret).update(body).digest()).slice(0, 32);
  const a = Buffer.from(sig || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data || typeof data.e !== 'string') return null;
    return { email: data.e, ids: Array.isArray(data.i) ? data.i.filter((x) => typeof x === 'string') : [] };
  } catch {
    return null;
  }
}
