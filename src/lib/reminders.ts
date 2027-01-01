// Works out when every reminder is due. Nothing here touches the phone, so the
// app can show the exact list of what is coming before anything is scheduled.
import { count, t } from '../i18n/index.ts';
import { HIJRI_MONTHS, hijriMonthLength, isRamadan, isWhiteDay, noFasting, toHijri, type Hijri } from './hijri.ts';
import { jamaahAt, prayerName, timesFor, type Calc, type DayTimes, type Jamaah, type Names, type Place, type Prayer, type TimeKey } from './prayer.ts';
import { sunnahById, sunnahLine, sunnahTitle, type SunnahId } from './sunnah.ts';
import { placeName } from './cities.ts';
import { addDays, clockAt, clockText, dayKey, daysInMonth, MIN, minutesText, momentOf, MONTHS, parseKey, SHORT_DAYS, weekday, WEEKDAYS, type Day } from './time.ts';

export type Anchor = TimeKey | 'duhaStart' | 'midnight' | 'lastThird' | 'jamaah';
export type When = { type: 'clock'; minutes: number } | { type: 'prayer'; anchor: Anchor; offset: number };
export type Repeat =
  | { type: 'days'; days: number[] } // 0 is Sunday. An empty list means every day.
  | { type: 'ramadan' }
  | { type: 'lastTen' }
  | { type: 'whiteDays' }
  | { type: 'ashura' }
  | { type: 'arafah' }
  | { type: 'hijri'; m: number; d: number } // every year
  | { type: 'monthly'; d: number }
  | { type: 'once'; date: string };

/** 'own' is a sound the user picked in the settings of an Android phone. */
export type Sound = 'default' | 'soft' | 'own' | 'none';
export type Group = 'prayer' | 'sunnah' | 'daily' | 'friday' | 'fasting' | 'good' | 'own';
/** Texts that change every day. */
export type Fill = 'hadith' | 'name';

export type Reminder = {
  id: string;
  group: Group;
  /** Set for reminders about one of the daily prayers. Their text is written when they are planned. */
  prayer?: Prayer | 'sunrise';
  /** Set for voluntary prayers. Their text is written when they are planned too. */
  sunnah?: SunnahId;
  fill?: Fill;
  title: string;
  body: string;
  on: boolean;
  when: When;
  repeat: Repeat;
  /** Remind on the day before the matching day, as with fasting. */
  dayBefore?: boolean;
  /** Stay quiet when the prayer is already marked as prayed. */
  skipIfPrayed?: boolean;
  sound: Sound;
  vibrate: boolean;
  opens: string;
};

export type Planned = { at: number; id: string; title: string; body: string; sound: Sound; vibrate: boolean; opens: string };

export type PlanInput = {
  reminders: Reminder[];
  place: Place;
  calc: Calc;
  hijriAdjust: number;
  jamaah: Partial<Record<Prayer, Jamaah>>;
  names: Names;
  h24: boolean;
  /** Dates (YYYY-MM-DD) on which every reminder stays quiet, up to and including this one. */
  pausedUntil: string | null;
  /** Dates on which nothing about praying or fasting rings. */
  rest?: (date: string) => boolean;
  /** `2026-12-25|asr` for each prayer already prayed. */
  prayed: Set<string>;
  /** Hours in which nothing rings, unless it is the time of a prayer and `keepPrayers` is on. */
  quiet?: Quiet;
  /** Name the Sunnah prayers inside the prayer reminder, so they need no notification of their own. */
  sunnahNote?: boolean;
  /** The day's hadith or name, for reminders that carry it. */
  fill?: (what: Fill, day: Day) => { title: string; body: string };
};
export type Quiet = { on: boolean; from: number; to: number; keepPrayers: boolean };

/** Whether a clock time falls in the quiet hours, which may run past midnight. */
export const inQuiet = (q: Quiet, minutes: number) =>
  q.from <= q.to ? minutes >= q.from && minutes < q.to : minutes >= q.from || minutes < q.to;

export function repeats(r: Repeat, day: Day, h: Hijri): boolean {
  switch (r.type) {
    case 'days':
      return r.days.length === 0 || r.days.includes(weekday(day));
    case 'ramadan':
      return isRamadan(h);
    case 'lastTen':
      return isRamadan(h) && h.d >= 21;
    case 'whiteDays':
      return isWhiteDay(h);
    case 'ashura':
      return h.m === 1 && (h.d === 9 || h.d === 10);
    case 'arafah':
      return h.m === 12 && h.d === 9;
    // In a shorter month, the last day stands in for the 30th or 31st.
    case 'hijri':
      return h.m === r.m && h.d === Math.min(r.d, hijriMonthLength(h.y, h.m));
    case 'monthly':
      return day.d === Math.min(r.d, daysInMonth(day.y, day.m));
    case 'once':
      return r.date === dayKey(day);
  }
}

const span = (n: number) =>
  n < 60 ? count(n, '1 minute', '{n} minutes') : n % 60 ? t('{h} h {m} min', { h: Math.floor(n / 60), m: n % 60 }) : count(n / 60, '1 hour', '{n} hours');

/** The words of a prayer reminder, unless the user wrote their own. */
export function prayerText(r: Reminder, names: Names, adhan: number, place: Place, h24: boolean, day: Day, sunnahNote = false) {
  const friday = weekday(day) === 5;
  const name = prayerName(names, r.prayer as TimeKey, day);
  const time = clockText(adhan, place.tz, h24).join(' ').trim();
  const offset = r.when.type === 'prayer' ? r.when.offset : 0;
  const words = { name, time, place: placeName(place), span: span(Math.abs(offset)) };
  if (r.skipIfPrayed) return { title: t('Have you prayed {name}?', words), body: t('Its time ends in {span}. Mark it in the app and this reminder stays quiet.', words) };
  if (r.when.type === 'prayer' && r.when.anchor === 'jamaah') {
    return offset < 0
      ? { title: t("{name} jama'ah in {span}", words), body: t('At your mosque. {name} began at {time}.', words) }
      : { title: t("{name} jama'ah now", words), body: t('At your mosque.') };
  }
  if (offset < 0) return { title: t('{name} in {span}', words), body: t('{name} is at {time} in {place}.', words) };
  if (offset > 0) return { title: t('{span} since {name} began', words), body: t('{name} was at {time} in {place}.', words) };
  if (r.prayer === 'sunrise') return { title: `${name}, ${time}`, body: t('The time for {fajr} has ended in {place}.', { fajr: names.fajr, place: placeName(place) }) };
  const sunnah = sunnahNote ? sunnahLine(r.prayer as Prayer, friday) : '';
  return { title: `${name}, ${time}`, body: `${t('It is time to pray {name} in {place}.', words)}${sunnah ? ` ${sunnah}` : ''}` };
}

/** The words of a reminder for a voluntary prayer. */
export function sunnahText(id: SunnahId, names: Record<TimeKey, string>) {
  const s = sunnahById(id)!;
  const title = sunnahTitle(s, names);
  return { title: s.prayer ? t('Sunnah: {what}', { what: title[0].toLowerCase() + title.slice(1) }) : title, body: `${t(s.rakahs)}. ${t(s.about)}` };
}

const ENDS: Record<Prayer, keyof DayTimes> = { fajr: 'sunrise', dhuhr: 'asr', asr: 'maghrib', maghrib: 'isha', isha: 'midnight' };
export const endOf = (p: Prayer, times: DayTimes) => times[ENDS[p]];
export const endAnchor = (p: Prayer) => ENDS[p] as Anchor;

/** Reminders that come back so seldom that a full phone must not leave them out. */
const isRare = (r: Repeat) => r.type !== 'days' && r.type !== 'ramadan';
/** The first `limit` of a plan. The last places are kept for rare reminders that come later. */
export function fitted(all: Planned[], reminders: Reminder[], limit: number): Planned[] {
  if (all.length <= limit) return all;
  const rare = new Set(reminders.filter((r) => isRare(r.repeat)).map((r) => r.id));
  const later = all.slice(limit).filter((p) => rare.has(p.id)).slice(0, Math.floor(limit / 6));
  return [...all.slice(0, limit - later.length), ...later];
}

/** Everything due after `from`, soonest first. */
export function plan(input: PlanInput, from: number, days: number, limit = Infinity): Planned[] {
  const { place, calc, hijriAdjust, names, h24 } = input;
  const active = input.reminders.filter((r) => r.on);
  const out: Planned[] = [];
  if (!active.length) return out;
  const start = clockAt(from, place.tz);
  // Start from yesterday, because the last third of last night may still be ahead.
  for (let i = -1; i <= days; i++) {
    const day = addDays(start, i);
    const h = toHijri(day, hijriAdjust);
    const times = timesFor(place, day, calc, isRamadan(h));
    for (const r of active) {
      const target = r.dayBefore ? addDays(day, 1) : day;
      const hTarget = r.dayBefore ? toHijri(target, hijriAdjust) : h;
      if (!repeats(r.repeat, target, hTarget)) continue;
      if (r.group === 'fasting' && noFasting(hTarget)) continue;
      // In Ramadan nobody has to be asked to fast tomorrow.
      if (r.group === 'fasting' && isRamadan(hTarget) && r.repeat.type !== 'ramadan' && r.repeat.type !== 'lastTen') continue;
      if (r.skipIfPrayed && input.prayed.has(`${dayKey(day)}|${r.prayer}`)) continue;
      // The last ten nights are also for those who do not fast.
      if ((r.prayer || r.sunnah || (r.group === 'fasting' && r.repeat.type !== 'lastTen')) && input.rest?.(dayKey(day))) continue;
      let at: number;
      if (r.when.type === 'clock') at = momentOf(day, r.when.minutes, place.tz);
      else if (r.when.anchor === 'jamaah') {
        const j = input.jamaah[r.prayer as Prayer];
        if (!j?.on) continue;
        at = jamaahAt(j, times[r.prayer as Prayer], day, place.tz) + r.when.offset * MIN;
      } else at = times[r.when.anchor] + r.when.offset * MIN;
      if (!Number.isFinite(at) || at <= from) continue;
      const c = clockAt(at, place.tz);
      if (input.pausedUntil && dayKey(c) <= input.pausedUntil) continue;
      const isTime = !!r.prayer && r.when.type === 'prayer' && r.when.anchor === r.prayer && r.when.offset === 0;
      if (input.quiet?.on && inQuiet(input.quiet, c.h * 60 + c.min) && !(isTime && input.quiet.keepPrayers)) continue;
      const auto =
        r.prayer ? prayerText(r, names, times[r.prayer], place, h24, day, input.sunnahNote)
        : r.sunnah ? sunnahText(r.sunnah, names)
        : r.fill && input.fill ? input.fill(r.fill, day)
        : undefined;
      // Ready-made reminders have English words, which t() knows. It leaves the user's own words alone.
      out.push({ at, id: r.id, title: t(r.title) || auto?.title || '', body: t(r.body) || auto?.body || '', sound: r.sound, vibrate: r.vibrate, opens: r.opens });
    }
  }
  out.sort((a, b) => a.at - b.at);
  return out.length > limit ? out.slice(0, limit) : out;
}

export const DAY_SETS = { everyDay: [] as number[], weekdays: [1, 2, 3, 4, 5], weekend: [0, 6] };

const base = { on: false, sound: 'default' as Sound, vibrate: true };
const prayers: (Prayer | 'sunrise')[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const everyDay: Repeat = { type: 'days', days: [] };

/** Reminders about the prayers. The user can change, switch off or add to all of them. */
export const prayerReminders = (): Reminder[] => [
  ...prayers.map((p): Reminder => ({
    ...base, id: p, group: 'prayer', prayer: p, title: '', body: '', on: p !== 'sunrise', when: { type: 'prayer', anchor: p, offset: 0 }, repeat: everyDay, opens: '/',
  })),
  ...prayers.filter((p): p is Prayer => p !== 'sunrise').flatMap((p): Reminder[] => [
    { ...base, id: `${p}-before`, group: 'prayer', prayer: p, title: '', body: '', when: { type: 'prayer', anchor: p, offset: -15 }, repeat: everyDay, opens: '/' },
    { ...base, id: `${p}-jamaah`, group: 'prayer', prayer: p, title: '', body: '', when: { type: 'prayer', anchor: 'jamaah', offset: -10 }, repeat: everyDay, opens: '/' },
    { ...base, id: `${p}-end`, group: 'prayer', prayer: p, title: '', body: '', skipIfPrayed: true, when: { type: 'prayer', anchor: endAnchor(p), offset: -30 }, repeat: everyDay, opens: '/' },
  ]),
];

const sunnah = (id: SunnahId, anchor: Anchor, offset: number, days: number[] = []): Reminder => ({
  ...base, id, group: 'sunnah', sunnah: id, title: '', body: '', when: { type: 'prayer', anchor, offset }, repeat: { type: 'days', days }, opens: '/guide/voluntary',
});
const NOT_FRIDAY = [0, 1, 2, 3, 4, 6];
export const sunnahReminders = (): Reminder[] => [
  sunnah('sunnah-fajr', 'fajr', 5),
  sunnah('sunnah-dhuhr', 'dhuhr', 5, NOT_FRIDAY),
  sunnah('sunnah-dhuhr2', 'dhuhr', 30, NOT_FRIDAY),
  sunnah('sunnah-jumuah', 'dhuhr', 60, [5]),
  sunnah('sunnah-asr', 'asr', 5),
  sunnah('sunnah-maghrib', 'maghrib', 15),
  sunnah('sunnah-isha', 'isha', 30),
  sunnah('witr', 'isha', 90),
  sunnah('duha', 'duhaStart', 60),
  sunnah('tahajjud', 'lastThird', 0),
];

/** Ready-made ideas. They sit in the reminders list, switched off until the user wants them. */
export const ideaReminders = (): Reminder[] => [
  { ...base, id: 'hadith', group: 'daily', fill: 'hadith', title: '', body: '', when: { type: 'clock', minutes: 8 * 60 }, repeat: everyDay, opens: '/hadith' },
  { ...base, id: 'name', group: 'daily', fill: 'name', title: '', body: '', when: { type: 'clock', minutes: 8 * 60 }, repeat: everyDay, opens: '/names' },
  { ...base, id: 'morning', group: 'daily', title: 'Morning adhkar', body: 'Begin the day with the remembrance of Allah.', when: { type: 'prayer', anchor: 'fajr', offset: 30 }, repeat: everyDay, opens: '/adhkar/morning' },
  { ...base, id: 'evening', group: 'daily', title: 'Evening adhkar', body: 'Close the day with the remembrance of Allah.', when: { type: 'prayer', anchor: 'asr', offset: 30 }, repeat: everyDay, opens: '/adhkar/evening' },
  { ...base, id: 'quran', group: 'daily', title: 'Read the Quran', body: 'Pick up where you stopped. Even a few ayahs count.', when: { type: 'clock', minutes: 20 * 60 + 30 }, repeat: everyDay, opens: '/quran' },
  { ...base, id: 'memorise', group: 'daily', title: 'Keep the Quran in your heart', body: 'Say from memory what you have learned.', when: { type: 'prayer', anchor: 'fajr', offset: 45 }, repeat: everyDay, opens: '/memorise' },
  { ...base, id: 'mulk', group: 'daily', title: 'Surah Al-Mulk', body: 'Thirty ayahs before you sleep.', when: { type: 'clock', minutes: 21 * 60 + 45 }, repeat: everyDay, opens: '/reader?s=67&a=1' },
  { ...base, id: 'sleep', group: 'daily', title: 'Duas before sleep', body: 'A few words before you rest.', when: { type: 'clock', minutes: 22 * 60 }, repeat: everyDay, opens: '/adhkar/sleep' },
  { ...base, id: 'kahf', group: 'friday', title: 'Surah Al-Kahf', body: 'It is Friday.', when: { type: 'clock', minutes: 9 * 60 }, repeat: { type: 'days', days: [5] }, opens: '/reader?s=18&a=1' },
  { ...base, id: 'jumuah', group: 'friday', title: "Get ready for Jumu'ah", body: 'Take a bath, wear clean clothes and go early.', when: { type: 'prayer', anchor: 'dhuhr', offset: -60 }, repeat: { type: 'days', days: [5] }, opens: '/' },
  { ...base, id: 'salawat', group: 'friday', title: 'Salawat on the Prophet ﷺ', body: 'Send many blessings on him on Friday.', when: { type: 'clock', minutes: 14 * 60 }, repeat: { type: 'days', days: [5] }, opens: '/tasbih' },
  { ...base, id: 'hour', group: 'friday', title: 'Dua before Maghrib', body: 'Many scholars place the Friday hour of answered dua here.', when: { type: 'prayer', anchor: 'maghrib', offset: -45 }, repeat: { type: 'days', days: [5] }, opens: '/duas' },
  { ...base, id: 'monthu', group: 'fasting', title: 'Fast tomorrow?', body: 'The Prophet ﷺ used to fast on Mondays and Thursdays.', when: { type: 'prayer', anchor: 'isha', offset: 30 }, repeat: { type: 'days', days: [1, 4] }, dayBefore: true, opens: '/fasting' },
  { ...base, id: 'white', group: 'fasting', title: 'White day tomorrow', body: 'Fasting the 13th, 14th and 15th of each month is recommended.', when: { type: 'prayer', anchor: 'isha', offset: 30 }, repeat: { type: 'whiteDays' }, dayBefore: true, opens: '/fasting' },
  { ...base, id: 'ashura', group: 'fasting', title: 'Ashura fast tomorrow', body: 'The 9th and 10th of Muharram.', when: { type: 'prayer', anchor: 'maghrib', offset: 30 }, repeat: { type: 'ashura' }, dayBefore: true, opens: '/fasting' },
  { ...base, id: 'arafah', group: 'fasting', title: 'Tomorrow is the day of Arafah', body: 'Fasting it is recommended if you are not on Hajj.', when: { type: 'prayer', anchor: 'maghrib', offset: 30 }, repeat: { type: 'arafah' }, dayBefore: true, opens: '/fasting' },
  { ...base, id: 'suhoor', group: 'fasting', title: 'Suhoor', body: 'Eat before Fajr begins. There is blessing in it.', when: { type: 'prayer', anchor: 'fajr', offset: -45 }, repeat: { type: 'ramadan' }, opens: '/ramadan' },
  { ...base, id: 'iftar', group: 'fasting', title: 'Iftar soon', body: 'Ten minutes to Maghrib. A good time for dua.', when: { type: 'prayer', anchor: 'maghrib', offset: -10 }, repeat: { type: 'ramadan' }, opens: '/dua/69' },
  { ...base, id: 'lastten', group: 'fasting', title: 'One of the last ten nights', body: 'Look for Laylat al-Qadr.', when: { type: 'prayer', anchor: 'isha', offset: 60 }, repeat: { type: 'lastTen' }, dayBefore: true, opens: '/dua/201' },
  { ...base, id: 'tarawih', group: 'fasting', title: 'Tarawih', body: 'The night prayer of Ramadan.', when: { type: 'prayer', anchor: 'isha', offset: 15 }, repeat: { type: 'ramadan' }, dayBefore: true, opens: '/guide/voluntary' },
  { ...base, id: 'charity', group: 'good', title: 'Give something today', body: 'A small amount, given often.', when: { type: 'clock', minutes: 10 * 60 }, repeat: { type: 'days', days: [5] }, opens: '/' },
  { ...base, id: 'parents', group: 'good', title: 'Call your parents', body: 'Or make dua for them.', when: { type: 'clock', minutes: 17 * 60 }, repeat: { type: 'days', days: [6] }, opens: '/' },
  { ...base, id: 'forgive', group: 'good', title: 'Ask for forgiveness', body: 'Say astaghfirullah a few times.', when: { type: 'clock', minutes: 16 * 60 }, repeat: everyDay, opens: '/tasbih' },
  { ...base, id: 'neighbour', group: 'good', title: 'A kind act for a neighbour', body: 'A greeting, a dish of food or a helping hand.', when: { type: 'clock', minutes: 11 * 60 }, repeat: { type: 'days', days: [0] }, opens: '/' },
  { ...base, id: 'reflect', group: 'good', title: 'Look back on your day', body: 'Thank Allah for one thing and ask forgiveness for one thing.', when: { type: 'clock', minutes: 21 * 60 + 30 }, repeat: everyDay, opens: '/' },
];

export const defaultReminders = (): Reminder[] => [...prayerReminders(), ...sunnahReminders(), ...ideaReminders()];

/** The name a reminder has in lists. */
export function nameOf(r: Reminder, names: Record<TimeKey, string>): string {
  if (r.title) return t(r.title);
  if (r.sunnah) return sunnahTitle(sunnahById(r.sunnah)!, names);
  if (r.fill === 'hadith') return t('Hadith of the day');
  if (r.fill === 'name') return t('A name of Allah');
  return r.prayer ? names[r.prayer] : t('Reminder');
}

/** "30 minutes after Fajr" or "8:00 AM". */
export function whenText(w: When, names: Record<TimeKey, string>, h24: boolean, prayer = ''): string {
  if (w.type === 'clock') return minutesText(w.minutes, h24).join(' ').trim();
  if (w.offset === 0 && w.anchor === 'lastThird') return t('When the last third begins');
  if (w.offset === 0 && w.anchor === 'duhaStart') return t('When the duha time begins');
  const what = {
    ...names, duhaStart: t('the duha time begins'), midnight: t('the middle of the night'), lastThird: t('the last third of the night'), jamaah: t("{name} jama'ah", { name: prayer }).trim(),
  }[w.anchor];
  const time = span(Math.abs(w.offset));
  return w.offset === 0 ? t('At {what}', { what }) : w.offset < 0 ? t('{time} before {what}', { time, what }) : t('{time} after {what}', { time, what });
}

export function repeatText(r: Repeat, dayBefore = false): string {
  const eve = (what: string) => t('The evening before {what}', { what });
  const on = (what: string) => (dayBefore ? eve(what) : t('On {what}', { what }));
  switch (r.type) {
    case 'days': {
      if (!r.days.length || r.days.length === 7) return t('Every day');
      const missing = [0, 1, 2, 3, 4, 5, 6].find((d) => !r.days.includes(d))!;
      const text =
        r.days.length === 1 ? t('{day}s', { day: t(WEEKDAYS[r.days[0]]) })
        : r.days.length === 6 ? t('Every day but {day}', { day: t(WEEKDAYS[missing]) })
        : [...r.days].sort((a, b) => a - b).map((d) => t(SHORT_DAYS[d])).join(', ');
      return dayBefore ? eve(text) : text;
    }
    case 'ramadan': return t('In Ramadan');
    case 'lastTen': return t('In the last ten nights of Ramadan');
    case 'whiteDays': return on(t('the 13th, 14th and 15th'));
    case 'ashura': return on(t('the 9th and 10th of Muharram'));
    case 'arafah': return on(t('the day of Arafah'));
    case 'hijri': {
      const what = `${r.d} ${t(HIJRI_MONTHS[r.m - 1])}`;
      return dayBefore ? eve(what) : t('Every year on {what}', { what });
    }
    case 'monthly': return dayBefore ? eve(t('day {n} of every month', { n: r.d })) : t('On day {n} of every month', { n: r.d });
    case 'once': {
      const { y, m, d } = parseKey(r.date);
      const what = `${d} ${t(MONTHS[m - 1])} ${y}`;
      return dayBefore ? eve(what) : t('Only on {what}', { what });
    }
  }
}
