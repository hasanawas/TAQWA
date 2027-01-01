// The prayers on a flight. The plane is put on the shortest way between two airports, and for every moment
// the app asks: which prayer is it below, can the sun still be seen from up there, and where is the Qibla?
import { fold } from './cities.ts';
import { asrInUse, distanceKm, methodInUse, qiblaFrom, timesFor, type Calc, type DayTimes, type Place, type Prayer } from './prayer.ts';
import { sunAt } from './sky.ts';
import { addDays, DAY, HOUR, MIN, momentOf, parseKey, type Day } from './time.ts';

export type AirportFile = { tz: string[]; rows: [code: string, town: string, name: string, country: string, lat: number, lon: number, tz: number][] };
/** `name` is the town, `airport` the airport's own name. */
export type Airport = Place & { code: string; airport: string };
export type Flight = {
  id: string;
  from: Airport;
  to: Airport;
  /** The date on the ticket, at the airport of departure. */
  day: string;
  /** Minutes after midnight on the ticket, each in the time of its own airport. */
  leave: number;
  arrive: number;
  /** Minutes the plane is behind its plan. */
  late: number;
  /** Ring when a prayer begins on board. */
  ring: boolean;
};

const toAirport = (f: AirportFile, [code, name, airport, country, lat, lon, tz]: AirportFile['rows'][number]): Airport => ({ code, name, airport, country, lat, lon, tz: f.tz[tz] });
let folded: { file: AirportFile; names: [string, string][] } | null = null;

/** Finds airports by their code, their town or their name. */
export function searchAirports(f: AirportFile, query: string, limit = 20): Airport[] {
  const q = fold(query);
  if (q.length < 2) return [];
  if (folded?.file !== f) folded = { file: f, names: f.rows.map((r) => [fold(r[1]), fold(r[2])]) };
  const { names } = folded;
  return f.rows
    .map((r, i) => {
      const [town, name] = names[i];
      return { i, score: r[0].toLowerCase() === q ? 0 : town === q ? 1 : town.startsWith(q) ? 2 : ` ${name}`.includes(` ${q}`) ? 3 : ` ${town}`.includes(` ${q}`) ? 4 : -1 };
    })
    .filter((x) => x.score >= 0)
    .sort((a, b) => a.score - b.score || a.i - b.i)
    .slice(0, limit)
    .map(({ i }) => toAirport(f, f.rows[i]));
}
/** The airports closest to a place, the largest first, for someone who has not typed anything yet. */
export const nearAirports = (f: AirportFile, place: Place, limit = 3): Airport[] =>
  f.rows.map((r, i) => ({ r, i, km: distanceKm(place.lat, place.lon, r[4], r[5]) })).filter((x) => x.km < 250).sort((a, b) => a.km - b.km).slice(0, limit).sort((a, b) => a.i - b.i).map(({ r }) => toAirport(f, r));

/** How long a flight of this length usually takes from gate to gate. */
const usual = (km: number) => 35 * MIN + (km / 850) * HOUR;

export type Trip = { off: number; on: number; km: number; /** Days later on the calendar at the other end. */ later: number; /** False when the times do not fit the distance. */ likely: boolean };
/** The moments of departure and arrival. A ticket rarely says the date of arrival clearly, so the one that fits the distance is taken. */
export function tripOf(f: Pick<Flight, 'from' | 'to' | 'day' | 'leave' | 'arrive' | 'late'>): Trip {
  const day = parseKey(f.day);
  const km = distanceKm(f.from.lat, f.from.lon, f.to.lat, f.to.lon);
  const off = momentOf(day, f.leave, f.from.tz);
  const wanted = usual(km);
  const [best] = [-1, 0, 1, 2, 3]
    .map((later) => ({ later, on: momentOf(addDays(day, later), f.arrive, f.to.tz) }))
    .filter((x) => x.on > off)
    .sort((a, b) => Math.abs(a.on - off - wanted) - Math.abs(b.on - off - wanted));
  const time = best.on - off;
  const late = f.late * MIN;
  return { off: off + late, on: best.on + late, km, later: best.later, likely: km > 20 && time > (km / 1150) * HOUR && time < wanted * 1.6 + 1.5 * HOUR };
}

const R = Math.PI / 180;
const wrapLon = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
/** In metres. Planes fly between 10 and 12 km high. */
const HIGH = 11_000;
/** From the gate to the runway and back, and the time to climb or come down. */
const TAXI = [15 * MIN, 8 * MIN];
const CLIMB = 25 * MIN;

/** Where the plane is. `lon` runs on past 180, so that the solar day does not jump at the date line. */
export type Spot = { lat: number; lon: number; height: number; course: number; part: number };

/** The way between two airports, as a function of time. */
export function wayOf(from: Place, to: Place, off: number, on: number): (ms: number) => Spot {
  const point = (lat: number, lon: number) => [Math.cos(lat * R) * Math.cos(lon * R), Math.cos(lat * R) * Math.sin(lon * R), Math.sin(lat * R)];
  const a = point(from.lat, from.lon);
  const b = point(to.lat, to.lon);
  const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const at = (part: number): [number, number] => {
    if (angle < 1e-6) return [from.lat, from.lon];
    const [p, q] = [Math.sin((1 - part) * angle) / Math.sin(angle), Math.sin(part * angle) / Math.sin(angle)];
    const [x, y, z] = [0, 1, 2].map((i) => p * a[i] + q * b[i]);
    return [Math.atan2(z, Math.hypot(x, y)) / R, Math.atan2(y, x) / R];
  };
  const taxi = Math.min(1, (on - off) / (2 * HOUR));
  const [up, down] = [off + TAXI[0] * taxi, on - TAXI[1] * taxi];
  const air = down - up;
  const climb = Math.min(CLIMB, air / 3);
  // The speed grows while the plane climbs, stays, and falls again. The part of the way is what lies under that line.
  const partAt = (ms: number) => {
    const t = Math.min(air, Math.max(0, ms - up));
    const whole = air - climb;
    if (t < climb) return t ** 2 / (2 * climb) / whole;
    if (t > air - climb) return 1 - (air - t) ** 2 / (2 * climb) / whole;
    return (t - climb / 2) / whole;
  };
  return (ms) => {
    const part = partAt(ms);
    const [lat, lon] = at(part);
    // The course at either end is the one just after take-off or just before landing.
    const near = Math.min(0.999, Math.max(0.001, part));
    const [la1, lo1] = at(near - 0.001);
    const [la2, lo2] = at(near + 0.001);
    const course = (Math.atan2(Math.sin((lo2 - lo1) * R) * Math.cos(la2 * R), Math.cos(la1 * R) * Math.sin(la2 * R) - Math.sin(la1 * R) * Math.cos(la2 * R) * Math.cos((lo2 - lo1) * R)) / R + 360) % 360;
    const height = HIGH * (climb / CLIMB) * Math.max(0, Math.min(1, (ms - up) / climb, (down - ms) / climb));
    return { lat, lon: from.lon + wrapLon(lon - from.lon), height, course, part };
  };
}

/** How far the sun's centre is below the level line when its edge disappears, seen from this height, in degrees. */
export const dipAt = (height: number) => 0.833 + 0.0347 * Math.sqrt(height);

/** From 0 to 360, clockwise from the nose of the plane. Somebody in a seat looks towards the nose. */
export const qiblaInSeat = (s: Spot) => (qiblaFrom(s.lat, wrapLon(s.lon)) - s.course + 360) % 360;
/** One of eight directions, 0 is straight ahead and 2 is right. */
export const sideOf = (degrees: number) => Math.round(degrees / 45) % 8;
/** The hour on a clock face whose 12 is the nose. */
export const hourOf = (degrees: number) => Math.round(degrees / 30) % 12 || 12;

export type Sky = 'day' | 'dusk' | 'night';
export const skyAt = (s: Spot, ms: number): Sky => {
  const { altitude } = sunAt(ms, s.lat, wrapLon(s.lon));
  return altitude > -dipAt(s.height) ? 'day' : altitude > -18 ? 'dusk' : 'night';
};

const ORDER: (Prayer | 'sunrise')[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
/**
 * When to pray it:
 * before: it begins well before the flight and ends on board, or soon after landing.
 * gate: it begins so late before the flight that people are already boarding.
 * either: there is time before the flight and after it.
 * board: it has to be prayed on board.
 * after: it begins on board, and there is enough time left after landing.
 */
export type When = 'before' | 'gate' | 'either' | 'board' | 'after';
export type OnBoard = {
  key: Prayer;
  from: number;
  until: number;
  when: When;
  /** The other prayer of the pair, when a traveller could pray both together on the ground. */
  join?: { with: Prayer; when: 'before' | 'after' };
};
export type Plan = { prayers: OnBoard[]; /** The first prayer that begins after landing. */ next: { key: Prayer; from: number } | null; /** Times on the way were taken from a lower latitude, where the sun does set. */ polar: boolean };

/** Boarding begins about this long before departure. */
const BOARDING = 45 * MIN;
/** Passport, suitcases and finding a place to pray. */
const AFTER = HOUR;
const LOOK = 20 * HOUR;
const STEP = 5 * MIN;
const PAIR: Partial<Record<Prayer, Prayer>> = { dhuhr: 'asr', asr: 'dhuhr', maghrib: 'isha', isha: 'maghrib' };

/** `home` decides the method and the school used in the air. At the airports it is what the app shows there. */
export function planFlight(f: Pick<Flight, 'from' | 'to'>, trip: Pick<Trip, 'off' | 'on'>, calc: Calc, home: Place, ramadan: (day: Day) => boolean = () => false): Plan {
  const { off, on } = trip;
  const way = wayOf(f.from, f.to, off, on);
  // A country's own corrections belong to its towns, and so do the user's minutes, which follow their mosque.
  const aloft: Calc = { ...calc, method: methodInUse(calc, home), asr: asrInUse(calc, home), adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } };
  const seen = new Map<string, DayTimes>();
  let polar = false;

  /** Counts prayers through: six for every solar day. */
  const rank = (ms: number): number => {
    const s = way(ms);
    const ground = ms <= off ? f.from : ms >= on ? f.to : null;
    const lon = wrapLon(s.lon);
    const solar = Math.floor((ms + s.lon * 4 * MIN) / DAY);
    const times = (n: number): DayTimes => {
      const date = new Date((n - Math.round((s.lon - lon) / 360)) * DAY);
      const day = { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
      const make = () => timesFor(ground ?? { name: '', country: '', lat: s.lat, lon, tz: 'UTC' }, day, ground ? calc : aloft, ramadan(day));
      if (!ground) return make();
      const key = `${ms <= off}|${n}`;
      const known = seen.get(key) ?? make();
      seen.set(key, known);
      return known;
    };
    const t = times(solar);
    let up = ms >= t.sunrise && ms < t.maghrib;
    if (!ground) {
      const dip = dipAt(s.height);
      // Seen from the pole, the height of the sun is its declination.
      const tilt = sunAt(ms, 90, 0).altitude;
      const never = Math.abs(s.lat + tilt) - 90 > -dip || 90 - Math.abs(s.lat - tilt) < -dip;
      if (never) polar = true;
      else up = sunAt(ms, s.lat, lon).altitude > -dip;
    }
    const day = solar * 6;
    if (ms >= t.dhuhr) {
      if (up) return day + (ms >= t.asr ? 3 : 2);
      return ms >= times(solar + 1).fajr ? day + 6 : ms >= t.isha ? day + 5 : day + 4;
    }
    if (up) return day + 1;
    return ms >= t.fajr ? day : ms >= times(solar - 1).isha ? day - 1 : day - 2;
  };

  // Flying west fast enough, the sun can come up again in the west. A prayer that has begun does not begin twice, so the count never goes back.
  const begins = new Map<number, number>();
  const first = rank(off - LOOK);
  let most = first;
  for (let ms = off - LOOK + STEP; ms <= on + LOOK; ms += STEP) {
    const now = rank(ms);
    for (let r = most + 1; r <= now; r++) {
      let [low, high] = [ms - STEP, ms];
      while (high - low > 15_000) {
        const middle = (low + high) / 2;
        if (rank(middle) >= r) high = middle;
        else low = middle;
      }
      begins.set(r, Math.round(high / MIN) * MIN);
    }
    most = Math.max(most, now);
  }

  const prayers: OnBoard[] = [];
  let next: Plan['next'] = null;
  for (let r = first; r <= most; r++) {
    const key = ORDER[((r % 6) + 6) % 6];
    const from = begins.get(r) ?? off - LOOK;
    const until = begins.get(r + 1) ?? on + LOOK;
    if (key === 'sunrise' || until <= off) continue;
    if (from >= on) {
      next ??= { key, from };
      continue;
    }
    const late = until >= on + AFTER;
    const when: When = from > off - BOARDING ? (late ? (from <= off ? 'either' : 'after') : from <= off ? 'gate' : 'board') : late ? 'either' : 'before';
    prayers.push({ key, from, until, when });
  }
  prayers.forEach((p, i) => {
    if (p.when !== 'board' && p.when !== 'gate') return;
    const other = PAIR[p.key]!;
    const early = p.key === 'dhuhr' || p.key === 'maghrib';
    const partner = p.key === 'fajr' ? undefined : early ? prayers[i + 1] : prayers[i - 1];
    if (early && partner?.key === other && (partner.when === 'after' || partner.when === 'either')) p.join = { with: other, when: 'after' };
    if (early && !partner && next?.key === other) p.join = { with: other, when: 'after' };
    if (!early && partner && partner.key === other && (partner.when === 'before' || partner.when === 'either')) p.join = { with: other, when: 'before' };
  });
  return { prayers, next, polar };
}
