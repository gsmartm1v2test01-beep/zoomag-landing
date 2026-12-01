import { check } from '../lib.mjs';
import { extractNorms } from '../../tools/wb-norms.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);

check('wb: от-до bands (Almo large dog, real text)', () => {
  const t = 'Для собак массой от 30 до 40 кг рекомендуемая суточная порция составляет от 290 до 380 г.&#xA;&#xA;Для собак массой от 40 до 50 кг рекомендуемая суточная порция составляет от 380 до 450 г.&#xA;&#xA;Для собак массой более 50 кг рекомендуемая суточная порция составляет более 450 г.';
  const r = extractNorms(t);
  eq(r.status, 'ok', 'status'); eq(r.points, [[30, 290], [40, 380], [50, 450]], 'points');
});
check('wb: dash bands', () => {
  const r = extractNorms('Суточная норма: 2–3 кг: 30–45 г; 3–5 кг: 45–65 г; 5–7 кг: 65–80 г.');
  eq(r.status, 'ok', 'status'); eq(r.points, [[2, 30], [3, 45], [5, 65], [7, 80]], 'points');
});
check('wb: no numbers', () => {
  eq(extractNorms('Суточную порцию подбирайте с учётом веса, возраста и активности.').status, 'нет', 'none');
});
check('wb: several rows -> спорно', () => {
  const r = extractNorms('Для активных собак 10 кг — 180 г, для малоактивных 10 кг — 150 г; 20 кг — 300 г.');
  eq(r.status, 'спорно', 'status'); assert(r.reason === 'несколько рядов', r.reason);
});
check('wb: single point -> спорно', () => {
  eq(extractNorms('Кошке весом 4 кг — 60 г в день.').status, 'спорно', 'single');
});
check('wb: single weight with gram range keeps both ends', () => {
  const r = extractNorms('4 кг — 72–83 г; 5 кг — 85–95 г; 6 кг — 100–110 г');
  eq(r.status, 'ok', 'status'); eq(r.points, [[4, 72, 83], [5, 85, 95], [6, 100, 110]], 'points');
});
check('wb: mixed point kinds -> спорно', () => {
  const r = extractNorms('3 кг — 40 г; 4 кг — 50–60 г');
  eq(r.status, 'спорно', 'status'); assert(r.reason === 'смешанные точки', r.reason);
});
