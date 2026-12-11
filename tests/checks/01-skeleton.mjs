import { html, section, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };

check('doctype, lang, meta', () => {
  assert(/^<!DOCTYPE html>/i.test(html.trim()), 'doctype');
  assert(/<html[^>]*lang="ru"/.test(html), 'lang=ru');
  assert(/<meta charset="utf-8">/i.test(html), 'charset');
  assert(html.includes('content="width=device-width, initial-scale=1"'), 'viewport');
  assert(/<title>[^<]+<\/title>/.test(html), 'title');
  assert(/<meta name="description" content="[^"]+"/.test(html), 'description');
});
check('sections in order', () => {
  const ids = ['hero', 'problem', 'month', 'ask'];
  const pos = ids.map(id => html.indexOf(`id="${id}"`));
  assert(pos.every(p => p > 0), 'all ids present');
  assert(pos.every((p, i) => i === 0 || p > pos[i - 1]), 'order');
  assert(html.indexOf('<footer') > pos[pos.length - 1], 'footer last');
});
check('nothing external', () => {
  assert(!/<script[^>]*\bsrc=/i.test(html), 'no external script');
  assert(!/<(link|img|iframe|source)\b[^>]*(src|href)="https?:/i.test(html), 'no external assets');
  assert(!/@import|url\(\s*['"]?https?:/i.test(html), 'no external css');
});
check('css variables and rules', () => {
  for (const v of ['--bg','--surface','--text','--muted','--accent','--accent-contrast','--viber','--radius','--shadow'])
    assert(html.includes(v + ':'), v);
  assert(/--viber:\s*#7360F2/i.test(html), 'viber color');
  assert(html.includes('color-scheme: light'), 'color-scheme light');
  assert(/system-ui/.test(html), 'system font');
  assert(/@media\s*\(min-width:\s*720px\)/.test(html), 'mobile-first media');
  assert(/max-width:\s*960px/.test(html), 'container 960');
  assert(/\.btn\s*\{[^}]*min-height:\s*48px/.test(html), 'btn 48px');
  assert(/\.btn\s*\{[^}]*max-width:\s*100%/.test(html), 'btn max-width');
  assert(!/\.btn\s*\{[^}]*[^-]width:\s*\d+px/.test(html), 'btn no fixed width');
});
check('no hex colors outside :root', () => {
  const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  const rest = css.replace(/:root\s*\{[^}]*\}/, '');
  const m = rest.match(/#[0-9a-fA-F]{3,8}\b/g);
  assert(!m, 'hex outside :root: ' + (m || []).join(', '));
});
