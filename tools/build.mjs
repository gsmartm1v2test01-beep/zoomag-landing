// Встраивает data/norms.json (с русскими написаниями брендов из data/brand-aliases.json)
// и src/calculator.js в index.html между маркерами. Идемпотентно.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');

// JSON одной строкой; «<» экранируется, чтобы «</script>» в данных не ломал страницу.
export function serializeNorms(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

// Данные страницы: нормы и русские написания брендов для поиска корма.
export function pageData() {
  return { ...JSON.parse(read('data/norms.json')), brandAliases: JSON.parse(read('data/brand-aliases.json')) };
}

function build() {
  const htmlPath = join(root, 'index.html');
  const raw = readFileSync(htmlPath, 'utf8');
  const crlf = raw.includes('\r\n');
  let html = raw.replace(/\r\n/g, '\n');

  function inject(start, end, body) {
    const i = html.indexOf(start), j = html.indexOf(end);
    if (i < 0 || j < i) throw new Error(`markers ${start}/${end} not found`);
    html = html.slice(0, i + start.length) + '\n' + body + '\n' + html.slice(j);
  }

  inject('<!-- NORMS:START -->', '<!-- NORMS:END -->',
    `<script type="application/json" id="norms-data">${serializeNorms(pageData())}</script>`);
  inject('<!-- CALC:START -->', '<!-- CALC:END -->',
    `<script>\n${read('src/calculator.js').trim()}\n</script>`);

  writeFileSync(htmlPath, crlf ? html.replace(/\n/g, '\r\n') : html);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) build();
