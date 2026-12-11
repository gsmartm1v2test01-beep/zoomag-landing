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
    // Смешанное кормление (Almo Nature, кошки): слова производителя вместо таблицы.
    if (f.mixed) { assert(f.variants.length === 0, f.id + ' mixed has no table'); continue; }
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
  // Фото Monge — только свои корма: общие карточки WB («для взрослых кошек с лососем») таблицу не получают.
  const mongePhoto = F.filter(f => f.source === 'photo' && f.brand === 'Monge');
  assert(mongePhoto.length === 13, 'monge photo foods: 13, got ' + mongePhoto.length);
  assert(!mongePhoto.some(f => /^для (взрослых|стерилизованных) кошек/i.test(f.name)), 'monge photo tables not spread to generic WB names');
  assert(!mongePhoto.some(f => /pfb/i.test(f.name)), 'monge PFB cards not doubled');
  assert(JSON.stringify(m.variants[0].points) === '[[3,38],[4,46],[5,53],[6,60],[8,73]]', 'monge normal');
  const a = F.find(f => f.brand === 'Award' && f.species === 'cat' && /hairball/i.test(f.name)); assert(a, 'award cat');
  assert(JSON.stringify(a.variants[0].points[2]) === '[4,72,83]', 'award 4 kg');
  const rc = find('Royal Canin', /mini adult/i); assert(rc && rc.species === 'dog', 'rc mini adult');
  assert(rc.variants[0].label === 'нормальная' && rc.variants[0].points[3][1] === 93, 'rc 5 kg normal 93');
  // Brit Care, кошки: у каждого корма своя таблица (фото 03.12.2026).
  const bc = (re) => find('Brit Care', re);
  assert(JSON.stringify(bc(/морской рыбой/).variants[0].points[0]) === '[3,44]', 'brit care sea fish: weight control table');
  assert(JSON.stringify(bc(/anti-?hair/i).variants[0].points[0]) === '[3,56]', 'brit care anti-hairball own table');
  assert(bc(/urinary/i).variants[0].points[0][1] === 43 && bc(/indoor/i).variants[0].points[0][1] === 58, 'brit care urinary, indoor own tables');
});
check('norms: Almo Nature cats — maker words on mixed feeding from the packs (owner, 11.12.2026)', () => {
  const almo = F.filter(f => f.brand === 'Almo Nature' && f.species === 'cat');
  assert(almo.length >= 5, 'Almo cat foods from WB, got ' + almo.length);
  for (const f of almo) {
    assert(f.mixed === 'Almo Nature советует смешанное кормление: кошке 4 кг в день — 110 г влажного и 35 г сухого корма.', f.id + ' mixed text');
    assert(f.source === 'photo' && f.sourceNote === 'фото упаковки, 03.12.2026', f.id + ' source: ' + f.sourceNote);
  }
  assert(!F.some(f => f.mixed && f.species === 'dog'), 'Almo dogs keep their tables');
  assert(F.filter(f => f.brand === 'Almo Nature' && f.species === 'dog').every(f => f.variants.length), 'dog tables intact');
});
check('norms: no therapeutic diets', () => {
  assert(!F.some(f => /при заболеван|печен|почеч|renal|hepatic|gastro|жкт|vet ?solution|мочекамен|obesity|hypoallergenic|гипоаллерген/iu.test(f.name)), 'no therapeutic diets');
});
check('norms: name aliases merge pack-size duplicates', () => {
  const al = JSON.parse(readFileSync(new URL('../../data/name-aliases.json', import.meta.url), 'utf8'));
  assert(al.length >= 3, 'aliases present');
  for (const a of al) assert(!a.species || a.species === 'cat' || a.species === 'dog', 'alias species: ' + a.from);
  for (const a of al) {
    assert(!F.some(f => f.name === a.from), 'alias source gone: ' + a.from);
    // Псевдоним с видом может вести на корм без норм: тогда его нет в калькуляторе.
    const n = F.filter(f => f.name === a.to && (!a.species || f.species === a.species)).length;
    assert(a.species ? n <= 1 : n === 1, 'alias target once: ' + a.to);
  }
});
check('norms: photo note carries the date of its own table', () => {
  // Раньше у таблиц, привязанных к карточкам WB, всегда стояло 01.12.2026.
  const date = (re) => (F.find(f => re.test(f.name)) || {}).sourceNote;
  assert(/04\.12\.2026$/.test(date(/^Red Coat/)), 'red coat 04.12: ' + date(/^Red Coat/));
  assert(/04\.12\.2026$/.test(date(/Rocky Plain Sterilaized/)), 'rocky plain 04.12');
  assert(/03\.12\.2026$/.test(date(/^Sterilised Long Hair/)), 'long hair 03.12');
  for (const f of F.filter(f => f.source === 'photo')) assert(/^(таблица линейки по )?фото упаковки, \d{2}\.\d{2}\.\d{4}$/.test(f.sourceNote), 'clean note: ' + f.id + ' — ' + f.sourceNote);
});
check('norms: award own tables from photos 03.12.2026', () => {
  const aw = (sp, re) => F.find(f => f.brand === 'Award' && f.species === sp && re.test(f.name));
  const pts = (f) => JSON.stringify(f && f.variants[0].points);
  assert(pts(aw('cat', /urinary/i)).startsWith('[[2,50,50]'), 'urinary own table: ' + pts(aw('cat', /urinary/i)));
  assert(pts(aw('cat', /крупных/)).startsWith('[[5,85],[6,93]'), 'big cats own table');
  assert(pts(aw('cat', /white|белой рыб/i)).startsWith('[[2,36,43]'), 'sterilized white fish keeps line table');
  assert(pts(aw('dog', /small/i)) === '[[1,34],[2,56],[3,75],[4,92],[5,108],[6,123],[7,135],[8,155],[9,166],[10,179]]', 'small dog table');
  const sc = aw('cat', /special care/i); assert(sc && sc.variants.length === 2 && sc.variants[1].points[0][1] === 28, 'special care two variants');
  assert(aw('dog', /крупных пород с курицей/), 'standalone award large dog');
  // Карточка WB «Sterilized из индейка» без вида в названии: вид и название — из name-aliases.json.
  assert(pts(aw('cat', /стерилизованных кошек с индейкой и курицей/)).startsWith('[[2,36,43]'), 'award sterilized turkey from WB card');
});
check('norms: holistic premier (Деревенские лакомства) from photos 03.12.2026', () => {
  const dl = F.filter(f => f.brand === 'Деревенские лакомства' && f.source === 'photo');
  assert(dl.length === 4 && dl.every(f => f.species === 'cat'), 'four cat foods, got ' + dl.length);
  const sens = dl.find(f => /пищеварени/.test(f.name));
  assert(sens.variants.length === 2 && JSON.stringify(sens.variants[1].points[5]) === '[7,98]', 'sensitive: active variant');
  assert(JSON.stringify(dl.find(f => /говядиной/.test(f.name)).variants[0].points) === '[[2,27],[3,36],[4,43],[5,50],[6,57],[7,63]]', 'beef & duck');
});
check('norms: np sterilised photo table not applied to white-fish line', () => {
  // У White Dogs и Lifestyle с белой рыбой свои таблицы с фото (04.12.2026); здесь проверяем только Sterilised.
  assert(!F.some(f => f.brand === "Nature's Protection" && f.source === 'photo' && /sterilis/i.test(f.name) && /белой рыб/i.test(f.name)), 'no photo for Sterilised с белой рыбой');
});
