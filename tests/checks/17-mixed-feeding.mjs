// Корм без нормы сухого корма (Almo Nature, кошки): вместо расчёта — слова производителя
// о смешанном кормлении с упаковки (решение владельца 11.12.2026).
import { createRequire } from 'node:module';
import { check } from '../lib.mjs';
import { page } from '../fake-page.mjs';
const require = createRequire(import.meta.url);
const { initCalculator } = require('../../src/calculator.js');
const assert = (c, m) => { if (!c) throw new Error(m); };

const MIXED = 'Almo Nature советует смешанное кормление: кошке 4 кг в день — 110 г влажного и 35 г сухого корма.';
const data = { foods: [
  { id: 'almo', brand: 'Almo Nature', name: 'Life Maintenance с курицей для кошек', species: 'cat', source: 'photo',
    sourceNote: 'фото упаковки, 03.12.2026', mixed: MIXED, variants: [] },
  { id: 'aw', brand: 'Award', name: 'для кошек с курицей', species: 'cat', source: 'photo',
    sourceNote: 'фото упаковки, 03.12.2026', variants: [{ label: '', points: [[2, 30], [6, 60]] }] },
] };
const pickFood = (ids, id) => { ids['calc-food'].value = id; ids['calc-food'].fire('change'); };
const weigh = (ids, kg) => { ids['calc-weight'].value = kg; ids['calc-weight'].fire('input'); };

check('mixed feeding: maker words instead of grams, with the chat link', () => {
  const { ids, doc } = page();
  initCalculator(doc, data);
  pickFood(ids, 'almo');
  for (const kg of ['', '4', '7']) {
    weigh(ids, kg);
    const r = ids['calc-result'].textContent;
    assert(r.startsWith(MIXED), `weight "${kg}": ${r}`);
    assert(r.includes('уточните у нас в чате'), 'chat link: ' + r);
    assert(!/г в день ·/.test(r), 'no calculated grams: ' + r);
  }
  assert(ids['calc-source'].textContent === 'Источник: фото упаковки, 03.12.2026', 'source: ' + ids['calc-source'].textContent);
  assert(ids['calc-variant-wrap'].hidden, 'no variant field');
});
check('mixed feeding: switching back to a food with a table counts again', () => {
  const { ids, doc } = page();
  initCalculator(doc, data);
  weigh(ids, '4');
  pickFood(ids, 'almo');
  pickFood(ids, 'aw');
  assert(ids['calc-result'].textContent.startsWith('≈ 45 г в день'), 'award: ' + ids['calc-result'].textContent);
  assert(ids['calc-source'].textContent.startsWith('По таблице производителя:'), 'source: ' + ids['calc-source'].textContent);
});
