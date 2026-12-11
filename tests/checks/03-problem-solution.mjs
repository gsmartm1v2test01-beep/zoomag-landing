import { section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const cards = s => (s.match(/<article class="card"/g) || []).length;
const emojiOk = s => { const bare = s.replace(/<span class="ico" aria-hidden="true">[^<]*<\/span>/g, '');
  return !/\p{Extended_Pictographic}/u.test(text(bare)); };

check('problem: 4 cards 2x2', () => {
  const s = section('problem'), t = text(s);
  assert(/<h2>С чем к нам приходят<\/h2>/.test(s), 'h2');
  assert(s.includes('class="grid grid-2"') && cards(s) === 4, '4 cards in grid-2');
  for (const q of ['Кошку стерилизовали', 'У собаки аллергия', 'наполнитель', 'влажный корм'])
    assert(t.includes(q), q);
  for (const w of ['назначени', 'вкус', 'качеств']) assert(t.includes(w), 'wet food: ' + w);
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
check('how: 3 steps', () => {
  const s = section('how'), t = text(s);
  assert(/<h2>Как мы подбираем корм, наполнитель и аксессуары<\/h2>/.test(s), 'h2');
  assert(/<h3>Учтём бюджет<\/h3>/.test(s), 'step 2 title');
  assert(t.includes('Наполнитель и аксессуары: по ценовой категории'), 'step 2 covers litter and accessories');
  assert(s.includes('class="grid grid-3"') && cards(s) === 3, '3 cards in grid-3');
  for (const w of ['порода', 'возраст', 'аллерги', 'премиум', 'суперпремиум', 'холистик', 'влажн', '2–3'])
    assert(t.includes(w), w);
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
check('month: price of month, no numbers', () => {
  const s = section('month'), t = text(s);
  assert(/<h2>Смотрим не на цену пачки, а на то, на сколько её хватит<\/h2>/.test(s), 'h2');
  assert(t.includes('Калькулятор покажет, сколько корма уйдёт за месяц, а во сколько обойдётся месяц, посчитаем в чате по ценам из наличия.'), 'intro: grams here, price in chat');
  assert(!s.includes('class="grid'), 'no explainer cards: calculator speaks for itself');
  assert(s.includes('<a href="#ask">посчитаем в чате</a>'), 'link to #ask in intro');
  assert(!s.includes('Попросите посчитать'), 'no separate link line under calculator');
  assert(!/\d+\s*(г|кг|руб|BYN)(?!\p{L})/u.test(t), 'no grams or prices');
  assert(!/дешевле|выгоднее|экономи/i.test(t), 'no savings promise');
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
