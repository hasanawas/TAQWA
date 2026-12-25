import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes, Qibla } from 'adhan';
import { ZONES, zoneOf } from './lanka.ts';
import { addDays, MIN, momentOf, weekday, type Day } from './time.ts';

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type Prayer = (typeof PRAYERS)[number];
export const TIMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type TimeKey = (typeof TIMES)[number];
/** What the person calls the prayers. On Fridays, the midday prayer has a name of its own. */
export type Names = Record<TimeKey | 'jumuah', string>;
export const prayerName = (names: Names, k: TimeKey, day: Day) => (k === 'dhuhr' && weekday(day) === 5 ? names.jumuah : names[k]);

export type Place = { name: string; country: string; lat: number; lon: number; tz: string; gps?: boolean };

type Method = {
  id: string;
  name: string;
  where: string;
  make: () => CalculationParameters;
};
const angles = (fajr: number, isha: number, adjust: Partial<CalculationParameters['adjustments']> = {}, maghrib = 0, ishaMinutes = 0) => () => {
  const p = new CalculationParameters(null, fajr, isha, ishaMinutes, maghrib);
  p.methodAdjustments = { ...p.methodAdjustments, ...adjust };
  return p;
};

// Most official timetables add minutes for safety, and many round up. Those of the countries marked
// with * were compared with official tables in December 2026: they agree to the minute, or one off.
export const METHODS: Method[] = [
  { id: 'mwl', name: 'Muslim World League', where: 'Europe, parts of Africa and the Far East', make: CalculationMethod.MuslimWorldLeague },
  // Not published as angles: found from its timetable, see lanka.ts.
  { id: 'acju', name: 'All Ceylon Jamiyyathul Ulama (ACJU)', where: 'Sri Lanka', make: angles(19.8, 18, { sunrise: 0.2, dhuhr: 1.3, asr: 1.25, maghrib: 1.35, isha: 0.75 }) },
  { id: 'karachi', name: 'University of Islamic Sciences, Karachi', where: 'Pakistan, India, Bangladesh, Afghanistan', make: CalculationMethod.Karachi },
  { id: 'makkah', name: 'Umm al-Qura University, Makkah', where: 'Saudi Arabia', make: CalculationMethod.UmmAlQura },
  { id: 'egypt', name: 'Egyptian General Authority of Survey', where: 'Egypt, Sudan, Libya, Syria, Lebanon', make: angles(19.5, 17.5, { dhuhr: 0.2, maghrib: 0.2 }) }, // *
  { id: 'isna', name: 'Islamic Society of North America (ISNA)', where: 'United States and Canada', make: CalculationMethod.NorthAmerica },
  { id: 'moonsighting', name: 'Moonsighting Committee', where: 'United Kingdom, Ireland and other northern places', make: CalculationMethod.MoonsightingCommittee },
  { id: 'turkey', name: 'Diyanet, Türkiye', where: 'Türkiye', make: angles(18, 17, { sunrise: -7.1, dhuhr: 4.8, asr: 3.35, maghrib: 6.6, isha: -0.6 }) }, // *
  { id: 'dubai', name: 'Dubai', where: 'United Arab Emirates', make: angles(18.2, 18.2, { sunrise: -3.6, dhuhr: 2.9, asr: 1, maghrib: 3.4 }) }, // *
  // Only Fajr and Maghrib of its timetable could be compared.
  { id: 'oman', name: 'Ministry of Awqaf, Oman', where: 'Oman', make: angles(18, 18, { fajr: 1.1, maghrib: 6.6, isha: 1 }) },
  { id: 'kuwait', name: 'Kuwait', where: 'Kuwait', make: CalculationMethod.Kuwait },
  { id: 'qatar', name: 'Qatar', where: 'Qatar', make: angles(18, 18, { fajr: -0.6, sunrise: 0.2, dhuhr: 1, asr: 0.7, maghrib: 2.9, isha: 2.9 }, 0, 90) }, // *
  { id: 'singapore', name: 'MUIS, Singapore', where: 'Singapore', make: angles(20, 18, { fajr: 1.2, sunrise: 1.1, dhuhr: 2.15, asr: 0.95, maghrib: 1, isha: 1.05 }) }, // *
  { id: 'malaysia', name: 'JAKIM, Malaysia', where: 'Malaysia and Brunei', make: angles(18, 18, { fajr: 1.4, sunrise: -0.9, dhuhr: 2.4, asr: 1.3, maghrib: 1.3, isha: 1.2 }) }, // *
  { id: 'indonesia', name: 'Kemenag, Indonesia', where: 'Indonesia', make: angles(20, 18, { fajr: 2.5, sunrise: -2.5, dhuhr: 3.55, asr: 2.5, maghrib: 3.3, isha: 2.4 }) }, // *
  { id: 'jordan', name: 'Ministry of Awqaf, Jordan', where: 'Jordan', make: angles(18, 18, { maghrib: 5 }) },
  { id: 'morocco', name: 'Ministry of Habous, Morocco', where: 'Morocco', make: angles(19, 17, { dhuhr: 5.05, asr: 0.3, maghrib: 5.05 }) }, // *
  { id: 'algeria', name: 'Ministry of Religious Affairs, Algeria', where: 'Algeria', make: angles(18, 17, { sunrise: -1.5, asr: 1.5, maghrib: 2.4, isha: 1 }) }, // *
  { id: 'tunisia', name: 'Ministry of Religious Affairs, Tunisia', where: 'Tunisia', make: angles(18, 18, { dhuhr: 7, maghrib: 1.4, isha: 1 }) }, // *
  { id: 'france', name: 'Musulmans de France', where: 'Many mosques in France', make: angles(12, 12) },
  { id: 'russia', name: 'Spiritual Administration of Muslims, Russia', where: 'Russia', make: angles(16, 15) },
  { id: 'tehran', name: 'Institute of Geophysics, Tehran', where: 'Iran', make: CalculationMethod.Tehran },
  { id: 'jafari', name: 'Shia Ithna-Ashari (Jafari)', where: 'Shia communities', make: angles(16, 14, {}, 4) },
];

const BY_COUNTRY: Record<string, string> = {
  LK: 'acju', PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi', NP: 'karachi', MV: 'karachi', MM: 'karachi',
  SA: 'makkah', YE: 'makkah', BH: 'makkah',
  EG: 'egypt', SD: 'egypt', LY: 'egypt', SY: 'egypt', LB: 'egypt', PS: 'egypt', IL: 'egypt',
  US: 'isna', CA: 'isna', GB: 'moonsighting', IE: 'moonsighting',
  TR: 'turkey', AE: 'dubai', OM: 'oman', KW: 'kuwait', QA: 'qatar',
  SG: 'singapore', MY: 'malaysia', BN: 'malaysia', ID: 'indonesia',
  JO: 'jordan', MA: 'morocco', DZ: 'algeria', TN: 'tunisia', FR: 'france', RU: 'russia', IR: 'tehran',
};
const HANAFI = new Set(['PK', 'IN', 'BD', 'AF', 'NP', 'KZ', 'UZ', 'TM', 'KG', 'TJ']);

export const methodFor = (country: string) => BY_COUNTRY[country] ?? 'mwl';
export const asrFor = (country: string): 'standard' | 'hanafi' => (HANAFI.has(country) ? 'hanafi' : 'standard');

export type Calc = {
  method: string; // 'auto', 'custom' or a method id
  custom: { fajr: number; isha: number; ishaMinutes: number }; // ishaMinutes above 0 replaces the angle
  asr: 'auto' | 'standard' | 'hanafi';
  highLatitude: 'auto' | 'middle' | 'seventh' | 'angle';
  /** For the timetable of Sri Lanka: 1 to 13, or 0 for the zone of the place. */
  zone: number;
  adjust: Record<TimeKey, number>; // minutes added by the user
};
export const defaultCalc: Calc = {
  method: 'auto',
  custom: { fajr: 18, isha: 18, ishaMinutes: 0 },
  asr: 'auto',
  highLatitude: 'auto',
  zone: 0,
  adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
};

export const methodInUse = (calc: Calc, place: Place) => (calc.method === 'auto' ? methodFor(place.country) : calc.method);
export const asrInUse = (calc: Calc, place: Place) => (calc.asr === 'auto' ? asrFor(place.country) : calc.asr);

/** The zone whose timetable is used, or 0 where there is none. */
export const zoneInUse = (calc: Calc, place: Place) => (methodInUse(calc, place) === 'acju' && place.country === 'LK' ? calc.zone || zoneOf(place.lat, place.lon) : 0);

function parameters(calc: Calc, place: Place, ramadan: boolean) {
  const id = methodInUse(calc, place);
  const p =
    id === 'custom'
      ? new CalculationParameters(null, calc.custom.fajr, calc.custom.isha, calc.custom.ishaMinutes)
      : (METHODS.find((m) => m.id === id) ?? METHODS[0]).make();
  // In Ramadan, Saudi Arabia calls Isha two hours after Maghrib instead of 90 minutes.
  if (id === 'makkah' && ramadan) p.ishaInterval = 120;
  p.madhab = asrInUse(calc, place) === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  p.highLatitudeRule =
    calc.highLatitude === 'middle' ? HighLatitudeRule.MiddleOfTheNight
    : calc.highLatitude === 'seventh' ? HighLatitudeRule.SeventhOfTheNight
    : calc.highLatitude === 'angle' ? HighLatitudeRule.TwilightAngle
    : HighLatitudeRule.recommended(new Coordinates(place.lat, place.lon));
  // Where the sun does not rise or set that day, use the nearest latitude where it does.
  p.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  p.adjustments = { ...calc.adjust };
  return p;
}

export type DayTimes = Record<TimeKey, number> & {
  /** End of the time for duha: a little before Dhuhr. */
  duhaStart: number;
  duhaEnd: number;
  midnight: number;
  lastThird: number;
};

/** Prayer times for one calendar date at a place, as moments in time. */
export function timesFor(place: Place, day: Day, calc: Calc, ramadan = false): DayTimes {
  const zone = zoneInUse(calc, place);
  const at = zone ? new Coordinates(...ZONES[zone - 1].at) : new Coordinates(place.lat, place.lon);
  const p = parameters(calc, place, ramadan);
  const compute = (d: Day) => new PrayerTimes(at, new Date(d.y, d.m - 1, d.d), p);
  const t = compute(day);
  const nextFajr = compute(addDays(day, 1)).fajr.getTime();
  const maghrib = t.maghrib.getTime();
  const night = nextFajr - maghrib;
  const round = (ms: number) => Math.round(ms / MIN) * MIN;
  const dhuhr = t.dhuhr.getTime();
  let asr = t.asr.getTime();
  // Near the polar night the sun barely clears the horizon and the shadow rule for
  // Asr can give a time after sunset. Use the middle of the afternoon instead.
  if (!(asr > dhuhr && asr < maghrib)) asr = round((dhuhr + maghrib) / 2);
  return {
    fajr: t.fajr.getTime(),
    sunrise: t.sunrise.getTime(),
    dhuhr,
    asr,
    maghrib,
    isha: t.isha.getTime(),
    duhaStart: t.sunrise.getTime() + 20 * MIN,
    duhaEnd: dhuhr - 10 * MIN,
    midnight: round(maghrib + night / 2),
    lastThird: round(maghrib + (night * 2) / 3),
  };
}

export type Current = {
  /** The prayer whose time it is now. Null between sunrise and Dhuhr. */
  now: Prayer | null;
  /** The next time on the list, sunrise included. */
  next: { key: TimeKey; at: number; tomorrow: boolean };
  /** The next prayer, sunrise left out. */
  nextPrayer: { key: Prayer; at: number; tomorrow: boolean };
  /** When the present period began. */
  since: number;
};

/** Needs the times of yesterday, today and tomorrow. */
export function current(ms: number, yesterday: DayTimes, today: DayTimes, tomorrow: DayTimes): Current {
  const all = [
    { key: 'isha' as TimeKey, at: yesterday.isha, tomorrow: false },
    ...TIMES.map((key) => ({ key, at: today[key], tomorrow: false })),
    ...TIMES.map((key) => ({ key, at: tomorrow[key], tomorrow: true })),
  ];
  let i = 0;
  while (i + 1 < all.length && all[i + 1].at <= ms) i++;
  const here = all[i];
  const next = all[i + 1] ?? all[all.length - 1];
  const nextPrayer = all.slice(i + 1).find((x) => x.key !== 'sunrise') ?? next;
  return {
    now: here.key === 'sunrise' ? null : (here.key as Prayer),
    next,
    nextPrayer: nextPrayer as Current['nextPrayer'],
    since: here.at,
  };
}

export const KAABA = { lat: 21.4225241, lon: 39.8261818 };
/** Degrees clockwise from true north. */
export const qiblaFrom = (lat: number, lon: number) => Qibla(new Coordinates(lat, lon));

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const r = Math.PI / 180;
  const s = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLon - aLon) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

/** A mosque's own congregation time for a prayer. */
export type Jamaah = { on: boolean; mode: 'after' | 'clock'; after: number; clock: number };
export const jamaahAt = (j: Jamaah, adhan: number, day: Day, tz: string) => (j.mode === 'after' ? adhan + j.after * MIN : momentOf(day, j.clock, tz));
