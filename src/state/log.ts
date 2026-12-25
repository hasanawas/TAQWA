import { isRamadan, toHijri } from '../lib/hijri.ts';
import type { Prayer } from '../lib/prayer.ts';
import { addDays, dayKey, daysBetween, parseKey } from '../lib/time.ts';
import { get, hijriAdjust, set, type Mark, type State } from './store';

/** Records how a prayer went. Leaving `mark` out clears it. A missed prayer joins the make-up list. */
export function markPrayer(date: string, prayer: Prayer, mark?: Mark) {
  set((s) => {
    const before = s.log[date]?.[prayer];
    const day = { ...s.log[date] };
    if (mark) day[prayer] = mark;
    else delete day[prayer];
    const log = { ...s.log, [date]: day };
    if (!Object.keys(day).length) delete log[date];
    const change = (mark === 'missed' ? 1 : 0) - (before === 'missed' ? 1 : 0);
    return { log, makeUp: change ? { ...s.makeUp, [prayer]: Math.max(0, s.makeUp[prayer] + change) } : s.makeUp };
  });
}

/** Marks a day as fasted, or takes the mark away. */
export function flipFast(date: string) {
  set((s) => {
    const fasts = { ...s.fasts };
    if (fasts[date]) delete fasts[date];
    else fasts[date] = true;
    return { fasts };
  });
}

export function flipRest(date: string) {
  set((s) => {
    const rest = { ...s.rest };
    if (rest[date]) delete rest[date];
    else rest[date] = true;
    return { rest };
  });
}
/** Rest days go on from this date until they are ended. */
export const startRest = (from: string) => set({ restFrom: from });
/** Ends the rest days, today being the first day of praying again. Answers how many of them were in Ramadan. */
export function endRest(today: string): number {
  const s = get();
  if (!s.restFrom) return 0;
  const first = parseKey(s.restFrom);
  const days = Array.from({ length: Math.max(0, daysBetween(first, parseKey(today))) }, (_, i) => addDays(first, i));
  set({ restFrom: null, rest: { ...s.rest, ...Object.fromEntries(days.map((d) => [dayKey(d), true as const])) } });
  return days.filter((d) => isRamadan(toHijri(d, hijriAdjust(s)))).length;
}

export const addMakeUp = (change: Partial<State['makeUp']>) =>
  set((s) => ({ makeUp: { ...s.makeUp, ...Object.fromEntries(Object.entries(change).map(([k, n]) => [k, Math.max(0, s.makeUp[k as Prayer] + n)])) } }));
