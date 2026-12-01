# Калькулятор суточной нормы корма: план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** карточка «Сколько корма нужно в день» в блоке `#month` лендинга: вид → корм → вес → «≈ N г в день · ≈ M кг в месяц» по таблицам производителя.

**Architecture:** логика калькулятора в `src/calculator.js` (чистые функции + инициализация интерфейса), данные в `data/norms.json`, собранные скриптом `tools/build-norms.mjs` из таблиц с фото (`data/photo-tables.json`) и описаний выгрузки Wildberries. Скрипт `tools/build.mjs` встраивает данные и код в `index.html` между маркерами, страница остаётся одним файлом. Тесты — тот же раннер `node tests/run.mjs`.

**Tech Stack:** HTML, CSS, JavaScript (ES2020, классический `<script>`), Node 18+ только встроенные модули (`fs`, `path`, `zlib`, `module`, `url`), Playwright MCP для задачи 5.

**Spec:** `docs/superpowers/specs/2026-12-01-food-calculator-design.md` (дополняет `docs/superpowers/specs/2026-11-30-consultant-landing-design.md`).

**Ветка:** `feat/calculator` от `main`.

**Выгрузка WB (не в репозитории):** `C:/Users/4600~1/AppData/Local/Temp/claude/30441dcd84dbe9f1/260f98b6-bd01-4c9c-9767-7c47168909f1/scratchpad/xlsx/data.xlsx` (распакована из `C:\Work\фото\01.12.2026_18.01_Общие характеристики одним файлом.zip`). Лист «Товары»: строка 3 — заголовки, данные с 5-й строки; столбцы (с нуля): 3 «Наименование», 4 «Категория продавца», 5 «Бренд», 6 «Описание».

## Global Constraints

- Страница — один файл `index.html`, ничего из интернета: нет `src=`/`href=` на http(s) у скриптов, стилей, картинок, шрифтов.
- В `index.html` ровно один исполняемый `<script>` (без `type`, без `src`) и ровно один `<script type="application/json" id="norms-data">`.
- Без JavaScript страница работает как раньше; карточка калькулятора в разметке имеет `hidden`, скрипт его снимает.
- Работает с `file://`: никаких `fetch`, `import` по сети, `type="module"`.
- Тон: «вы», нет слов «бот», «AI», «ИИ», «круглосуточно»; на странице нет цен и обещаний экономии. Цифры граммов появляются только как результат расчёта, не в статическом тексте.
- Цвета только через существующие CSS-переменные; светлая и тёмная тема; без горизонтальной прокрутки от 320 px; поля не ниже 48 px.
- Цифры норм — только из таблиц производителя (фото или однозначное описание WB). Вне диапазона таблицы — текст «Для такого веса в таблице производителя нормы нет — уточните у нас в чате» со ссылкой на `#ask`.
- Подпись в карточке, точный текст: «Ориентир производителя для взрослых животных. Котятам, щенкам и при болезнях норма другая — спросите нас или ветеринара.»
- Тесты на Node без зависимостей, раннер `node tests/run.mjs`, файлы `tests/checks/NN-*.mjs` с `check(name, fn)` из `tests/lib.mjs`.

## Review Focus

1. **Вес со словом или пробелами** («4,5 кг», « 4.5 »): человек ожидает расчёт, не ошибку. Тест в задаче 1 (`parseWeight`).
2. **Очень маленький вес** (кошка 0,5 кг, меньше первой точки): ожидается «уточните у нас», а не экстраполяция. Тест в задаче 1.
3. **Один корм в списке дважды** (разные фасовки 400 г / 2 кг): ожидается одна строка. Тест в задаче 3 (уникальность brand+name+species).
4. **`</script>` внутри данных** (название корма с `<`): страница не должна ломаться. Тест в задаче 4 (во встроенном JSON нет `</`).
5. **Переключение кошка ↔ собака с введённым весом**: вес сохраняется, список и результат пересчитываются. Проверка в браузере в задаче 5.

## Файлы

| Файл | Ответственность | Задача |
|---|---|---|
| `src/calculator.js` | расчёт и интерфейс калькулятора | 1 (функции), 4 (интерфейс) |
| `tools/xlsx.mjs` | чтение листа xlsx без зависимостей | 2 |
| `tools/wb-norms.mjs` | разбор нормы из текста описания WB | 2 |
| `data/photo-tables.json` | 13 таблиц с фото и правила линеек | 3 |
| `tools/build-norms.mjs` | сборка `data/norms.json` и `docs/norms/wb-norms-review.csv` | 3 |
| `data/norms.json` | данные калькулятора (генерируются, коммитятся) | 3 |
| `tools/build.mjs` | встраивание данных и кода в `index.html` | 4 |
| `index.html` | карточка, стили, встроенные данные и код | 4 |
| `tests/checks/09…13-*.mjs` | проверки задач | 1–4 |
| `docs/screenshots/calc-*.png` | скриншоты проверки | 5 |

---

### Task 1: Ядро расчёта

**Files:**
- Create: `src/calculator.js`
- Test: `tests/checks/09-calc-core.mjs`

**Interfaces:**
- Produces (в `src/calculator.js`, классический скрипт; в конце `if (typeof module !== 'undefined') module.exports = { parseWeight, normFor, formatResult };`):
  - `parseWeight(input: string): number | null` — убирает пробелы по краям и необязательное «кг» в конце (без учёта регистра), заменяет запятую на точку; возвращает число > 0 или `null`.
  - `normFor(points: number[][], kg: number): { lo: number, hi: number } | null` — `points` по возрастанию веса, каждая `[kg, g]` или `[kg, gFrom, gTo]`; при `[kg, g]` `hi === lo`. Совпадение с точкой → её значения; между точками → линейно отдельно для lo и hi; меньше первой или больше последней точки → `null`.
  - `formatResult(r: {lo, hi}): string` — граммы `Math.round`; месяц = округлённые граммы × 30 / 1000, `toFixed(1)`, точка → запятая. Если lo === hi после округления: `«≈ 50 г в день · ≈ 1,5 кг в месяц»`, иначе `«≈ 72–83 г в день · ≈ 2,2–2,5 кг в месяц»` (тире «–» U+2013, разделитель « · »).

- [ ] **Step 1: Ветка** `git checkout -b feat/calculator`.

- [ ] **Step 2: Падающий тест `tests/checks/09-calc-core.mjs`**

```js
import { createRequire } from 'node:module';
import { check } from '../lib.mjs';
const require = createRequire(import.meta.url);
const { parseWeight, normFor, formatResult } = require('../../src/calculator.js');
const assert = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
const monge = [[3, 38], [4, 46], [5, 53], [6, 60], [8, 73]];
const award = [[2, 36, 43], [3, 55, 65], [4, 72, 83], [5, 80, 90], [6, 92, 100], [7, 102, 115]];

check('parseWeight', () => {
  eq(parseWeight('4,5'), 4.5, 'comma'); eq(parseWeight(' 4.5 '), 4.5, 'spaces');
  eq(parseWeight('4,5 кг'), 4.5, 'кг suffix'); eq(parseWeight('4,5КГ'), 4.5, 'КГ');
  for (const bad of ['', 'abc', '0', '-2', '4,5,1']) eq(parseWeight(bad), null, 'bad ' + bad);
});
check('normFor', () => {
  eq(normFor(monge, 4), { lo: 46, hi: 46 }, 'exact point');
  eq(normFor(monge, 4.5), { lo: 49.5, hi: 49.5 }, 'between points');
  eq(normFor(monge, 7), { lo: 66.5, hi: 66.5 }, 'gap 6..8');
  eq(normFor(monge, 3), { lo: 38, hi: 38 }, 'first point');
  eq(normFor(monge, 8), { lo: 73, hi: 73 }, 'last point');
  eq(normFor(monge, 2.9), null, 'below table'); eq(normFor(monge, 0.5), null, 'tiny');
  eq(normFor(monge, 12), null, 'above table');
  eq(normFor(award, 4), { lo: 72, hi: 83 }, 'range point');
  eq(normFor(award, 4.5), { lo: 76, hi: 86.5 }, 'range between');
});
check('formatResult', () => {
  eq(formatResult({ lo: 49.5, hi: 49.5 }), '≈ 50 г в день · ≈ 1,5 кг в месяц', 'single');
  eq(formatResult({ lo: 72, hi: 83 }), '≈ 72–83 г в день · ≈ 2,2–2,5 кг в месяц', 'range');
  eq(formatResult({ lo: 93, hi: 93 }), '≈ 93 г в день · ≈ 2,8 кг в месяц', 'RC 5 kg');
});
```

- [ ] **Step 3: Запустить** `node tests/run.mjs` → FAIL (модуль не найден).
- [ ] **Step 4: Реализовать три функции** в `src/calculator.js` по Interfaces.
- [ ] **Step 5: Запустить** `node tests/run.mjs` → `0 failed` (было 19 проверок, станет 22).
- [ ] **Step 6: Commit** `git add src tests && git commit -m "feat: ядро расчёта нормы корма"`

---

### Task 2: Чтение xlsx и разбор норм из описаний WB

**Files:**
- Create: `tools/xlsx.mjs`, `tools/wb-norms.mjs`
- Test: `tests/checks/10-wb-norms.mjs`

**Interfaces:**
- Produces:
  - `readSheet(xlsxPath: string, sheetName: string): string[][]` в `tools/xlsx.mjs` — строки листа как массивы строк (пустые ячейки — `''`), с общими строками (`sharedStrings`) и `inlineStr`; распаковка zip через `zlib.inflateRawSync` по центральному каталогу; сущности `&amp; &lt; &gt; &quot; &apos; &#NN;` раскодированы.
  - `extractNorms(text: string): { status: 'ok' | 'спорно' | 'нет', reason: string, points: number[][] }` в `tools/wb-norms.mjs` — `'нет'`, если пар «вес → граммы» не найдено.

Правила `extractNorms`:
- Перед разбором `&#xA;`/переводы строк → пробел.
- Распознаваемые формы пары (кг — `кг`, граммы — `г`/`гр`/`грамм…`): «от A до B кг … от X до Y г», «A–B кг: X–Y г», «A кг — X г», «до A кг … X–Y г» (→ точка `[A, Y]`), «более/свыше A кг … X–Y г» или «более X г» (→ только `[A, X]`, если A ещё не задан).
- Диапазон веса → две точки `[A, X]`, `[B, Y]`; совпадающие веса на стыке: берётся значение из строки с большим весом.
- `ok` — точек ≥ 2, веса строго растут, граммы не убывают, ровно один ряд чисел.
- `спорно` с причиной: несколько рядов (в тексте встречаются «активн», «телосложен», «избыточн», «стерилизован… и …», две разные пары на один вес) → `'несколько рядов'`; граммы убывают → `'граммы убывают'`; одна точка → `'одна точка'`.

- [ ] **Step 1: Падающий тест `tests/checks/10-wb-norms.mjs`**

```js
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
```

- [ ] **Step 2: Запустить** → FAIL.
- [ ] **Step 3: Реализовать `readSheet` и `extractNorms`.** Проверить `readSheet` на реальной выгрузке (путь выше): лист «Товары», в строке с индексом 2 столбец 3 равен «Наименование», всего строк 2268.
- [ ] **Step 4: Запустить** → `0 failed`. Прогнать `extractNorms` по всем строкам «Корм сухой» и записать в отчёт число `ok` / `спорно` / `нет` (ориентир: чисел есть примерно в 67 описаниях).
- [ ] **Step 5: Commit** `git add tools tests && git commit -m "feat: чтение выгрузки WB и разбор норм из описаний"`

---

### Task 3: Таблицы с фото, правила линеек, сборка `data/norms.json`

**Files:**
- Create: `data/photo-tables.json`, `tools/build-norms.mjs`, `data/norms.json` (генерируется), `docs/norms/wb-norms-review.csv` (генерируется)
- Test: `tests/checks/11-norms-data.mjs`

**Interfaces:**
- Consumes: `readSheet`, `extractNorms` (задача 2).
- Produces: `data/norms.json` в формате спеки (раздел «Формат `data/norms.json`»): `{ updated: "2026-12-01", foods: Food[] }`, `Food = { id, brand, name, species: 'cat'|'dog', source: 'photo'|'wb', sourceNote, variantLabel?, variants: [{ label, points }] }`. Первый вариант — по умолчанию.
- Команда: `node tools/build-norms.mjs <путь к xlsx>` перезаписывает `data/norms.json` и `docs/norms/wb-norms-review.csv`.

**`data/photo-tables.json`** — массив таблиц `{ key, brand, species, sourceNote, variantLabel?, variants }` плюс **одно из двух**:
- `match = { brand: <как в столбце «Бренд», без учёта регистра и точки в конце>, include: [regex…], exclude: [regex…] }` — таблица распространяется на товары WB; все `include` должны совпасть, ни один `exclude`; во всех `exclude` есть `котят|kitten|щен|puppy|junior`;
- `standalone = { name }` — таблица **не** распространяется на WB (связь с товарами выгрузки ненадёжна, владелец пришлёт уточняющие фото); в `norms.json` она попадает одной отдельной записью с этим названием.

Если у таблицы с `match` не нашлось ни одного товара WB, она тоже добавляется одной записью с названием из `key`-описания ниже (ошибкой это не считается, но печатается в отчёте).

`sourceNote` для `standalone` и прямых совпадений: «фото упаковки, 01.12.2026»; для распространения на линейку: «таблица линейки по фото упаковки, 01.12.2026».

Числа (сняты с фото 01.12.2026):

| key | species | вариант → points |
|---|---|---|
| monge-cat-sterilised-monoprotein | cat | «Телосложение»: нормальный вес `[[3,38],[4,46],[5,53],[6,60],[8,73]]`; склонность к полноте `[[3,30],[4,37],[5,43],[6,48],[8,58]]`; недостаточный вес `[[3,46],[4,55],[5,64],[6,72],[8,88]]` |
| monge-dog-allbreeds-adult-monoprotein | dog | «Образ жизни», веса 12,14,16,18,20,25,30,40,50,60,70,80: живёт в доме 186,211,231,250,271,320,367,456,532,610,685,757; много времени на улице 205,230,256,276,301,353,405,501,591,678,761,841; очень активная 231,256,281,306,331,392,449,551,649,745,836,924 |
| almo-dog-life-maintenance-beef | dog | `[[1,30],[2,45],[3,45],[4,65],[5,65],[6,85],[7,85],[8,105],[9,105],[10,120]]` |
| rc-dog-mini-adult | dog | «Активность», веса 2..10: нормальная 47,63,79,93,106,120,132,144,156; низкая 40,55,68,80,92,103,114,125,135; высокая 53,72,89,106,121,136,150,164,178 |
| rc-cat-sensible-33 | cat | «Телосложение», веса 3,4,5,6: нормальный вес 39,48,57,64; склонность к полноте 31,39,45,51 |
| rc-cat-hair-skin | cat | «Телосложение», веса 3,4,5,6: нормальный вес 41,50,59,67; склонность к полноте 33,40,47,54 |
| np-cat-sterilised | cat | `[[1,22],[2,46],[3,61],[4,74],[5,86],[6,97],[7,107],[8,118]]` |
| np-cat-urinary | cat | `[[1,21],[2,44],[3,57],[4,69],[5,81],[6,91],[7,101],[8,111]]` |
| award-cat-adult | cat | `[[2,36,43],[3,55,65],[4,72,83],[5,80,90],[6,92,100],[7,102,115]]` |
| britcare-cat-sterilised-metabolic | cat | «Телосложение»: нормальный вес `[[3,44],[5,62],[7,77],[9,91],[11,104]]`; склонность к полноте `[[3,30],[5,43],[7,53],[9,63],[11,72]]` |
| britcare-cat-sterilised-seafish-turkey | cat | «Телосложение»: нормальный вес `[[3,56],[5,79],[7,98],[9,117],[11,133]]`; склонность к полноте `[[3,42],[5,59],[7,74],[9,87],[11,100]]` |
| britpremium-cat-sterilised | cat | `[[2,32],[3,47],[5,69],[7,83],[8,95],[10,118]]` |
| britpremium-cat-adult | cat | `[[1,15],[3,46],[5,67],[7,80],[8,92],[10,115]]` |

`standalone` (решение владельца 01.12.2026: не угадывать, пришлёт фото), бренд и `name`:
- monge-cat-sterilised-monoprotein: Monge, «Natural Superpremium Sterilised Monoprotein с говядиной».
- monge-dog-allbreeds-adult-monoprotein: Monge, «Natural Superpremium All Breeds Adult Monoprotein с ягнёнком, рисом и картофелем».
- almo-dog-life-maintenance-beef: Almo Nature, «Life Maintenance с говядиной».
- rc-cat-hair-skin: Royal Canin, «Hair & Skin Care». np-cat-urinary: Nature's Protection, «Urinary Formula-S».

Правила `match` (проверены на реальных названиях выгрузки 01.12.2026; в скобках — сколько товаров совпало):
- rc-dog-mini-adult: ROYAL CANIN, include `mini adult`, exclude также `light|sterilis|dermacomfort|digestive|relax|exigent|coat|ageing|8\+|12\+` («Mini Adult для мелких пород», 2 фасовки).
- rc-cat-sensible: ROYAL CANIN, include `sensible` (2 фасовки).
- np-cat-sterilised: NATURE’S PROTECTION / NATURE'S PROTECTION, include `sterilis`, вид кошка (с белой рыбой, с птицей).
- award-cat-adult: AWARD, вид кошка (любой вкус для взрослых; 13 строк).
- britcare-metabolic: BRIT CARE, include `metabolic`, вид кошка. britcare-seafish: BRIT CARE, include `морск`, `индейк`, вид кошка.
- britpremium-sterilised: BRIT PREMIUM, include `стерилиз|sterili`, вид кошка. britpremium-adult: BRIT PREMIUM, вид кошка, exclude `стерилиз|sterili`.

Вид по названию: кошка — `кош|кот|cat` (и не `котят|kitten`); собака — `соб|dog|пород` без кошачьих слов (и не `щен|puppy|junior`), так «Mini Adult для мелких пород» — собака, а «для кошек крупных пород» — кошка; иначе вид не определён — корм не попадает ни под фото-таблицу, ни под WB.

`tools/build-norms.mjs`:
- Берёт строки листа «Товары» с индекса 4, категория «Корм сухой».
- Название для списка: из «Наименование» убрать начальное «Сухой корм»/«Cухой корм» и фасовку в конце (`, 400гр.`, ` 1.5кг`, `2×400 г` и т. п.), обрезать пробелы и знаки. Фасовки одного корма объединяются по (бренд, название, вид).
- Бренд для показа: из всех заглавных — каждое слово с заглавной буквы (`BRIT PREMIUM` → `Brit Premium`, `NATURE’S PROTECTION` → `Nature's Protection`), точка в конце убирается.
- Корм с совпавшей фото-таблицей → `source: 'photo'`, `sourceNote` таблицы, данные таблицы. Если совпало несколько таблиц — ошибка сборки с перечнем.
- Иначе, если `extractNorms(описание).status === 'ok'` и вид определён → `source: 'wb'`, `sourceNote: 'описание товара на Wildberries'`, один вариант `{ label: '', points }`.
- `id` — `<бренд>-<название>` транслитом/латиницей в нижнем регистре через дефис, уникальный.
- `docs/norms/wb-norms-review.csv` (UTF-8 с BOM, разделитель `;`): бренд; название; вид; статус (`photo:<key>` / `ok` / `спорно: <причина>` / `нет`); точки; первые 300 символов описания с нормой.
- В конце печатает: сколько кормов из фото (по ключам), сколько из WB, сколько спорных.

- [ ] **Step 1: Падающий тест `tests/checks/11-norms-data.mjs`** (проверяет закоммиченный `data/norms.json`):

```js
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
```

- [ ] **Step 2: Запустить** → FAIL (нет `data/norms.json`).
- [ ] **Step 3: Создать `data/photo-tables.json`** по таблице выше.
- [ ] **Step 4: Реализовать `tools/build-norms.mjs`**, запустить с путём к выгрузке.
- [ ] **Step 5: Запустить** `node tests/run.mjs` → `0 failed`.
- [ ] **Step 6: Отчёт** перечисляет для каждого ключа фото-таблицы список кормов, которые под неё попали, и число WB-кормов `ok`/`спорно` — владелец проверит распространение на линейки.
- [ ] **Step 7: Commit** `git add data tools docs/norms tests && git commit -m "feat: данные норм из фото и выгрузки WB"`

---

### Task 4: Карточка калькулятора на странице и встраивание

**Files:**
- Modify: `src/calculator.js` (интерфейс), `index.html` (CSS, карточка, маркеры), `tests/checks/01-skeleton.mjs` и `tests/checks/06-theme.mjs` (правило про `<script>`)
- Create: `tools/build.mjs`
- Test: `tests/checks/12-calc-page.mjs`

**Interfaces:**
- Consumes: функции задачи 1; `data/norms.json` задачи 3.
- Produces:
  - `initCalculator(doc: Document, data: { foods: Food[] }): void` в `src/calculator.js`; в конце файла, если есть `document`: `initCalculator(document, JSON.parse(document.getElementById('norms-data').textContent))`. Экспорт для Node дополнить `initCalculator`.
  - `node tools/build.mjs` — заменяет содержимое между `<!-- NORMS:START -->`/`<!-- NORMS:END -->` на `<script type="application/json" id="norms-data">…</script>` (JSON одной строкой, `<` экранирован как `\u003c`) и между `<!-- CALC:START -->`/`<!-- CALC:END -->` на `<script>` с текстом `src/calculator.js`. Повторный запуск ничего не меняет.

Разметка карточки (вставить в `#month` после `.grid` с тремя пунктами, перед `<p><a href="#ask">Попросите посчитать…`), id и классы фиксированы:

```html
<article class="card calc" id="calc" hidden>
  <h3>Сколько корма нужно в день</h3>
  <div class="calc-species" role="radiogroup" aria-label="Кто у вас">
    <label><input type="radio" name="species" value="cat" checked> Кошка</label>
    <label><input type="radio" name="species" value="dog"> Собака</label>
  </div>
  <label class="calc-field">Корм <select id="calc-food"></select></label>
  <label class="calc-field">Вес питомца, кг <input id="calc-weight" type="text" inputmode="decimal" placeholder="например, 4,5" autocomplete="off"></label>
  <label class="calc-field" id="calc-variant-wrap" hidden><span id="calc-variant-label"></span> <select id="calc-variant"></select></label>
  <p class="calc-result" id="calc-result" aria-live="polite">Введите вес питомца</p>
  <p class="calc-source" id="calc-source"></p>
  <p class="calc-note">Ориентир производителя для взрослых животных. Котятам, щенкам и при болезнях норма другая — спросите нас или ветеринара.</p>
</article>
```

Поведение `initCalculator` (одобрено на макете): снять `hidden` с `#calc`; список кормов выбранного вида, `<optgroup label="<бренд>">` по алфавиту брендов, внутри по названию, текст опции `«<бренд> — <название>»`; при нескольких вариантах показать `#calc-variant-wrap` с `variantLabel`; пересчёт на `input`/`change` без кнопки; пустой вес → «Введите вес питомца», `parseWeight === null` → «Введите вес числом, например 4,5», `normFor === null` → текст вне диапазона со ссылкой `<a href="#ask">уточните у нас в чате</a>`; подсказки с классом `calc-hint`; `#calc-source` = «По таблице производителя: <sourceNote>»; переключение вида сохраняет введённый вес. Тексты вставляются через `textContent`/`new Option`, кроме фиксированной ссылки.

CSS (в существующий `<style>`, только переменные): `.calc`, `.calc-species` (flex, подписи ≥ 48 px), `.calc-field` (блок; `select`/`input` во всю ширину, `min-height: 48px`, фон `var(--bg)`, рамка `var(--muted)`, текст `var(--text)`, радиус 12px), фокус — `outline` `var(--accent)`, `.calc-result` (крупно, `var(--accent)`), `.calc-result.calc-hint` (обычный размер, `var(--muted)`), `.calc-source`, `.calc-note` (мелко, `var(--muted)`).

- [ ] **Step 1: Падающий тест `tests/checks/12-calc-page.mjs`**

```js
import { readFileSync } from 'node:fs';
import { html, section, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const between = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b); assert(i >= 0 && j > i, a); return html.slice(i + a.length, j); };

check('calc card in #month, hidden without JS', () => {
  const s = section('month');
  assert(/<article class="card calc" id="calc" hidden>/.test(s), 'card hidden');
  assert(s.indexOf('id="calc"') < s.indexOf('Попросите посчитать'), 'before link');
  assert(s.includes('Ориентир производителя для взрослых животных. Котятам, щенкам и при болезнях норма другая — спросите нас или ветеринара.'), 'note');
  for (const id of ['calc-food', 'calc-weight', 'calc-variant', 'calc-result']) assert(s.includes(`id="${id}"`), id);
});
check('scripts: one inline code + one json, nothing external', () => {
  const scripts = html.match(/<script\b[^>]*>/g) || [];
  assert(scripts.length === 2, 'two script tags, got ' + scripts.length);
  assert(scripts.includes('<script>'), 'plain inline script');
  assert(scripts.includes('<script type="application/json" id="norms-data">'), 'json script');
  assert(!/<script[^>]*\bsrc=/.test(html) && !/type="module"/.test(html), 'no src/module');
  assert(!/\bfetch\(/.test(html), 'no fetch');
});
check('inlined data and code are in sync', () => {
  const json = between('<script type="application/json" id="norms-data">', '</script>');
  assert(!json.includes('</'), 'no </ in json');
  const file = JSON.parse(readFileSync(new URL('../../data/norms.json', import.meta.url), 'utf8'));
  assert(JSON.stringify(JSON.parse(json)) === JSON.stringify(file), 'json in sync');
  const code = between('<!-- CALC:START -->', '<!-- CALC:END -->');
  const src = readFileSync(new URL('../../src/calculator.js', import.meta.url), 'utf8');
  assert(code.replace(/\r\n/g, '\n').includes(src.replace(/\r\n/g, '\n').trim()), 'code in sync (run node tools/build.mjs)');
});
```

- [ ] **Step 2: Обновить старые проверки.** В `01-skeleton.mjs` `'nothing external'`: заменить `assert(!/<script/i.test(html), 'no script')` на `assert(!/<script[^>]*\bsrc=/i.test(html), 'no external script')`. В `06-theme.mjs`: заменить `assert(!/<script/i.test(html), 'still no script')` на `assert(!/<script[^>]*\bsrc=/i.test(html), 'no external script')`.
- [ ] **Step 3: Запустить** → FAIL новых проверок.
- [ ] **Step 4: Реализовать** CSS, карточку, маркеры перед `</body>` (сначала NORMS, потом CALC), `initCalculator`, `tools/build.mjs`; выполнить `node tools/build.mjs`.
- [ ] **Step 5: Запустить** `node tests/run.mjs` → `0 failed`; повторный `node tools/build.mjs` и `git diff --stat` — без изменений.
- [ ] **Step 6: Commit** `git add index.html src tools tests && git commit -m "feat: карточка калькулятора на странице"`

---

### Task 5: Проверка в браузере и документы

**Files:**
- Create: `docs/screenshots/calc-360-light.png`, `calc-360-dark.png`, `calc-1280-light.png`
- Modify: `docs/superpowers/specs/2026-11-30-consultant-landing-design.md` (одна строка в «Правки после запуска»), `index.html` только при найденном дефекте

- [ ] **Step 1:** `node tests/run.mjs` → `0 failed`.
- [ ] **Step 2: Открыть страницу** в Playwright MCP. `file://` в нём заблокирован — поднять временный сервер `node -e` на свободном порту `127.0.0.1`, после проверки остановить процесс (по PID, только свой).
- [ ] **Step 3: Сценарии** через `browser_evaluate` (задать значение и `dispatchEvent(new Event('input'|'change'))`), ожидаемый текст `#calc-result`:
  - кошка, «Monge — Natural Superpremium Sterilised Monoprotein с говядиной», 4,5 → `≈ 50 г в день · ≈ 1,5 кг в месяц`;
  - кошка, Award (любой), 4 → `≈ 72–83 г в день · ≈ 2,2–2,5 кг в месяц`; `#calc-variant-wrap` скрыт;
  - тот же Monge, 12 → текст начинается с «Для такого веса в таблице производителя нормы нет»;
  - «abc» → «Введите вес числом, например 4,5»;
  - собака, Royal Canin — Mini Adult, 5 → `≈ 93 г в день · ≈ 2,8 кг в месяц`;
  - ввести 4,5, переключить на собаку и обратно на кошку → поле веса по-прежнему «4,5», результат пересчитан (Review Focus 5).
- [ ] **Step 4: Ширины 320, 360, 1280** в светлой и тёмной теме: `document.documentElement.scrollWidth <= innerWidth`; скриншоты карточки `#calc` в файлы выше; посмотреть их: поля во всю ширину, текст читается в обеих темах.
- [ ] **Step 5: Запросы сети** — только сама страница.
- [ ] **Step 6: Спека лендинга:** в «Правки после запуска» добавить строку «**Калькулятор нормы корма** в блоке `#month` — см. `2026-12-01-food-calculator-design.md`; на странице появился один встроенный скрипт».
- [ ] **Step 7: Commit** `git add docs index.html && git commit -m "test: проверка калькулятора в браузере"`
