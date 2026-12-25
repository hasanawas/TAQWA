import { getLocales } from 'expo-localization';
import { useEffect, useSyncExternalStore } from 'react';
import { LANGUAGES, setWords, type Dictionary } from '../i18n';
import ar from '../i18n/ar.txt';
import { readFile } from '../native/file';
import { loadScript } from '../native/scripts';
import { get, set, useApp } from './store';

const files: Record<string, number> = { ar };
const known = new Map<string, Dictionary | undefined>([['en', undefined]]);
const watching = new Set<() => void>();
let spoken = 'en';

/** The first language of the phone that the app speaks. */
export const phoneLanguage = () => getLocales().map((l) => l.languageCode).find((id) => LANGUAGES.some((l) => l.id === id)) ?? 'en';
export const languageOf = (choice: string) => (choice === 'auto' ? phoneLanguage() : choice in files ? choice : 'en');

/** Gets the words and letters of a language, and from then on t() uses them. */
export async function speak(choice: string) {
  const id = languageOf(choice);
  if (!known.has(id)) {
    try {
      const [words] = await Promise.all([readFile<Dictionary>(files[id]), loadScript(id)]);
      known.set(id, words);
    } catch {
      return; // the app goes on in the language it has
    }
  }
  if (spoken === id || languageOf(get().language) !== id) return;
  spoken = id;
  setWords(known.get(id), LANGUAGES.find((l) => l.id === id)?.rtl);
  watching.forEach((tell) => tell());
}

/** The language on the screen. It follows the one that is chosen as soon as its words are there. */
export function useLanguage(): string {
  const choice = useApp((s) => s.language);
  useEffect(() => void speak(choice), [choice]);
  return useSyncExternalStore(watch, now, now);
}
const now = () => spoken;
const watch = (tell: () => void) => {
  watching.add(tell);
  return () => void watching.delete(tell);
};

/** Names of the prayers as people write them in this language. */
const NAMES: Record<string, string> = { en: 'standard', ar: 'arabic' };
/** The prayer names and the meaning of the Quran come along, unless the person chose others. */
const MEANINGS: Record<string, string> = { en: 'en', ar: 'tafsir' };
const follow = (before: string, id: string) =>
  set((s) => ({
    names: s.names.preset === NAMES[before] ? { ...s.names, preset: NAMES[id] } : s.names,
    // In Arabic the page begins as a mushaf, and the explanation can be switched on.
    quran: s.quran.language === MEANINGS[before] ? { ...s.quran, language: MEANINGS[id], meaning: before === id ? s.quran.meaning : id !== 'ar' } : s.quran,
  }));
export function chooseLanguage(choice: string) {
  const before = languageOf(get().language);
  set({ language: choice });
  follow(before, languageOf(choice));
}
/** The first time, everything begins in the language of the phone. */
export function beginLanguage() {
  const s = get();
  if (!s.welcomed && s.language === 'auto' && phoneLanguage() !== 'en') follow('en', phoneLanguage());
}
