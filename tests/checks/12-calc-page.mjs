import { readFileSync } from 'node:fs';
import { html, section, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const between = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b); assert(i >= 0 && j > i, a); return html.slice(i + a.length, j); };

check('calc card in #month, hidden without JS', () => {
  const s = section('month');
  assert(/<article class="card calc" id="calc" hidden>/.test(s), 'card hidden');
  assert(s.indexOf('посчитаем в чате') < s.indexOf('id="calc"'), 'intro with chat link above calculator');
  assert(s.includes('Ориентир для взрослых животных. Котятам, щенкам и при болезнях — спросите нас или ветеринара.'), 'note');
  assert((s.match(/class="calc-note"/g) || []).length === 1, 'one note line under calculator');
  for (const id of ['calc-food', 'calc-weight', 'calc-variant', 'calc-result']) assert(s.includes(`id="${id}"`), id);
});
check('scripts: one inline code + one json, nothing external', () => {
  const scripts = html.match(/<script\b[^>]*>/g) || [];
  assert(scripts.length === 2, 'two script tags, got ' + scripts.length);
  assert(scripts.includes('<script>'), 'plain inline script');
  assert(scripts.includes('<script type="application/json" id="norms-data">'), 'json script');
  assert(!/<script[^>]*\bsrc=/.test(html) && !/type="module"/.test(html), 'no src/module');
  assert(!/\bfetch\(/.test(html), 'no fetch');
});
check('inlined data and code are in sync', () => {
  const json = between('<script type="application/json" id="norms-data">', '</script>');
  assert(!json.includes('</'), 'no </ in json');
  const file = JSON.parse(readFileSync(new URL('../../data/norms.json', import.meta.url), 'utf8'));
  const { brandAliases, ...norms } = JSON.parse(json);
  assert(JSON.stringify(norms) === JSON.stringify(file), 'json in sync');
  const code = between('<!-- CALC:START -->', '<!-- CALC:END -->');
  const src = readFileSync(new URL('../../src/calculator.js', import.meta.url), 'utf8');
  assert(code.replace(/\r\n/g, '\n').includes(src.replace(/\r\n/g, '\n').trim()), 'code in sync (run node tools/build.mjs)');
});

const { serializeNorms } = await import(new URL('../../tools/build.mjs', import.meta.url).href).catch(() => ({}));
check('serializeNorms escapes < so data cannot break the page', () => {
  assert(typeof serializeNorms === 'function', 'serializeNorms exported');
  const obj = { a: '</script><!--' };
  const out = serializeNorms(obj);
  assert(!out.includes('<'), 'no < in output');
  assert(JSON.stringify(JSON.parse(out)) === JSON.stringify(obj), 'round-trips');
});

check('brand headings and items in the open food list use theme colours', () => {
  assert(/\.calc-field optgroup, \.calc-field option \{ color: var\(--text\); background: var\(--surface\); \}/.test(html), 'optgroup/option colours');
});
check('hidden calc fields stay hidden despite display:block', () => {
  assert(/\.calc-field\[hidden\]\s*\{\s*display:\s*none/.test(html), '.calc-field[hidden] rule');
});
