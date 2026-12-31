// The source collections of hadith, and how a text is cut out of them. For build-hadith.mjs and build-data.mjs.
import { readFileSync } from 'node:fs';

const SRC = new URL('../.data-src/hadith/', import.meta.url);
export const COLLECTIONS = { b: 'bukhari', m: 'muslim', t: 'tirmidhi', d: 'abudawud', i: 'ibnmajah' };
export const read = (name) => new Map(JSON.parse(readFileSync(new URL(`${name}.json`, SRC))).hadiths.map((h) => [h.hadithnumber, h]));

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200c-\u200f]/;
const QUOTES = /["“”«»]/;
/** The letters alone, with the place each one has in the full text. */
export function bare(text) {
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

export function cut(text, from, to, last) {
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
export function tidy(s) {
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


const graded = new Map();
/** The people of knowledge who called this hadith weak. Sahih al-Bukhari and Sahih Muslim have no grades. */
export function weakness(c, n) {
  if (!'tdi'.includes(c)) return [];
  if (!graded.has(c)) graded.set(c, read(`eng-${COLLECTIONS[c]}`));
  return (graded.get(c).get(n)?.grades ?? []).filter((g) => /daif|mawdu|munkar/i.test(g.grade)).map((g) => g.name);
}
