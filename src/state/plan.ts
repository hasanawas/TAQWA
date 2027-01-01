import { plan, type Planned, type PlanInput } from '../lib/reminders.ts';
import { momentOf, type Day } from '../lib/time.ts';
import { namesOf, uses24 } from './clock';
import { fillFor } from './daily';
import { inTheAir, ringsOnBoard } from './flight';
import { hijriAdjust, isRest, type State } from './store';

/** Everything the reminder planner needs, taken from the user's settings. */
export function planInput(s: State): PlanInput | null {
  if (!s.place) return null;
  const adjust = hijriAdjust(s);
  const prayed = new Set<string>();
  for (const [date, marks] of Object.entries(s.log)) for (const p of Object.keys(marks)) prayed.add(`${date}|${p}`);
  return {
    reminders: s.reminders, place: s.place, calc: s.calc, hijriAdjust: adjust, jamaah: s.jamaah, names: namesOf(s.names), h24: uses24(s.look.clock),
    pausedUntil: s.pausedUntil, rest: s.restQuiet ? (date) => isRest(s, date) : undefined, prayed, quiet: s.quiet, sunnahNote: s.sunnahNote, fill: fillFor(adjust),
  };
}

/** What will ring after `from`, soonest first. Empty when reminders are off. */
export function comingUp(s: State, from: number, days: number, limit?: number): Planned[] {
  const input = planInput(s);
  if (!input || !s.remindersOn) return [];
  const flying = s.flights.some((f) => f.ring);
  const all = plan(input, from, days, flying ? undefined : limit);
  if (!flying) return all;
  // On board, the prayers of the town at home would ring at the wrong time.
  const home = new Set(s.reminders.filter((r) => r.prayer || r.sunnah).map((r) => r.id));
  return [...all.filter((p) => !home.has(p.id) || !inTheAir(s, p.at)), ...ringsOnBoard(s, from, days)].sort((a, b) => a.at - b.at).slice(0, limit);
}

/** Everything that rings on one date, also what has rung already. */
export function ringsOn(s: State, day: Day): Planned[] {
  if (!s.place) return [];
  const start = momentOf(day, 0, s.place.tz);
  const end = momentOf(day, 24 * 60, s.place.tz);
  // Marks are left out so that praying does not change how busy the day looks.
  return comingUp({ ...s, log: {} }, start - 1, 1).filter((p) => p.at < end);
}

/** The parts of the state that change when reminders ring. */
export const PLAN_KEYS = ['language', 'reminders', 'remindersOn', 'place', 'calc', 'jamaah', 'names', 'hijri', 'look', 'quiet', 'sunnahNote', 'pausedUntil', 'rest', 'restFrom', 'restQuiet', 'log', 'exact', 'flights'] as const;
