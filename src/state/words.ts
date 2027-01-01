import DATA from '../data/words.json';
import { graded, fresh, isDue, type Grade } from '../lib/memorise.ts';
import { formOf } from '../lib/words.ts';
import { todayKey } from './clock';
import { get, patch, type State } from './store';

export type PrayerWord = { id: string; ar: string; tr: string; en: string; /** What it means, in Arabic. */ ex: string; note?: string; /** An ayah that has it. */ at?: string; /** How often the Quran has it. */ n: number; forms: string[] };
export type Said = { ar: string; id: string; en: string };
/** Where the learning begins: His name, and then Al-Fatihah. */
const FIRST = ['Al-Fatihah', 'The beginning'];
export const PARTS = (DATA.parts as { title: string; from: string; words: string[][] }[]).map((p) => ({ ...p, words: p.words.map(([ar, id, en]): Said => ({ ar, id, en })) }));
const byId = new Map((DATA.words as PrayerWord[]).map((w) => [w.id, w]));
/** All words in the order in which they are learned. */
export const WORDS: PrayerWord[] = [...new Set([...PARTS.filter((p) => FIRST.includes(p.title)).sort((a, b) => FIRST.indexOf(a.title) - FIRST.indexOf(b.title)), ...PARTS].flatMap((p) => p.words.map((w) => w.id)))].map((id) => byId.get(id)!);
export const wordById = (id: string) => byId.get(id);
/** The id of a word of the prayer, for a word as the Quran writes it. */
const forms = new Map((DATA.words as PrayerWord[]).flatMap((w) => w.forms.map((form): [string, string] => [form, w.id])));
export const wordIn = (written: string) => forms.get(formOf(written));

type Words = State['words'];
export const knownWords = (w: Words) => WORDS.filter((x) => w.known[x.id]);
/** How much of the Quran is made of the words someone knows, from 0 to 1. */
export const shareOf = (w: Words) => knownWords(w).reduce((sum, x) => sum + x.n, 0) / DATA.all;
export const SHARE = WORDS.reduce((sum, x) => sum + x.n, 0) / DATA.all;
export const dueWords = (w: Words, date: string) => knownWords(w).filter((x) => isDue(w.known[x.id], date));
/** The word of the day. It stays the same until the day is over, also when it is learned. */
export function wordToday(w: Words, date: string): PrayerWord | undefined {
  if (w.today?.date === date) return byId.get(w.today.id);
  return WORDS.find((x) => !w.known[x.id]);
}
export function learnWord(id: string) {
  const date = todayKey(get().place);
  const { known } = get().words;
  patch('words', { known: known[id] ? known : { ...known, [id]: fresh(date) }, today: { date, id } });
}
export function anotherWord() {
  const w = get().words;
  const next = WORDS.find((x) => !w.known[x.id]);
  if (next) patch('words', { today: { date: todayKey(get().place), id: next.id } });
}
export function forgetWord(id: string) {
  const known = { ...get().words.known };
  delete known[id];
  patch('words', { known });
}
export function checkWord(id: string, grade: Grade) {
  const { known } = get().words;
  if (known[id]) patch('words', { known: { ...known, [id]: graded(known[id], grade, todayKey(get().place)) } });
}
