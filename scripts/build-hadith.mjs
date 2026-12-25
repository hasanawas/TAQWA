// Builds src/data/hadith.json: the Arabic is cut out of the source collections, the
// English is our own wording from scripts/hadith.json. Stops when a text is not found.
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = new URL('../.data-src/hadith/', import.meta.url);
const COLLECTIONS = { b: 'bukhari', m: 'muslim', t: 'tirmidhi', d: 'abudawud', i: 'ibnmajah' };
const read = (name) => new Map(JSON.parse(readFileSync(new URL(`${name}.json`, SRC))).hadiths.map((h) => [h.hadithnumber, h]));

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200c-\u200f]/;
const QUOTES = /["“”«»]/;
/** The letters alone, with the place each one has in the full text. */
function bare(text) {
  const letters = [];
  const at = [];
  let space = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (MARKS.test(ch) || QUOTES.test(ch) || /[،.؛:]/.test(ch)) continue;
    const isSpace = /[\s-]/.test(ch);
    if (isSpace && space) continue;
    letters.push(isSpace ? ' ' : ch);
    at.push(i);
    space = isSpace;
  }
  return { s: letters.join(''), at };
}
const plain = (s) => bare(s).s.trim();

function cut(text, from, to, last) {
  const { s, at } = bare(text);
  const a = s.indexOf(plain(from));
  if (a < 0) return null;
  const b = last ? s.lastIndexOf(plain(to)) : s.indexOf(plain(to), a);
  if (b < 0) return null;
  let end = at[b + plain(to).length - 1] + 1;
  while (end < text.length && MARKS.test(text[end])) end++;
  // A cut that begins inside a quotation and goes on past it needs its opening mark back.
  const inside = (text.slice(0, at[a]).match(/"/g) ?? []).length % 2 === 1;
  const piece = text.slice(at[a], end);
  return inside && piece.includes('"') ? `"${piece}` : piece;
}
function tidy(s) {
  let open = false;
  if ((s.match(/"/g) ?? []).length % 2) s += '"';
  return s
    .replace(/[\u200c-\u200f]/g, '')
    .replace(/ \u0640 /g, ' - ')
    .replace(/"/g, () => ((open = !open) ? '«' : '»'))
    .replace(/صلى الله عليه وسلم/g, 'ﷺ')
    .replace(/\s+/g, ' ')
    .replace(/ ?« ?/g, ' «')
    .replace(/ ?» ?/g, '» ')
    .replace(/» \./g, '».')
    .replace(/ ([،.؛:])/g, '$1')
    .replace(/[ .]+»/g, '»')
    .replace(/^[\s.،:]+|[\s.،:]+$/g, '')
    .trim();
}

const list = JSON.parse(readFileSync(new URL('hadith.json', import.meta.url)));
const books = Object.fromEntries(Object.entries(COLLECTIONS).map(([k, name]) => [k, read(`ara-${name}`)]));
const graded = Object.fromEntries(['t', 'd', 'i'].map((k) => [k, read(`eng-${COLLECTIONS[k]}`)]));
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
  const weak = (graded[c]?.get(n)?.grades ?? []).filter((g) => /daif|mawdu|munkar/i.test(g.grade));
  if (weak.length) problems.push(`${e.id}: called weak by ${weak.map((g) => g.name).join(', ')}`);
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
