import { useEffect, useState } from 'react';
import AR_JUZ from '../data/quran/juz.json';
import AR_PAGES from '../data/quran/pages.json';
import MEANINGS from '../data/quran/surah-meanings.json';
import SURAHS from '../data/quran/surahs.json';
import { juzOf, pageOf, partsOf, planState, type Ayah } from '../lib/quran.ts';
import { todayKey } from './clock';
import { get, patch, type State } from './store';

export type Surah = { n: number; ar: string; en: string; type: 'meccan' | 'medinan'; count: number; meaning: string };
export const surahs: Surah[] = SURAHS.map((s, i) => ({ ...s, type: s.type as Surah['type'], meaning: MEANINGS[i] }));
export const counts = surahs.map((s) => s.count);
export const pageAt = (x: Ayah) => pageOf(AR_PAGES, x);
export const juzAt = (x: Ayah) => juzOf(AR_JUZ, x);
export const partsAt = (page: number) => partsOf(AR_PAGES, counts, page);
export const juzStart = (n: number): Ayah => ({ s: AR_JUZ[n - 1][0], a: AR_JUZ[n - 1][1] });

type Text = string[][];
const files: Record<string, () => Promise<{ default: unknown }>> = {
  ar: () => import('../data/quran/ar.json'),
  transliteration: () => import('../data/quran/transliteration.json'),
  en: () => import('../data/quran/en.json'),
  ur: () => import('../data/quran/ur.json'),
  ta: () => import('../data/quran/ta.json'),
  si: () => import('../data/quran/si.json'),
  id: () => import('../data/quran/id.json'),
  ms: () => import('../data/quran/ms.json'),
  tr: () => import('../data/quran/tr.json'),
  bn: () => import('../data/quran/bn.json'),
  hi: () => import('../data/quran/hi.json'),
  ml: () => import('../data/quran/ml.json'),
  fa: () => import('../data/quran/fa.json'),
  fr: () => import('../data/quran/fr.json'),
  de: () => import('../data/quran/de.json'),
  es: () => import('../data/quran/es.json'),
  ru: () => import('../data/quran/ru.json'),
  sv: () => import('../data/quran/sv.json'),
  sw: () => import('../data/quran/sw.json'),
  ha: () => import('../data/quran/ha.json'),
  zh: () => import('../data/quran/zh.json'),
};
export type MeaningLanguage = { id: string; name: string; by: string; rtl?: boolean };
export const LANGUAGES: MeaningLanguage[] = [
  { id: 'en', name: 'English', by: 'Saheeh International' },
  { id: 'ta', name: 'தமிழ்', by: 'Abdulhameed Baqavi' },
  { id: 'si', name: 'සිංහල', by: 'IslamHouse' },
  { id: 'ur', name: 'اردو', by: "Abul A'la Maududi", rtl: true },
  { id: 'hi', name: 'हिन्दी', by: 'Azizul Haque al-Umari' },
  { id: 'ml', name: 'മലയാളം', by: 'Abdul Hameed Madani and Kunhi Mohammed' },
  { id: 'bn', name: 'বাংলা', by: 'Muhiuddin Khan' },
  { id: 'id', name: 'Bahasa Indonesia', by: 'Ministry of Religious Affairs' },
  { id: 'ms', name: 'Bahasa Melayu', by: 'Abdullah Muhammad Basmeih' },
  { id: 'tr', name: 'Türkçe', by: 'Diyanet' },
  { id: 'fa', name: 'فارسی', by: 'IslamHouse', rtl: true },
  { id: 'fr', name: 'Français', by: 'Muhammad Hamidullah' },
  { id: 'de', name: 'Deutsch', by: 'Frank Bubenheim and Nadeem Elyas' },
  { id: 'es', name: 'Español', by: 'Muhammad Isa García' },
  { id: 'ru', name: 'Русский', by: 'Elmir Kuliev' },
  { id: 'sv', name: 'Svenska', by: 'Knut Bernström' },
  { id: 'sw', name: 'Kiswahili', by: 'Ali Muhsin al-Barwani' },
  { id: 'ha', name: 'Hausa', by: 'Abubakar Mahmoud Gumi' },
  { id: 'zh', name: '中文', by: 'Muhammad Makin' },
];

const ready = new Map<string, Text>();
export async function loadText(id: string): Promise<Text> {
  const had = ready.get(id);
  if (had) return had;
  const text = (await (files[id] ?? files.en)()).default as Text;
  ready.set(id, text);
  return text;
}
/** A text of the Quran, or null while it is being read from the app. Pass null when it is not needed. */
export function useText(id: string | null): Text | null {
  const [, again] = useState(0);
  const text = id ? (ready.get(id) ?? null) : null;
  useEffect(() => {
    if (id && !ready.has(id)) void loadText(id).then(() => again((n) => n + 1));
  }, [id]);
  return text;
}

/** Remembers where the user is. A place near an earlier one replaces it, a far one is kept beside it. */
export function keepPlace(x: Ayah) {
  const page = pageAt(x);
  const { recent } = get().quran;
  const old = recent.findIndex((r) => Math.abs(r.page - page) <= 3);
  patch('quran', { recent: [{ ...x, page, at: Date.now() }, ...recent.filter((_, i) => i !== old)].slice(0, 4) });
}
export const isSaved = (q: State['quran'], x: Ayah) => q.bookmarks.some((b) => b.s === x.s && b.a === x.a);
export function toggleSaved(x: Ayah) {
  const { bookmarks } = get().quran;
  patch('quran', { bookmarks: isSaved(get().quran, x) ? bookmarks.filter((b) => b.s !== x.s || b.a !== x.a) : [{ s: x.s, a: x.a, at: Date.now() }, ...bookmarks] });
}
export function markPage(page: number) {
  const s = get();
  const key = todayKey(s.place);
  const had = s.quran.pages[key] ?? [];
  if (!had.includes(page)) patch('quran', { pages: { ...s.quran.pages, [key]: [...had, page] } });
}
/** Where "Continue" goes: the next page of the plan, or the last place. */
export function whereToRead(q: State['quran']): Ayah {
  if (q.plan) {
    const { next } = planState(q.plan, q.pages);
    if (next) {
      const last = q.recent.find((r) => r.page === next);
      return last ?? { s: AR_PAGES[next - 1][0], a: AR_PAGES[next - 1][1] };
    }
  }
  return q.recent[0] ?? { s: 1, a: 1 };
}
export const refText = (x: Ayah) => `${surahs[x.s - 1].en} ${x.s}:${x.a}`;
