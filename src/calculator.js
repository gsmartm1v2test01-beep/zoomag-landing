// Калькулятор нормы корма. Классический скрипт: без export/import, только функции верхнего уровня.

// Вес из поля ввода: «4,5», « 4.5 », «4,5 кг». Возвращает число > 0 или null.
function parseWeight(input) {
  const s = String(input).trim().replace(/\s*кг$/i, '').replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

// Норма для веса kg по таблице points (по возрастанию веса).
// Точка: [kg, g] или диапазон: [kg, gFrom, gTo]. Между точками линейно отдельно для lo и hi.
// Вне таблицы (меньше первой или больше последней точки) возвращает null.
function normFor(points, kg) {
  const first = points[0];
  const last = points[points.length - 1];
  if (kg < first[0] || kg > last[0]) return null;

  const val = p => ({ kg: p[0], lo: p[1], hi: p.length > 2 ? p[2] : p[1] });
  const pts = points.map(val);

  for (const p of pts) {
    if (p.kg === kg) return { lo: p.lo, hi: p.hi };
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (kg > a.kg && kg < b.kg) {
      const t = (kg - a.kg) / (b.kg - a.kg);
      return {
        lo: a.lo + t * (b.lo - a.lo),
        hi: a.hi + t * (b.hi - a.hi),
      };
    }
  }
  return null;
}

// Текст результата: граммы в день и кг в месяц (30 дней), запятая как разделитель.
function formatResult(r) {
  const lo = Math.round(r.lo);
  const hi = Math.round(r.hi);
  const fmtKg = g => (g * 30 / 1000).toFixed(1).replace('.', ',');
  if (lo === hi) {
    return `≈ ${lo} г в день · ≈ ${fmtKg(lo)} кг в месяц`;
  }
  return `≈ ${lo}–${hi} г в день · ≈ ${fmtKg(lo)}–${fmtKg(hi)} кг в месяц`;
}

if (typeof module !== 'undefined') module.exports = { parseWeight, normFor, formatResult };
