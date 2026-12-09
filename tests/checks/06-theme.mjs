import { html, section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';

check('dog card is about allergy, with vet first', () => {
  const t = text(section('problem'));
  assert(t.includes('У собаки аллергия? Какой корм подойдёт?'), 'dog allergy question');
  assert(t.includes('ветеринар'), 'vet mentioned on allergy card');
  assert(!t.includes('полнот'), 'obesity card removed');
});
check('theme toggle without scripts', () => {
  const body = html.slice(html.indexOf('<body'));
  assert(/^<body>\s*<input type="checkbox" id="theme-toggle" class="theme-toggle">/.test(body), 'checkbox first in body');
  assert(/<label for="theme-toggle" class="theme-btn">[\s\S]*?Тёмная тема[\s\S]*?Светлая тема[\s\S]*?<\/label>/.test(html), 'label with accessible text');
  assert(!/<script[^>]*\bsrc=/i.test(html), 'no external script');
});
check('dark palette: system default and manual switch', () => {
  assert(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(:has\(#theme-toggle:checked\)\)/.test(css), 'system dark unless toggled');
  assert(/:root:has\(#theme-toggle:checked\)\s*\{[^}]*--bg:\s*var\(--d-bg\)/.test(css), 'toggle to dark');
  assert(/color-scheme:\s*dark/.test(css), 'color-scheme dark');
  assert(/\.btn-viber\s*\{[^}]*color:\s*var\(--on-viber\)/.test(css), 'viber text fixed white');
  assert(/--on-viber:\s*#fff(fff)?\b/i.test(css), '--on-viber white');
});
check('viber text stays white inside #ask (beats #ask a)', () => {
  assert(/#ask \.btn-viber\s*\{[^}]*color:\s*var\(--on-viber\)/.test(css), '#ask .btn-viber color');
});
