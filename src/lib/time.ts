// Dates and clock times in the time zone of the chosen place, which may differ
// from the phone's own zone when someone checks another city.
import { t } from '../i18n/index.ts';

export type Day = { y: number; m: number; d: number }; // m is 1 to 12

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(tz: string) {
  let f = formatters.get(tz);
  if (!f) {
    const options: Intl.DateTimeFormatOptions = {
      hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    };
    try {
      f = new Intl.DateTimeFormat('en-US', { ...options, timeZone: tz });
    } catch {
      f = new Intl.DateTimeFormat('en-US', options);
    }
    formatters.set(tz, f);
  }
  return f;
}

export type Clock = Day & { h: number; min: number; s: number };

/** The calendar date and clock time that people at `tz` see at the moment `ms`. */
export function clockAt(ms: number, tz: string): Clock {
  const p: Record<string, number> = {};
  for (const { type, value } of formatter(tz).formatToParts(new Date(ms))) p[type] = +value;
  return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, min: p.minute, s: p.second };
}

/** The moment when a clock at `tz` shows this date and time. */
export function momentOf(day: Day, minutes: number, tz: string): number {
  const wanted = Date.UTC(day.y, day.m - 1, day.d) + minutes * MIN;
  let ms = wanted;
  for (let i = 0; i < 2; i++) {
    const c = clockAt(ms, tz);
    ms += wanted - Date.UTC(c.y, c.m - 1, c.d, c.h, c.min, c.s);
  }
  return ms;
}

export const addDays = (day: Day, n: number): Day => {
  const d = new Date(Date.UTC(day.y, day.m - 1, day.d + n));
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
};
export const daysBetween = (a: Day, b: Day) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY);
/** 0 is Sunday. */
export const weekday = (day: Day) => new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const dayKey = (d: Day) => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
export const parseKey = (key: string): Day => {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
};
export const sameDay = (a: Day, b: Day) => a.y === b.y && a.m === b.m && a.d === b.d;

export function deviceZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** "3:32 PM" as its two parts, or "15:32" with an empty second part. */
export function clockText(ms: number, tz: string, h24: boolean): [string, string] {
  if (!Number.isFinite(ms)) return ['--:--', ''];
  // Prayer times fall on whole minutes. Adding half a minute rounds any that do not.
  const { h, min } = clockAt(ms + 30_000 - ((ms + 30_000) % MIN), tz);
  return minutesText(h * 60 + min, h24);
}
export function minutesText(total: number, h24: boolean): [string, string] {
  const min = ((Math.round(total) % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60);
  const mm = String(min % 60).padStart(2, '0');
  return h24 ? [`${String(h).padStart(2, '0')}:${mm}`, ''] : [`${h % 12 || 12}:${mm}`, t(h < 12 ? 'AM' : 'PM')];
}
/** The two parts in one piece, "3:32 PM", which a line never breaks. */
export const hourText = (total: number, h24: boolean) => minutesText(total, h24).join('\u00a0').trim();
export const timeText = (ms: number, tz: string, h24: boolean) => clockText(ms, tz, h24).join('\u00a0').trim();

/** Time left, as "1:24:09" in the last hours or "24:09" in the last hour. */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${+mm}:${ss}`;
}
/** Time left in words that read well in a sentence: "1 h 24 min". */
export function inWords(ms: number): string {
  const total = Math.max(0, Math.round(ms / MIN));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return t('{n} min', { n: m });
  return m ? t('{h} h {m} min', { h, m }) : t('{n} h', { n: h });
}

const SATURDAY = 'AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' ');
const SUNDAY = 'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(' ');
/** The day a week begins on in a country, from Unicode CLDR. 0 is Sunday. */
export const weekStartIn = (country: string) => (SATURDAY.includes(country) ? 6 : SUNDAY.includes(country) ? 0 : country === 'MV' ? 5 : 1);

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** For lists of days, and for narrow columns. */
export const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const TINY_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "8 Feb", for a line of a list. */
export const shortDay = (d: Day) => `${d.d}\u00a0${t(SHORT_MONTHS[d.m - 1])}`;
