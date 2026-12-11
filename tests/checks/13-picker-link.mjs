import { html, section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const PICKER = 'https://gsmartm1v2test01-beep.github.io/zoomag-mvp/';

// Тикет zoomag-mvp#12: со страницы можно уйти в подборщик корма.
check('picker: button in #how, not repeated in calculator', () => {
  const how = section('how');
  assert(how.includes(`<a class="btn btn-pick" href="${PICKER}">Подобрать корм</a>`), 'button in #how');
  assert(text(how).includes('Или подберите сами — по нескольким вопросам'), 'lead line above picker buttons');
  assert(text(how).includes('Дадим 2–3 варианта'), '#how cards untouched');
  const calc = html.slice(html.indexOf('id="calc"'), html.indexOf('</article>', html.indexOf('id="calc"')));
  assert(!calc.includes(`href="${PICKER}"`), 'calculator does not repeat the #how button');
});
check('picker: secondary button style in both themes', () => {
  assert(/\.btn-pick\s*\{[^}]*border:[^}]*var\(--accent\)[^}]*\}/.test(html), '.btn-pick outlined with --accent');
});

// Тикет zoomag-mvp#22: из карточки про наполнитель — в подбор наполнителя.
const LITTER = `${PICKER}litter.html`;
check('picker: litter link only in the litter card', () => {
  const problem = section('problem');
  const card = problem.slice(problem.indexOf('tray-icon'), problem.indexOf('</article>', problem.indexOf('tray-icon')));
  assert(card.includes(`<a href="${LITTER}">Подобрать наполнитель →</a>`), 'link in litter card');
  assert(html.split(LITTER).length === 3, 'litter link: card + button in #how');
  assert(text(card).includes('Расскажем о видах наполнителей'), 'litter card text untouched');
});
check('picker: litter button next to the food button in #how', () => {
  const how = section('how');
  assert(how.includes(`<a class="btn btn-pick" href="${PICKER}">Подобрать корм</a>\n      <a class="btn btn-pick" href="${LITTER}">Подобрать наполнитель</a>`), 'two picker buttons');
});
check('picker: card link is a large tap target with visible focus', () => {
  assert(/\.card-link a\s*\{[^}]*padding:\s*12px 0[^}]*\}/.test(html), '.card-link a has 12px vertical padding');
  assert(/\.card-link a:focus-visible\s*\{[^}]*outline/.test(html), '.card-link a has visible focus outline');
});
