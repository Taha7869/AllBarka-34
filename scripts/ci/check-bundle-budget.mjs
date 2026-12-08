// CI guardrail: fail the build when the first-paint download grows past scripts/ci/bundle-budget.json.
// Measures dist/ after `npm run build`: the entry JS and CSS from index.html plus every modulepreload,
// gzip-compressed (production is served gzip by Railway's edge). Usage: node scripts/ci/check-bundle-budget.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const budget = JSON.parse(fs.readFileSync('scripts/ci/bundle-budget.json', 'utf8'));
const html = fs.readFileSync('dist/index.html', 'utf8');
const gzipKb = file => zlib.gzipSync(fs.readFileSync(path.join('dist', file))).length / 1024;
const entryJs = [...html.matchAll(/<script[^>]+type="module"[^>]+src="\/([^"]+\.js)"/g)].map(m => m[1]);
const entryCss = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="\/(assets\/[^"]+\.css)"/g)].map(m => m[1]);
const preloads = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="\/([^"]+\.js)"/g)].map(m => m[1]);

const problems = [];
if (entryJs.length !== 1) problems.push(`expected one module entry script in dist/index.html, found ${entryJs.length}`);
const entryJsKb = entryJs.reduce((sum, file) => sum + gzipKb(file), 0);
const entryCssKb = entryCss.reduce((sum, file) => sum + gzipKb(file), 0);
const firstPaintJsKb = entryJsKb + preloads.reduce((sum, file) => sum + gzipKb(file), 0);
const row = (label, value, limit) => {
  const ok = value <= limit;
  if (!ok) problems.push(`${label} is ${value.toFixed(1)} KB gzip, budget ${limit} KB`);
  return `${ok ? 'ok  ' : 'OVER'} ${label.padEnd(26)} ${value.toFixed(1).padStart(7)} KB  (budget ${limit})`;
};
console.log(row('entry JS', entryJsKb, budget.entryJsKb));
console.log(row('entry CSS', entryCssKb, budget.entryCssKb));
console.log(row('JS before first paint', firstPaintJsKb, budget.firstPaintJsKb));
console.log(`     preloaded: ${preloads.map(file => path.basename(file)).join(', ') || 'none'}`);
for (const name of budget.forbiddenPreloads) {
  const hit = preloads.find(file => path.basename(file).startsWith(name));
  if (hit) problems.push(`${path.basename(hit)} is preloaded on first paint; it must stay a lazy chunk`);
}
if (problems.length) {
  console.error('\nBundle budget failed:\n- ' + problems.join('\n- '));
  console.error('Fix the regression, or raise scripts/ci/bundle-budget.json on purpose with a reason in the commit.');
  process.exit(1);
}
console.log('Bundle budget passed.');
