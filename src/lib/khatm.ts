
// The daily reading: how much of the Quran to read each day, to finish it by a certain day or at a pace of one's own.
import { fromHijri, type Hijri } from './hijri.ts';
import { PAGES } from './quran.ts';
import { addDays, dayKey, daysBetween, parseKey, type Day } from './time.ts';

export type Goal = 'ramadan' | '30' | '60' | '180' | '365' | 'own';
export const GOALS: Goal[] = ['ramadan', '30', '60', '180', '365', 'own'];
export type Plan = {
  /** Pages a day. */
  pages: number;
  /** The page it began with. */
  from: number;
  /** Its first day, which can still be ahead. */
  start: string;
  /** Its last day, for somebody who wants to finish by then. What was missed is spread over the days that are left. */
  until?: string;
  goal?: Goal;
};
/** The pages read on each date. */
export type Read = Record<string, number[]>;

/** The `i`th page of a plan. After the last page of the Quran it goes on with the first. */
const pageOn = (plan: Plan, i: number) => ((plan.from - 1 + i) % PAGES) + 1;

/** Pages read since the plan began, and the page to read next. Null when all are read. */
export function planState(plan: Plan, read: Read): { done: Set<number>; next: number | null } {
  const done = new Set<number>();
  for (const [date, pages] of Object.entries(read)) if (date >= plan.start) for (const p of pages) done.add(p);
  for (let i = 0; i < PAGES; i++) if (!done.has(pageOn(plan, i))) return { done, next: pageOn(plan, i) };
  return { done, next: null };
}

export type PlanDay = ReturnType<typeof planState> & {
  /** Its first day has come. */
  begun: boolean;
  /** The pages for this day, and how many were read on it. */
  share: number;
  read: number;
  /** The day on which the last page will be read. */
  finish: string;
};
/** Where somebody is in a plan on one day. */
export function planOn(plan: Plan, read: Read, key: string): PlanDay {
  const state = planState(plan, read);
  const begun = key >= plan.start;
  const first = begun ? key : plan.start;
  const today = begun ? (read[key] ?? []) : [];
  // The share is worked out in the morning, so that it does not move while somebody reads.
  const left = PAGES - planState(plan, { ...read, [key]: [] }).done.size;
  const days = plan.until && first <= plan.until ? daysBetween(parseKey(first), parseKey(plan.until)) + 1 : 0;
  const share = Math.min(left, days ? Math.ceil(left / days) : plan.pages);
  const after = PAGES - state.done.size - Math.max(0, share - today.length);
  const finish = state.next === null ? key : days ? plan.until! : dayKey(addDays(parseKey(first), after > 0 ? Math.ceil(after / plan.pages) : 0));
  return { ...state, begun, share, read: today.length, finish };
}

/** This Ramadan while ten days of it are left, otherwise the next one. It ends with day 29, because nobody knows before whether a 30th comes. */
export function ramadanAhead(today: Day, hijri: Hijri, adjust: number): { start: Day; until: Day } {
  const now = hijri.m === 9 && hijri.d <= 20;
  const y = hijri.m >= 9 && !now ? hijri.y + 1 : hijri.y;
  return { start: now ? today : fromHijri({ y, m: 9, d: 1 }, adjust), until: fromHijri({ y, m: 9, d: 29 }, adjust) };
}

type Asked = { today: Day; hijri: Hijri; adjust: number; /** For a pace of one's own. */ pages: number; /** The page to begin with. */ from: number; /** The plan until now. What was read for it still counts. */ old?: Plan | null; read: Read };
/** The plan for a goal. */
export function planFor(goal: Goal, { today, hijri, adjust, pages, from, old, read }: Asked): Plan {
  const key = dayKey(today);
  const span = goal === 'ramadan' ? ramadanAhead(today, hijri, adjust) : { start: today, until: goal === 'own' ? null : addDays(today, +goal - 1) };
  const goesOn = old && old.start <= key && dayKey(span.start) === key;
  const base = { goal, from: goesOn ? old.from : from, start: goesOn ? old.start : dayKey(span.start) };
  if (!span.until) return { ...base, pages };
  const plan: Plan = { ...base, pages, until: dayKey(span.until) };
  return { ...plan, pages: Math.max(1, planOn(plan, read, key).share) };
}

/**
 * The pages read, when somebody says at which page they are now, for example in a printed Quran. What lies between the old and
 * the new place is added to this day, or taken out again if they go back.
 */
export function movedTo(plan: Plan, read: Read, key: string, page: number | null): Read {
  const { done, next } = planState(plan, read);
  const place = (p: number | null) => (p === null ? PAGES : (p - plan.from + PAGES) % PAGES);
  const [was, is] = [place(next), place(page)];
  const between = new Set(Array.from({ length: Math.abs(is - was) }, (_, i) => pageOn(plan, Math.min(was, is) + i)));
  if (is >= was) return { ...read, [key]: [...(read[key] ?? []), ...[...between].filter((p) => !done.has(p))] };
  return Object.fromEntries(Object.entries(read).map(([date, pages]) => [date, date < plan.start ? pages : pages.filter((p) => !between.has(p))]));
}

/** How much of each juz was read, from 0 to 1. `first` holds the first page of every juz. */
export const juzShares = (done: Set<number>, first: number[]): number[] =>
  first.map((p, i) => {
    const pages = Array.from({ length: (first[i + 1] ?? PAGES + 1) - p }, (_, k) => p + k);
    return pages.filter((x) => done.has(x)).length / pages.length;
  });
