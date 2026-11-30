import { html, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };

check('.btn is WCAG large text (bold, >= 19px) for Viber contrast', () => {
  const m = /\n\.btn\s*\{([^}]*)\}/.exec(html);
  assert(m, '.btn rule not found');
  const body = m[1];
  assert(/font-weight:\s*(700|bold)\b/.test(body), '.btn font-weight must be 700');
  const fs = /font-size:\s*([\d.]+)(rem|px)/.exec(body);
  assert(fs, '.btn font-size missing');
  const px = fs[2] === 'rem' ? parseFloat(fs[1]) * 16 : parseFloat(fs[1]);
  assert(px >= 19, `.btn font-size ${px}px < 19px`);
});
