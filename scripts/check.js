// Проверка вопросов, подсчёта, писем и текстов: node scripts/check.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as C from '../lib/content.js';
import { emailResult, emailSecond, emailThird } from '../api/_lib/emails.js';
import { extraChecks } from './check-extra.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; if (fail < 40) console.error('FAIL', msg); } };

ok(C.ITEMS.length === C.N, 'N совпадает с количеством вопросов');
ok(new Set(C.ITEMS.map((it) => it.text)).size === C.N, 'вопросы не повторяются');
C.ITEMS.forEach((it, i) => ok(it.text && it.text.length <= 90, `вопрос ${i + 1}: пустой или длиннее 90 символов`));
ok(C.decodeResult(C.CONFIG.sampleCode), 'CONFIG.sampleCode читается');

const site = C.CONFIG.siteUrl;
const keys = {};
const K = C.SCALE.options.length;
const runs = [Array(C.N).fill(0), Array(C.N).fill(K - 1), Array(C.N).fill(Math.floor(K / 2))];
for (let t = 0; t < 4000; t++) {
  const bias = Math.random();
  runs.push(C.ITEMS.map(() => (Math.random() < 0.3 ? Math.round(bias * (K - 1)) : Math.floor(Math.random() * K))));
}
runs.forEach((ans, t) => {
  const s = C.score(ans);
  const code = C.encodeResult(s);
  const d = C.decodeResult(code);
  ok(d && JSON.stringify(d) === JSON.stringify(s), `код ${code} читается обратно`);
  const r = C.buildResult(d);
  ok(r.code === code && r.key && r.name, `результат строится для ${code}`);
  keys[r.key] = (keys[r.key] || 0) + 1;
  if (t < 300) {
    const ctx = { r, name: t % 2 ? 'Анна' : '', resultUrl: `${site}/?r=${r.code}`, siteUrl: `${site}/`, unsubUrl: `${site}/api/unsubscribe/?t=x`, nextLabel: 'через два дні' };
    for (const m of [emailResult(ctx), emailSecond(ctx), emailThird(ctx)]) {
      ok(m.subject && m.html && m.text, `письмо для ${code}`);
      ok(!/undefined|NaN|\[object/.test(m.html + m.text + m.subject), `в письме для ${code} нет undefined/NaN: ${m.subject}`);
    }
  }
});
['', 'abc', '1.2', '99.99.99.99.99.99.99.99.99.99.99.99.99.99.99.99', '-1.0.0.0'].forEach((c) => ok(!C.decodeResult(c), `код «${c}» должен отклоняться`));

extraChecks(C, ok);

// Тексты: длинных тире нет нигде, «із» не используем, апостроф только ’
const files = ['index.html', 'lib/content.js', 'lib/engine.js', 'api/subscribe.js', 'api/unsubscribe.js', 'api/_lib/emails.js', 'api/_lib/mailkit.js', 'README.md'];
for (const f of files) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8');
  ok(!/[—–]/.test(src), `${f}: найдено длинное тире`);
  ok(!/(^|[\s«(])[Іі]з\s/m.test(src), `${f}: слово «із»`);
  ok(!/[А-Яа-яІіЇїЄєҐґ]'[А-Яа-яІіЇїЄєҐґ]/.test(src), `${f}: прямой апостроф вместо ’`);
}

console.log('Варианты результата на случайных ответах:', Object.keys(keys).length, 'разных');
console.log(fail ? `Ошибок: ${fail}` : 'Всё в порядке');
process.exit(fail ? 1 : 0);
