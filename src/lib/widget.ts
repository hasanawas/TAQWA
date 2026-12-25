// What the widget on the home screen shows, worked out for weeks ahead, so that the
// phone only has to find the next time in a list. Nothing is worked out twice.
import { HIJRI_MONTHS, toHijri } from './hijri.ts';
import { PRAYERS, prayerName, timesFor, TIMES, type Calc, type Names, type Place } from './prayer.ts';
import { addDays, clockAt, clockText } from './time.ts';

export type WidgetPlan = {
  place: string;
  /** Each day with the names and times of its five prayers. */
  days: { date: string; prayers: [name: string, time: string][] }[];
  /** Every coming time, sunrise included: when, on which day, which of the five (-1 is sunrise), its name and clock time. */
  times: [at: number, day: number, prayer: number, name: string, time: string][];
};
export type WidgetInput = { place: Place; calc: Calc; names: Names; h24: boolean; hijriAdjust: number };

export function widgetPlan({ place, calc, names, h24, hijriAdjust }: WidgetInput, from: number, days: number): WidgetPlan {
  const clock = (ms: number) => clockText(ms, place.tz, h24).join(' ').trim();
  const { y, m, d } = clockAt(from, place.tz);
  const plan: WidgetPlan = { place: place.name, days: [], times: [] };
  for (let i = 0; i <= days; i++) {
    const day = addDays({ y, m, d }, i);
    const h = toHijri(day, hijriAdjust);
    const at = timesFor(place, day, calc, h.m === 9);
    plan.days.push({ date: `${h.d} ${HIJRI_MONTHS[h.m - 1]}`, prayers: PRAYERS.map((p) => [prayerName(names, p, day), clock(at[p])]) });
    for (const k of TIMES) if (at[k] > from) plan.times.push([at[k], i, (PRAYERS as readonly string[]).indexOf(k), prayerName(names, k, day), clock(at[k])]);
  }
  return plan;
}
