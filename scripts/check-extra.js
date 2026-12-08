// Проверки, специфичные для теста Холланда
export function extraChecks(C, ok) {
  ok(C.N === 60, 'должно быть 60 занятий');
  for (const k of C.ORDER) {
    ok(C.ITEMS.filter((it) => it.type === k).length === 10, `тип ${k}: 10 занятий`);
    for (const f of ['name', 'role', 'field', 'color', 'ink', 'soft', 'short', 'desc', 'env', 'drains', 'skills']) ok(C.TYPES[k][f], `TYPES.${k}.${f}`);
    ok(C.TYPES[k].careers.length >= 8 && C.TYPES[k].strengths.length >= 4, `TYPES.${k}: профессии и сильные стороны`);
  }
  // В каждом круге из шести вопросов все шесть типов
  for (let i = 0; i < 60; i += 6) ok(new Set(C.ITEMS.slice(i, i + 6).map((it) => it.type)).size === 6, `круг ${i / 6 + 1}: все типы`);
  // Все 15 пар типов есть в PAIRS
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) ok(C.PAIRS[C.ORDER[a] + C.ORDER[b]]?.length >= 6, `PAIRS.${C.ORDER[a] + C.ORDER[b]}`);
  ok(C.hexDistance('R', 'I') === 1 && C.hexDistance('R', 'C') === 1 && C.hexDistance('R', 'A') === 2 && C.hexDistance('R', 'S') === 3, 'расстояние на шестиугольнике');
}
