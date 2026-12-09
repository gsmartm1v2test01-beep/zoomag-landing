// Калькулятор на поддельной странице: в списке кормов пункты без бренда (бренд в заголовке группы),
// под полем полное название выбранного корма. На узком экране закрытое поле обрезает название.
import { createRequire } from 'node:module';
import { check } from '../lib.mjs';
const require = createRequire(import.meta.url);
const { initCalculator } = require('../../src/calculator.js');
const assert = (c, m) => { if (!c) throw new Error(m); };

function el(tag) {
  const e = {
    tag, hidden: false, className: '', label: '', children: [], listeners: {},
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); },
    fire(t) { (this.listeners[t] || []).forEach(fn => fn()); },
  };
  let text = '';
  Object.defineProperty(e, 'textContent', {
    get: () => text + e.children.map(c => c.textContent || '').join(''),
    set: v => { text = v; e.children = []; },
  });
  return e;
}
function select() {
  const s = el('select');
  let chosen = null;
  s.options = () => s.children.flatMap(c => (c.tag === 'optgroup' ? c.children : [c]));
  Object.defineProperty(s, 'value', {
    get: () => { const o = s.options(); return (o.find(x => x.value === chosen) || o[0] || { value: '' }).value; },
    set: v => { chosen = v; },
  });
  return s;
}
globalThis.Option ||= class { constructor(text, value) { this.text = text; this.value = value; this.tag = 'option'; } };

function page() {
  const ids = {
    calc: el('article'), 'calc-food': select(), 'calc-weight': Object.assign(el('input'), { value: '' }),
    'calc-variant-wrap': el('label'), 'calc-variant-label': el('span'), 'calc-variant': select(),
    'calc-result': el('p'), 'calc-source': el('p'), 'calc-chosen': el('p'), 'calc-variant-chosen': el('p'),
  };
  const species = [{ value: 'cat', checked: true, addEventListener() {} }, { value: 'dog', checked: false, addEventListener() {} }];
  return {
    ids,
    doc: {
      getElementById: id => ids[id] || null,
      querySelectorAll: () => species,
      createElement: tag => el(tag),
    },
  };
}
const v = [{ label: '', points: [[2, 30], [6, 60]] }];
const data = { foods: [
  { id: 'a', brand: 'Деревенские лакомства', name: 'Холистик Премьер для кошек с говядиной и уткой', species: 'cat', sourceNote: 'фото упаковки, 03.12.2026', variants: v },
  { id: 'b', brand: 'Деревенские лакомства', name: 'Холистик Премьер для кошек с курицей', species: 'cat', sourceNote: 'фото упаковки, 03.12.2026', variants: v },
] };

check('calc: option text without brand, brand stays in group label', () => {
  const { ids, doc } = page();
  initCalculator(doc, data);
  const groups = ids['calc-food'].children;
  assert(groups.length === 1 && groups[0].label === 'Деревенские лакомства', 'one brand group');
  const texts = groups[0].children.map(o => o.text);
  assert(texts.join('|') === 'Холистик Премьер для кошек с говядиной и уткой|Холистик Премьер для кошек с курицей', 'options: ' + texts.join('|'));
});
check('calc: full name of the chosen food under the field, follows the choice', () => {
  const { ids, doc } = page();
  initCalculator(doc, data);
  const chosen = ids['calc-chosen'];
  assert(chosen.textContent === 'Деревенские лакомства — Холистик Премьер для кошек с говядиной и уткой', 'initial: ' + chosen.textContent);
  ids['calc-food'].value = 'b';
  ids['calc-food'].fire('change');
  assert(chosen.textContent === 'Деревенские лакомства — Холистик Премьер для кошек с курицей', 'after change: ' + chosen.textContent);
});

const twoVariants = { foods: [
  { id: 'c', brand: 'Монже', name: 'для взрослых кошек', species: 'cat', sourceNote: 'фото упаковки, 03.12.2026', variantLabel: 'Образ жизни',
    variants: [{ label: 'стерилизованная или домашняя кошка', points: v[0].points }, { label: 'активная кошка, гуляет на улице', points: v[0].points }] },
  { id: 'd', brand: 'Монже', name: 'для котят', species: 'cat', sourceNote: 'фото упаковки, 03.12.2026', variants: v },
] };
check('calc: full text of the chosen variant under its field, follows the choice', () => {
  const { ids, doc } = page();
  initCalculator(doc, twoVariants);
  const chosen = ids['calc-variant-chosen'];
  ids['calc-food'].value = 'c';
  ids['calc-food'].fire('change');
  assert(chosen.textContent === 'стерилизованная или домашняя кошка', 'initial: ' + chosen.textContent);
  ids['calc-variant'].value = '1';
  ids['calc-variant'].fire('change');
  assert(chosen.textContent === 'активная кошка, гуляет на улице', 'after change: ' + chosen.textContent);
  ids['calc-food'].value = 'd';
  ids['calc-food'].fire('change');
  assert(chosen.textContent === '', 'cleared for a food without variants: ' + chosen.textContent);
});
