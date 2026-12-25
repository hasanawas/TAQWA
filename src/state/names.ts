import NAMES_DATA from '../data/names.json';
import { t } from '../i18n';
import { fold } from '../lib/cities.ts';
import type { Ayah } from '../lib/quran.ts';
import { flip, get, patch } from './store';

export type Name = {
  ar: string;
  tr: string;
  en: string;
  /** The ayah it is found in. */
  ayah?: Ayah;
  /** That ayah says it in other words, and not as a name. */
  inOtherWords?: boolean;
  /** For names that are known from a hadith. */
  hadith?: string;
};
const BOOKS: Record<string, string> = { b: 'Sahih al-Bukhari', m: 'Sahih Muslim' };
export const NAMES: Name[] = NAMES_DATA.map(([ar, tr, en, ref]) => {
  if (!ref) return { ar, tr, en };
  if (ref[0] in BOOKS) return { ar, tr, en, hadith: `${BOOKS[ref[0]]} ${ref.slice(1)}` };
  const [s, a] = ref.replace('~', '').split(':').map(Number);
  return { ar, tr, en, ayah: { s, a }, inOtherWords: ref[0] === '~' };
});

/** "rahman", "ar rahman" and "الرحمن" all find Ar-Rahman. */
const letters = (s: string) => fold(s).normalize('NFD').replace(/[\u0640\u064b-\u065f\u0670'’\-\s]/g, '').replace(/[ٱأإآ]/g, 'ا');
export function findNames(words: string): number[] {
  const q = letters(words);
  return NAMES.flatMap((n, i) => (letters(`${n.tr}|${t(n.tr)}|${n.en}|${t(n.en)}|${n.ar}|${i + 1}`).includes(q) ? [i] : []));
}

export const toggleKnown = (i: number) => patch('names99', { known: flip(get().names99.known, i) });
export const toggleSavedName = (i: number) => patch('names99', { saved: flip(get().names99.saved, i) });
