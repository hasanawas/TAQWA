// The app's times next to official timetables, looked up in December 2026.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ZONES, zoneOf } from '../src/lib/lanka.ts';
import { defaultCalc, methodFor, METHODS, timesFor, TIMES, zoneInUse, type Place } from '../src/lib/prayer.ts';

const minutes = (s: string) => Number(s.split(':')[0]) * 60 + Number(s.split(':')[1]);
/** How many minutes the app is later than the table, for each time that the table has. */
function gaps(place: Place, row: string, calc = defaultCalc): number[] {
  const [date, ...official] = row.split(' ');
  const [y, m, d] = date.split('-').map(Number);
  const t = timesFor(place, { y, m, d }, calc);
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: place.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return TIMES.flatMap((k, i) => (official[i] === '-' ? [] : [minutes(clock.format(t[k])) - minutes(official[i])]));
}

// https://www.acju.lk/prayer-times/ : Fajr, sunrise, Dhuhr, Asr (Shafi'i), Maghrib, Isha
const LANKA: [zone: number, lat: number, lon: number, ...rows: string[]][] = [
  [1, 6.935, 79.849, '2026-01-01 5:00 6:22 12:15 15:37 18:07 19:21', '2026-07-01 4:34 5:59 12:16 15:43 18:32 19:47', '2026-10-15 4:40 5:57 11:58 15:17 17:57 19:06', '2026-12-25 4:56 6:19 12:12 15:34 18:04 19:18'],
  [2, 9.668, 80.007, '2026-01-01 5:04 6:27 12:15 15:34 18:03 19:17', '2026-07-01 4:29 5:54 12:16 15:43 18:36 19:53'],
  [3, 8.751, 80.497, '2026-01-01 5:01 6:24 12:13 15:32 18:01 19:15', '2026-07-01 4:27 5:53 12:14 15:40 18:34 19:50'],
  [4, 8.036, 79.828, '2026-01-01 5:02 6:25 12:16 15:36 18:06 19:20', '2026-04-29 4:37 5:57 12:10 15:24 18:22 19:33'],
  [5, 8.312, 80.413, '2026-01-01 4:59 6:23 12:13 15:33 18:02 19:17', '2026-07-01 4:29 5:54 12:14 15:41 18:32 19:48'],
  [6, 7.484, 80.368, '2026-01-01 4:58 6:21 12:13 15:34 18:04 19:18', '2026-07-01 4:31 5:56 12:14 15:41 18:31 19:46'],
  [7, 7.291, 80.634, '2026-01-01 4:57 6:20 12:12 15:33 18:03 19:18', '2026-04-15 4:41 5:59 12:09 15:15 18:17 19:27'],
  [8, 7.675, 81.73, '2026-01-01 4:53 6:16 12:08 15:29 17:58 19:13', '2026-07-01 4:25 5:50 12:08 15:35 18:26 19:41'],
  [9, 8.578, 81.229, '2026-01-01 4:58 6:21 12:11 15:30 17:59 19:13', '2026-04-15 4:38 5:57 12:07 15:11 18:17 19:27'],
  [10, 6.98, 81.058, '2026-01-01 4:55 6:18 12:10 15:32 18:02 19:16', '2026-07-01 4:29 5:54 12:11 15:38 18:27 19:43'],
  [11, 7.252, 80.447, '2026-01-01 4:57 6:20 12:13 15:35 18:05 19:20', '2026-07-01 4:33 5:57 12:14 15:41 18:29 19:45'],
  [12, 6.046, 80.21, '2026-01-01 4:57 6:19 12:14 15:36 18:07 19:21', '2026-10-15 4:38 5:55 11:56 15:15 17:56 19:05'],
  [13, 6.124, 81.119, '2026-01-01 4:54 6:17 12:12 15:34 18:05 19:19', '2026-07-01 4:32 5:57 12:12 15:39 18:26 19:42'],
];

test('Sri Lanka follows the timetable of the 13 zones', () => {
  const all: number[] = [];
  for (const [zone, lat, lon, ...rows] of LANKA) {
    const place = { name: 'x', country: 'LK', lat, lon, tz: 'Asia/Colombo' };
    assert.equal(zoneInUse(defaultCalc, place), zone);
    for (const row of rows) {
      const g = gaps(place, row);
      assert.ok(g.every((x) => Math.abs(x) <= 1), `zone ${zone}, ${row}: ${g}`);
      all.push(...g);
    }
  }
  assert.ok(all.filter((x) => x === 0).length > all.length * 0.85);
});

test('a zone can be chosen, and counts only in Sri Lanka', () => {
  const kandy: Place = { name: 'Kandy', country: 'LK', lat: 7.291, lon: 80.634, tz: 'Asia/Colombo' };
  assert.equal(ZONES.length, 13);
  assert.equal(zoneOf(kandy.lat, kandy.lon), 7);
  assert.equal(zoneInUse({ ...defaultCalc, zone: 1 }, kandy), 1);
  assert.ok(gaps(kandy, '2026-12-25 4:56 6:19 12:12 15:34 18:04 19:18', { ...defaultCalc, zone: 1 }).every((x) => Math.abs(x) <= 1));
  assert.equal(zoneInUse({ ...defaultCalc, method: 'mwl', zone: 1 }, kandy), 0);
  assert.equal(zoneInUse({ ...defaultCalc, method: 'acju', zone: 1 }, { ...kandy, country: 'IN' }), 0);
});

const WORLD: [place: Place, most: number, ...rows: string[]][] = [
  // Diyanet, printed by gazetevatan.com
  [{ name: 'Istanbul', country: 'TR', lat: 41.014, lon: 28.95, tz: 'Europe/Istanbul' }, 0, '2026-12-25 06:48 08:20 13:09 15:27 17:48 19:14', '2027-01-09 06:51 08:22 13:16 15:39 18:00 19:26'],
  // JAKIM, from muftiwp.gov.my. One table for a zone, so a place can be two minutes off.
  [{ name: 'Kuala Lumpur', country: 'MY', lat: 3.141, lon: 101.687, tz: 'Asia/Kuala_Lumpur' }, 2, '2024-01-15 06:13 07:23 13:25 16:47 19:23 20:36', '2024-06-15 05:51 07:04 13:17 16:42 19:26 20:41', '2024-10-01 05:53 06:59 13:06 16:16 19:07 20:16'],
  [{ name: 'Labuan', country: 'MY', lat: 5.28, lon: 115.24, tz: 'Asia/Kuala_Lumpur' }, 1, '2026-01-01 05:14 06:27 12:24 15:46 18:18 19:33', '2026-07-01 04:55 06:09 12:25 15:51 18:36 19:52'],
  // Kemenag, printed by liputan6.com
  [{ name: 'Jakarta', country: 'ID', lat: -6.215, lon: 106.845, tz: 'Asia/Jakarta' }, 1, '2026-03-20 04:42 - 12:04 15:13 18:07 19:15', '2026-07-20 04:45 - 12:03 15:24 17:57 19:09', '2026-12-25 04:15 - 11:56 15:22 18:10 19:26'],
  // MUIS, from data.gov.sg
  [{ name: 'Singapore', country: 'SG', lat: 1.29, lon: 103.85, tz: 'Asia/Singapore' }, 1, '2024-01-05 05:46 07:09 13:12 16:36 19:12 20:27', '2026-12-25 05:40 07:04 13:07 16:31 19:07 20:22'],
  // Ministry of Habous, printed by wadifapublic.ma
  [{ name: 'Casablanca', country: 'MA', lat: 33.589, lon: -7.604, tz: 'Africa/Casablanca' }, 1, '2026-12-01 05:44 07:17 12:24 15:04 17:27 18:45', '2026-12-25 05:59 07:33 12:36 15:10 17:33 18:53'],
  // Ministry of Religious Affairs, printed by algerie360.com
  [{ name: 'Algiers', country: 'DZ', lat: 36.752, lon: 3.042, tz: 'Africa/Algiers' }, 1, '2026-12-24 06:24 07:56 12:47 15:21 17:39 19:06'],
  // The official table for Tunis, printed by lapresse.tn
  [{ name: 'Tunis', country: 'TN', lat: 36.819, lon: 10.166, tz: 'Africa/Tunis' }, 2, '2026-02-18 05:38 - 12:40 15:36 18:04 19:30', '2026-03-09 05:12 - 12:37 15:48 18:24 19:48'],
  // khaleejtimes.com
  [{ name: 'Dubai', country: 'AE', lat: 25.077, lon: 55.309, tz: 'Asia/Dubai' }, 1, '2026-12-01 05:25 06:43 12:11 15:09 17:32 18:50', '2026-12-25 05:39 06:58 12:22 15:18 17:40 18:59'],
  // Printed by marhaba.qa
  [{ name: 'Doha', country: 'QA', lat: 25.285, lon: 51.531, tz: 'Asia/Qatar' }, 0, '2026-02-18 04:49 06:07 11:49 15:05 17:32 19:02', '2026-03-19 04:22 05:39 11:43 15:09 17:47 19:17'],
  // met.gov.kw
  [{ name: 'Kuwait', country: 'KW', lat: 29.37, lon: 47.978, tz: 'Asia/Kuwait' }, 1, '2026-12-24 05:14 06:39 11:47 14:37 16:55 18:17'],
  // Egyptian General Authority of Survey, printed by egypttelegraph.com
  [{ name: 'Cairo', country: 'EG', lat: 30.063, lon: 31.25, tz: 'Africa/Cairo' }, 1, '2026-12-25 05:16 06:49 11:55 14:43 17:02 18:25'],
  // Islamic Foundation, printed by jugantor.com and risingbd.com
  [{ name: 'Dhaka', country: 'BD', lat: 23.71, lon: 90.407, tz: 'Asia/Dhaka' }, 1, '2026-12-13 05:11 - 11:53 15:37 17:13 18:34', '2026-12-16 05:13 06:33 11:54 15:38 17:15 18:36'],
];

test('other countries follow their official timetables', () => {
  for (const [place, most, ...rows] of WORLD)
    for (const row of rows) {
      const g = gaps(place, row);
      assert.ok(g.every((x) => Math.abs(x) <= most), `${place.name}, ${row}: ${g}`);
    }
});

test('every country with a method of its own names one that exists', () => {
  for (const country of ['LK', 'SA', 'EG', 'US', 'GB', 'TR', 'AE', 'OM', 'KW', 'QA', 'SG', 'MY', 'ID', 'JO', 'MA', 'DZ', 'TN', 'FR', 'RU', 'IR', 'NG'])
    assert.ok(METHODS.some((m) => m.id === methodFor(country)), country);
  assert.equal(methodFor('NG'), 'mwl');
});
