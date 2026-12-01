import { readFileSync } from 'node:fs';
import { check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const data = JSON.parse(readFileSync(new URL('../../data/norms.json', import.meta.url), 'utf8'));
const F = data.foods;
const find = (brand, re) => F.find(f => f.brand === brand && re.test(f.name));

check('norms: shape and monotonic', () => {
  assert(F.length >= 20, 'at least 20 foods, got ' + F.length);
  const keys = new Set();
  for (const f of F) {
    assert(f.species === 'cat' || f.species === 'dog', f.id + ' species');
    assert(f.sourceNote && (f.source === 'photo' || f.source === 'wb'), f.id + ' source');
    const k = f.brand + '|' + f.name + '|' + f.species; assert(!keys.has(k), 'duplicate ' + k); keys.add(k);
    assert(f.variants.length === 1 || f.variantLabel, f.id + ' variantLabel');
    for (const v of f.variants) {
      assert(v.points.length >= 2, f.id + ' points');
      v.points.forEach((p, i) => { if (i) { assert(p[0] > v.points[i-1][0], f.id + ' weights asc'); assert(p[1] >= v.points[i-1][1], f.id + ' grams non-decreasing'); } });
    }
    assert(!/котят|kitten|щен|puppy|junior/i.test(f.name), f.id + ' no young animals');
  }
});
check('norms: photo values', () => {
  const m = F.find(f => f.brand === 'Monge' && f.name === 'Natural Superpremium Sterilised Monoprotein с говядиной'); assert(m && m.source === 'photo' && m.species === 'cat', 'monge cat standalone');
  for (const [b, n] of [['Monge', 'Natural Superpremium All Breeds Adult Monoprotein с ягнёнком, рисом и картофелем'], ['Almo Nature', 'Life Maintenance с говядиной'], ['Royal Canin', 'Hair & Skin Care'], ["Nature's Protection", 'Urinary Formula-S']])
    assert(F.some(f => f.brand === b && f.name === n && f.source === 'photo'), 'standalone ' + b + ' ' + n);
  assert(F.filter(f => f.source === 'photo' && f.brand === 'Monge').length === 2, 'monge photo tables not spread to WB');
  assert(JSON.stringify(m.variants[0].points) === '[[3,38],[4,46],[5,53],[6,60],[8,73]]', 'monge normal');
  const a = F.find(f => f.brand === 'Award' && f.species === 'cat'); assert(a, 'award cat');
  assert(JSON.stringify(a.variants[0].points[2]) === '[4,72,83]', 'award 4 kg');
  const rc = find('Royal Canin', /mini adult/i); assert(rc && rc.species === 'dog', 'rc mini adult');
  assert(rc.variants[0].label === 'нормальная' && rc.variants[0].points[3][1] === 93, 'rc 5 kg normal 93');
  assert(!F.some(f => f.brand === 'Brit Care' && f.species === 'cat' && /delicious|anti-?hair|sensitive|urinary|indoor/i.test(f.name) && f.source === 'photo'), 'brit care others not from photo');
});
check('norms: no therapeutic diets', () => {
  assert(!F.some(f => /при заболеван|печен|почеч|renal|hepatic|gastro|жкт|vet ?solution|мочекамен|obesity|hypoallergenic|гипоаллерген/iu.test(f.name)), 'no therapeutic diets');
});
check('norms: name aliases merge pack-size duplicates', () => {
  const al = JSON.parse(readFileSync(new URL('../../data/name-aliases.json', import.meta.url), 'utf8'));
  assert(al.length === 3, 'three aliases');
  for (const a of al) {
    assert(!F.some(f => f.name === a.from), 'alias source gone: ' + a.from);
    assert(F.filter(f => f.name === a.to).length === 1, 'alias target once: ' + a.to);
  }
});
check('norms: np sterilised photo table not applied to white-fish line', () => {
  assert(!F.some(f => f.brand === "Nature's Protection" && f.source === 'photo' && /белой рыб/i.test(f.name)), 'no photo for белой рыбой');
});
