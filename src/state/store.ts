import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import type { ThemeColor } from '../lib/colors.ts';
import { firstDesign, soundDesign, type Design } from '../lib/design.ts';
import type { Dhikr } from '../lib/dhikr.ts';
import type { SetId } from '../lib/duas.ts';
import type { Flight } from '../lib/flight.ts';
import type { Plan } from '../lib/khatm.ts';
import type { Ayah } from '../lib/quran.ts';
import { OFTEN, QURAN_DESIGN, type QuranDesign } from '../lib/quran-design.ts';
import type { Ending } from '../lib/recite.ts';
import type { Cards } from '../lib/memorise.ts';
import { hijriAdjustFor } from '../lib/hijri.ts';
import { defaultCalc, type Calc, type Jamaah, type Names, type Place, type Prayer } from '../lib/prayer.ts';
import { defaultReminders, type Quiet, type Reminder } from '../lib/reminders.ts';
import type { Rounds } from '../lib/rounds.ts';
import type { WidgetLook } from '../lib/widget.ts';
import { noWealth, type Wealth } from '../lib/zakat.ts';

export type Mark = 'done' | 'jamaah' | 'late' | 'missed';
export type TabId = 'quran' | 'tasbih' | 'duas' | 'qibla' | 'log' | 'reminders' | 'calendar' | 'names' | 'hadith' | 'kids';
export type TodayId = 'prayers' | 'now' | 'hadith' | 'quran' | 'tasbih' | 'week' | 'name' | 'next' | 'learn';
/** A dua the user wrote. `sets` are the ones it is also said with. */
export type MyDua = { id: string; title: string; ar: string; text: string; n?: number; sets?: SetId[] };

export type State = {
  v: 1;
  welcomed: boolean;
  language: string;
  place: Place | null;
  places: Place[];
  /** Update the place by GPS each time the app opens. */
  follow: boolean;
  calc: Calc;
  jamaah: Partial<Record<Prayer, Jamaah>>;
  names: { preset: string; own: Partial<Names> };
  hijri: { adjust: number | 'auto'; atMaghrib: boolean };
  /** 'sun' is light by day and dark from Maghrib to sunrise. */
  look: {
    theme: 'system' | 'light' | 'dark' | 'sun';
    color: ThemeColor;
    /** A new color with each prayer, in the place of the one above. */
    byPrayer: boolean;
    /** Black instead of a dark color, which saves power on many screens. */
    black: boolean;
    text: number;
    clock: 'auto' | '12' | '24';
    motion: boolean;
    /** The day a week begins on. 0 is Sunday. */
    week: 'auto' | number;
    /** Whose months the calendar shows. */
    calendar: 'hijri' | 'gregorian';
    /** Who the pictures of the prayer show. */
    person: 'man' | 'woman';
    /** The colors of the widget on the home screen. */
    widget: WidgetLook;
    /** The widget counts down to the next prayer. If not, it shows its time. */
    widgetLeft: boolean;
  };
  /** Which design each part of the app has. */
  design: Design;
  haptics: 'all' | 'rounds' | 'off';
  tabs: TabId[];
  today: { id: TodayId; on: boolean }[];
  quran: {
    language: string;
    /** The drawn pages of the printed mushaf, instead of text that can be made larger. */
    printed: boolean;
    /** The tajweed colors on those pages. */
    tajweed: boolean;
    arabic: boolean;
    meaning: boolean;
    transliteration: boolean;
    font: 'amiri' | 'scheherazade';
    arabicSize: number;
    meaningSize: number;
    /** Where the user is reading, latest first. More than one, so a Friday Al-Kahf does not lose the place in Al-Baqarah. */
    recent: (Ayah & { page: number; at: number })[];
    bookmarks: (Ayah & { at: number })[];
    /** The ribbon: the one place where the person goes on, until they move it. */
    mark: Ayah | null;
    /** The ribbon goes to the next page when its page is finished. */
    markMoves: boolean;
    /** Pages read on each date, for the reading plan. */
    pages: Record<string, number[]>;
    plan: Plan | null;
    /** Listening: whose voice, how fast, how often each ayah is heard, what comes after the surah, and whether the letters light up. */
    listen: { voice: string; speed: number; repeat: number; end: Ending; light: boolean };
    /** Where the person was listening last. */
    heard: Ayah | null;
    /** Surahs kept as favourites for listening. */
    liked: number[];
    /** Surahs that are one touch away, above the list. */
    often: number[];
    design: QuranDesign;
  };
  /** Learning the Quran by heart. `ayahs` are the ones that are known, as "surah:ayah". */
  memorise: {
    ayahs: Cards;
    /** The surahs being learned, latest first. */
    surahs: number[];
    /** The ayah that is being learned, and how far. */
    lesson: (Ayah & { stage: number }) | null;
    /** New ayahs a day, and how many there were on the last day. */
    daily: number;
    learned: { date: string; n: number };
    /** How often an ayah is heard at the beginning. */
    hear: number;
  };
  /** The words of the prayer. `today` is the word of a date. `light`: known words are colored in the Quran. */
  words: { known: Cards; today: { date: string; id: string } | null; light: boolean };
  tasbih: {
    current: string;
    own: Dhikr[];
    targets: Record<string, number>;
    hidden: string[];
    count: number;
    rounds: number;
    totals: Record<string, Record<string, number>>;
    /** How often each of the three is said after a prayer. */
    after: number[];
    /** Counting after a prayer: which step, or -1. */
    step: number;
  };
  duas: {
    favourites: string[];
    /** Topics at the top of the page. */
    often: number[];
    /** The sets said in full. The others are said in their short form. */
    full: SetId[];
    /** Duas left out of a set, as "set/id". */
    hidden: string[];
    /** The user's own number for a dua, by "set/id". */
    times: Record<string, number>;
    mine: MyDua[];
    arabicSize: number;
    showMeaning: boolean;
    showTransliteration: boolean;
    /** Go to the next dua of a set once one is counted. */
    goOn: boolean;
    /** How far each set has been said. `date` is the day, and for a prayer also its name. `at` is the dua on show. */
    progress: Partial<Record<SetId, { date: string; at?: string; done?: boolean; counts: Record<string, number> }>>;
  };
  reminders: Reminder[];
  remindersOn: boolean;
  exact: boolean;
  quiet: Quiet;
  sunnahNote: boolean;
  pausedUntil: string | null;
  log: Record<string, Partial<Record<Prayer, Mark>>>;
  /** Voluntary prayers the user ticked, per date. */
  sunnah: Record<string, string[]>;
  /** When each of the seven rounds in Makkah was finished. */
  rounds: Record<Rounds, number[]>;
  /** How far an Umrah or a Hajj has been followed step by step, and when. */
  walked: Partial<Record<'umrah' | 'hajj', { step: number; at: number }>>;
  /** `opening`: when a hadith greets the person. `turn` of a round shuffled by `seed`, and when the last one was `shown`. */
  hadith: { saved: number[]; arabic: boolean; opening: 'always' | 'day' | 'off'; seed: number; turn: number; shown: number };
  names99: { saved: number[]; known: number[] };
  /** Dates on which the user did not pray for a good reason, such as a period. */
  rest: Record<string, true>;
  /** Rest days that are still going on, since this date. */
  restFrom: string | null;
  /** Prayer reminders stay quiet on rest days. */
  restQuiet: boolean;
  makeUp: Record<Prayer | 'fast', number>;
  fasts: Record<string, true>;
  /** Flights the person entered, for the prayers on board. */
  flights: Flight[];
  zakat: Wealth;
  /** The kids section. What a child knows is kept as "letter/3" or "story/nuh", and good deeds per date, both under the id of the child. */
  kids: { children: { id: string; name: string }[]; who: string; done: Record<string, string[]>; deeds: Record<string, Record<string, string[]>> };
  /** The sign of the user's money, or null for the one of their country. */
  zakatCurrency: string | null;
};

export const initialState = (): State => ({
  v: 1,
  welcomed: false,
  language: 'auto',
  place: null,
  places: [],
  follow: false,
  calc: defaultCalc,
  jamaah: {},
  names: { preset: 'standard', own: {} },
  hijri: { adjust: 'auto', atMaghrib: false },
  look: { theme: 'system', color: 'emerald', byPrayer: false, black: false, text: 1, clock: 'auto', motion: true, week: 'auto', calendar: 'hijri', person: 'man', widget: 'emerald', widgetLeft: true },
  design: firstDesign,
  haptics: 'all',
  tabs: ['quran', 'tasbih', 'duas'],
  today: [
    { id: 'prayers', on: true },
    { id: 'now', on: true },
    { id: 'hadith', on: true },
    { id: 'quran', on: true },
    { id: 'week', on: true },
    { id: 'tasbih', on: true },
    { id: 'name', on: true },
    { id: 'next', on: true },
    { id: 'learn', on: true },
  ],
  quran: {
    language: 'en', printed: false, tajweed: true, arabic: true, meaning: true, transliteration: false, font: 'amiri', arabicSize: 28, meaningSize: 16,
    recent: [], bookmarks: [], mark: null, markMoves: true, pages: {}, plan: null,
    listen: { voice: 'muaiqly', speed: 1, repeat: 1, end: 'on', light: true },
    heard: null,
    liked: [],
    often: OFTEN,
    design: QURAN_DESIGN,
  },
  memorise: { ayahs: {}, surahs: [], lesson: null, daily: 1, learned: { date: '', n: 0 }, hear: 3 },
  words: { known: {}, today: null, light: true },
  tasbih: { current: 'subhanallah', own: [], targets: {}, hidden: [], count: 0, rounds: 0, totals: {}, after: [33, 33, 34], step: -1 },
  duas: { favourites: [], often: [10, 70, 71, 6, 96, 36, 26, 1], full: [], hidden: [], times: {}, mine: [], arabicSize: 26, showMeaning: true, showTransliteration: true, goOn: true, progress: {} },
  reminders: defaultReminders(),
  remindersOn: true,
  exact: false,
  quiet: { on: false, from: 22 * 60, to: 6 * 60, keepPrayers: true },
  sunnahNote: true,
  pausedUntil: null,
  log: {},
  sunnah: {},
  rounds: { tawaf: [], sai: [] },
  walked: {},
  hadith: { saved: [], arabic: true, opening: 'always', seed: 0, turn: 0, shown: 0 },
  names99: { saved: [], known: [] },
  rest: {},
  restFrom: null,
  restQuiet: true,
  makeUp: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, fast: 0 },
  fasts: {},
  flights: [],
  zakat: noWealth,
  zakatCurrency: null,
  kids: { children: [{ id: '1', name: '' }], who: '1', done: {}, deeds: {} },
});

const KEY = 'taqwa.v1';
let state = initialState();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

const isPlain = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Puts saved data over the defaults, so settings added in a later version still get a value. */
export function merge<T>(base: T, saved: unknown): T {
  if (!isPlain(base) || !isPlain(saved)) return (saved === undefined ? base : saved) as T;
  const out: Record<string, unknown> = { ...base, ...saved };
  for (const k of Object.keys(base)) if (k in saved) out[k] = merge((base as Record<string, unknown>)[k], saved[k]);
  return out as T;
}

/** Turns saved or imported data into a full state, or throws when it is not ours. */
export function revive(raw: unknown): State {
  if (!isPlain(raw) || raw.v !== 1) throw new Error('not a Taqwa backup');
  const next = merge(initialState(), raw);
  // Before there was a player, listening could only stop at the end of a page or not.
  const { goOn, ...listen } = next.quran.listen as State['quran']['listen'] & { goOn?: boolean };
  next.quran = { ...next.quran, listen: goOn === false ? { ...listen, end: 'page' } : listen };
  next.design = soundDesign(next.design);
  // New built-in reminders appear in the list. Ones the user deleted stay deleted.
  const known = new Set(next.reminders.map((r) => r.id));
  const seen = new Set((raw.seenReminders as string[] | undefined) ?? defaultReminders().map((r) => r.id));
  next.reminders = [...next.reminders, ...defaultReminders().filter((r) => !known.has(r.id) && !seen.has(r.id))];
  const cards = new Set(next.today.map((c) => c.id));
  next.today = [...next.today, ...initialState().today.filter((c) => !cards.has(c.id))];
  return next;
}
export const serialize = () => JSON.stringify({ ...state, seenReminders: defaultReminders().map((r) => r.id) });

export async function load() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = revive(JSON.parse(raw));
  } catch {
    // Unreadable data is left where it is. The app starts with the defaults and
    // only replaces it when the user changes something.
  }
  // Each phone shuffles the hadith in its own order.
  if (!state.hadith.seed) state = { ...state, hadith: { ...state.hadith, seed: 1 + Math.floor(Math.random() * 1e9) } };
  listeners.forEach((l) => l());
}

export async function flush() {
  if (timer) clearTimeout(timer);
  timer = null;
  await AsyncStorage.setItem(KEY, serialize());
}
AppState.addEventListener('change', (s) => {
  if (s !== 'active' && timer) void flush();
});

export const get = () => state;
export function set(change: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) };
  listeners.forEach((l) => l());
  timer ??= setTimeout(() => void flush(), 400);
}
/** Changes some fields inside one part of the state. */
export function patch<K extends keyof State>(key: K, change: Partial<State[K]>) {
  set((s) => ({ [key]: { ...(s[key] as object), ...change } }) as Partial<State>);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
/** Re-renders when the selected value changes. The selector must not build new objects. */
export const useApp = <T,>(select: (s: State) => T): T => useSyncExternalStore(subscribe, () => select(state), () => select(state));
export const onChange = (l: () => void) => subscribe(l);

export async function eraseEverything() {
  state = initialState();
  await flush();
  listeners.forEach((l) => l());
}

export const hijriAdjust = (s: State) => (s.hijri.adjust === 'auto' ? hijriAdjustFor(s.place?.country ?? '') : s.hijri.adjust);

export const isRest = (s: Pick<State, 'rest' | 'restFrom'>, date: string) => !!s.rest[date] || (s.restFrom !== null && date >= s.restFrom);

/** Changes one reminder. */
export function editReminder(id: string, change: Partial<Reminder>) {
  set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...change } : r)) }));
}
export function toggleSunnah(date: string, id: string) {
  set((s) => {
    const had = s.sunnah[date] ?? [];
    const next = had.includes(id) ? had.filter((x) => x !== id) : [...had, id];
    const all = { ...s.sunnah, [date]: next };
    if (!next.length) delete all[date];
    return { sunnah: all };
  });
}
/** Adds an item to a list, or takes it out when it is there. */
export const flip = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
