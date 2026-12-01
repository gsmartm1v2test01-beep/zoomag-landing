import { createRequire } from 'node:module';
import { check } from '../lib.mjs';
const require = createRequire(import.meta.url);
const { parseWeight, normFor, formatResult } = require('../../src/calculator.js');
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
const monge = [[3, 38], [4, 46], [5, 53], [6, 60], [8, 73]];
const award = [[2, 36, 43], [3, 55, 65], [4, 72, 83], [5, 80, 90], [6, 92, 100], [7, 102, 115]];

check('parseWeight', () => {
  eq(parseWeight('4,5'), 4.5, 'comma'); eq(parseWeight(' 4.5 '), 4.5, 'spaces');
  eq(parseWeight('4,5 кг'), 4.5, 'кг suffix'); eq(parseWeight('4,5КГ'), 4.5, 'КГ');
  for (const bad of ['', 'abc', '0', '-2', '4,5,1']) eq(parseWeight(bad), null, 'bad ' + bad);
});
check('normFor', () => {
  eq(normFor(monge, 4), { lo: 46, hi: 46 }, 'exact point');
  eq(normFor(monge, 4.5), { lo: 49.5, hi: 49.5 }, 'between points');
  eq(normFor(monge, 7), { lo: 66.5, hi: 66.5 }, 'gap 6..8');
  eq(normFor(monge, 3), { lo: 38, hi: 38 }, 'first point');
  eq(normFor(monge, 8), { lo: 73, hi: 73 }, 'last point');
  eq(normFor(monge, 2.9), null, 'below table'); eq(normFor(monge, 0.5), null, 'tiny');
  eq(normFor(monge, 12), null, 'above table');
  eq(normFor(award, 4), { lo: 72, hi: 83 }, 'range point');
  eq(normFor(award, 4.5), { lo: 76, hi: 86.5 }, 'range between');
});
check('formatResult', () => {
  eq(formatResult({ lo: 49.5, hi: 49.5 }), '≈ 50 г в день · ≈ 1,5 кг в месяц', 'single');
  eq(formatResult({ lo: 72, hi: 83 }), '≈ 72–83 г в день · ≈ 2,2–2,5 кг в месяц', 'range');
  eq(formatResult({ lo: 93, hi: 93 }), '≈ 93 г в день · ≈ 2,8 кг в месяц', 'RC 5 kg');
});
check('formatResult integer kg rounding', () => {
  eq(formatResult({ lo: 85, hi: 85 }), '≈ 85 г в день · ≈ 2,6 кг в месяц', '85');
  eq(formatResult({ lo: 45, hi: 55 }), '≈ 45–55 г в день · ≈ 1,4–1,7 кг в месяц', '45-55');
});
