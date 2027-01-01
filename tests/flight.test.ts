import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { dipAt, hourOf, planFlight, qiblaInSeat, searchAirports, sideOf, tripOf, wayOf, type AirportFile } from '../src/lib/flight.ts';
import { defaultCalc, timesFor } from '../src/lib/prayer.ts';
import { sunAt } from '../src/lib/sky.ts';
import { MIN, parseKey } from '../src/lib/time.ts';

const file: AirportFile = JSON.parse(fs.readFileSync(new URL('../src/data/airports.txt', import.meta.url), 'utf8'));
const find = (q: string) => searchAirports(file, q)[0];
const minutes = (s: string) => Number(s.split(':')[0]) * 60 + Number(s.split(':')[1]);
const fly = (from: string, to: string, day: string, leave: string, arrive: string, late = 0) => {
  const f = { from: find(from), to: find(to), day, leave: minutes(leave), arrive: minutes(arrive), late };
  const trip = tripOf(f);
  return { f, trip, at: wayOf(f.from, f.to, trip.off, trip.on), plan: planFlight(f, trip, defaultCalc, f.from) };
};
const which = (x: ReturnType<typeof fly>) => x.plan.prayers.map((p) => `${p.key} ${p.when}`);

test('airports are found by code, town and name', () => {
  assert.equal(new Set(file.rows.map((r) => r[0])).size, file.rows.length);
  for (const [q, code] of [['cmb', 'CMB'], ['colombo', 'CMB'], ['heathrow', 'LHR'], ['jeddah', 'JED'], ['medina', 'MED']]) assert.ok(searchAirports(file, q).some((a) => a.code === code), q);
  assert.equal(find('CMB').tz, 'Asia/Colombo');
  for (const tz of file.tz) assert.doesNotThrow(() => new Intl.DateTimeFormat('en', { timeZone: tz }), tz);
});

test('the date of arrival is worked out from the distance', () => {
  assert.equal(fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30').trip.later, 0);
  assert.equal(fly('LHR', 'CMB', '2027-01-20', '20:40', '11:40').trip.later, 1);
  assert.equal(fly('LAX', 'SYD', '2027-06-20', '22:30', '6:30').trip.later, 2);
  const early = fly('SYD', 'LAX', '2027-06-20', '10:00', '6:00').trip;
  assert.equal(early.later, 0);
  assert.ok(early.on > early.off && early.likely);
  assert.equal(fly('LHR', 'DXB', '2027-01-10', '3:00', '8:00').trip.likely, false);
  const late = fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30', 90).trip;
  assert.equal(late.off - fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30').trip.off, 90 * MIN);
});

test('the plane starts and lands at its airports, and crosses the date line without a jump', () => {
  const { f, trip, at } = fly('LAX', 'SYD', '2027-06-20', '22:30', '6:30');
  const [a, b] = [at(trip.off), at(trip.on)];
  assert.ok(Math.abs(a.lat - f.from.lat) < 0.01 && Math.abs(a.lon - f.from.lon) < 0.01 && a.height === 0);
  assert.ok(Math.abs(b.lat - f.to.lat) < 0.01 && Math.abs(b.lon + 360 - f.to.lon) < 0.01 && b.height === 0);
  for (let ms = trip.off; ms < trip.on; ms += MIN) assert.ok(Math.abs(at(ms + MIN).lon - at(ms).lon) < 1);
});

test('Maghrib on board begins when the sun goes down as seen from the plane', () => {
  for (const x of [fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30'), fly('DXB', 'SIN', '2027-03-20', '14:00', '1:30')]) {
    const maghrib = x.plan.prayers.find((p) => p.key === 'maghrib')!;
    const s = x.at(maghrib.from);
    assert.ok(s.height > 10_000);
    assert.ok(Math.abs(sunAt(maghrib.from, s.lat, s.lon).altitude + dipAt(s.height)) < 0.3);
    // That is later than on the ground below.
    const below = timesFor({ name: '', country: '', lat: s.lat, lon: s.lon, tz: 'UTC' }, parseKey(new Date(maghrib.from).toISOString().slice(0, 10)), defaultCalc).maghrib;
    const gap = (maghrib.from - below) / MIN;
    assert.ok(gap > 8 && gap < 40, `${gap}`);
  }
});

test('on the ground the times are those of the airport', () => {
  const { f, plan } = fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30');
  const there = timesFor(f.from, { y: 2027, m: 1, d: 10 }, defaultCalc);
  assert.ok(Math.abs(plan.prayers[0].from - there.dhuhr) <= MIN);
  const night = timesFor(f.to, { y: 2027, m: 1, d: 11 }, defaultCalc);
  assert.equal(plan.next?.key, 'fajr');
  assert.ok(Math.abs(plan.next!.from - night.fajr) <= MIN);
});

test('prayers keep their order, without a gap', () => {
  for (const x of [fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30'), fly('DXB', 'LAX', '2027-06-20', '8:30', '13:30'), fly('SYD', 'LAX', '2027-06-20', '10:00', '6:00'), fly('JFK', 'SIN', '2027-12-20', '22:00', '6:00')]) {
    x.plan.prayers.forEach((p, i, all) => {
      assert.ok(p.until > p.from);
      if (i && p.key !== 'dhuhr') assert.equal(p.from, all[i - 1].until);
    });
  }
  assert.equal(fly('JFK', 'SIN', '2027-12-20', '22:00', '6:00').plan.polar, true);
  assert.equal(fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30').plan.polar, false);
});

test('each prayer says where it is best prayed', () => {
  // Dhuhr begins at 12:19, when boarding starts, and ends on board.
  const x = fly('CMB', 'LHR', '2027-01-10', '13:00', '19:30');
  assert.deepEqual(which(x), ['dhuhr gate', 'asr board', 'maghrib board', 'isha after']);
  // A traveller could pray Maghrib with Isha after landing.
  assert.deepEqual(x.plan.prayers[2].join, { with: 'isha', when: 'after' });
  // A short hop: there is time before it and after it.
  assert.deepEqual(which(fly('CMB', 'MLE', '2027-01-10', '12:30', '13:30')), ['dhuhr either']);
  // Dhuhr ends on board, so it is prayed before, and Asr could be joined to it.
  const y = fly('DXB', 'LHR', '2027-01-10', '14:00', '18:00');
  assert.deepEqual(which(y), ['dhuhr before', 'asr board', 'maghrib board']);
  assert.deepEqual(y.plan.prayers[1].join, { with: 'dhuhr', when: 'before' });
});

test('the Qibla is told from the nose of the plane', () => {
  // From Colombo straight to Jeddah, Makkah is ahead, and behind on the way back.
  const there = fly('CMB', 'JED', '2027-03-01', '10:00', '13:30');
  const middle = (x: typeof there) => x.at((x.trip.off + x.trip.on) / 2);
  assert.equal(sideOf(qiblaInSeat(middle(there))), 0);
  assert.equal(sideOf(qiblaInSeat(middle(fly('JED', 'CMB', '2027-03-01', '10:00', '18:00')))), 4);
  // From Cairo to Dubai it lies to the right.
  const east = qiblaInSeat(middle(fly('CAI', 'DXB', '2027-03-01', '10:00', '15:30')));
  assert.ok(east > 45 && east < 180, `${east}`);
  assert.equal(hourOf(90), 3);
  assert.equal(hourOf(359), 12);
});
