// Every sentence in the interface goes through t(), with the English text as its key.
// To add a language: list it here, add its file in src/state/language.ts, and fill the file
// with the help of `node scripts/strings.mjs <id>`.
export type Dictionary = Record<string, string>;

export const LANGUAGES: { id: string; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'ta', name: 'தமிழ்' },
  { id: 'si', name: 'සිංහල' },
];

let words: Dictionary | undefined;
export function setWords(dictionary?: Dictionary) {
  words = dictionary;
}

export function t(text: string, values?: Record<string, string | number>): string {
  let s = words?.[text] ?? text;
  if (values) for (const [k, v] of Object.entries(values)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
/** Picks "1 page" or "3 pages". */
export const count = (n: number, one: string, many: string) => t(n === 1 ? one : many, { n });

/** The names of books in the sources, with the longer names first. */
export const BOOKS = ['Sahih al-Bukhari', 'Sahih Muslim', 'Jami at-Tirmidhi', 'Sunan Abi Dawud', 'Abu Dawud', 'Sunan Ibn Majah', 'Ibn Majah', "Sunan an-Nasa'i", "an-Nasa'i", 'Musnad Ahmad', 'al-Adab al-Mufrad', 'Quran'];
const NAMED = new RegExp(`${BOOKS.join('|')}| and `, 'g');
/** A source such as "Sahih al-Bukhari 37 and 38", as people write it in this language. A rare one that says more stays as it is. */
export function source(text = ''): string {
  if (!words || /[a-z]/i.test(text.replace(NAMED, ''))) return text;
  return text.replace(NAMED, (name) => (name === ' and ' ? ` ${t('and')} ` : t(name)));
}
