# Лендинг «Консультант по подбору корма ZooMag»: план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** одна страница `index.html`, которая за 10 секунд объясняет владельцу животного, что ZooMag подберёт корм под питомца и бюджет, и ведёт его в Telegram или Viber.

**Architecture:** один статический файл `index.html` в корне репозитория. HTML и CSS внутри `<style>`, без JavaScript. Пять секций в фиксированном порядке, у каждой свой `id`. Каждая задача заполняет свою секцию. Проверки написаны на Node без зависимостей (`tests/`) и в задаче 5 браузерным прогоном через Playwright MCP. Тесты к странице не относятся и в неё не подключаются.

**Tech Stack:** HTML5, CSS (custom properties, grid, media queries), Node 18+ (встроенные модули, только для тестов), Playwright MCP для задачи 5.

**Spec:** `docs/superpowers/specs/2026-11-30-consultant-landing-design.md`. Исполнитель читает спеку целиком: тексты, тон и анти-цели берутся оттуда.

**Ветка:** работа идёт в ветке `feat/landing`. Перед задачей 1 её создают от `main`: `git checkout -b feat/landing`.

## Global Constraints

- Один файл `index.html` в корне папки `landing`, стили только в `<style>` внутри него.
- Никаких внешних библиотек, шрифтов, картинок, скриптов и CSS из интернета. Иконки: эмодзи или inline SVG. Тегов `<script>` нет.
- `<html lang="ru">`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, `<title>`, `<meta name="description">`.
- Шрифт: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- Цвета: кремовый фон, тёмно-зелёный текст и кнопка Telegram, кнопка Viber `#7360F2`. Все цвета в CSS-переменных `:root`.
- Тон: знающий продавец, на «вы». Слова «бот», «искусственный интеллект», «AI», «ИИ» на странице не встречаются.
- На странице нет цен, граммов, названий брендов, слов «круглосуточно», «24/7», «ночью».
- Никаких лечебных советов. Обязательная строка: «Мы не ставим диагнозы. При симптомах болезни обратитесь к ветеринару.»
- Telegram: `https://t.me/zoomag_by` (`target="_blank" rel="noopener"`). Viber: `viber://chat?number=%2B375298559903` (без `target`), рядом номер текстом «+375 (29) 855-99-03».
- Строка часов, точный текст: «Отвечаем ежедневно с 10:00 до 20:00. Написали вечером — ответим утром первыми.» Стоит в двух местах, перед каждым комментарий `<!-- ЧАСЫ ОТВЕТА -->`.
- Сначала мобильная вёрстка, ряды карточек в `@media (min-width: 720px)`. Контент не шире 960 px. Кнопки высотой не меньше 48 px. Без горизонтальной прокрутки на ширине 360 px.

## Review Focus

1. **Узкий экран 320 px** (старые телефоны): длинное слово или эмодзи не должны давать горизонтальную прокрутку. Тест в задаче 5: `scrollWidth <= innerWidth` на 320 px.
2. **Viber на компьютере без приложения**: ссылка `viber://` ничего не откроет, человек должен видеть номер текстом рядом с кнопкой. Тест в задаче 4 (номер в `#ask`) и задаче 2 (номер в `#hero`).
3. **Тёмная тема в системе**: браузер не должен перекрашивать страницу, она остаётся светлой. Тест в задаче 1: в CSS есть `color-scheme: light`.
4. **Крупный шрифт в системе или масштаб 200%**: кнопки переносятся на новую строку, а не вылезают за экран. Тест в задаче 1: у `.btn` нет фиксированной `width` в px, есть `max-width: 100%`. Визуально проверяется в задаче 5.
5. **Нет шрифта с эмодзи**: смысл карточки держится на тексте, эмодзи только украшение (`aria-hidden="true"`). Тест в задаче 3: каждый эмодзи-значок завёрнут в `<span class="ico" aria-hidden="true">`.

## Файлы

| Файл | За что отвечает | Кто создаёт |
|---|---|---|
| `index.html` | вся страница | задача 1 (каркас), задачи 2–4 (секции) |
| `tests/run.mjs` | запуск всех проверок из `tests/checks/` | задача 1 |
| `tests/lib.mjs` | чтение `index.html` и хелперы | задача 1 |
| `tests/checks/01-skeleton.mjs` … `04-cta.mjs` | проверки своей задачи | каждая задача свою |
| `docs/screenshots/*.png` | скриншоты финальной проверки | задача 5 |

## Общий контракт разметки

Все задачи пользуются этими именами, менять их нельзя.

- Секции по порядку: `<header id="hero">`, `<section id="problem">`, `<section id="how">`, `<section id="month">`, `<section id="ask">`, `<footer>`. Внутри каждой `<div class="container">`.
- Кнопки: `<a class="btn btn-tg" …>Написать в Telegram</a>`, `<a class="btn btn-viber" …>Написать в Viber</a>`, обёртка `<div class="actions">`.
- Номер текстом: `<p class="phone">или позвоните: <a href="tel:+375298559903">+375 (29) 855-99-03</a></p>`.
- Строка часов: `<p class="hours">…</p>`, перед ней `<!-- ЧАСЫ ОТВЕТА -->`.
- Карточки: `<div class="grid grid-2">` или `<div class="grid grid-3">`, в них `<article class="card">`.
- Значок: `<span class="ico" aria-hidden="true">🐱</span>`.
- CSS-переменные: `--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--accent-contrast`, `--viber`, `--radius`, `--shadow`.

---

### Task 1: Каркас, стили и тестовый раннер

**Files:**
- Create: `index.html`
- Create: `tests/lib.mjs`, `tests/run.mjs`, `tests/checks/01-skeleton.mjs`

**Interfaces:**
- Produces: каркас `index.html` с пустыми секциями по «Общему контракту». В каждой секции стоит `<div class="container"><!-- TASK N --></div>`, где N — номер задачи, которая её заполняет: hero → 2, problem/how/month → 3, ask и footer → 4. Все CSS-классы из контракта уже стилизованы.
- Produces: `tests/lib.mjs` экспортирует `html: string` (содержимое `index.html`), `section(id: string): string` (HTML элемента с этим id до его закрывающего тега; бросает ошибку, если не найден), `text(fragment: string): string` (без тегов и комментариев, пробелы схлопнуты), `check(name: string, fn: () => void): void`.
- Produces: `node tests/run.mjs` импортирует все `tests/checks/*.mjs` по алфавиту, печатает `ok <name>` или `FAIL <name>: <message>`, в конце `N passed, M failed`, при `M > 0` код выхода 1.

- [ ] **Step 1: Создать ветку** `git checkout -b feat/landing`.

- [ ] **Step 2: Написать `tests/lib.mjs` и `tests/run.mjs`** по интерфейсу выше. Только встроенные модули Node (`node:fs`, `node:path`, `node:url`). `check` складывает результаты в общий массив, `run.mjs` печатает их после импорта всех файлов.

- [ ] **Step 3: Написать падающий тест `tests/checks/01-skeleton.mjs`**

```js
import { html, section, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };

check('doctype, lang, meta', () => {
  assert(/^<!DOCTYPE html>/i.test(html.trim()), 'doctype');
  assert(/<html[^>]*lang="ru"/.test(html), 'lang=ru');
  assert(/<meta charset="utf-8">/i.test(html), 'charset');
  assert(html.includes('content="width=device-width, initial-scale=1"'), 'viewport');
  assert(/<title>[^<]+<\/title>/.test(html), 'title');
  assert(/<meta name="description" content="[^"]+"/.test(html), 'description');
});
check('sections in order', () => {
  const ids = ['hero', 'problem', 'how', 'month', 'ask'];
  const pos = ids.map(id => html.indexOf(`id="${id}"`));
  assert(pos.every(p => p > 0), 'all ids present');
  assert(pos.every((p, i) => i === 0 || p > pos[i - 1]), 'order');
  assert(html.indexOf('<footer') > pos[4], 'footer last');
});
check('nothing external', () => {
  assert(!/<script/i.test(html), 'no script');
  assert(!/<(link|img|iframe|source)\b[^>]*(src|href)="https?:/i.test(html), 'no external assets');
  assert(!/@import|url\(\s*['"]?https?:/i.test(html), 'no external css');
});
check('css variables and rules', () => {
  for (const v of ['--bg','--surface','--text','--muted','--accent','--accent-contrast','--viber','--radius','--shadow'])
    assert(html.includes(v + ':'), v);
  assert(/--viber:\s*#7360F2/i.test(html), 'viber color');
  assert(html.includes('color-scheme: light'), 'color-scheme light');
  assert(/system-ui/.test(html), 'system font');
  assert(/@media\s*\(min-width:\s*720px\)/.test(html), 'mobile-first media');
  assert(/max-width:\s*960px/.test(html), 'container 960');
  assert(/\.btn\s*\{[^}]*min-height:\s*48px/.test(html), 'btn 48px');
  assert(/\.btn\s*\{[^}]*max-width:\s*100%/.test(html), 'btn max-width');
  assert(!/\.btn\s*\{[^}]*[^-]width:\s*\d+px/.test(html), 'btn no fixed width');
});
```

- [ ] **Step 4: Запустить** `node tests/run.mjs`. Ожидается FAIL: `index.html` ещё нет, `lib.mjs` бросает ошибку чтения.

- [ ] **Step 5: Создать `index.html`.** Каркас по «Общему контракту» и Global Constraints. Title: «Подбор корма для питомца — ZooMag». Description: «Расскажите о питомце — подберём корм, наполнитель или аксессуары под его особенности и ваш бюджет.» CSS: переменные, сброс, `body` (фон `--bg`, системный шрифт, `line-height` около 1.5), `.container` (`max-width: 960px`, по центру, боковые отступы 16–20 px), `.btn` / `.btn-tg` / `.btn-viber` (`min-height: 48px`, `max-width: 100%`, на телефоне во всю ширину, на ≥720 px в ряд), `.actions`, `.hours`, `.phone`, `.card` (фон `--surface`, радиус, тень), `.grid` (одна колонка; на ≥720 px у `.grid-2` две колонки, у `.grid-3` три), `.ico` (крупный размер), отступы секций. `overflow-wrap: anywhere` у `.card` и заголовков.

- [ ] **Step 6: Запустить** `node tests/run.mjs`. Ожидается `4 passed, 0 failed`.

- [ ] **Step 7: Commit**
```bash
git add index.html tests
git commit -m "feat: каркас страницы, стили и тестовый раннер"
```

---

### Task 2: Первый экран

**Files:**
- Modify: `index.html`, секция `#hero` (заменить `<!-- TASK 2 -->`)
- Create: `tests/checks/02-hero.mjs`

**Interfaces:**
- Consumes: `section`, `text`, `check` из `tests/lib.mjs`; классы `.btn`, `.btn-tg`, `.btn-viber`, `.actions`, `.hours`, `.phone` из задачи 1.
- Produces: заполненный `#hero`. Задача 4 повторит в `#ask` ту же разметку кнопок и строки часов.

- [ ] **Step 1: Написать падающий тест `tests/checks/02-hero.mjs`**

```js
import { section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const HOURS = 'Отвечаем ежедневно с 10:00 до 20:00. Написали вечером — ответим утром первыми.';

check('hero content', () => {
  const s = section('hero'), t = text(s);
  assert(/<h1>Подберём корм под вашего питомца и ваш бюджет<\/h1>/.test(s), 'h1');
  assert(t.includes('2–3'), 'subtitle mentions 2–3 варианта');
  assert(/<a class="btn btn-tg" href="https:\/\/t\.me\/zoomag_by" target="_blank" rel="noopener">Написать в Telegram<\/a>/.test(s), 'tg button');
  assert(/<a class="btn btn-viber" href="viber:\/\/chat\?number=%2B375298559903">Написать в Viber<\/a>/.test(s), 'viber button');
  assert(/<!-- ЧАСЫ ОТВЕТА -->\s*<p class="hours">/.test(s), 'hours marker');
  assert(t.includes(HOURS), 'hours text');
  assert(t.includes('+375 (29) 855-99-03'), 'phone as text');
  assert(!s.includes('TASK 2'), 'placeholder removed');
});
```

- [ ] **Step 2: Запустить** `node tests/run.mjs`. Ожидается `FAIL hero content: h1`.

- [ ] **Step 3: Заполнить `#hero`:** маленькая надпись «ZooMag · подбор корма и товаров для животных», H1, подзаголовок («Расскажите, кто у вас, — мы расспросим об особенностях и предложим 2–3 подходящих варианта из наличия»), `.actions` с двумя кнопками, `.phone`, комментарий и `.hours`. Всё должно помещаться на экране 360×640, поэтому подзаголовок не длиннее двух предложений.

- [ ] **Step 4: Запустить** `node tests/run.mjs`. Ожидается `0 failed`.

- [ ] **Step 5: Commit** `git add index.html tests && git commit -m "feat: первый экран"`

---

### Task 3: Блоки проблемы и решения

**Files:**
- Modify: `index.html`, секции `#problem`, `#how`, `#month` (заменить `<!-- TASK 3 -->`)
- Create: `tests/checks/03-problem-solution.mjs`

**Interfaces:**
- Consumes: `section`, `text`, `check`; классы `.grid`, `.grid-2`, `.grid-3`, `.card`, `.ico` из задачи 1.
- Produces: ссылка `<a href="#ask">Попросите посчитать для вашего питомца</a>` в `#month`. Задача 4 создаёт её цель `id="ask"` (уже есть в каркасе).

- [ ] **Step 1: Написать падающий тест `tests/checks/03-problem-solution.mjs`**

```js
import { section, text, check } from '../lib.mjs';
const assert = (c, m) => { if (!c) throw new Error(m); };
const cards = s => (s.match(/<article class="card"/g) || []).length;
const emojiOk = s => { const bare = s.replace(/<span class="ico" aria-hidden="true">[^<]*<\/span>/g, '');
  return !/\p{Extended_Pictographic}/u.test(text(bare)); };

check('problem: 4 cards 2x2', () => {
  const s = section('problem'), t = text(s);
  assert(/<h2>С чем к нам приходят<\/h2>/.test(s), 'h2');
  assert(s.includes('class="grid grid-2"') && cards(s) === 4, '4 cards in grid-2');
  for (const q of ['Кошку стерилизовали', 'склонна к полноте', 'наполнитель', 'влажный корм'])
    assert(t.includes(q), q);
  for (const w of ['назначени', 'вкус', 'качеств']) assert(t.includes(w), 'wet food: ' + w);
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
check('how: 3 steps', () => {
  const s = section('how'), t = text(s);
  assert(/<h2>Как мы подбираем<\/h2>/.test(s), 'h2');
  assert(s.includes('class="grid grid-3"') && cards(s) === 3, '3 cards in grid-3');
  for (const w of ['порода', 'возраст', 'аллерги', 'премиум', 'суперпремиум', 'холистик', 'влажн', '2–3'])
    assert(t.includes(w), w);
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
check('month: price of month, no numbers', () => {
  const s = section('month'), t = text(s);
  assert(/<h2>Смотрим не на цену пачки, а на цену месяца<\/h2>/.test(s), 'h2');
  assert(s.includes('class="grid grid-3"') && cards(s) === 3, '3 cards');
  assert(/<a href="#ask">Попросите посчитать для вашего питомца<\/a>/.test(s), 'link to #ask');
  assert(!/\d+\s*(г|кг|руб|BYN)(?!\p{L})/u.test(t), 'no grams or prices');
  assert(!/дешевле|выгоднее|экономи/i.test(t), 'no savings promise');
  assert(emojiOk(s), 'emoji wrapped in .ico');
});
```

- [ ] **Step 2: Запустить** `node tests/run.mjs`. Ожидается FAIL всех трёх новых проверок.

- [ ] **Step 3: Заполнить `#problem`:** 4 карточки, тексты из спеки (раздел «2. С чем к нам приходят»): 🐱, 🐶, 🧺, 🥫. В каждой вопрос покупателя (`<h3>`) и одна строка, что мы уточним. Для влажного корма: «Подберём по назначению, любимым вкусам и качеству».

- [ ] **Step 4: Заполнить `#how`:** 3 карточки-шага по спеке (раздел «3. Как мы подбираем»), номер шага крупно. Шаг 1 перечисляет вопросы: вид, порода, возраст, здоровье, чем кормили, вкусы, аллергии и исключения. Шаг 2: премиум, суперпремиум или холистик под бюджет, для сухого и влажного. Шаг 3: 2–3 варианта из наличия с объяснением; влажный по назначению, вкусам и качеству; наполнители и аксессуары.

- [ ] **Step 5: Заполнить `#month`:** 3 пункта ⚖️ 📋 🧮 по спеке (раздел «4») и ссылка на `#ask`.

- [ ] **Step 6: Запустить** `node tests/run.mjs`. Ожидается `0 failed`.

- [ ] **Step 7: Commit** `git add index.html tests && git commit -m "feat: блоки проблемы и решения"`

---

### Task 4: Блок призыва к действию и подвал

**Files:**
- Modify: `index.html`, секция `#ask` и `<footer>` (заменить `<!-- TASK 4 -->`)
- Create: `tests/checks/04-cta.mjs`

**Interfaces:**
- Consumes: разметку кнопок, `.phone`, `.hours` из задачи 2 (повторить один в один); цель ссылки `#ask` из задачи 3.

- [ ] **Step 1: Написать падающий тест `tests/checks/04-cta.mjs`**

```js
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
```

- [ ] **Step 2: Запустить** `node tests/run.mjs`. Ожидается FAIL трёх новых проверок.

- [ ] **Step 3: Заполнить `#ask`:** H2, `.actions` с теми же кнопками, `.phone`, комментарий и `.hours`, строка про ветеринара мелким текстом. Фон секции выделить (например, `--accent` с текстом `--accent-contrast` или `--surface`), контраст не ниже AA.

- [ ] **Step 4: Заполнить `<footer>`:** «ZooMag · zoomag.by · с 2004 года», ссылка `https://zoomag.by` с `target="_blank" rel="noopener"`.

- [ ] **Step 5: Запустить** `node tests/run.mjs`. Ожидается `0 failed`.

- [ ] **Step 6: Commit** `git add index.html tests && git commit -m "feat: призыв к действию и подвал"`

---

### Task 5: Финальная проверка с телефона

**Files:**
- Create: `docs/screenshots/360.png`, `390.png`, `1280.png`
- Modify: `index.html` только если проверка нашла дефект

**Interfaces:**
- Consumes: готовую страницу из задач 1–4.

- [ ] **Step 1: Запустить** `node tests/run.mjs`. Ожидается `0 failed`.

- [ ] **Step 2: Открыть страницу в Playwright MCP:** `browser_navigate` на `file:///C:/Work/StartUp/landing/index.html` (путь взять из `pwd` текущего рабочего дерева).

- [ ] **Step 3: Для каждой ширины 320×640, 360×640, 390×844, 1280×800** выполнить `browser_resize`, затем `browser_evaluate`:

```js
() => {
  const r = document.querySelector('#hero .btn-viber').getBoundingClientRect();
  return { overflow: document.documentElement.scrollWidth > innerWidth,
           heroButtonsVisible: r.bottom <= innerHeight };
}
```

Ожидается: `overflow: false` на всех ширинах; `heroButtonsVisible: true` на 360×640 и 390×844.

- [ ] **Step 4: Сетевые запросы:** `browser_network_requests` показывает только `file://`-ресурсы.

- [ ] **Step 5: Скриншоты** во всю длину страницы (`fullPage`) на 360, 390 и 1280 в `docs/screenshots/`. Посмотреть их глазами: на 1280 карточки `#problem` идут сеткой 2×2, `#how` и `#month` по 3 в ряд; на 360 всё в одну колонку, кнопки во всю ширину, ничего не обрезано.

- [ ] **Step 6: Если найден дефект:** исправить в `index.html`, повторить шаги 1–5.

- [ ] **Step 7: Commit** `git add docs/screenshots index.html && git commit -m "test: проверка страницы на телефоне и десктопе"`
