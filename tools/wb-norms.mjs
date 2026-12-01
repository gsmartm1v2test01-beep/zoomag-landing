// Разбор суточной нормы «вес → граммы» из текста описания WB.
const NUM = '\\d+(?:[.,]\\d+)?';
const SEP = '\\s*(?:[–—−-]|до)\\s*';
const KG = '(?:кг|килограмм\\w*)(?![а-яёА-ЯЁ])';
const GR = '(?:грамм\\w*|гр|г)(?![а-яёА-ЯЁ])';
const PRE = '(?:(от|до|более|свыше)\\s+)?';
const W_RE = new RegExp(`${PRE}(${NUM})(?:\\s*${KG})?(?:${SEP}(${NUM}))?\\s*${KG}`, 'gi');
const G_RE = new RegExp(`${PRE}(${NUM})(?:\\s*${GR})?(?:${SEP}(${NUM}))?\\s*${GR}`, 'gi');
const MAX_GAP = 80;
const n = (s) => (s == null ? null : Number(s.replace(',', '.')));

function tokens(text) {
  const out = [];
  // Сначала килограммы; граммы ищем в остальном тексте, чтобы «кг» не мешал.
  for (const m of text.matchAll(W_RE)) {
    out.push({ kind: 'w', i: m.index, end: m.index + m[0].length, pre: (m[1] || '').toLowerCase(), a: n(m[2]), b: n(m[3]) });
  }
  for (const m of text.matchAll(G_RE)) {
    const i = m.index, end = i + m[0].length;
    if (out.some((t) => t.kind === 'w' && i < t.end && end > t.i)) continue;
    out.push({ kind: 'g', i, end, pre: (m[1] || '').toLowerCase(), a: n(m[2]), b: n(m[3]) });
  }
  return out.sort((x, y) => x.i - y.i);
}

export function extractNorms(text) {
  const t = String(text ?? '').replace(/&#xA;|&#10;|[\r\n]+/gi, ' ').replace(/\s+/g, ' ');
  const toks = tokens(t);
  const rows = [];
  for (let k = 0; k < toks.length; k++) {
    if (toks[k].kind !== 'w') continue;
    let g = null;
    const nx = toks[k + 1];
    if (nx && nx.kind === 'g' && nx.i - toks[k].end <= MAX_GAP && !/[.!?]\s/.test(t.slice(toks[k].end, nx.i))) g = nx;
    if (g) rows.push({ w: toks[k], g });
  }
  if (!rows.length) return { status: 'нет', reason: 'нет пар вес → граммы', points: [] };

  let multi = false;
  const points = [];
  let prevRange = false;
  for (const { w, g } of rows) {
    const range = w.b != null;
    let pts;
    if (range) pts = [[w.a, g.a], [w.b, g.b ?? g.a]];
    else if (w.pre === 'более' || w.pre === 'свыше') pts = [[w.a, g.a]];
    else if (w.pre === 'до') pts = [[w.a, g.b ?? g.a]];
    else pts = [g.b != null ? [w.a, g.a, g.b] : [w.a, g.a]];
    const skipOpen = (w.pre === 'более' || w.pre === 'свыше') && points.some((p) => p[0] === w.a);
    if (skipOpen) { prevRange = false; continue; }
    for (let q = 0; q < pts.length; q++) {
      const pw = pts[q][0];
      const same = points.findIndex((p) => p[0] === pw);
      if (same < 0) {
        if (points.length && pw < points[points.length - 1][0]) multi = true;
        points.push(pts[q]);
      } else if (JSON.stringify(points[same]) === JSON.stringify(pts[q])) {
        // совпадение на стыке — то же значение
      } else if (same === points.length - 1 && q === 0 && range && prevRange) {
        points[same] = pts[q]; // стык: берём значение из строки с большим весом
      } else multi = true;
    }
    prevRange = range;
  }

  // ключевые слова ищем только в зоне таблицы: от начала первой пары (с запасом слева) до конца последней
  const zone = t.slice(Math.max(0, rows[0].w.i - 30), rows[rows.length - 1].g.end);
  if (multi || /активн|телосложен|избыточн|стерилизован\S*[^.;]{0,40}\sи\s/i.test(zone)) {
    return { status: 'спорно', reason: 'несколько рядов', points };
  }
  if (new Set(points.map((p) => p.length)).size > 1) return { status: 'спорно', reason: 'смешанные точки', points };
  if (points.length < 2) return { status: 'спорно', reason: 'одна точка', points };
  for (let i = 1; i < points.length; i++) {
    if (points[i][1] < points[i - 1][1] || points[i][points[i].length - 1] < points[i - 1][points[i - 1].length - 1]) return { status: 'спорно', reason: 'граммы убывают', points };
  }
  return { status: 'ok', reason: '', points };
}
