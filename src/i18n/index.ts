// Every sentence in the interface goes through t(), with the English text as its key.
// To add a language, add a file of translations and list it in LANGUAGES.
type Dictionary = Record<string, string>;

export const LANGUAGES: { id: string; name: string; rtl?: boolean; words?: Dictionary }[] = [{ id: 'en', name: 'English' }];

let words: Dictionary | undefined;
export function setLanguage(id: string) {
  words = LANGUAGES.find((l) => l.id === id)?.words;
}

export function t(text: string, values?: Record<string, string | number>): string {
  let s = words?.[text] ?? text;
  if (values) for (const [k, v] of Object.entries(values)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
/** Picks "1 page" or "3 pages". */
export const count = (n: number, one: string, many: string) => t(n === 1 ? one : many, { n });
