// Типографика: короткие слова (1-3 буквы или цифры) не оставляем в конце строки,
// склеиваем их со следующим словом неразрывным пробелом.
const SHORT_WORD = /(^|[\s («„"'\-])([0-9A-Za-zА-Яа-яЁёІіЇїЄєҐґ’ʼ']{1,3})[ \t\r\n]+(?=\S|$)/g;
export function typo(text) {
  let s = String(text), prev;
  do { prev = s; s = s.replace(SHORT_WORD, '$1$2 '); } while (s !== prev);
  return s;
}
// То же для готового HTML: меняем только текст между тегами, неразрывный пробел пишем как &nbsp;
export function typoHtml(html) {
  return String(html).replace(/(^|>)([^<]+)/g, (m, a, t) => a + typo(t).replace(/ /g, '&nbsp;'));
}
