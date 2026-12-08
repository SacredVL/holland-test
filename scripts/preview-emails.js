// HTML всех трёх писем для примера результата: node scripts/preview-emails.js [код]
// Без кода берётся CONFIG.sampleCode. Файлы появятся в папке email-previews/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG, buildResult, decodeResult } from '../lib/content.js';
import { emailResult, emailSecond, emailThird } from '../api/_lib/emails.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, 'email-previews');
fs.mkdirSync(out, { recursive: true });

const code = process.argv[2] || CONFIG.sampleCode;
const s = decodeResult(code);
if (!s) throw new Error('Неверный код результата');
const r = buildResult(s);
const site = CONFIG.siteUrl;
const ctx = { r, name: 'Анна', resultUrl: `${site}/?r=${r.code}`, siteUrl: `${site}/`, unsubUrl: `${site}/api/unsubscribe/?t=example` };

const mails = [
  ['1-result', emailResult({ ...ctx, nextLabel: 'через два дні' })],
  ['2-second', emailSecond({ ...ctx, nextLabel: 'через три дні' })],
  ['3-third', emailThird(ctx)],
];
for (const [name, m] of mails) {
  fs.writeFileSync(path.join(out, `${name}.html`), m.html);
  fs.writeFileSync(path.join(out, `${name}.txt`), m.text);
  console.log(`${name}.html  |  ${m.subject}`);
}
console.log(`Результат: ${r.key}, ${r.name}`);
