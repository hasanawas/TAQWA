import AIRPORTS from '../data/airports.txt';
import { t } from '../i18n';
import { planFlight, qiblaInSeat, sideOf, tripOf, wayOf, type AirportFile, type Flight, type Plan, type Spot, type Trip } from '../lib/flight.ts';
import { isRamadan, toHijri } from '../lib/hijri.ts';
import type { Planned } from '../lib/reminders.ts';
import { clockAt, DAY, dayKey, HOUR, inWords } from '../lib/time.ts';
import { readFile } from '../native/file';
import { namesOf } from './clock';
import { hijriAdjust, isRest, set, type State } from './store';

export const loadAirports = () => readFile<AirportFile>(AIRPORTS);

// Working out a flight takes a moment, so it is done once for each flight and setting.
const trips = new WeakMap<Flight, Trip>();
export function tripOfFlight(f: Flight): Trip {
  const trip = trips.get(f) ?? tripOf(f);
  trips.set(f, trip);
  return trip;
}
export type Journey = { trip: Trip; plan: Plan; at: (ms: number) => Spot };
const journeys = new WeakMap<Flight, { key: string; journey: Journey }>();
export function journeyOf(s: State, f: Flight): Journey {
  const adjust = hijriAdjust(s);
  const home = s.place ?? f.from;
  const key = JSON.stringify([s.calc, home, adjust]);
  const known = journeys.get(f);
  if (known?.key === key) return known.journey;
  const trip = tripOfFlight(f);
  const journey = { trip, plan: planFlight(f, trip, s.calc, home, (day) => isRamadan(toHijri(day, adjust))), at: wayOf(f.from, f.to, trip.off, trip.on) };
  journeys.set(f, { key, journey });
  return journey;
}

/** The flight somebody is on, or the next one. A flight is over an hour after landing. */
export const nextFlight = (flights: Flight[], ms: number) =>
  flights.filter((f) => tripOfFlight(f).on + HOUR > ms).sort((a, b) => tripOfFlight(a).off - tripOfFlight(b).off)[0] as Flight | undefined;

export function keepFlight(f: Flight) {
  set((s) => ({ flights: [...s.flights.filter((x) => x.id !== f.id), f] }));
}
export const dropFlight = (id: string) => set((s) => ({ flights: s.flights.filter((x) => x.id !== id) }));

const SIDES = ['Straight ahead', 'Ahead, to the right', 'To the right', 'Behind you, to the right', 'Behind you', 'Behind you, to the left', 'To the left', 'Ahead, to the left'];
/** Where to turn from a seat, in words. */
export const sideText = (spot: Spot) => t(SIDES[sideOf(qiblaInSeat(spot))]);

/** Whether a moment lies in a flight that rings by itself. */
export const inTheAir = (s: State, ms: number) =>
  s.flights.some((f) => f.ring && ms > tripOfFlight(f).off && ms < tripOfFlight(f).on);

/** What rings on board, for the flights on which that was wished for. */
export function ringsOnBoard(s: State, from: number, days: number): Planned[] {
  const names = namesOf(s.names);
  return s.flights.filter((f) => f.ring && tripOfFlight(f).on > from && tripOfFlight(f).off < from + days * DAY).flatMap((f) => {
    const { trip, plan, at } = journeyOf(s, f);
    const quiet = (ms: number) => {
      const date = dayKey(clockAt(ms, f.from.tz));
      return (s.restQuiet && isRest(s, date)) || (s.pausedUntil !== null && date <= s.pausedUntil);
    };
    return plan.prayers.filter((p) => p.from > trip.off && p.from < trip.on && p.from > from && !quiet(p.from)).map((p): Planned => ({
      at: p.from, id: `flight-${f.id}-${p.key}`, title: t('{prayer} on board', { prayer: names[p.key] }), sound: 'default', vibrate: true, opens: `/flight/view?id=${f.id}`,
      body: p.when === 'after' ? t('You can also pray after landing.') : t('Its time lasts {time}. The Qibla from your seat: {side}.', { time: inWords(p.until - p.from), side: sideText(at(p.from)) }),
    }));
  });
}
