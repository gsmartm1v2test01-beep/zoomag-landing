import { html, section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };

check('ask section', () => {
  const s = section('ask'), t = text(s);
  assert(/<h2>Спросите сейчас — подберём за пару сообщений<\/h2>/.test(s), 'h2');
  assert(s.includes('class="btn btn-tg" href="https://t.me/zoomag_by" target="_blank" rel="noopener"'), 'tg');
  assert(s.includes('class="btn btn-viber" href="viber://chat?number=%2B375298559903"'), 'viber');
  assert(t.includes('+375 (29) 855-99-03'), 'phone text');
  assert(/<!-- ЧАСЫ ОТВЕТА -->\s*<p class="hours">/.test(s), 'hours marker');
  assert(t.includes('Мы не ставим диагнозы. При симптомах болезни обратитесь к ветеринару.'), 'vet disclaimer');
});
check('footer', () => {
  const f = html.slice(html.indexOf('<footer'));
  assert(/ZooMag/.test(f) && /zoomag\.by/.test(f) && /2004/.test(f), 'footer facts');
});
check('whole page rules', () => {
  const t = text(html);
  assert((html.match(/<!-- ЧАСЫ ОТВЕТА -->/g) || []).length === 2, 'two hours markers');
  // \b не работает с кириллицей, поэтому границы слов через \p{L}
  assert(!/(?<!\p{L})бот|искусственн|(?<!\p{L})(AI|ИИ)(?!\p{L})|круглосуточн|24\/7|ночью/iu.test(t), 'forbidden words');
  assert(!/TASK \d/.test(html), 'no placeholders left');
});
