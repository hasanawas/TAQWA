import umalqura from '@umalqura/core';
import { addDays, type Day } from './time.ts';

export type Hijri = { y: number; m: number; d: number };

export const HIJRI_MONTHS = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah',
  'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhul-Qa'dah", 'Dhul-Hijjah',
];
export const HIJRI_MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
];

// Node and Metro disagree on whether a CommonJS default export is already unwrapped.
const library = ((umalqura as unknown as { default?: typeof umalqura }).default ?? umalqura) as typeof umalqura;
const core = library.$;

// Countries that usually start the month by local moon sighting a day after Saudi Arabia.
const ONE_DAY_LATER = new Set(['LK', 'IN', 'PK', 'BD', 'NP', 'MA', 'MM']);
export const hijriAdjustFor = (country: string) => (ONE_DAY_LATER.has(country) ? -1 : 0);

/** Umm al-Qura date of a calendar day, moved by the user's adjustment in days. */
export function toHijri(day: Day, adjust = 0): Hijri {
  const d = addDays(day, adjust);
  const { hy, hm, hd } = core.gregorianToHijri(new Date(d.y, d.m - 1, d.d, 12));
  return { y: hy, m: hm, d: hd };
}

export function fromHijri(h: Hijri, adjust = 0): Day {
  const { gy, gm, gd } = core.hijriToGregorian(h.y, h.m, h.d); // gm counts from 0
  return addDays({ y: gy, m: gm + 1, d: gd }, -adjust);
}

export const hijriMonthLength = (y: number, m: number): number => core.getDaysInMonth(y, m);
export const nextHijriMonth = (y: number, m: number, by: number) => {
  const i = y * 12 + (m - 1) + by;
  return { y: Math.floor(i / 12), m: (i % 12) + 1 };
};

export type KeyDay = { m: number; d: number; name: string; about: string; to?: number; /** A page of the guide about it. */ more?: [title: string, go: string] };
export const KEY_DAYS: KeyDay[] = [
  { m: 1, d: 1, name: 'Islamic new year', about: 'The first day of Muharram, one of the four sacred months.' },
  { m: 1, d: 10, name: 'Ashura', about: 'Fasting this day is recommended, together with the 9th. It wipes out the minor sins of the year before (Sahih Muslim 1162).' },
  { m: 9, d: 1, name: 'Ramadan begins', about: 'The month of fasting, in which the Quran was sent down (Quran 2:185).', more: ['Ramadan timetable', '/ramadan'] },
  { m: 9, d: 21, to: 29, name: 'Last ten nights', about: 'Look for Laylat al-Qadr in the odd nights of the last ten (Sahih al-Bukhari 2017).', more: ['Dua for the Night of Decree', '/dua/201'] },
  { m: 10, d: 1, name: 'Eid al-Fitr', about: 'The feast after Ramadan. Fasting is not allowed today, and Zakat al-Fitr is given before the prayer.', more: ['The Eid prayer', '/guide/eid'] },
  { m: 12, d: 1, to: 9, name: 'First ten days of Dhul-Hijjah', about: 'No days are better for good deeds than these (Sahih al-Bukhari 969).' },
  { m: 12, d: 8, to: 13, name: 'Days of Hajj', about: 'The pilgrims go to Mina, Arafah and Muzdalifah, and back to Makkah.', more: ['Hajj, day by day', '/guide/hajj'] },
  { m: 12, d: 9, name: 'Day of Arafah', about: 'Fasting is recommended for those not on Hajj. It wipes out the minor sins of two years (Sahih Muslim 1162).' },
  { m: 12, d: 10, name: 'Eid al-Adha', about: 'The feast of sacrifice. Fasting is not allowed today.', more: ['The Eid prayer', '/guide/eid'] },
  { m: 12, d: 11, to: 13, name: 'Days of Tashriq', about: 'Days of eating, drinking and remembering Allah (Sahih Muslim 1141). Fasting is not allowed.' },
];

/** Every special day that a Hijri date falls on. */
export const keyDaysOn = (h: Hijri) => KEY_DAYS.filter((k) => k.m === h.m && h.d >= k.d && h.d <= (k.to ?? k.d));
export const isRamadan = (h: Hijri) => h.m === 9;
/** The 13th, 14th and 15th, except 13 Dhul-Hijjah when fasting is not allowed. */
export const isWhiteDay = (h: Hijri) => h.d >= 13 && h.d <= 15 && !(h.m === 12 && h.d === 13);
export const noFasting = (h: Hijri) => (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);
