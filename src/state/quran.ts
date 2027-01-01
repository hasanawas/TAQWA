import { useEffect, useMemo, useState } from 'react';
import ar from '../data/quran/ar.txt';
import bn from '../data/quran/bn.txt';
import de from '../data/quran/de.txt';
import en from '../data/quran/en.txt';
import es from '../data/quran/es.txt';
import fa from '../data/quran/fa.txt';
import fr from '../data/quran/fr.txt';
import ha from '../data/quran/ha.txt';
import hi from '../data/quran/hi.txt';
import id from '../data/quran/id.txt';
import ml from '../data/quran/ml.txt';
import ms from '../data/quran/ms.txt';
import ru from '../data/quran/ru.txt';
import si from '../data/quran/si.txt';
import sv from '../data/quran/sv.txt';
import sw from '../data/quran/sw.txt';
import tafsir from '../data/quran/tafsir.txt';
import ta from '../data/quran/ta.txt';
import tr from '../data/quran/tr.txt';
import transliteration from '../data/quran/transliteration.txt';
import ur from '../data/quran/ur.txt';
import zh from '../data/quran/zh.txt';
import AR_JUZ from '../data/quran/juz.json';
import AR_PAGES from '../data/quran/pages.json';
import MEANINGS from '../data/quran/surah-meanings.json';
import SURAHS from '../data/quran/surahs.json';
import { t } from '../i18n';
import { movedTo, planFor, planOn, type Goal, type Plan, type PlanDay } from '../lib/khatm.ts';
import { juzOf, markAfter, pageOf, partsOf, type Ayah } from '../lib/quran.ts';
import { readFile } from '../native/file';
import { todayKey, type useToday } from './clock';
import { get, hijriAdjust, patch, useApp, type State } from './store';

export type Surah = { n: number; ar: string; en: string; type: 'meccan' | 'medinan'; count: number; meaning: string };
export const surahs: Surah[] = SURAHS.map((s, i) => ({ ...s, type: s.type as Surah['type'], meaning: MEANINGS[i] }));
export const counts = surahs.map((s) => s.count);
const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
/** What the name of a surah means. Nothing, if the meaning is the name itself, as for Muhammad or Ya-Sin. */
export const meantBy = (s: Surah) => (letters(s.en) === letters(s.meaning) ? '' : s.meaning);
/** The name of a surah in the letters of the language. */
export const surahName = (n: number) => t(surahs[n - 1].en);
export const pageAt = (x: Ayah) => pageOf(AR_PAGES, x);
export const juzAt = (x: Ayah) => juzOf(AR_JUZ, x);
export const partsAt = (page: number) => partsOf(AR_PAGES, counts, page);
export const juzStart = (n: number): Ayah => ({ s: AR_JUZ[n - 1][0], a: AR_JUZ[n - 1][1] });

type Text = string[][];
const files: Record<string, number> = { ar, transliteration, en, ur, ta, si, id, ms, tr, bn, hi, ml, fa, fr, de, es, ru, sv, sw, ha, zh, tafsir };
export type MeaningLanguage = { id: string; name: string; by: string; rtl?: boolean };
/** `ar` is the Quran itself, so the explanation in Arabic has a name of its own. */
export const LANGUAGES: MeaningLanguage[] = [
  { id: 'en', name: 'English', by: 'Saheeh International' },
  { id: 'tafsir', name: 'العربية', by: 'التفسير الميسر، مجمع الملك فهد', rtl: true },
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

export const textFile = (id: string) => files[id] ?? files.en;
const ready = new Map<string, Text>();
const reading = new Map<string, Promise<Text>>();
export function loadText(id: string): Promise<Text> {
  const begun = reading.get(id);
  if (begun) return begun;
  const work = readFile<Text>(textFile(id)).then((text) => {
    ready.set(id, text);
    return text;
  });
  reading.set(id, work);
  work.catch(() => reading.delete(id)); // so that the next one who asks tries again
  return work;
}
/**
 * A text of the Quran, or null while it is being read from the app. Pass null when it is not needed.
 * Only a browser without internet may not get it. With `must`, the whole page then fails, see Oops.
 */
export function useText(id: string | null, must = false): Text | null {
  const [, again] = useState(0);
  const text = id ? (ready.get(id) ?? null) : null;
  useEffect(() => {
    if (!id || ready.has(id)) return;
    loadText(id).then(
      () => again((n) => n + 1),
      (problem) => must && again(() => { throw problem; }),
    );
  }, [id, must]);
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
export function toggleLiked(s: number) {
  const { liked } = get().quran;
  patch('quran', { liked: liked.includes(s) ? liked.filter((x) => x !== s) : [...liked, s] });
}
export function markPage(page: number) {
  const s = get();
  const key = todayKey(s.place);
  const had = s.quran.pages[key] ?? [];
  if (!had.includes(page)) patch('quran', { pages: { ...s.quran.pages, [key]: [...had, page] } });
}
export const setMark = (x: Ayah | null) => patch('quran', { mark: x && { s: x.s, a: x.a } });
/** Someone finished a page. The bookmark goes along if it lay there. */
export function moveMark(finished: number) {
  const q = get().quran;
  const next = q.markMoves ? markAfter(q.mark, finished, AR_PAGES) : null;
  if (next) setMark(next);
}
/** Where "Continue" goes: the bookmark, the next page of the daily reading, or the last place. */
export function whereToRead(q: State['quran']): Ayah {
  if (q.mark) return q.mark;
  const plan = q.plan && planOn(q.plan, q.pages, todayKey(get().place));
  if (plan?.begun && plan.next) return q.recent.find((r) => r.page === plan.next) ?? pageStart(plan.next);
  return q.recent[0] ?? { s: 1, a: 1 };
}
export const pageStart = (page: number): Ayah => ({ s: AR_PAGES[page - 1][0], a: AR_PAGES[page - 1][1] });

/** The first page of every juz. */
export const juzPages = AR_JUZ.map(([s, a]) => pageAt({ s, a }));
/** The daily reading as it stands today, or null without one. */
export function useDaily(): PlanDay | null {
  const plan = useApp((s) => s.quran.plan);
  const pages = useApp((s) => s.quran.pages);
  const key = useApp((s) => todayKey(s.place));
  return useMemo(() => plan && planOn(plan, pages, key), [plan, pages, key]);
}
/** The plan that a goal would give. What was read until now counts, unless it is to begin anew. */
export function planned(goal: Goal, { day: today, hijri }: Pick<ReturnType<typeof useToday>, 'day' | 'hijri'>, { pages, from, anew }: { pages: number; from: number; anew?: boolean }) {
  const s = get();
  return planFor(goal, { today, hijri, adjust: hijriAdjust(s), pages, from, old: anew ? null : s.quran.plan, read: anew ? {} : s.quran.pages });
}
/** Says where somebody is now, for example in a printed Quran. What comes before it counts as read, and "Continue" goes there. Null means they have finished. */
export function goOnFrom(x: Ayah | null) {
  const { plan, pages, mark } = get().quran;
  if (!plan) return;
  patch('quran', { pages: movedTo(plan, pages, todayKey(get().place), x && pageAt(x)) });
  if (!x) return;
  keepPlace(x);
  if (mark) setMark(x);
}
/** Begins a plan that counts nothing read before. */
export function beginPlan(plan: Plan) {
  const key = todayKey(get().place);
  // What was read earlier today belongs to the time before.
  patch('quran', { plan, pages: Object.fromEntries(Object.entries(get().quran.pages).filter(([d]) => d !== key)) });
}
export const refText = (x: Ayah) => `${surahName(x.s)} ${x.s}:${x.a}`;
