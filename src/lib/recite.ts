// Which ayah a recitation is at. Each page of the mushaf is one recording, and `ends` holds the
// moment at which each of its ayahs ends, in hundredths of a second.
import type { Ayah } from './quran.ts';

export type Times = number[][];

/** The ayahs of a page, in order. */
export const ayahsIn = (parts: { s: number; from: number; to: number }[]): Ayah[] =>
  parts.flatMap(({ s, from, to }) => Array.from({ length: to - from + 1 }, (_, i) => ({ s, a: from + i })));

/** The place in the page of the ayah that is heard at this second. */
export function heardAt(ends: number[], seconds: number): number {
  // A player reports a start a little early or late.
  const i = ends.findIndex((end) => seconds * 100 < end - 3);
  return i < 0 ? ends.length - 1 : i;
}
export const beginOf = (ends: number[], i: number) => (i > 0 ? ends[i - 1] / 100 : 0);

export type Next = { go: 'on' } | { go: 'back'; to: number } | { go: 'page' } | { go: 'stop' };
/**
 * What happens at the end of an ayah: hear it again, go on to the next, turn the page or stop.
 * `heard` is how often it was heard in a row, this time included.
 */
export function afterAyah({ ends, i, heard, times, last, goOn }: { ends: number[]; i: number; heard: number; times: number; last: boolean; goOn: boolean }): Next {
  if (heard < times) return { go: 'back', to: beginOf(ends, i) };
  if (i < ends.length - 1) return { go: 'on' };
  return last || !goOn ? { go: 'stop' } : { go: 'page' };
}
