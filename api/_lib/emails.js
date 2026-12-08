// Три письма серии теста Холланда.
import { ORDER, TYPES, PAIRS, CONSISTENCY, DIFF, LOW_INTEREST, TRY_STEPS, pct, level } from '../../lib/content.js';
import { INK, INK2, MUTED, MIST, OK, UP, esc, cap, hello, strip, layout, h1, h2, h3, p, note, hr, box, small, button, list, barRow, accent } from './mailkit.js';

// Логотип: шесть цветных точек (таблица, потому что SVG в Gmail не показывается)
const logo = `<table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-table;vertical-align:-4px;margin-right:9px;"><tr>
  ${ORDER.map((k) => `<td style="width:7px;height:7px;background:${TYPES[k].color};border-radius:7px;font-size:1px;line-height:1px;">&nbsp;</td><td style="width:2px;font-size:1px;">&nbsp;</td>`).join('')}
</tr></table>`;

const codeLetters = (r) => `<div style="font-size:64px;line-height:1;font-weight:800;letter-spacing:-2px;margin:0 0 14px;">${r.letters.split('').map((k, i) => `<span style="color:${TYPES[k].color};opacity:${[1, 0.8, 0.6][i]};">${k}</span>`).join('')}</div>`;
const pillsHtml = (arr) => arr.map((c) => `<span style="display:inline-block;background:${MIST};border-radius:999px;padding:5px 12px;margin:0 6px 8px 0;font-size:14px;color:${INK};">${esc(c)}</span>`).join('');

// ---------- Письмо 1: код и профиль ----------
export function emailResult({ r, name, resultUrl, siteUrl, unsubUrl, nextLabel }) {
  const P = TYPES[r.primary], Q = TYPES[r.second];
  const content = `
    ${p(hello(name))}
    ${p('Дякуємо, що пройшли тест Холланда. Ось ваш результат, збережіть лист, щоб він був під рукою.')}
    ${hr()}
    <div style="padding-top:22px;">${codeLetters(r)}${h1(esc(r.name))}
    <div style="font-size:16px;color:${INK2};margin-bottom:16px;">${esc(r.tagline)}.</div></div>
    ${p(esc(r.desc))}
    ${h2('Ваш профіль інтересів')}
    ${r.sorted.map((k) => barRow({ label: `<b style="color:${TYPES[k].color};font-size:17px;">${k}</b>&nbsp; <b>${esc(TYPES[k].name)}</b>`, hint: level(r.scores[k]), value: `${pct(r.scores[k])}%`, pct: pct(r.scores[k]), color: TYPES[k].color })).join('')}
    ${box(`${small(esc(CONSISTENCY[r.consistency].title))}${esc(CONSISTENCY[r.consistency].text)}`)}
    ${r.lowInterest ? box(esc(LOW_INTEREST)) : ''}
    ${h2(`Професії на перетині ${r.primary} і ${r.second}`)}
    <div style="margin-bottom:8px;">${pillsHtml(PAIRS[r.pair])}</div>
    ${h2('Сильні сторони')}
    ${list([...P.strengths, ...Q.strengths.slice(0, 1)].map(esc), '+', OK.ink, OK.soft)}
    ${button(resultUrl, 'Відкрити результат на сайті')}
    ${note(`${cap(nextLabel)} надішлемо другий лист. Яке середовище вам підходить, на що дивитися у вакансіях і як перевірити професію за тиждень.`)}`;
  const text = [
    hello(name), '',
    'Дякуємо, що пройшли тест Холланда. Ваш результат:', '',
    `Код ${r.letters}: ${r.name}`, `${r.tagline}.`, '', r.desc, '',
    'ПРОФІЛЬ', ...r.sorted.map((k) => `${k} ${TYPES[k].name}: ${pct(r.scores[k])}% (${level(r.scores[k])})`), '',
    CONSISTENCY[r.consistency].text, '',
    `ПРОФЕСІЇ НА ПЕРЕТИНІ ${r.primary} І ${r.second}`, PAIRS[r.pair].join(', '), '',
    'СИЛЬНІ СТОРОНИ', ...[...P.strengths, ...Q.strengths.slice(0, 1)].map((s) => `+ ${s}`), '',
    `Результат на сайті: ${resultUrl}`, '',
    `Відписатися: ${unsubUrl}`,
  ].join('\n');
  return {
    subject: `Ваш код Холланда: ${r.letters}, ${r.name.toLowerCase()}`,
    html: layout({ preheader: `${r.tagline}. Профіль за шістьма типами і професії для вашого коду.`, content, unsubUrl, siteUrl, logo }),
    text,
  };
}

// ---------- Письмо 2: как выбрать направление ----------
export function emailSecond({ r, name, resultUrl, siteUrl, unsubUrl, nextLabel }) {
  const P = TYPES[r.primary], Q = TYPES[r.second];
  const look = {
    R: 'конкретні завдання з видимим результатом, роботу з обладнанням чи на об’єктах',
    I: 'аналітичні задачі, час на глибоку роботу, можливість вчитися',
    A: 'свободу формату, творчі завдання, гнучкий графік',
    S: 'роботу з людьми, навчання чи підтримку, відчуття користі',
    E: 'цілі і бонуси за результат, простір для ініціативи, кар’єрне зростання',
    C: 'чіткі процеси і зрозумілі обов’язки, стабільність, роботу з даними',
  };
  const avoid = {
    R: 'посад, де більшість часу займають наради і листування',
    I: 'ролей з постійним поспіхом і тиском продажів',
    A: 'місць з жорстким регламентом на кожну дрібницю',
    S: 'роботи без контакту з людьми',
    E: 'посад без впливу на рішення і без зростання',
    C: 'хаотичних стартапів, де правила змінюються щотижня',
  };
  const content = `
    ${p(hello(name))}
    ${p(`Як і обіцяли, розбираємо, як обрати напрям з вашим кодом <b style="color:${INK};">${r.letters}</b>. Головне правило теорії Холланда просте. Людині краще працюється там, де середовище схоже на її інтереси.`)}
    ${h2('Яке середовище вам підходить')}
    ${accent(P.color, `${small(`${r.primary}, ${esc(P.role.toLowerCase())}`, P.ink)}${esc(P.env)}`)}
    ${accent(Q.color, `${small(`${r.second}, ${esc(Q.role.toLowerCase())}`, Q.ink)}${esc(Q.env)}`)}
    ${h2('На що дивитися у вакансіях')}
    ${list([`Шукайте ${look[r.primary]}.`, `Добре, якщо є ${look[r.second]}.`, `Обережно з пропозиціями від ${avoid[r.primary]}.`].map(esc), '&#8250;', INK, MIST)}
    ${box(`${small(esc(CONSISTENCY[r.consistency].title))}${esc(CONSISTENCY[r.consistency].text)} ${esc(DIFF[r.diff])}`)}
    ${hr()}
    ${h2('Як перевірити професію за тиждень')}
    ${p('Список професій це гіпотези. Перш ніж іти вчитися чи міняти роботу, перевірте одну-дві з них на практиці. Ось простий план.')}
    ${list(TRY_STEPS.map(esc), '&#8593;', UP.ink, UP.soft)}
    ${box(`<div style="font-size:13px;color:${OK.ink};font-weight:700;margin-bottom:6px;">Завдання на тиждень</div>Оберіть одну професію зі списку для коду ${r.pair[0]}${r.pair[1]}: ${esc(PAIRS[r.pair].slice(0, 3).join(', ').toLowerCase())}. Пройдіть з нею перші два кроки плану.`, OK.soft)}
    ${button(resultUrl, 'Переглянути свій профіль')}
    ${note(`${cap(nextLabel)} надішлемо останній лист серії. Як другий і третій типи доповнюють перший і як додати їх у нинішню роботу.`)}`;
  const text = [
    hello(name), '',
    `Як обрати напрям з вашим кодом ${r.letters}.`, '',
    'ЯКЕ СЕРЕДОВИЩЕ ВАМ ПІДХОДИТЬ', `${r.primary}: ${P.env}`, `${r.second}: ${Q.env}`, '',
    'НА ЩО ДИВИТИСЯ У ВАКАНСІЯХ', `> Шукайте ${look[r.primary]}.`, `> Добре, якщо є ${look[r.second]}.`, `> Обережно з пропозиціями від ${avoid[r.primary]}.`, '',
    CONSISTENCY[r.consistency].text, '',
    'ЯК ПЕРЕВІРИТИ ПРОФЕСІЮ ЗА ТИЖДЕНЬ', ...TRY_STEPS.map((s, i) => `${i + 1}. ${s}`), '',
    `Ваш профіль: ${resultUrl}`, '',
    `Відписатися: ${unsubUrl}`,
  ].join('\n');
  return {
    subject: `Як обрати напрям з кодом ${r.letters}`,
    html: layout({ preheader: 'Яке середовище вам підходить, на що дивитися у вакансіях і як перевірити професію за тиждень.', content, unsubUrl, siteUrl, logo }),
    text,
  };
}

// ---------- Письмо 3: второй и третий типы ----------
export function emailThird({ r, name, resultUrl, siteUrl, unsubUrl }) {
  const [p1, p2, p3] = [r.primary, r.second, r.third];
  const low = r.sorted[5];
  const add = {
    R: 'візьміть завдання, де треба щось налаштувати, зібрати чи полагодити своїми руками',
    I: 'візьміть задачу на аналіз, наприклад, розберіться, чому падають продажі чи де губиться час',
    A: 'запропонуйте оформити презентацію, текст чи простір по-новому',
    S: 'станьте наставником для новенького або проведіть коротке навчання для колег',
    E: 'візьміть на себе маленький проєкт або переговори з підрядником',
    C: 'наведіть лад у таблиці, процесі чи документах, які всіх дратують',
  };
  const typeBlock = (k, i) => {
    const t = TYPES[k];
    return accent(t.color, `<div style="font-size:17px;font-weight:700;color:${INK};margin-bottom:4px;"><span style="color:${t.color};">${k}</span>&nbsp; ${esc(t.role)} <span style="font-size:13px;font-weight:600;color:${MUTED};">${i + 1}-а літера, ${pct(r.scores[k])}%</span></div>
      <div style="font-size:15px;color:${INK2};margin-bottom:8px;">${esc(t.short)}</div>
      <div style="font-size:15px;color:${INK2};margin-bottom:6px;"><b style="color:${INK};">Як додати в роботу:</b> ${esc(add[k])}.</div>
      <div style="font-size:15px;color:${INK2};"><b style="color:${INK};">Навички:</b> ${esc(t.skills.charAt(0).toLowerCase() + t.skills.slice(1))}.</div>`);
  };
  const content = `
    ${p(hello(name))}
    ${p('Останній лист серії. Мало хто знаходить професію, яка ідеально відповідає всім трьом літерам коду. Зате майже кожну роботу можна підлаштувати під себе, додаючи завдання, які вам цікаві. Це називають job crafting.')}
    ${h2(`Три літери коду ${r.letters}`)}
    ${[p1, p2, p3].map(typeBlock).join('')}
    ${hr()}
    ${h2(`Що забирає енергію: тип ${low}`)}
    ${p(`Найменше вас приваблює ${esc(TYPES[low].field)} (${pct(r.scores[low])}%). Якщо в нинішній роботі цього багато, втома може бути не від навантаження, а від невідповідності інтересам. Спробуйте делегувати такі завдання, автоматизувати їх або групувати в один блок часу.`)}
    ${hr()}
    ${h3('Що робити далі')}
    ${list([
      'Поверніться до списку професій і оберіть 2-3, які викликають найбільше цікавості.',
      'Подивіться, які навички в них спільні, і почніть з найдоступнішої.',
      'Через пів року пройдіть тест ще раз і порівняйте коди.',
    ].map(esc), '&#8250;', INK, MIST)}
    ${button(siteUrl, 'Надіслати тест друзям')}
    ${note(`На цьому серія завершується. Ваш профіль завжди доступний <a href="${esc(resultUrl)}" style="color:${INK2};">за посиланням</a>.`)}`;
  const text = [
    hello(name), '',
    'Останній лист серії: як поєднати всі три типи вашого коду з роботою.', '',
    ...[p1, p2, p3].flatMap((k, i) => [`${i + 1}. ${k} ${TYPES[k].role} (${pct(r.scores[k])}%)`, TYPES[k].short, `Як додати в роботу: ${add[k]}.`, `Навички: ${TYPES[k].skills}.`, '']),
    `ЩО ЗАБИРАЄ ЕНЕРГІЮ: тип ${low}, ${TYPES[low].field} (${pct(r.scores[low])}%)`, '',
    `Пройти тест: ${siteUrl}`, `Ваш профіль: ${resultUrl}`, '',
    `Відписатися: ${unsubUrl}`,
  ].join('\n');
  return {
    subject: `Як поєднати всі три літери коду ${r.letters}`,
    html: layout({ preheader: `Як другий і третій типи доповнюють перший і що забирає вашу енергію.`, content, unsubUrl, siteUrl, logo }),
    text: strip(text),
  };
}
