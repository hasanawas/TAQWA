import WORDS from '../data/guide.json';
import type { Dua, Passage } from '../lib/duas.ts';
import { duaById } from './duas';

type Raw = { id: string; q?: number[][]; ar: string; tr: string; en: string; ref: string };
const own = new Map((WORDS as Raw[]).map((w): [string, Dua] => [w.id, { ...w, n: 1, q: w.q as Passage[] | undefined }]));
/** What is said in a step: words of the prayer, or a dua from the library without what the step already says. */
export const wordsOf = (ids: string[] = []): Dua[] =>
  ids.flatMap((id) => {
    const d = own.get(id) ?? duaById(id, []);
    return d ? [{ ...d, before: undefined }] : [];
  });
