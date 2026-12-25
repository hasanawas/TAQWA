// Which days are good to fast, and which are not allowed.
import { isRamadan, isWhiteDay, noFasting, toHijri, type Hijri } from './hijri.ts';
import { addDays, weekday, type Day } from './time.ts';

export type Good = { name: string; about: string };
/** Why a day is good to fast, or nothing. Ramadan is a duty and not listed here. */
export function goodToFast(day: Day, h: Hijri): Good | undefined {
  if (noFasting(h) || isRamadan(h)) return undefined;
  if (h.m === 12 && h.d === 9) return { name: 'Day of Arafah', about: 'The day of Arafah. Fasting is recommended if you are not on Hajj.' };
  if (h.m === 1 && h.d === 10) return { name: 'Ashura', about: 'Ashura. Fasting it is recommended, together with the 9th.' };
  if (h.m === 1 && h.d === 9) return { name: 'The day before Ashura', about: 'The day before Ashura. Fast both if you can.' };
  if (h.m === 12 && h.d < 9) return { name: 'First days of Dhul-Hijjah', about: 'One of the first days of Dhul-Hijjah, the best days for good deeds.' };
  if (isWhiteDay(h)) return { name: 'White day', about: 'A white day. The Prophet ﷺ advised fasting the 13th, 14th and 15th.' };
  const w = weekday(day);
  if (w === 1 || w === 4) return { name: w === 1 ? 'Monday' : 'Thursday', about: 'The Prophet ﷺ used to fast on Mondays and Thursdays.' };
  return undefined;
}

/** The next good days, beginning with `from`. */
export function goodDays(from: Day, adjust: number, n: number): { day: Day; h: Hijri; good: Good }[] {
  const out: { day: Day; h: Hijri; good: Good }[] = [];
  for (let i = 0; out.length < n && i < 120; i++) {
    const day = addDays(from, i);
    const h = toHijri(day, adjust);
    const good = goodToFast(day, h);
    if (good) out.push({ day, h, good });
  }
  return out;
}
