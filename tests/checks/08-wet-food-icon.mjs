import { html, section, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';

check('wet food card shows a drawn bowl with meat and vegetables', () => {
  const s = section('problem');
  assert(!s.includes('🥫'), 'tin emoji (renders as tomato soup) removed');
  assert(/<span class="ico" aria-hidden="true"><svg class="bowl-icon"[^>]*viewBox="[^"]+"[\s\S]*?<\/svg><\/span>/.test(s), 'inline svg bowl in .ico');
  for (const c of ['bowl', 'bowl-rim', 'meat', 'carrot', 'pea'])
    assert(new RegExp(`class="${c}"`).test(s), 'svg part ' + c);
  assert(!/<svg[^>]*class="bowl-icon"[\s\S]*?(fill|stroke)="#/.test(s), 'no hex inside svg');
  assert(/\.bowl\s*\{\s*fill:\s*var\(--bowl\)/.test(css), 'bowl fill rule');
  assert(/\.meat\s*\{\s*fill:\s*var\(--meat\)/.test(css), 'meat fill rule');
  assert(/\.carrot\s*\{\s*fill:\s*var\(--carrot\)/.test(css), 'carrot fill rule');
  assert(/\.pea\s*\{\s*fill:\s*var\(--pea\)/.test(css), 'pea fill rule');
});
