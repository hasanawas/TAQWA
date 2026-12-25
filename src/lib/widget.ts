// What the widget on the home screen shows, worked out for weeks ahead, so that the
// phone only has to find the next time in a list. Nothing is worked out twice.
// modules/widget draws it on Android and reads this plan as JSON.
import { HIJRI_MONTHS, toHijri } from './hijri.ts';
import { PRAYERS, prayerName, timesFor, TIMES, type Calc, type Names, type Place, type Prayer } from './prayer.ts';
import { addDays, clockAt, clockText, dayKey, type Day } from './time.ts';

export type WidgetLook = 'emerald' | 'phone' | 'clear';
export type WidgetPlan = {
  look: WidgetLook;
  /** The big number counts down to the next time. If not, it is that time. */
  countdown: boolean;
  /** Sentences, with {} where a name or a time goes. */
  words: { left: string; at: string; open: string; prayed: string };
  /** Each day with its five prayers. The last number is 1 when the prayer was marked as prayed. */
  days: { date: string; prayers: [name: string, time: string, prayed: 0 | 1][] }[];
  /** Every coming time, sunrise included: when, on which day, which of the five (-1 is sunrise), its name and clock time. */
  times: [at: number, day: number, prayer: number, name: string, time: string][];
};
export type WidgetInput = {
  place: Place; calc: Calc; names: Names; h24: boolean; hijriAdjust: number; look: WidgetLook; countdown: boolean;
  prayed: (date: string, prayer: Prayer) => boolean;
  /** Puts the app's language to a sentence. */
  say: (text: string) => string;
};

export function widgetPlan({ place, calc, names, h24, hijriAdjust, look, countdown, prayed, say }: WidgetInput, from: number, days: number): WidgetPlan {
  const clock = (ms: number) => clockText(ms, place.tz, h24);
  const { y, m, d } = clockAt(from, place.tz);
  const plan: WidgetPlan = { look, countdown, words: { left: say('{} in'), at: say('at {}'), open: say('Open Taqwa'), prayed: say('Prayed') }, days: [], times: [] };
  for (let i = 0; i <= days; i++) {
    const day: Day = addDays({ y, m, d }, i);
    const h = toHijri(day, hijriAdjust);
    const at = timesFor(place, day, calc, h.m === 9);
    // Beside the name of its prayer, a time is clear without AM or PM.
    plan.days.push({ date: `${h.d} ${say(HIJRI_MONTHS[h.m - 1])}`, prayers: PRAYERS.map((p) => [prayerName(names, p, day), clock(at[p])[0], prayed(dayKey(day), p) ? 1 : 0]) });
    for (const k of TIMES) if (at[k] > from) plan.times.push([at[k], i, (PRAYERS as readonly string[]).indexOf(k), prayerName(names, k, day), clock(at[k]).join(' ').trim()]);
  }
  return plan;
}

/** The colors of each look. The same ones are in modules/widget/android/src/main/res/values. */
export type WidgetColors = { paper: string; edge: string; lamp: string; text: string; soft: string; here: string };
export const WIDGET_COLORS: Record<'emerald' | 'light' | 'dark' | 'clear', WidgetColors> = {
  emerald: { paper: '#064E3B', edge: '#A7C4AE73', lamp: '#D6B56D', text: '#FAF8F0', soft: '#C5D8CB', here: '#FFFFFF1F' },
  light: { paper: '#FAF8F0', edge: '#D5DCCF', lamp: '#0B6B50', text: '#202B26', soft: '#55635B', here: '#E2ECE1' },
  dark: { paper: '#10291F', edge: '#2B4A3E', lamp: '#D6B56D', text: '#F1EEE2', soft: '#A9BDB0', here: '#1F3C32' },
  clear: { paper: '#00000073', edge: '#FFFFFF80', lamp: '#EBCB8B', text: '#FFFFFF', soft: '#FFFFFFF0', here: '#FFFFFF29' },
};
