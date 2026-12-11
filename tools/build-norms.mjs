// Сборка data/norms.json и docs/norms/wb-norms-review.csv из выгрузки WB и таблиц с фото.
// Запуск: node tools/build-norms.mjs <путь к xlsx>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSheet } from './xlsx.mjs';
import { extractNorms } from './wb-norms.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const xlsxPath = process.argv[2];
if (!xlsxPath) { console.error('Использование: node tools/build-norms.mjs <путь к xlsx>'); process.exit(1); }

const UPDATED = '2026-12-01';
const NOTE_WB = 'описание товара на Wildberries';
// Дата под нормой — дата съёмки этой таблицы из её sourceNote; пояснения из sourceNote покупателю не показываем.
const photoDate = (t) => { const m = /\d{2}\.\d{2}\.\d{4}/.exec(t.sourceNote || ''); if (!m) throw new Error('нет даты в sourceNote: ' + t.key); return m[0]; };
const NOTE_LINE = (t) => `таблица линейки по фото упаковки, ${photoDate(t)}`;
const NOTE_PACK = (t) => `фото упаковки, ${photoDate(t)}`;
const aliases = JSON.parse(readFileSync(join(root, 'data/name-aliases.json'), 'utf8'));
const tables = JSON.parse(readFileSync(join(root, 'data/photo-tables.json'), 'utf8'));

// --- нормализация ---
const brandKey = (b) => String(b ?? '').replace(/[’‘`]/g, "'").trim().replace(/\.+$/, '').trim().replace(/\s+/g, ' ').toUpperCase();
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s-])(\S)/g, (m, a, c) => a + c.toUpperCase());
const tableBrand = new Map(tables.map((t) => [brandKey(t.brand), t.brand]));
function displayBrand(raws) {
  if (tableBrand.has(brandKey(raws[0]))) return tableBrand.get(brandKey(raws[0]));
  const clean = (r) => String(r).replace(/[’‘`]/g, "'").trim().replace(/\.+$/, '').trim();
  const cl = raws.map(clean);
  if (!cl.some((r) => r === r.toUpperCase())) return cl[0]; // только смешанный регистр («Hill's») — как есть
  return titleCase(cl.find((r) => r === r.toUpperCase()));
}

const THERAPEUTIC = /при заболеван|печен|почеч|renal|hepatic|gastro|жкт|vet ?solution|мочекамен|struvite|oxalate|obesity|диабет|diabet|urinary s\/?o\b|hypoallergenic|гипоаллерген/iu;
const YOUNG = /котят|kitten|щен|puppy|junior/i;
function speciesOf(name) {
  if (YOUNG.test(name)) return null;
  if (/кош|кот|cat/i.test(name)) return 'cat';
  if (/соб|dog|пород/i.test(name)) return 'dog';
  return null;
}

function cleanName(raw) {
  let s = String(raw).trim();
  s = s.replace(/^[СсCc]ухой\s+корм\s*/i, '');
  const W = '\\d+(?:[.,]\\d+)?\\s*(?:кг|килограмм\\w*|гр|г|kg|g)\\.?';
  const PACK = `(?:\\d+\\s*[×xхXХ*]\\s*)?${W}(?:\\s*[×xхXХ*]\\s*\\d+\\s*(?:шт\\.?)?)?`;
  s = s.replace(new RegExp(`[\\s,;(–—-]*\\(?${PACK}\\)?[\\s.,;)]*$`, 'i'), '');
  return s.replace(/^[\s,.;:–—-]+|[\s,.;:–—-]+$/g, '').replace(/\s+/g, ' ');
}

const CYR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
const slug = (s) => s.toLowerCase().replace(/[а-яё]/g, (c) => CYR[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// --- чтение WB ---
const rows = readSheet(xlsxPath, 'Товары').slice(4).filter((r) => String(r[4] ?? '').trim() === 'Корм сухой');
const groups = new Map(); // brandKey|name|species -> группа
let unclassified = 0;
const unclassifiedList = [];
for (const r of rows) {
  const rawName = String(r[3] ?? '');
  const bk = brandKey(r[5]);
  let name = cleanName(rawName);
  // Псевдоним с полем species — для карточек без «кошек/собак» в названии: вид задан по описанию WB.
  const al = aliases.find((a) => a.brand === bk && a.from === name);
  const species = speciesOf(rawName) ?? (YOUNG.test(rawName) ? null : al?.species ?? null);
  if (!species) { unclassified++; unclassifiedList.push(rawName); continue; }
  if (al) name = al.to;
  const k = `${bk}|${name}|${species}`;
  if (!groups.has(k)) groups.set(k, { bk, name, species, rawBrands: [], norms: [] });
  const g = groups.get(k);
  g.rawBrands.push(r[5]);
  g.norms.push({ ...extractNorms(r[6]), desc: String(r[6] ?? '') });
}

const rank = { ok: 0, 'спорно': 1, 'нет': 2 };
const foods = [];
const photoUsed = new Map(); // key -> [{brand,name}]
const rc = (arr) => arr.map((p) => new RegExp(p, 'iu'));
for (const t of tables) { photoUsed.set(t.key, []); if (t.match) { t._inc = rc(t.match.include); t._exc = rc(t.match.exclude); t._bk = brandKey(t.match.brand); } }

const review = [];
const stat = { ok: 0, 'спорно': 0, 'нет': 0 };
// Запись с полем mixed — не таблица, а слова производителя о смешанном кормлении (Almo Nature, кошки):
// нормы только сухого корма на пачке нет, калькулятор показывает эти слова вместо граммов.
const photoFood = (t, brand, name, species, note) => ({
  brand, name, species, source: 'photo', sourceNote: note,
  ...(t.mixed ? { mixed: t.mixed } : {}),
  ...(t.variantLabel ? { variantLabel: t.variantLabel } : {}),
  variants: (t.variants || []).map((v) => ({ label: v.label, points: v.points.map((p) => [...p]) })),
});

const wbCandidates = [];
const excluded = [];
for (const g of groups.values()) {
  const brand = displayBrand(g.rawBrands);
  const best = g.norms.reduce((a, b) => (rank[b.status] < rank[a.status] ? b : a));
  if (THERAPEUTIC.test(g.name)) { excluded.push(`${brand} — ${g.name}`); review.push({ brand, name: g.name, species: g.species, status: 'исключён: лечебная диета', points: '', text: best.desc, pairs: best.status !== 'нет' }); continue; }
  const matched = tables.filter((t) => t.match && t._bk === g.bk && t.species === g.species && t._inc.every((re) => re.test(g.name)) && !t._exc.some((re) => re.test(g.name)));
  if (matched.length > 1) throw new Error(`Несколько таблиц для «${brand} — ${g.name}»: ${matched.map((t) => t.key).join(', ')}`);
  if (matched.length === 1) {
    photoUsed.get(matched[0].key).push({ brand, name: g.name, species: g.species });
    review.push({ brand, name: g.name, species: g.species, status: `photo:${matched[0].key}`, points: '', text: best.desc, pairs: best.status !== 'нет' });
    foods.push({ _t: matched[0], brand, name: g.name, species: g.species });
    continue;
  }
  stat[best.status]++;
  const status = best.status === 'ok' ? 'ok' : best.status === 'спорно' ? `спорно: ${best.reason}` : 'нет';
  review.push({ brand, name: g.name, species: g.species, status, points: best.status === 'нет' ? '' : JSON.stringify(best.points), text: best.desc, pairs: best.status !== 'нет' });
  if (best.status === 'ok') wbCandidates.push({ brand, name: g.name, species: g.species, points: best.points });
}

// фото-записи: по совпавшим кормам линейки, иначе одна запись
const out = [];
const seen = new Set();
const push = (f) => { const k = `${f.brand}|${f.name}|${f.species}`; if (seen.has(k)) return false; seen.add(k); out.push(f); return true; };
const emptyMatch = [];
for (const t of tables) {
  if (t.standalone) { push(photoFood(t, t.brand, t.standalone.name, t.species, NOTE_PACK(t))); photoUsed.get(t.key).push({ brand: t.brand, name: t.standalone.name, standalone: true }); continue; }
  const used = photoUsed.get(t.key);
  if (!used.length) { emptyMatch.push(t.key); push(photoFood(t, t.brand, t.fallbackName, t.species, NOTE_PACK(t))); photoUsed.get(t.key).push({ brand: t.brand, name: t.fallbackName, fallback: true }); continue; }
  const note = used.length === 1 || t.mixed ? NOTE_PACK(t) : NOTE_LINE(t);
  for (const u of used) push(photoFood(t, u.brand, u.name, u.species, note));
}
const photoCount = out.length;
let wbSkippedByPhoto = 0;
for (const c of wbCandidates) {
  const f = { brand: c.brand, name: c.name, species: c.species, source: 'wb', sourceNote: NOTE_WB, variants: [{ label: '', points: c.points }] };
  if (!push(f)) wbSkippedByPhoto++;
}

// id
const ids = new Set();
for (const f of out) {
  const base = slug(`${f.brand}-${f.name}`) || 'food';
  let id = base, n = 2;
  while (ids.has(id)) id = `${base}-${n++}`;
  ids.add(id); f.id = id;
}
const ordered = out.map((f) => ({ id: f.id, brand: f.brand, name: f.name, species: f.species, source: f.source, sourceNote: f.sourceNote, ...(f.mixed ? { mixed: f.mixed } : {}), ...(f.variantLabel ? { variantLabel: f.variantLabel } : {}), variants: f.variants }))
  .sort((a, b) => a.brand.localeCompare(b.brand, 'ru') || a.name.localeCompare(b.name, 'ru') || a.species.localeCompare(b.species));

mkdirSync(join(root, 'docs/norms'), { recursive: true });
writeFileSync(join(root, 'data/norms.json'), JSON.stringify({ updated: UPDATED, foods: ordered }, null, 1).replace(/\[\s+(\d+),\s+(\d+)(?:,\s+(\d+))?\s+\]/g, (m, a, b, c) => '[' + a + ',' + b + (c ? ',' + c : '') + ']').replace(/\[\s+\[/g, '[[').replace(/\]\s+\]/g, ']]').replace(/\],\s+\[/g, '],[') + '\n', 'utf8');

// Фрагмент описания с нормой: окно в 300 символов от ~30 символов до первой пары «вес → граммы».
const PAIR = /\d+(?:[.,]\d+)?\s*(?:кг|килограмм\w*)[\s\S]{0,80}?\d+(?:[.,]\d+)?\s*(?:грамм\w*|гр|г)(?![а-яёА-ЯЁ])/i;
function excerpt(text, hasPairs) {
  const t = String(text).replace(/&#xA;|&#10;|[\r\n]+/gi, ' ').replace(/\s+/g, ' ').trim();
  const m = hasPairs ? PAIR.exec(t) : null;
  if (!m) return t.slice(0, 300);
  let from = Math.max(0, m.index - 30);
  if (from > 0) { const sp = t.indexOf(' ', from); if (sp >= 0 && sp < m.index) from = sp + 1; }
  const end = from + 300;
  return end >= t.length ? t.slice(from) : t.slice(from, end).replace(/\s\S*$/, '');
}
const q = (s) => '"' + String(s).replace(/"/g, '""').replace(/\s+/g, ' ') + '"';
const csv = ['бренд;название;вид;статус;точки;описание'].concat(review.map((r) => [r.brand, r.name, r.species === 'cat' ? 'кошка' : 'собака', r.status, r.points, excerpt(r.text, r.pairs)].map(q).join(';')));
writeFileSync(join(root, 'docs/norms/wb-norms-review.csv'), '\ufeff' + csv.join('\r\n') + '\r\n', 'utf8');

// --- отчёт ---
console.log('Фото-таблицы и корма под ними:');
for (const t of tables) console.log(` ${t.key}: ` + photoUsed.get(t.key).map((u) => `${u.brand} — ${u.name}${u.standalone ? ' [отдельно]' : u.fallback ? ' [нет в выгрузке]' : ''}`).join(' | '));
if (emptyMatch.length) console.log('Таблицы без совпадений в WB:', emptyMatch.join(', '));
console.log(`WB: ok ${stat.ok}, спорно ${stat['спорно']}, нет ${stat['нет']}, вид не определён (строк) ${unclassified}, ok вытеснено фото ${wbSkippedByPhoto}`);
const by = (s, sp) => ordered.filter((f) => f.source === s && (!sp || f.species === sp)).length;
console.log(`Исключено как лечебные (${excluded.length}): ` + excluded.join(' | '));
console.log(`В norms.json: ${ordered.length} (фото ${by('photo')}, WB ${by('wb')}; кошки ${ordered.filter((f) => f.species === 'cat').length}, собаки ${ordered.filter((f) => f.species === 'dog').length})`);
if (process.env.DEBUG_UNCLASSIFIED) console.log(unclassifiedList.join('\n'));
