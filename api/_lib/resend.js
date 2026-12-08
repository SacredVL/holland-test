// Мини-клиент Resend REST API без зависимостей.
const BASE = 'https://api.resend.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function createResend(apiKey) {
  async function call(path, { method = 'GET', body } = {}, attempt = 1) {
    const res = await fetch(BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'User-Agent': 'hr-mind-test/1.0',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429 && attempt < 4) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 600 * attempt;
      await sleep(wait);
      return call(path, { method, body }, attempt + 1);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || `Resend ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  return {
    sendEmail: (payload) => call('/emails', { method: 'POST', body: payload }),
    cancelEmail: (id) => call(`/emails/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
    createContact: (payload) => call('/contacts', { method: 'POST', body: payload }),
    updateContact: (idOrEmail, payload) => call(`/contacts/${encodeURIComponent(idOrEmail)}`, { method: 'PATCH', body: payload }),
    addToSegment: (idOrEmail, segmentId) =>
      call(`/contacts/${encodeURIComponent(idOrEmail)}/segments/${encodeURIComponent(segmentId)}`, { method: 'POST' }),
  };
}
