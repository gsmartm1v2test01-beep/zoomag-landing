import { html, section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const cards = s => (s.match(/<article class="card"/g) || []).length;
const emojiOk = s => { const bare = s.replace(/<span class="ico" aria-hidden="true">[^<]*<\/span>/g, '');
  return !/\p{Extended_Pictographic}/u.test(text(bare)); };

check('problem: what we help with, short, with self-service buttons', () => {
  const s = section('problem'), t = text(s);
  assert(/<h2>С чем поможем<\/h2>/.test(s), 'h2');
  assert(t.includes('Учтём возраст, здоровье, вкусы питомца и ваш бюджет.'), 'one line instead of the how-we-pick steps');
  assert(s.includes('class="grid grid-2"') && cards(s) === 4, '4 cards in grid-2');
  for (const q of ['Кошку стерилизовали', 'У собаки аллергия', 'наполнитель', 'влажный корм'])
    assert(t.includes(q), q);
  assert(t.includes('Если аллергию не подтвердил ветеринар — начните с него.'), 'vet fact kept');
  assert(!t.includes('2–3'), '2–3 variants is said on the first screen, not repeated');
  assert(t.split(/\s+/).length < 120, 'short: ' + t.split(/\s+/).length + ' words');
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
check('how: merged into problem', () => {
  assert(!html.includes('id="how"'), 'no separate how-we-pick section');
});
check('month: price of month, no numbers', () => {
  const s = section('month'), t = text(s);
  assert(/<h2>Калькулятор корма<\/h2>/.test(s), 'h2');
  assert(t.includes('Считает, сколько корма уйдёт в день и за месяц, по таблице производителя. Стоимость не считает — цену месяца посчитаем в чате'), 'intro: consumption, not cost');
  assert(!s.includes('class="grid'), 'no explainer cards: calculator speaks for itself');
  assert(s.includes('<a href="#ask">посчитаем в чате</a>'), 'link to #ask in intro');
  assert(!s.includes('Попросите посчитать'), 'no separate link line under calculator');
  assert(!/\d+\s*(г|кг|руб|BYN)(?!\p{L})/u.test(t), 'no grams or prices');
  assert(!/дешевле|выгоднее|экономи/i.test(t), 'no savings promise');
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
