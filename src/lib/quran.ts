// Finding your way in the Quran: pages, juz, references and search. The text itself is in src/data/quran.

export type Ayah = { s: number; a: number };
export type Part = { s: number; from: number; to: number };
export const PAGES = 604;

type Start = number[]; // [surah, ayah]
const before = (x: Start, s: number, a: number) => x[0] < s || (x[0] === s && x[1] <= a);
/** The last entry that begins at or before an ayah, counted from 1. */
function holder(starts: Start[], { s, a }: Ayah): number {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (before(starts[mid], s, a)) low = mid;
    else high = mid - 1;
  }
  return low + 1;
}
export const pageOf = holder;
export const juzOf = holder;

/** The ayahs on a page, one part for each surah. `counts` holds the number of ayahs in every surah. */
export function partsOf(starts: Start[], counts: number[], page: number): Part[] {
  const [s, a] = starts[page - 1];
  const next = starts[page] ?? [115, 1];
  const out: Part[] = [];
  for (let i = s; i <= next[0] && i <= 114; i++) {
    const from = i === s ? a : 1;
    const to = i === next[0] ? next[1] - 1 : counts[i - 1];
    if (to >= from) out.push({ s: i, from, to });
  }
  return out;
}

/** Understands "2:255", "2 255" and "2.255". */
export function readRef(text: string, counts: number[]): Ayah | null {
  const m = /^\s*(\d{1,3})\s*[:.,\s]\s*(\d{1,3})\s*$/.exec(text);
  if (!m) return null;
  const s = +m[1];
  const a = +m[2];
  return s >= 1 && s <= 114 && a >= 1 && a <= counts[s - 1] ? { s, a } : null;
}

export const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x0660 + +d));
/** The rosette that closes an ayah, with its number inside. */
export const ayahEnd = (n: number) => `\u06dd${arabicDigits(n)}`;

/** Written before every surah except the ninth. In the first one it is ayah 1. */
export const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';

/** Leaves only what stays the same however a word is spelled, so "العالمين" also finds "ٱلْعَـٰلَمِينَ". */
export const skeleton = (s: string) =>
  s
    .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/[\u0621\u0622\u0623\u0625\u0627\u0671]/g, '')
    .replace(/\u0624/g, '\u0648')
    .replace(/[\u0649\u0626]/g, '\u064a')
    .replace(/\u0629/g, '\u0647')
    .replace(/\s+/g, ' ')
    .trim();
/** Arabic without its vowel marks, for small letters and names in a list. */
export const bare = (s: string) => s.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '').replace(/\u0671/g, '\u0627');
export const isArabic = (s: string) => /[\u0600-\u06ff]/.test(s);

/** Where the bookmark goes when its page is finished: the next page, and from the last page back to the beginning. Null when it stays. */
export function markAfter(mark: Ayah | null, finished: number, starts: Start[]): Ayah | null {
  if (!mark || pageOf(starts, mark) !== finished) return null;
  const [s, a] = starts[finished % PAGES];
  return { s, a };
}

export type Plan = { pages: number; from: number; start: string };
/** Pages read since the plan began, and the page to read next. Null when all are read. */
export function planState(plan: Plan, read: Record<string, number[]>): { done: Set<number>; next: number | null } {
  const done = new Set<number>();
  for (const [date, pages] of Object.entries(read)) if (date >= plan.start) for (const p of pages) done.add(p);
  for (let i = 0; i < PAGES; i++) {
    const p = ((plan.from - 1 + i) % PAGES) + 1;
    if (!done.has(p)) return { done, next: p };
  }
  return { done, next: null };
}
