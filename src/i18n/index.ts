// Every sentence in the interface goes through t(), with the English text as its key.
// To add a language: list it here, add its file in src/state/language.ts, and fill the file
// with the help of `node scripts/strings.mjs <id>`.
export type Dictionary = Record<string, string>;

export const LANGUAGES: { id: string; name: string; rtl?: boolean }[] = [
  { id: 'en', name: 'English' },
  { id: 'ar', name: 'العربية', rtl: true },
];

let words: Dictionary | undefined;
let toLeft = false;
export function setWords(dictionary?: Dictionary, rightToLeft = false) {
  words = dictionary;
  toLeft = rightToLeft;
}
/** Whether this language is read from right to left. Rows, start and end follow by themselves, left and right do not. */
export const rtl = () => toLeft;

/** Arabic counts in its own way. Such a text has three forms: for 2 | for 3 to 10 | for the rest. */
function form(text: string, n: unknown): string {
  const forms = text.split('|');
  if (forms.length < 3) return text;
  const last = Number(n) % 100;
  return Number(n) === 2 ? forms[0] : last >= 3 && last <= 10 ? forms[1] : forms[2];
}

export function t(text: string, values?: Record<string, string | number>): string {
  let s = words?.[text] ?? text;
  if (s.includes('|')) s = form(s, values?.n);
  if (values) for (const [k, v] of Object.entries(values)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
/** Picks "1 page" or "3 pages". */
export const count = (n: number, one: string, many: string) => t(n === 1 ? one : many, { n });

/** The names of books in the sources, with the longer names first. */
export const BOOKS = ['Sahih al-Bukhari', 'Sahih Muslim', 'Jami at-Tirmidhi', 'Sunan Abi Dawud', 'Abu Dawud', 'Sunan Ibn Majah', 'Ibn Majah', "Sunan an-Nasa'i", "an-Nasa'i", 'Musnad Ahmad', 'al-Adab al-Mufrad', 'Quran'];
const NAMED = new RegExp(`${BOOKS.join('|')}| and `, 'g');
/** Whether a source says more than books and numbers, so that it has a translation of its own. */
export const rare = (text: string) => /[a-z]/i.test(text.replace(NAMED, ''));
/** A source such as "Sahih al-Bukhari 37 and 38", as people write it in this language. */
export function source(text = ''): string {
  if (!words || rare(text)) return words?.[text] ?? text;
  return text.replace(NAMED, (name) => (name === ' and ' ? ` ${t('and')} ` : t(name)));
}
