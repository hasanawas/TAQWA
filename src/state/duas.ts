import { useMemo } from 'react';
import type { IconName } from '../components/Icon';
import ADHKAR_DATA from '../data/adhkar.json';
import LIBRARY from '../data/duas.json';
import { rtl, source, t } from '../i18n';
import { arabicOf, roundOf, SET_TOPIC, stepsOf, wholeSet, type Adhkar, type Dua, type Passage, type SetId, type SetInput, type Topic } from '../lib/duas.ts';
import type { Prayer } from '../lib/prayer.ts';
import { bare } from '../lib/quran.ts';
import { knock, tick } from '../native/haptics';
import { todayKey, useNow } from './clock';
import { surahName, surahs } from './quran';
import { flip, get, patch, set, useApp, type MyDua, type State } from './store';

type Raw = Omit<Dua, 'id' | 'n' | 'q'> & { id: number; n?: number; q?: number[][] };
const dua = (x: Raw, id: string): Dua => ({ ...x, id, n: x.n ?? 1, q: x.q as Passage[] | undefined });
export const ADHKAR: Adhkar[] = (ADHKAR_DATA as (Raw & { when: string; short?: boolean })[]).map((x) => ({ ...dua(x, `m${x.id}`), when: x.when as Adhkar['when'], short: x.short }));
export const TOPICS: Topic[] = (LIBRARY.chapters as { id: number; cat: string; title: string; items: Raw[] }[]).map((c) => ({ ...c, items: c.items.map((x) => dua(x, String(x.id))) }));

const ICONS: Record<string, IconName> = {
  day: 'bed', quran: 'book-open-text', ask: 'hands', prayer: 'mosque', home: 'house-line', food: 'fork-knife', heart: 'heart', forgive: 'repeat', people: 'users-three', travel: 'airplane-tilt', nature: 'cloud-rain', ill: 'first-aid', hajj: 'star-and-crescent',
};
export const CATEGORIES = LIBRARY.categories.map(([id, title]) => ({ id, title, icon: ICONS[id], topics: TOPICS.filter((x) => x.cat === id) }));

/** How the four sets are called and drawn. */
export const SET_NAMES: Record<SetId, { title: string; short: string; end: string }> = {
  morning: { title: 'Morning adhkar', short: 'Morning', end: 'May Allah keep you safe until the evening.' },
  evening: { title: 'Evening adhkar', short: 'Evening', end: 'May Allah keep you safe until the morning.' },
  prayer: { title: 'After the prayer', short: 'After prayer', end: 'May Allah accept your prayer.' },
  sleep: { title: 'Before you sleep', short: 'Before sleep', end: 'May Allah give you a peaceful night.' },
};

export const asDua = (m: MyDua): Dua & { sets?: SetId[] } => ({ id: m.id, title: m.title, ar: m.ar || undefined, en: m.text || undefined, n: m.n ?? 1, sets: m.sets });
const byId = new Map<string, Dua>([...ADHKAR, ...TOPICS.flatMap((x) => x.items)].map((d) => [d.id, d]));
export const topicById = (id: number) => TOPICS.find((x) => x.id === id);
export const topicOf = (d: Dua) => TOPICS.find((x) => x.items.includes(d));
export const duaById = (id: string, mine: MyDua[]): Dua | undefined => byId.get(id) ?? mine.filter((m) => m.id === id).map(asDua)[0];

/** What a dua is called in a list: its name if it has one, or else how it begins. */
export function nameOfDua(d: Dua): string {
  if (d.title) return d.title;
  if (d.id === 'm11') return t('Sayyid al-Istighfar');
  if (d.q) return d.q.map(([s, a, b]) => (s === 2 && a === 255 ? t('Ayat al-Kursi') : a === 1 && b === surahs[s - 1].count ? surahName(s) : `${surahName(s)} ${a}${b > a ? `-${b}` : ''}`)).join(', ');
  if (rtl() && d.ar) return bare(d.ar.split('\n')[0]);
  return (d.tr ?? t(d.en ?? d.before ?? '')).split('\n')[0];
}
/** Where a dua is said, for the line above it in lists. */
export function homeOf(d: Dua): string {
  if (d.title) return d.title;
  const a = ADHKAR.find((x) => x.id === d.id);
  if (a) return t(a.when === 'both' ? 'Morning and evening' : a.when === 'morning' ? 'Morning adhkar' : 'Evening adhkar');
  return t(topicOf(d)?.title ?? '');
}

export function toggleSavedDua(id: string) {
  patch('duas', { favourites: flip(get().duas.favourites, id) });
}

/** The meaning in the language of the app. Whoever reads the app in Arabic needs none, except of duas they wrote. */
export const meaningOf = (d: Dua): string | undefined => (d.title ? d.en : !d.en || (rtl() && d.ar) ? undefined : t(d.en));
/** The Arabic in Latin letters, which is no use to someone who reads Arabic. */
export const soundOf = (d: Dua): string | undefined => (rtl() ? undefined : d.tr);

/** As plain text, to copy or share. */
export function duaText(d: Dua): string {
  return [d.title, d.before && t(d.before), arabicOf(d), soundOf(d), meaningOf(d), d.n > 1 && t('{n} times', { n: d.n }), d.ref && source(d.ref)].filter(Boolean).join('\n\n');
}

export type SetState = { round: string; prayer: Prayer | null; all: Dua[]; steps: Dua[]; full: boolean; more: number };
const inputOf = (mine: MyDua[]): SetInput => ({ adhkar: ADHKAR, topics: TOPICS, mine: mine.map(asDua) });
/** The duas of a set for this day or prayer. `more` is how many the full form adds. */
export function useSet(id: SetId, fixed?: { key: string; prayer: Prayer | null }): SetState {
  const now = useNow();
  const { full: fulls, hidden, times, mine } = useApp((s) => s.duas);
  const { key, prayer } = fixed ?? roundNow(id, now);
  const full = fulls.includes(id);
  return useMemo(() => {
    const input = inputOf(mine);
    const all = wholeSet(id, input, full, prayer);
    const steps = stepsOf(id, all, hidden, times);
    const more = full ? 0 : stepsOf(id, wholeSet(id, input, true, prayer), hidden, times).length - steps.length;
    return { round: key, prayer, all, steps, full, more };
  }, [id, key, prayer, full, hidden, times, mine]);
}
export const roundNow = (id: SetId, now: ReturnType<typeof useNow>) => (now ? roundOf(id, now) : { key: todayKey(null), prayer: null });

type Said = NonNullable<State['duas']['progress'][SetId]>;
export const saidIn = (s: State, id: SetId, round: string): Said | undefined => (s.duas.progress[id]?.date === round ? s.duas.progress[id] : undefined);
export function keepSaid(id: SetId, round: string, change: Partial<Said>) {
  set((s) => ({ duas: { ...s.duas, progress: { ...s.duas.progress, [id]: { ...(saidIn(s, id, round) ?? { date: round, counts: {} }), ...change } } } }));
}
/** Counts one. Answers true when the dua is complete. */
export function sayOnce(id: SetId, round: string, d: Dua): boolean {
  const had = saidIn(get(), id, round)?.counts ?? {};
  const n = (had[d.id] ?? 0) >= d.n ? 1 : (had[d.id] ?? 0) + 1;
  const full = n >= d.n;
  if (full && d.n > 1) knock();
  else tick();
  keepSaid(id, round, { at: d.id, counts: { ...had, [d.id]: n } });
  return full;
}
export const isSetTopic = (topic: number) => (Object.entries(SET_TOPIC).find(([, x]) => x === topic)?.[0] as SetId | undefined);
