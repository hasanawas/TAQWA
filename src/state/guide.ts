import WORDS from '../data/guide.json';
import type { Dua, Passage } from '../lib/duas.ts';
import { DAY } from '../lib/time.ts';
import { nowMs } from './clock';
import { duaById } from './duas';
import { get, patch, type State } from './store';

type Raw = { id: string; q?: number[][]; ar: string; tr: string; en: string; ref: string };
const own = new Map((WORDS as Raw[]).map((w): [string, Dua] => [w.id, { ...w, n: 1, q: w.q as Passage[] | undefined }]));
/** What is said in a step: words of the prayer, or a dua from the library without what the step already says. */
export const wordsOf = (ids: string[] = []): Dua[] =>
  ids.flatMap((id) => {
    const d = own.get(id) ?? duaById(id, []);
    return d ? [{ ...d, before: undefined }] : [];
  });

export type Journey = keyof State['walked'];
export const isJourney = (id: string): id is Journey => id === 'umrah' || id === 'hajj';
/** The step of an Umrah or a Hajj that is still going on, or 0. */
export function stepOf(s: State, id: string): number {
  const last = isJourney(id) ? s.walked[id] : undefined;
  return last && nowMs() - last.at < (id === 'hajj' ? 7 : 1) * DAY ? last.step : 0;
}
export const keepStep = (id: string, step: number) => {
  if (isJourney(id) && step !== stepOf(get(), id)) patch('walked', { [id]: { step, at: nowMs() } });
};
