// Builds src/data/hadith.json: the Arabic is cut out of the source collections, the
// English is our own wording from scripts/hadith.json. Stops when a text is not found.
import { readFileSync, writeFileSync } from 'node:fs';
import { bare, COLLECTIONS, cut, read, tidy, weakness } from './hadith-text.mjs';

const list = JSON.parse(readFileSync(new URL('hadith.json', import.meta.url)));
const books = Object.fromEntries(Object.entries(COLLECTIONS).map(([k, name]) => [k, read(`ara-${name}`)]));
const problems = [];
const out = list.map((e) => {
  const c = e.id[0];
  const n = parseInt(e.id.slice(1), 10);
  const source = books[c].get(e.at ?? n);
  if (!source?.text) problems.push(`${e.id}: no source text`);
  const text = source?.text ?? '';
  let ar;
  if (e.from) ar = cut(text, e.from, e.to, e.last);
  else ar = [...text.matchAll(/"([^"]+)"/g)][e.q ?? 0]?.[1];
  if (!ar) problems.push(`${e.id}: "${e.from ?? 'quote'}" … "${e.to ?? ''}" not found in: ${bare(text).s.slice(-240)}`);
  const weak = weakness(c, n);
  if (weak.length) problems.push(`${e.id}: called weak by ${weak.join(', ')}`);
  return { id: e.id, c, n, title: e.title, ...(e.ctx && { ctx: e.ctx }), ar: tidy(ar ?? ''), en: e.en };
});
// Sahih Muslim is stored in running order, so the known numbers must rise with it.
const muslim = list.filter((e) => e.id[0] === 'm').map((e) => [e.at, parseInt(e.id.slice(1), 10), e.id]).sort((a, b) => a[0] - b[0]);
muslim.forEach((m, i) => i && m[1] < muslim[i - 1][1] && problems.push(`${m[2]}: number out of order after ${muslim[i - 1][2]}`));
if (new Set(out.map((h) => h.id)).size !== out.length) problems.push('two entries share an id');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
writeFileSync(new URL('../src/data/hadith.json', import.meta.url), `[\n${out.map((h) => JSON.stringify(h)).join(',\n')}\n]\n`);
console.log(`${out.length} hadith written`);
