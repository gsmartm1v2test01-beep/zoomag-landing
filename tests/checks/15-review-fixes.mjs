// Правки по ревью лендинга (zoomag-mvp#23): палец попадает в ссылки, оговорки читаются, тема понятна скринридеру.
import { html, section, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rule = sel => {
  const m = new RegExp('(?:^|\\n)' + esc(sel) + '\\s*\\{([^}]*)\\}').exec(css);
  assert(m, 'rule ' + sel);
  return m[1];
};
const px = (body, prop) => {
  const m = new RegExp('(?:^|[;\\s])' + prop + ':\\s*([\\d.]+)(rem|px)').exec(body);
  assert(m, prop + ' missing');
  return m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
};

check('calc: full name of the chosen food right under the food field', () => {
  const s = section('calc');
  const i = s.indexOf('id="calc-food"'), j = s.indexOf('id="calc-chosen"'), k = s.indexOf('id="calc-weight"');
  assert(j > i && j < k, 'calc-chosen between food and weight');
  assert(/<p class="calc-chosen" id="calc-chosen"><\/p>/.test(s), 'empty paragraph filled by script');
});

check('calc: full text of the chosen variant right under the variant field', () => {
  const s = section('calc');
  const i = s.indexOf('id="calc-variant-wrap"'), j = s.indexOf('id="calc-variant-chosen"'), k = s.indexOf('id="calc-result"');
  assert(i >= 0 && j > i && j < k, 'calc-variant-chosen between variant field and result');
  assert(/<p class="calc-chosen" id="calc-variant-chosen"><\/p>/.test(s), 'empty paragraph filled by script');
  assert(/\.calc-chosen:empty\s*\{\s*display:\s*none/.test(css), 'empty line takes no space');
});

check('phone and footer links are at least 44px tall for a finger', () => {
  const b = rule('.phone a, footer a');
  assert(/display:\s*inline-flex/.test(b) && /align-items:\s*center/.test(b), 'inline-flex, centered');
  assert(px(b, 'min-height') >= 44, 'min-height >= 44px');
});

check('theme switch names the theme it turns on, icon hidden from screen readers', () => {
  const m = /<label for="theme-toggle" class="theme-btn">([\s\S]*?)<\/label>/.exec(html);
  assert(m, 'theme label');
  const l = m[1];
  assert(l.includes('<span class="theme-icon" aria-hidden="true"></span>'), 'icon span hidden from AT');
  assert(l.includes('<span class="visually-hidden theme-name-dark">Тёмная тема</span>'), 'dark name');
  assert(l.includes('<span class="visually-hidden theme-name-light">Светлая тема</span>'), 'light name');
  assert(/\.theme-icon::before\s*\{\s*content:\s*var\(--theme-icon\)/.test(css), 'icon drawn on the span');
  assert(!/\.theme-btn::before/.test(css), 'no icon on the label itself');
  // Флажок переключает на тему, противоположную системной: подпись зависит только от системы.
  assert(/\.theme-name-light\s*\{\s*display:\s*none/.test(css), 'light name hidden by default');
  const dark = /@media \(prefers-color-scheme: dark\) \{\s*\.theme-name-dark\s*\{\s*display:\s*none;?\s*\}\s*\.theme-name-light\s*\{\s*display:\s*block;?\s*\}\s*\}/.test(css);
  assert(dark, 'dark system: light name shown, dark name hidden');
});

check('site icon is inline, so the browser does not ask for /favicon.ico', () => {
  assert(/<link rel="icon" href="data:image\/svg\+xml,[^"]+">/.test(html), 'inline svg icon');
});

check('disclaimers (vet, kittens) and eyebrow are at least 15px', () => {
  for (const sel of ['#ask .note', '.calc-note', '.calc-source', '.eyebrow']) {
    assert(px(rule(sel), 'font-size') >= 15, sel + ' font-size < 15px');
  }
});
