import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { results } from './lib.mjs';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'checks');
const files = readdirSync(dir).filter(f => f.endsWith('.mjs')).sort();
for (const f of files) await import(pathToFileURL(join(dir, f)).href);

let passed = 0, failed = 0;
for (const r of results) {
  if (r.ok) { passed++; console.log(`ok ${r.name}`); }
  else { failed++; console.log(`FAIL ${r.name}: ${r.message}`); }
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
