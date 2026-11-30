import { html, section, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';

check('litter card shows a drawn tray, not a basket', () => {
  const s = section('problem');
  assert(!s.includes('🧺'), 'basket emoji removed');
  assert(/<span class="ico" aria-hidden="true"><svg class="tray-icon"[^>]*viewBox="[^"]+"[\s\S]*?<\/svg><\/span>/.test(s), 'inline svg tray in .ico');
  assert(!/<svg[^>]*class="tray-icon"[\s\S]*?(fill|stroke)="#/.test(s), 'no hex colours inside svg');
  assert(/--tray:\s*#/.test(css) && /--sand:\s*#/.test(css), 'tray colours in :root vars');
  assert(/\.tray-sand\s*\{\s*fill:\s*var\(--sand\)/.test(css), 'tray-sand fill rule');
  assert(/\.tray-body\s*\{\s*fill:\s*var\(--tray\)/.test(css), 'tray-body fill rule');
  assert(/\.tray-rim\s*\{\s*fill:\s*var\(--tray-rim\)/.test(css), 'tray-rim fill rule');
});
