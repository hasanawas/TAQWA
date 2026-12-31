// What changes from one day to the next: the hadith and the name of Allah.
import HADITH from '../data/hadith.json';
import NAMES from '../data/names.json';
import { rtl, source, t } from '../i18n';
import { drawn } from '../lib/shuffle.ts';
import { toHijri } from '../lib/hijri.ts';
import { bare } from '../lib/quran.ts';
import type { Fill } from '../lib/reminders.ts';
import { daysBetween, type Day } from '../lib/time.ts';
import { get } from './store';

export type HadithItem = { id: string; c: string; n: number; title: string; ctx?: string; ar: string; en: string };
export const HADITHS = HADITH as HadithItem[];

const COLLECTION: Record<string, string> = { b: 'Sahih al-Bukhari', m: 'Sahih Muslim', t: 'Jami at-Tirmidhi', d: 'Sunan Abi Dawud', i: 'Sunan Ibn Majah' };
export const hadithSource = (h: HadithItem) => source(`${COLLECTION[h.c]} ${h.n}`);

/** Everything about a hadith, to copy or to share. */
export const hadithAsText = (h: HadithItem) => [`${h.ctx ? `${t(h.ctx)} ` : ''}${rtl() ? h.ar : h.en}`, !rtl() && h.ar, hadithSource(h)].filter(Boolean).join('\n\n');

/** The hadith in the language of the app, for a preview. */
export const hadithWords = (h: HadithItem) => (rtl() ? bare(h.ar) : h.en);

// Hadith about a season are kept for that season: `month-day` of the Hijri year.
const SEASON: Record<string, string> = {
  '1-1': 'm1163', '9-1': 'b38', '9-2': 'b1923', '9-3': 'b1957', '9-4': 'b1894', '9-5': 'b1904', '9-6': 'b1896', '9-7': 'b1903', '9-20': 'b2017', '10-2': 'm1164', '12-1': 'b1521', '12-2': 'b1773',
};
const seasonal = new Set(Object.values(SEASON));
const everyday = HADITHS.filter((h) => !seasonal.has(h.id));
const START: Day = { y: 2026, m: 12, d: 25 };
const wrap = (n: number, size: number) => ((n % size) + size) % size;

export function hadithOn(day: Day, hijriAdjust = 0): HadithItem {
  const h = toHijri(day, hijriAdjust);
  const id = SEASON[`${h.m}-${h.d}`];
  return (id && HADITHS.find((x) => x.id === id)) || everyday[wrap(daysBetween(START, day), everyday.length)];
}

/** The next hadith of a shuffled round. Each phone has its own order. */
export function dealHadith(): HadithItem {
  const { seed, turn } = get().hadith;
  return HADITHS[drawn(turn, HADITHS.length, seed)];
}

/** Whether a hadith should greet the person who opens the app now. */
export function wantsHadith(now = new Date()): boolean {
  const { welcomed, hadith } = get();
  if (!welcomed || hadith.opening === 'off') return false;
  return hadith.opening === 'always' || new Date(hadith.shown).toDateString() !== now.toDateString();
}

/** Position in the list of names. The first entry, Allah, is left out of the round. */
export const nameOn = (day: Day) => 1 + wrap(daysBetween(START, day), NAMES.length - 1);

export const fillFor = (hijriAdjust: number) => (what: Fill, day: Day) => {
  if (what === 'hadith') {
    const h = hadithOn(day, hijriAdjust);
    return { title: t('Hadith: {title}', { title: t(h.title) }), body: `${h.ctx ? `${t(h.ctx)} ` : ''}${hadithWords(h)} (${hadithSource(h)})` };
  }
  const [ar, tr, en] = NAMES[nameOn(day)];
  return { title: rtl() ? ar : `${t(tr)} · ${ar}`, body: t('{meaning}. A name of Allah to remember today.', { meaning: t(en) }) };
};
