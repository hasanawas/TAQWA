// The duas: which of them make up a set, how long a set takes, and finding one by its words.
// The texts are in src/data and are handed in, so this file can be tested by itself.
import { fold } from './cities.ts';
import type { Prayer } from './prayer.ts';
import { ayahEnd, isArabic, skeleton } from './quran.ts';
import { addDays, dayKey, HOUR, MIN, type Day } from './time.ts';

export type Passage = [surah: number, from: number, to: number];
export type Dua = {
  id: string;
  /** How many times it is said. */
  n: number;
  /** Which ayahs the Arabic is, when it is from the Quran. */
  q?: Passage[];
  /** Words cut out of an ayah, in the spelling of the Quran. */
  uthmani?: boolean;
  ar?: string;
  tr?: string;
  en?: string;
  /** What to do before saying it. */
  before?: string;
  /** What is known about it, or what to do after it. */
  after?: string;
  ref?: string;
  /** Only for the duas the user wrote. */
  title?: string;
};
export type Topic = { id: number; cat: string; title: string; items: Dua[] };
export type Adhkar = Dua & { when: 'morning' | 'evening' | 'both'; short?: boolean };

export const SETS = ['morning', 'evening', 'prayer', 'sleep'] as const;
export type SetId = (typeof SETS)[number];
/** The topics of the library that are also said step by step. */
export const SET_TOPIC: Partial<Record<SetId, number>> = { prayer: 25, sleep: 29 };
const SHORT: Record<string, string[]> = {
  prayer: ['65', '66', '70', '71', '72', '73', '77'],
  sleep: ['129', '130', '135', '136', '137', '138', '142'],
};
// Ten times "La ilaha illallah…" is for after Fajr and Maghrib, the dua for knowledge for after Fajr.
const ONLY_AFTER: Record<string, Prayer[]> = { 78: ['fajr', 'maghrib'], 79: ['fajr'] };
const THREE_SURAHS = ['74', '75', '76'];

export type SetInput = { adhkar: Adhkar[]; topics: Topic[]; mine: (Dua & { sets?: SetId[] })[] };
/** Everything that belongs to a set, before anything is hidden. */
export function wholeSet(set: SetId, { adhkar, topics, mine }: SetInput, full: boolean, prayer: Prayer | null = null): Dua[] {
  const own = mine.filter((d) => d.sets?.includes(set));
  if (set === 'morning' || set === 'evening') return [...adhkar.filter((d) => (d.when === 'both' || d.when === set) && (full || d.short)), ...own];
  const items = topics.find((x) => x.id === SET_TOPIC[set])?.items ?? [];
  const thrice = prayer === 'fajr' || prayer === 'maghrib';
  return [
    ...items
      .filter((d) => (full || SHORT[set].includes(d.id)) && (!prayer || !ONLY_AFTER[d.id] || ONLY_AFTER[d.id].includes(prayer)))
      .map((d) => (thrice && THREE_SURAHS.includes(d.id) ? { ...d, n: 3 } : d)),
    ...own,
  ];
}
/** The set as the user wants it: without the hidden duas, and with their own numbers. */
export const stepsOf = (set: SetId, all: Dua[], hidden: string[], times: Record<string, number>): Dua[] =>
  all.filter((d) => !hidden.includes(`${set}/${d.id}`)).map((d) => (times[`${set}/${d.id}`] ? { ...d, n: times[`${set}/${d.id}`] } : d));

/** Minutes at an unhurried pace: about eight Arabic letters a second, and a moment to go on to the next. */
export function minutesFor(steps: Dua[]): number {
  const seconds = steps.reduce((sum, d) => sum + 2 + d.n * (d.ar ? (d.ar.match(/[\u0621-\u063a\u0641-\u064a\u0671]/g)?.length ?? 0) / 8 : (d.en ?? '').length / 14), 0);
  return Math.max(1, Math.round(seconds / 60));
}

type Moment = { ms: number; key: string; day: Day; today: Record<'fajr' | 'dhuhr' | 'asr' | 'isha', number>; current: { now: Prayer | null } };
/**
 * The morning, the evening or the prayer that counting belongs to now. After
 * midnight it is still the same night, until Fajr.
 */
export function roundOf(set: SetId, now: Moment): { key: string; prayer: Prayer | null } {
  const date = set !== 'morning' && now.ms < now.today.fajr ? dayKey(addDays(now.day, -1)) : now.key;
  if (set !== 'prayer') return { key: date, prayer: null };
  const prayer = now.current.now ?? 'fajr';
  return { key: `${date} ${prayer}`, prayer };
}
/** Stands for the last page of a set, after its last dua. */
export const END = 'end';

/** The set that fits this hour. */
export function setFor({ ms, today }: Moment): SetId {
  if (ms < today.fajr || ms >= today.isha + HOUR) return 'sleep';
  if (ms >= today.fajr + 20 * MIN && ms < today.dhuhr - HOUR) return 'morning';
  if (ms >= today.asr + 20 * MIN && ms < today.isha) return 'evening';
  return 'prayer';
}

/** The passages of a dua from the Quran, each with its ayah numbers. */
export const passagesOf = (d: Dua): { s: number; from: number; text: string }[] =>
  (d.q ?? []).map(([s, from], i) => ({
    s, from,
    text: (d.ar ?? '').split('\n')[i].split(' ۝ ').map((v, j) => `${v}\u00A0${ayahEnd(from + j)}`).join(' '),
  }));
export const arabicOf = (d: Dua) => (d.q ? passagesOf(d).map((p) => p.text).join('\n') : (d.ar ?? ''));

/** Arabic in Latin letters is written in many ways. This keeps what they share, so "auzu" finds "a'udhu". */
export const sounds = (s: string) =>
  fold(s).replace(/ /g, '').replace(/dh/g, 'z').replace(/kh|q/g, 'k').replace(/gh/g, 'g').replace(/ee|ii/g, 'i').replace(/oo|ou|uu/g, 'u').replace(/e/g, 'i').replace(/o/g, 'u').replace(/(.)\1+/g, '$1');

export type Found = { topic?: Topic; d?: Dua };
/** Topics whose title has the words, then the duas that have them in the meaning, the Arabic or its sound. */
export function findDuas(query: string, topics: Topic[], others: Dua[] = [], say: (text: string) => string = (text) => text): Found[] {
  const arabic = isArabic(query);
  const words = fold(query).split(' ').filter(Boolean);
  const letters = skeleton(query);
  const sound = sounds(query);
  if (arabic ? letters.length < 2 : !words.length) return [];
  const all = (text: string) => words.every((w) => fold(text).includes(w));
  const has = (d: Dua) =>
    arabic ? skeleton(`${d.ar ?? ''} ${d.title ?? ''} ${say(d.before ?? '')}`).includes(letters) : all(`${d.title ?? ''} ${d.en ?? ''} ${d.before ?? ''} ${d.ref ?? ''}`) || (sound.length > 3 && sounds(d.tr ?? '').includes(sound));
  const titles = topics.filter((x) => (arabic ? skeleton(say(x.title)).includes(letters) : all(x.title)));
  return [
    ...titles.map((topic) => ({ topic })),
    ...others.filter(has).map((d) => ({ d })),
    ...topics.filter((x) => !titles.includes(x)).flatMap((topic) => topic.items.filter(has).slice(0, 2).map((d) => ({ topic, d }))),
  ];
}
