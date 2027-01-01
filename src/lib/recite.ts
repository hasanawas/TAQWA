// What a voice says at each moment of a page, and where on the drawn page it stands.
//
// Two kinds of packed files belong to this, with one line for each page of the mushaf. A number is one sign from "#" to "r"
// (0 to 79), or two when it is larger: "s" to "~" stands for 80 to 960 and more is added by the second sign.
//
// src/data/voices/<voice>.page: when each letter is said, in units of 20 milliseconds. A word is the pause before it, then for each
// letter how long it is heard, then a space. "!" and a number before a word: the reciter goes back this many words to
// repeat them. A quotation mark ends an ayah, after the pause that is left. The basmalah before a surah belongs to the pause.
//
// src/data/mushaf/words.page: where each letter stands, in steps of 5 tenths of the sheet's unit. A word is its line, its right
// edge and how wide each letter is, from right to left, then a space. A quotation mark stands between two ayahs.
import type { Ayah } from './quran.ts';

export const UNIT = 0.02;
export const STEP = 5;
const LOW = 35;
const BASE = 80;
export function packed(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n >= 13 * BASE) throw new Error(`cannot pack ${n}`);
  return (n >= BASE ? String.fromCharCode(LOW + BASE - 1 + Math.floor(n / BASE)) : '') + String.fromCharCode(LOW + (n % BASE));
}
function reader(line: string) {
  let at = 0;
  return {
    more: () => at < line.length,
    sign: (s: string) => (line[at] === s ? ((at += 1), true) : false),
    number: () => {
      const code = line.charCodeAt(at++) - LOW;
      return code < BASE ? code : (code - BASE + 1) * BASE + line.charCodeAt(at++) - LOW;
    },
  };
}

/** One word as it is heard: which one of the ayah, when it begins, and when each of its letters is over. All in units. */
export type Said = { w: number; from: number; ends: number[] };
export type Heard = { from: number; to: number; said: Said[] };
/** All ayahs of a page, one after the other. */
export function readTimes(line: string): Heard[] {
  const r = reader(line);
  const out: Heard[] = [];
  let now = 0;
  while (r.more()) {
    const ayah: Heard = { from: now, to: now, said: [] };
    let w = 0;
    for (;;) {
      if (r.sign('!')) w -= r.number();
      now += r.number();
      if (r.sign('"')) break;
      const from = now;
      const ends: number[] = [];
      while (!r.sign(' ')) ends.push((now += r.number()));
      ayah.said.push({ w: (w += 1), from, ends });
    }
    ayah.to = now;
    out.push(ayah);
  }
  return out;
}

/** Where a word stands on the drawn page: its line, its right edge, and how wide it is up to the end of each letter. */
export type Spot = { line: number; right: number; reach: number[] };
export function readSpots(line: string): Spot[][] {
  const r = reader(line);
  const out: Spot[][] = [[]];
  while (r.more()) {
    if (r.sign('"')) out.push([]);
    const spot: Spot = { line: r.number(), right: r.number() * STEP, reach: [] };
    let wide = 0;
    while (!r.sign(' ')) spot.reach.push((wide += r.number() * STEP));
    out[out.length - 1].push(spot);
  }
  return out;
}

/** The ayahs of a page, in order. */
export const ayahsIn = (parts: { s: number; from: number; to: number }[]): Ayah[] =>
  parts.flatMap(({ s, from, to }) => Array.from({ length: to - from + 1 }, (_, i) => ({ s, a: from + i })));

/** The place in the page of the ayah that is heard at this second. */
export function heardAt(ayahs: Heard[], seconds: number): number {
  // A player reports a start a little early or late.
  const i = ayahs.findIndex(({ to }) => seconds / UNIT < to - 1.5);
  return i < 0 ? ayahs.length - 1 : i;
}
export const beginOf = (ayahs: Heard[], i: number) => ayahs[i].from * UNIT;
/** Where an ayah begins again. The basmalah before a surah is not said a second time. */
export function againOf(ayahs: Heard[], i: number) {
  const { from, said } = ayahs[i];
  return Math.max(from, (said[0]?.from ?? from) - 20) * UNIT;
}

/** The word and the letter that are heard, and how long this stays so. */
export type Beat = {
  /** The word of the ayah, counted from 1, and its letter, counted from 0. */
  w: number;
  letter: number;
  /** In seconds of the recording, until the letter or the pause is over. */
  left: number;
  /** The word is over, and the reciter takes a breath. */
  still: boolean;
};
/** Null in the silence before the first word. In a pause the last word stays. */
export function beatAt({ said }: Heard, seconds: number): Beat | null {
  const now = seconds / UNIT;
  let low = 0;
  let high = said.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (said[mid].from <= now) low = mid + 1;
    else high = mid;
  }
  const { w, ends } = said[low - 1] ?? { w: 0, ends: [] };
  if (!w) return null;
  const letter = ends.findIndex((end) => now < end);
  if (letter < 0) return { w, letter: ends.length - 1, left: Math.max(0, (said[low]?.from ?? Infinity) - now) * UNIT, still: true };
  return { w, letter, left: (ends[letter] - now) * UNIT, still: false };
}

/** The drawn pages write one word where the text has two, in 15:7. Gives the words of the text for a drawn one. */
export const inText = ({ s, a }: Ayah, w: number): number[] => (s === 15 && a === 7 ? (w === 1 ? [1, 2] : [w + 1]) : [w]);

/** When some words of an ayah are said for the first time, from the first to the last of them, in seconds. */
export function bitOf({ from, to, said }: Heard, at: Ayah, [first, last]: [number, number]): { from: number; to: number } {
  const has = (w: number, n: number) => inText(at, w).includes(n);
  const start = said.findIndex(({ w }) => has(w, first));
  const end = said.findIndex(({ w }, i) => i >= start && has(w, last));
  if (start < 0 || end < 0) return { from: from * UNIT, to: to * UNIT };
  const over = said[end].ends[said[end].ends.length - 1] ?? said[end].from;
  // A little of the silence on both sides, so that no sound is cut off.
  const before = start ? said[start - 1].ends[said[start - 1].ends.length - 1] ?? from : from;
  const after = said[end + 1]?.from ?? to;
  return { from: Math.max(before, said[start].from - 10) * UNIT, to: Math.min(after, over + 15) * UNIT };
}

/** The words of a text with their numbers. The signs for stopping and the rosette stand alone and are no words: they get 0. */
export function wordsOf(text: string): { word: string; n: number }[] {
  let n = 0;
  return text.split(' ').map((word) => ({ word, n: /[\u0621-\u064a\u0671]/.test(word) ? (n += 1) : 0 }));
}

export type Next = { go: 'on' } | { go: 'back'; to: number } | { go: 'page' } | { go: 'stop' };
/**
 * What happens at the end of an ayah: hear it again, go on to the next, turn the page or stop.
 * `heard` is how often it was heard in a row, this time included.
 */
export function afterAyah({ ayahs, i, heard, times, last, goOn }: { ayahs: Heard[]; i: number; heard: number; times: number; last: boolean; goOn: boolean }): Next {
  if (heard < times) return { go: 'back', to: againOf(ayahs, i) };
  if (i < ayahs.length - 1) return { go: 'on' };
  return last || !goOn ? { go: 'stop' } : { go: 'page' };
}
