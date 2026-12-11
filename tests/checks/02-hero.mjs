import { readFileSync } from 'node:fs';
import { section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const HOURS = 'Отвечаем ежедневно с 10:00 до 20:00. Написали вечером — ответим утром первыми.';

check('hero content', () => {
  const s = section('hero'), t = text(s);
  assert(/<h1>Подберём корм, наполнитель и всё нужное для вашего питомца<\/h1>/.test(s), 'h1');
  assert(/<p class="eyebrow">ZooMag · помогаем с выбором с 2004 года<\/p>/.test(s), 'eyebrow');
  assert(/<title>Корм, наполнитель и всё для питомца — ZooMag<\/title>/.test(readFileSync(new URL('../../index.html', import.meta.url), 'utf8')), 'title');
  assert(t.includes('2–3'), 'subtitle mentions 2–3 варианта');
  assert(/<a class="btn btn-tg" href="https:\/\/t\.me\/zoomag_by" target="_blank" rel="noopener">Написать в Telegram<\/a>/.test(s), 'tg button');
  assert(/<a class="btn btn-viber" href="viber:\/\/chat\?number=%2B375298559903">Написать в Viber<\/a>/.test(s), 'viber button');
  assert(/<!-- ЧАСЫ ОТВЕТА -->\s*<p class="hours">/.test(s), 'hours marker');
  assert(t.includes(HOURS), 'hours text');
  assert(t.includes('+375 (29) 855-99-03'), 'phone as text');
  assert(!s.includes('TASK 2'), 'placeholder removed');
});
