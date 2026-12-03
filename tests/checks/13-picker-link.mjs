import { html, section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const PICKER = 'https://gsmartm1v2test01-beep.github.io/zoomag-mvp/';

// Тикет zoomag-mvp#12: со страницы можно уйти в подборщик корма.
check('picker: button in #how, link in calculator', () => {
  const how = section('how');
  assert(how.includes(`<a class="btn btn-pick" href="${PICKER}">Подобрать корм самому</a>`), 'button in #how');
  assert(text(how).includes('Дадим 2–3 варианта'), '#how cards untouched');
  const calc = html.slice(html.indexOf('id="calc"'), html.indexOf('</article>', html.indexOf('id="calc"')));
  assert(calc.includes(`href="${PICKER}"`), 'link inside calculator card');
});
check('picker: secondary button style in both themes', () => {
  assert(/\.btn-pick\s*\{[^}]*border:[^}]*var\(--accent\)[^}]*\}/.test(html), '.btn-pick outlined with --accent');
});
