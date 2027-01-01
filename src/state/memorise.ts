import { fresh, graded, isDue, knownBefore, type Grade } from '../lib/memorise.ts';
import type { Ayah } from '../lib/quran.ts';
import { todayKey } from './clock';
import { surahs } from './quran';
import { get, patch, type State } from './store';

type Memory = State['memorise'];
export const keyOf = ({ s, a }: Ayah) => `${s}:${a}`;
const ayahOf = (key: string): Ayah => { const [s, a] = key.split(':').map(Number); return { s, a }; };
const today = () => todayKey(get().place);

/** What is to be said from memory today, in the order of the Quran. */
export const dueAyahs = (m: Memory, date: string): Ayah[] =>
  Object.keys(m.ayahs).filter((key) => isDue(m.ayahs[key], date)).map(ayahOf).sort((x, y) => x.s - y.s || x.a - y.a);
/** How many ayahs of a surah are known. */
export const knownIn = (m: Memory, s: number) => Array.from({ length: surahs[s - 1].count }, (_, i) => m.ayahs[`${s}:${i + 1}`]).filter(Boolean).length;
/** The first ayah of a surah that is not known yet. */
export function nextIn(m: Memory, s: number): Ayah | null {
  for (let a = 1; a <= surahs[s - 1].count; a++) if (!m.ayahs[`${s}:${a}`]) return { s, a };
  return null;
}
/** What to learn next: the ayah that was begun, or the next one of the surahs being learned. */
export function nextToLearn(m: Memory): Ayah | null {
  if (m.lesson && !m.ayahs[keyOf(m.lesson)]) return { s: m.lesson.s, a: m.lesson.a };
  for (const s of m.surahs) { const next = nextIn(m, s); if (next) return next; }
  return null;
}
export const learnedOn = (m: Memory, date: string) => (m.learned.date === date ? m.learned.n : 0);

const withSurah = (list: number[], s: number) => [s, ...list.filter((x) => x !== s)];
export const beginSurah = (s: number) => patch('memorise', { surahs: withSurah(get().memorise.surahs, s) });
export const keepLesson = (x: Ayah, stage: number) => patch('memorise', { lesson: { ...x, stage } });

/** An ayah was said from memory for the first time. */
export function learned(x: Ayah) {
  const m = get().memorise;
  const date = today();
  const had = m.ayahs[keyOf(x)];
  patch('memorise', {
    ayahs: { ...m.ayahs, [keyOf(x)]: had ?? fresh(date) },
    surahs: withSurah(m.surahs, x.s),
    lesson: null,
    learned: { date, n: learnedOn(m, date) + (had ? 0 : 1) },
  });
}
export function review(x: Ayah, grade: Grade) {
  const { ayahs } = get().memorise;
  const card = ayahs[keyOf(x)];
  if (card) patch('memorise', { ayahs: { ...ayahs, [keyOf(x)]: graded(card, grade, today()) } });
}
/** Someone knew a surah before. What they learned in the app keeps its dates. */
export function knowSurah(s: number) {
  const m = get().memorise;
  const missing = Array.from({ length: surahs[s - 1].count }, (_, i) => `${s}:${i + 1}`).filter((key) => !m.ayahs[key]);
  patch('memorise', { ayahs: { ...m.ayahs, ...knownBefore(missing, today()) }, surahs: withSurah(m.surahs, s) });
}
export function leaveSurah(s: number) {
  const m = get().memorise;
  patch('memorise', {
    ayahs: Object.fromEntries(Object.entries(m.ayahs).filter(([key]) => ayahOf(key).s !== s)),
    surahs: m.surahs.filter((x) => x !== s),
    lesson: m.lesson?.s === s ? null : m.lesson,
  });
}
