// Поиск корма в калькуляторе (zoomag-mvp#25): подходит ли корм под то, что набрал покупатель.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { check, html } from '../lib.mjs';
import { page } from '../fake-page.mjs';
const require = createRequire(import.meta.url);
const { foodMatches, initCalculator } = require('../../src/calculator.js');
const assert = (c, m) => { if (!c) throw new Error(m); };

const monge = { brand: 'Monge', name: 'BWILD Grain Free Sterilised Cat с тунцом' };

check('search: brand and name together, any case, words in any order', () => {
  assert(foodMatches(monge, 'monge'), 'brand');
  assert(foodMatches(monge, 'STERILISED'), 'name, upper case');
  assert(foodMatches(monge, 'тунцом monge'), 'name word before brand');
  assert(!foodMatches(monge, 'monge курицей'), 'every word must match');
});
check('search: a query word matches the start of a word, ё counts as е', () => {
  assert(foodMatches(monge, 'mon steril'), 'prefixes');
  assert(foodMatches(monge, 'тунец'.slice(0, 3)), 'тун');
  assert(!foodMatches(monge, 'ilised'), 'middle of a word does not count');
  const lamb = { brand: 'Monge', name: 'Dog Mini Monoprotein с ягёнком' };
  assert(foodMatches(lamb, 'ягенком'), 'е finds ё');
  assert(foodMatches(lamb, 'ягёнок'.slice(0, 4)), 'ё in query');
});
check('search: apostrophes and punctuation do not split words', () => {
  assert(foodMatches({ brand: "Nature's Protection", name: 'Adult' }, 'natures'), 'apostrophe');
  assert(foodMatches({ brand: 'Go!', name: 'Sensitivities' }, 'go!'), 'exclamation in query');
});
check('search: Russian spellings of the brand find its foods', () => {
  const aliases = { 'Royal Canin': ['Роял Канин', 'Роял Канен'], Monge: ['Монж', 'Монже'] };
  const rc = { brand: 'Royal Canin', name: 'Sterilised 37' };
  assert(foodMatches(rc, 'роял канин', aliases), 'full spelling');
  assert(foodMatches(rc, 'канин steril', aliases), 'alias word + name word');
  assert(foodMatches(monge, 'монж', aliases), 'other brand');
  assert(!foodMatches(rc, 'монж', aliases), 'alias of another brand does not match');
  assert(foodMatches(rc, 'royal'), 'works without aliases');
});
check('search: a word typed in Cyrillic finds the same word in Latin', () => {
  const aliases = { Monge: ['Монж'] };
  assert(foodMatches(monge, 'монж стерил', aliases), 'example from the issue');
  assert(foodMatches({ brand: 'Brit Care', name: 'Cat Sensitive' }, 'сенситив'), 'сенситив → sensitive');
  assert(!foodMatches(monge, 'курица'), 'no false hit');
});
check('search: empty query matches everything', () => {
  assert(foodMatches(monge, ''), 'empty');
  assert(foodMatches(monge, '   '), 'spaces');
});

// Калькулятор на поддельной странице: поле поиска фильтрует список кормов.
const pts = [{ label: '', points: [[2, 30], [6, 60]] }];
const food = (id, brand, name, species = 'cat') => ({ id, brand, name, species, sourceNote: 'фото упаковки', variants: pts });
const data = {
  foods: [
    food('m1', 'Monge', 'BWILD Grain Free Sterilised Cat с тунцом'),
    food('m2', 'Monge', 'Cat Bwild Grain Free с лососем'),
    food('r1', 'Royal Canin', 'Sterilised 37'),
    food('r2', 'Royal Canin', 'Indoor 27'),
    food('d1', 'Royal Canin', 'Mini Adult', 'dog'),
  ],
  brandAliases: { 'Royal Canin': ['Роял Канин'], Monge: ['Монж'] },
};
const listed = s => s.children.map(g => g.label + ': ' + g.children.map(o => o.value).join(',')).join(' | ');
const type = (ids, q) => { ids['calc-search'].value = q; ids['calc-search'].fire('input'); };

check('calc search: typing filters the list, brands with nothing left disappear', () => {
  const { ids, doc } = page();
  initCalculator(doc, data);
  type(ids, 'steril');
  assert(listed(ids['calc-food']) === 'Monge: m1 | Royal Canin: r1', 'steril: ' + listed(ids['calc-food']));
  type(ids, 'роял');
  assert(listed(ids['calc-food']) === 'Royal Canin: r2,r1', 'роял: ' + listed(ids['calc-food']));
  type(ids, '');
  assert(listed(ids['calc-food']) === 'Monge: m1,m2 | Royal Canin: r2,r1', 'empty: ' + listed(ids['calc-food']));
});
check('calc search: chosen food stays chosen, a single match is chosen and counted', () => {
  const { ids, doc } = page();
  initCalculator(doc, data);
  ids['calc-food'].value = 'r1'; ids['calc-food'].fire('change');
  ids['calc-weight'].value = '4'; ids['calc-weight'].fire('input');
  type(ids, 'royal');
  assert(ids['calc-food'].value === 'r1', 'still r1: ' + ids['calc-food'].value);
  type(ids, 'indoor');
  assert(ids['calc-food'].value === 'r2', 'single match chosen: ' + ids['calc-food'].value);
  assert(ids['calc-chosen'].textContent === 'Royal Canin — Indoor 27', 'chosen line: ' + ids['calc-chosen'].textContent);
  assert(ids['calc-result'].textContent.startsWith('≈ 45 г в день'), 'result: ' + ids['calc-result'].textContent);
});
check('calc search: nothing found shows the chat link instead of a result', () => {
  const { ids, doc } = page();
  initCalculator(doc, data);
  assert(ids['calc-search-empty'].hidden, 'hidden at start');
  ids['calc-weight'].value = '4'; ids['calc-weight'].fire('input');
  type(ids, 'проплан');
  assert(!ids['calc-search-empty'].hidden, 'shown when nothing found');
  assert(ids['calc-chosen'].textContent === '', 'no chosen food: ' + ids['calc-chosen'].textContent);
  assert(!/нормы нет/.test(ids['calc-result'].textContent), 'no "нормы нет": ' + ids['calc-result'].textContent);
  type(ids, '');
  assert(ids['calc-search-empty'].hidden, 'hidden again');
});
check('calc search: switching cat / dog keeps the query', () => {
  const { ids, doc, pick } = page();
  initCalculator(doc, data);
  type(ids, 'роял');
  pick('dog');
  assert(listed(ids['calc-food']) === 'Royal Canin: d1', 'dog list: ' + listed(ids['calc-food']));
  type(ids, 'monge');
  assert(!ids['calc-search-empty'].hidden, 'no Monge for dogs in this data');
});

// Данные: у каждого бренда, записанного латиницей, есть русское написание, и оно попало на страницу.
const readJson = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const aliases = readJson('../../data/brand-aliases.json');
check('brand aliases: every Latin brand in norms.json has a Russian spelling', () => {
  const norms = readJson('../../data/norms.json');
  const missing = [...new Set(norms.foods.map(f => f.brand))]
    .filter(b => /[a-z]/i.test(b) && !(aliases[b] && aliases[b].length));
  assert(missing.length === 0, 'no Russian spelling for: ' + missing.join(', '));
});
check('brand aliases are on the page with the norms', () => {
  const start = html.indexOf('id="norms-data">') + 'id="norms-data">'.length;
  const json = html.slice(start, html.indexOf('</script>', start));
  assert(JSON.stringify(JSON.parse(json).brandAliases) === JSON.stringify(aliases), 'run node tools/build.mjs');
});
check('search field on the page: labelled, above the food list, empty-result line hidden', () => {
  assert(/<label class="calc-field">Найти корм <input id="calc-search" type="search"[^>]*><\/label>/.test(html), 'labelled search input');
  assert(html.indexOf('id="calc-search"') < html.indexOf('id="calc-food"'), 'above the food list');
  assert(/<p class="calc-search-empty" id="calc-search-empty" hidden>Не нашли свой корм\? <a href="#ask">Напишите нам<\/a><\/p>/.test(html), 'empty-result line');
  assert(/\.calc-search-empty\[hidden\]\s*\{\s*display:\s*none/.test(html), 'hidden rule');
});
