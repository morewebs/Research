#!/usr/bin/env node
// node compare.mjs <labelA> <labelB>    -> what changed from A to B (also written to results/A-vs-B.md)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results');
const [a, b] = process.argv.slice(2);
if (!a || !b) { console.error('usage: node compare.mjs <labelA> <labelB>'); process.exit(2); }
const load = (n) => new Map(JSON.parse(fs.readFileSync(path.join(dir, n + '.json'))).results.map((r) => [r.id, r]));
const A = load(a), B = load(b);
// smallest change worth mentioning, per kind of metric
const noise = (k, v) => (/Ms$/.test(k) ? Math.max(k.includes('Silence') ? 100 : 200, v * 0.2) : /Audible|Conceal/.test(k) ? 1 : /Freeze/.test(k) ? 3 : /Fps/.test(k) ? Math.max(2, v * 0.15) : /Width|Height/.test(k) ? v * 0.1 : 0.5);
const rows = [], flips = [];
let same = 0, total = 0;
for (const [id, ra] of A) {
  const rb = B.get(id);
  if (!rb) { rows.push(`| ${id} | (only in ${a}) | | |`); continue; }
  if (ra.pass !== rb.pass) flips.push(`- ${id}: ${ra.pass ? 'pass -> FAIL' : 'fail -> pass'}`);
  for (const c of ra.checks) {
    const d = rb.checks.find((x) => x.metric === c.metric);
    if (!d) continue;
    total++;
    if (c.pass === d.pass) same++;
  }
  for (const k of Object.keys(ra.metrics)) {
    const x = ra.metrics[k], y = rb.metrics[k];
    if (typeof x !== 'number' || typeof y !== 'number' || k === 'reps') continue;
    if (Math.abs(x - y) > noise(k, Math.max(Math.abs(x), Math.abs(y)))) rows.push(`| ${id} | ${k} | ${x} | ${y} |`);
  }
}
const count = (M) => [...M.values()].filter((r) => r.pass).length;
const text = `# ${a} vs ${b}\n\nScenarios passing: ${count(A)}/${A.size} -> ${count(B)}/${B.size}. Same verdict on ${same}/${total} checks (${total ? Math.round((1000 * same) / total) / 10 : 0}%).\n\n` +
  `## Scenario verdicts that changed\n\n${flips.join('\n') || 'none'}\n\n## Metrics that moved more than the noise allowance\n\n| scenario | metric | ${a} | ${b} |\n|---|---|---|---|\n${rows.join('\n') || '| none | | | |'}\n`;
fs.writeFileSync(path.join(dir, `${a}-vs-${b}.md`), text);
console.log(text);
