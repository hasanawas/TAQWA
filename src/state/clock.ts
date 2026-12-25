import { getCalendars } from 'expo-localization';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { toHijri, type Hijri } from '../lib/hijri.ts';
import { current, timesFor, type Calc, type Current, type DayTimes, type Names, type Place } from '../lib/prayer.ts';
import { addDays, clockAt, dayKey, deviceZone, sameDay, weekStartIn, type Day } from '../lib/time.ts';
import { hijriAdjust, useApp, type State } from './store';

// One shared timer per rhythm, so every clock on screen changes together.
function ticker(every: number) {
  let now = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const beat = () => {
    now = Date.now();
    listeners.forEach((l) => l());
    timer = setTimeout(beat, every - (Date.now() % every) + 5);
  };
  AppState.addEventListener('change', (s) => {
    if (s !== 'active' || !listeners.size) return;
    clearTimeout(timer);
    beat();
  });
  return {
    subscribe: (l: () => void) => {
      if (!listeners.size) {
        now = Date.now();
        timer = setTimeout(beat, every - (Date.now() % every) + 5);
      }
      listeners.add(l);
      return () => {
        listeners.delete(l);
        if (!listeners.size) clearTimeout(timer);
      };
    },
    read: () => now,
  };
}
const seconds = ticker(1000);
const minutes = ticker(60_000);

/** For testing on the web: ?now=2026-12-25T18:20 shows the app at that moment. */
let shift = 0;
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const asked = new URLSearchParams(window.location.search).get('now');
  if (asked && !Number.isNaN(Date.parse(asked))) shift = Date.parse(asked) - Date.now();
}
export const nowMs = () => Date.now() + shift;
export const useSeconds = () => useSyncExternalStore(seconds.subscribe, seconds.read, seconds.read) + shift;
export const useMinutes = () => useSyncExternalStore(minutes.subscribe, minutes.read, minutes.read) + shift;
/** Every second, or only every minute for somebody who asked their phone for less movement. */
export const useTicks = (calm: boolean) => {
  const clock = calm ? minutes : seconds;
  return useSyncExternalStore(clock.subscribe, clock.read, clock.read) + shift;
};

const cache = new Map<string, DayTimes>();
export function cachedTimes(place: Place, day: Day, calc: Calc, ramadan: boolean): DayTimes {
  const key = `${place.lat},${place.lon},${place.country}|${dayKey(day)}|${ramadan}|${JSON.stringify(calc)}`;
  let t = cache.get(key);
  if (!t) {
    if (cache.size > 400) cache.clear();
    t = timesFor(place, day, calc, ramadan);
    cache.set(key, t);
  }
  return t;
}

export type Now = {
  ms: number;
  place: Place;
  day: Day;
  key: string;
  hijri: Hijri;
  today: DayTimes;
  yesterday: DayTimes;
  tomorrow: DayTimes;
  current: Current;
  /** Times of any other date at this place. */
  on: (day: Day) => DayTimes;
};

// One object all day, so what is worked out from it is not worked out again every minute.
let theDay: Day = { y: 0, m: 0, d: 0 };

export function nowFor(ms: number, place: Place, calc: Calc, adjust: number, atMaghrib: boolean): Now {
  const c = clockAt(ms, place.tz);
  if (!sameDay(theDay, c)) theDay = { y: c.y, m: c.m, d: c.d };
  const day = theDay;
  const on = (d: Day) => cachedTimes(place, d, calc, toHijri(d, adjust).m === 9);
  const today = on(day);
  // Some people count the Islamic day from sunset.
  const hijri = toHijri(atMaghrib && ms >= today.maghrib ? addDays(day, 1) : day, adjust);
  const yesterday = on(addDays(day, -1));
  const tomorrow = on(addDays(day, 1));
  return { ms, place, day, key: dayKey(day), hijri, today, yesterday, tomorrow, current: current(ms, yesterday, today, tomorrow), on };
}

/** Today's date at the chosen place, or on the phone before a place is chosen. */
export function todayKey(place: Place | null): string {
  const c = clockAt(nowMs(), place?.tz ?? deviceZone());
  return dayKey(c);
}

/** Today's date at the chosen place, or on the phone before a place is chosen. */
export function useToday(): { day: Day; key: string; hijri: Hijri; now: Now | null } {
  const now = useNow();
  const ms = useMinutes();
  const adjust = useApp(hijriAdjust);
  if (now) return { day: now.day, key: now.key, hijri: now.hijri, now };
  const { y, m, d } = clockAt(ms, deviceZone());
  const day = { y, m, d };
  return { day, key: dayKey(day), hijri: toHijri(day, adjust), now };
}
/** The day a week begins on: the user's choice, or what is usual where they live. */
export function useWeekStart(): number {
  const country = useApp((s) => s.place?.country ?? '');
  const own = useApp((s) => s.look.week);
  return own === 'auto' ? weekStartIn(country) : own;
}

/** Everything about this moment at the chosen place, or null before a place is chosen. */
export function useNow(): Now | null {
  const ms = useMinutes();
  const place = useApp((s) => s.place);
  const calc = useApp((s) => s.calc);
  const adjust = useApp(hijriAdjust);
  const atMaghrib = useApp((s) => s.hijri.atMaghrib);
  const [, again] = useState(0);
  const now = place ? nowFor(ms, place, calc, adjust, atMaghrib) : null;
  const next = now?.current.next.at;
  // Minutes tick on the minute, and prayer times do too, but a hidden browser tab
  // can fall behind. Wake up exactly when the next time comes in.
  useEffect(() => {
    if (!next) return;
    const wait = next - nowMs();
    if (wait <= 0 || wait > 3_600_000) return;
    const id = setTimeout(() => again((n) => n + 1), wait + 50);
    return () => clearTimeout(id);
  }, [next]);
  return now;
}

const PRESETS: Record<string, { label: string; names: Names }> = {
  standard: { label: 'Fajr, Dhuhr, Asr', names: { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', jumuah: "Jumu'ah", asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' } },
  tamil: { label: 'ஸுபஹ், ளுஹர், அஸர்', names: { fajr: 'ஸுபஹ்', sunrise: 'சூரிய உதயம்', dhuhr: 'ளுஹர்', jumuah: 'ஜும்ஆ', asr: 'அஸர்', maghrib: 'மஃரிப்', isha: 'இஷா' } },
  sinhala: { label: 'සුබහ්, ලුහර්, අසර්', names: { fajr: 'සුබහ්', sunrise: 'හිරු උදාව', dhuhr: 'ලුහර්', jumuah: 'ජුම්ආ', asr: 'අසර්', maghrib: 'මග්රිබ්', isha: 'ඉෂා' } },
  srilanka: { label: 'Subah, Luhar, Asar', names: { fajr: 'Subah', sunrise: 'Sunrise', dhuhr: 'Luhar', jumuah: 'Jummah', asr: 'Asar', maghrib: 'Magrib', isha: 'Isha' } },
  southasia: { label: 'Fajr, Zuhr, Asr', names: { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Zuhr', jumuah: 'Jumma', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' } },
  malay: { label: 'Subuh, Zohor, Asar', names: { fajr: 'Subuh', sunrise: 'Syuruk', dhuhr: 'Zohor', jumuah: 'Jumaat', asr: 'Asar', maghrib: 'Maghrib', isha: 'Isyak' } },
  indonesian: { label: 'Subuh, Zuhur, Asar', names: { fajr: 'Subuh', sunrise: 'Terbit', dhuhr: 'Zuhur', jumuah: 'Jumat', asr: 'Asar', maghrib: 'Magrib', isha: 'Isya' } },
  turkish: { label: 'İmsak, Öğle, İkindi', names: { fajr: 'İmsak', sunrise: 'Güneş', dhuhr: 'Öğle', jumuah: 'Cuma', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı' } },
  arabic: { label: 'الفجر، الظهر، العصر', names: { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', jumuah: 'الجمعة', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' } },
};
export const NAME_PRESETS = PRESETS;
export const NAMED = ['fajr', 'sunrise', 'dhuhr', 'jumuah', 'asr', 'maghrib', 'isha'] as const;

const nameCache = new WeakMap<object, Names>();
export function namesOf(names: State['names']): Names {
  let out = nameCache.get(names);
  if (!out) {
    const preset = (PRESETS[names.preset] ?? PRESETS.standard).names;
    out = Object.fromEntries(NAMED.map((k) => [k, names.own[k]?.trim() || preset[k]])) as Names;
    nameCache.set(names, out);
  }
  return out;
}
export const useNames = () => namesOf(useApp((s) => s.names));
/** On Fridays the midday prayer is Jumu'ah. */
export const FRIDAY = 5;

// Android keeps 18:15 or 6:15 PM apart from the language, where Intl cannot see it. So the phone itself is asked.
function askPhone(): boolean {
  try {
    const own = Platform.OS === 'web' ? null : getCalendars()[0].uses24hourClock;
    return own ?? !new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12;
  } catch {
    return false;
  }
}
let phoneUses24 = askPhone();
const watching = new Set<() => void>();
AppState.addEventListener('change', (s) => {
  const now = s === 'active' ? askPhone() : phoneUses24;
  if (now === phoneUses24) return;
  phoneUses24 = now;
  watching.forEach((tell) => tell());
});
const watchPhone = (tell: () => void) => {
  watching.add(tell);
  return () => void watching.delete(tell);
};
const readPhone = () => phoneUses24;

export const uses24 = (clock: State['look']['clock']): boolean => (clock === 'auto' ? phoneUses24 : clock === '24');
export function use24(): boolean {
  const clock = useApp((s) => s.look.clock);
  const phone = useSyncExternalStore(watchPhone, readPhone, readPhone);
  return clock === 'auto' ? phone : clock === '24';
}
