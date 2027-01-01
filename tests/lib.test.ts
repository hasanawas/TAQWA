import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { nearestCity, searchCities, type CityFile } from '../src/lib/cities.ts';
import { goodDays, goodToFast } from '../src/lib/fasting.ts';
import { fitWords, textWidth } from '../src/lib/fit.ts';
import { fromHijri, toHijri } from '../src/lib/hijri.ts';
import { needleOff } from '../src/lib/north.ts';
import { current, defaultCalc, distanceKm, KAABA, qiblaFrom, timesFor, TIMES, type Place } from '../src/lib/prayer.ts';
import { defaultReminders, fitted, plan, repeatText, type PlanInput, type Repeat } from '../src/lib/reminders.ts';
import { sunAt } from '../src/lib/sky.ts';
import { clockAt, clockText, dayKey, HOUR, momentOf, weekday, weekStartIn } from '../src/lib/time.ts';

const colombo: Place = { name: 'Colombo', country: 'LK', lat: 6.927, lon: 79.861, tz: 'Asia/Colombo' };
const makkah: Place = { name: 'Mecca', country: 'SA', lat: 21.427, lon: 39.826, tz: 'Asia/Riyadh' };
const london: Place = { name: 'London', country: 'GB', lat: 51.509, lon: -0.126, tz: 'Europe/London' };
const tromso: Place = { name: 'Tromsø', country: 'NO', lat: 69.649, lon: 18.956, tz: 'Europe/Oslo' };
const names = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', jumuah: "Jumu'ah", asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };

test('clock times survive a round trip, also across daylight saving', () => {
  for (const [day, tz] of [[{ y: 2026, m: 3, d: 29 }, 'Europe/London'], [{ y: 2026, m: 10, d: 25 }, 'Europe/London'], [{ y: 2026, m: 11, d: 1 }, 'America/New_York']] as const) {
    const at = momentOf(day, 15 * 60 + 30, tz);
    const c = clockAt(at, tz);
    assert.deepEqual([c.y, c.m, c.d, c.h, c.min], [day.y, day.m, day.d, 15, 30]);
  }
});

test('times come in order on every day of the year, also far north', () => {
  for (const place of [colombo, makkah, london, tromso]) {
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(Date.UTC(2027, 0, 1 + i));
      const t = timesFor(place, { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }, defaultCalc);
      const list = TIMES.map((k) => t[k]);
      assert.ok(list.every(Number.isFinite), `${place.name} ${d.toISOString()}`);
      for (let k = 1; k < list.length; k++) assert.ok(list[k] > list[k - 1], `${place.name} ${d.toISOString()} ${TIMES[k]}`);
      assert.ok(t.lastThird > t.midnight && t.midnight > t.maghrib);
    }
  }
});

test('the sun stands where each prayer time says it should', () => {
  const t = timesFor(colombo, { y: 2026, m: 12, d: 25 }, { ...defaultCalc, method: 'karachi' });
  assert.ok(Math.abs(sunAt(t.fajr, colombo.lat, colombo.lon).altitude + 18) < 0.3);
  assert.ok(Math.abs(sunAt(t.isha, colombo.lat, colombo.lon).altitude + 18) < 0.3);
  assert.ok(Math.abs(sunAt(t.maghrib, colombo.lat, colombo.lon).altitude + 0.83) < 0.3);
  assert.ok(Math.abs(sunAt(t.dhuhr, colombo.lat, colombo.lon).azimuth - 180) < 1.5);
});

test('the current and next prayer', () => {
  const days = [24, 25, 26].map((d) => timesFor(colombo, { y: 2026, m: 12, d }, defaultCalc));
  const at = (h: number, min: number) => current(momentOf({ y: 2026, m: 12, d: 25 }, h * 60 + min, colombo.tz), days[0], days[1], days[2]);
  assert.equal(at(2, 0).now, 'isha');
  assert.equal(at(2, 0).next.key, 'fajr');
  assert.equal(at(8, 0).now, null);
  assert.equal(at(5, 30).next.key, 'sunrise');
  assert.equal(at(5, 30).nextPrayer.key, 'dhuhr');
  assert.equal(at(13, 0).now, 'dhuhr');
  assert.equal(at(21, 0).next.tomorrow, true);
});

test('Hijri dates match known days', () => {
  assert.deepEqual(toHijri({ y: 2026, m: 2, d: 18 }), { y: 1447, m: 9, d: 1 });
  assert.deepEqual(toHijri({ y: 2025, m: 6, d: 6 }), { y: 1446, m: 12, d: 10 });
  assert.deepEqual(fromHijri(toHijri({ y: 2026, m: 12, d: 25 }, -1), -1), { y: 2026, m: 12, d: 25 });
});

test('Qibla bearings match published values', () => {
  assert.ok(Math.abs(qiblaFrom(51.5074, -0.1278) - 119) < 0.5); // London
  assert.ok(Math.abs(qiblaFrom(40.7128, -74.006) - 58.5) < 0.5); // New York
  assert.ok(Math.abs(qiblaFrom(-6.2, 106.8) - 295.1) < 0.5); // Jakarta
  assert.ok(Math.abs(distanceKm(51.5074, -0.1278, KAABA.lat, KAABA.lon) - 4794) < 20);
});

test('city search handles spellings, accents and the user\'s country', () => {
  const f: CityFile = JSON.parse(fs.readFileSync(new URL('../src/data/cities.txt', import.meta.url), 'utf8'));
  assert.equal(searchCities(f, 'makkah')[0].name, 'Mecca');
  assert.equal(searchCities(f, 'Tromso')[0].name, 'Tromsø');
  assert.equal(searchCities(f, 'katt', 'LK')[0].name, 'Kattankudy');
  assert.equal(searchCities(f, 'col', 'LK')[0].name, 'Colombo');
  assert.equal(nearestCity(f, 6.9, 79.86).place.country, 'LK');
  assert.equal(nearestCity(f, 40.75, -73.99).place.tz, 'America/New_York');
});

const input = (change: Partial<PlanInput> = {}): PlanInput => ({
  reminders: defaultReminders(), place: colombo, calc: defaultCalc, hijriAdjust: 0, jamaah: {}, names, h24: false, pausedUntil: null, prayed: new Set(), ...change,
});
const start = momentOf({ y: 2026, m: 12, d: 25 }, 0, colombo.tz); // a Friday

test('the five prayers are planned by default and nothing else', () => {
  const list = plan(input(), start, 0);
  assert.deepEqual(list.map((x) => x.id), ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
  assert.equal(list[2].title, 'Asr, 3:33 PM');
});

test('switching a reminder off, pausing and marking a prayer all keep it quiet', () => {
  const on = (ids: string[]) => defaultReminders().map((r) => ({ ...r, on: ids.includes(r.id) }));
  assert.equal(plan(input({ reminders: on([]) }), start, 3).length, 0);
  const paused = plan(input({ pausedUntil: '2026-12-26' }), start, 3);
  assert.equal(clockAt(paused[0].at, colombo.tz).d, 27);
  const nudge = input({ reminders: on(['dhuhr-end']) });
  assert.equal(plan(nudge, start, 0).length, 1);
  assert.equal(plan({ ...nudge, prayed: new Set(['2026-12-25|dhuhr']) }, start, 0).length, 0);
});

test('weekly, fasting and Ramadan reminders land on the right days', () => {
  const only = (id: string) => input({ reminders: defaultReminders().map((r) => ({ ...r, on: r.id === id })) });
  const dayOf = (at: number) => new Date(at + 5.5 * HOUR).getUTCDay();
  assert.ok(plan(only('kahf'), start, 30).every((x) => dayOf(x.at) === 5));
  assert.ok(plan(only('monthu'), start, 30).every((x) => [0, 3].includes(dayOf(x.at))));
  const suhoor = plan(only('suhoor'), start, 90);
  assert.ok(suhoor.length === 29 || suhoor.length === 30);
  assert.equal(clockText(suhoor[0].at, colombo.tz, true)[0] < '05:00', true);
  // 13 Dhul-Hijjah is a white day on which fasting is not allowed.
  const white = plan(only('white'), momentOf({ y: 2027, m: 5, d: 1 }, 0, colombo.tz), 40);
  assert.ok(white.every((x) => toHijri(clockAt(x.at + 24 * HOUR, colombo.tz)).d !== 13 || toHijri(clockAt(x.at + 24 * HOUR, colombo.tz)).m !== 12));
});

test('rest days quiet the prayers and the fasts, but nothing else', () => {
  const all = defaultReminders().map((r) => ({ ...r, on: true }));
  const resting = plan(input({ reminders: all, rest: (d) => d >= '2026-12-26' }), start, 3);
  const later = resting.filter((x) => dayKey(clockAt(x.at, colombo.tz)) > '2026-12-26').map((x) => x.id);
  assert.ok(later.includes('hadith') && later.includes('morning') && later.includes('quran'));
  assert.ok(!later.some((id) => ['fajr', 'asr-before', 'isha-end', 'witr', 'duha', 'monthu', 'white'].includes(id)));
  assert.ok(resting.some((x) => x.id === 'isha' && dayKey(clockAt(x.at, colombo.tz)) === '2026-12-25'));
});

test('quiet hours run past midnight and can leave the prayers alone', () => {
  const reminders = defaultReminders().map((r) => ({ ...r, on: ['fajr', 'fajr-before', 'mulk', 'hadith'].includes(r.id) }));
  const quiet = { on: true, from: 21 * 60, to: 6 * 60, keepPrayers: true };
  assert.deepEqual(plan(input({ reminders, quiet }), start, 0).map((x) => x.id), ['fajr', 'hadith']);
  assert.deepEqual(plan(input({ reminders, quiet: { ...quiet, keepPrayers: false } }), start, 0).map((x) => x.id), ['hadith']);
});

test('reminders on one day, once a month and once a year', () => {
  const mine = (repeat: Repeat, dayBefore = false) => input({ reminders: [{ id: 'own-1', group: 'own', title: 'x', body: '', on: true, when: { type: 'clock', minutes: 540 }, repeat, dayBefore, sound: 'none', vibrate: false, opens: '/' }] });
  const dates = (x: PlanInput, days: number) => plan(x, start, days).map((p) => dayKey(clockAt(p.at, colombo.tz)));
  assert.deepEqual(dates(mine({ type: 'once', date: '2027-01-03' }), 30), ['2027-01-03']);
  assert.deepEqual(dates(mine({ type: 'once', date: '2027-01-03' }, true), 30), ['2027-01-02']);
  assert.deepEqual(dates(mine({ type: 'monthly', d: 31 }), 70), ['2026-12-31', '2027-01-31', '2027-02-28']);
  const yearly = plan(mine({ type: 'hijri', m: 9, d: 30 }), start, 400).map((p) => toHijri(clockAt(p.at, colombo.tz)));
  assert.equal(yearly.length, 1);
  assert.ok(yearly[0].m === 9 && yearly[0].d >= 29);
  assert.equal(repeatText({ type: 'once', date: '2027-01-03' }), 'Only on 3\u00a0January 2027');
  assert.equal(repeatText({ type: 'hijri', m: 9, d: 1 }), 'Every year on 1\u00a0Ramadan');
});

test('a full phone still keeps the rare reminders', () => {
  const reminders = [
    ...defaultReminders().map((r) => ({ ...r, on: true })),
    { ...defaultReminders()[0], id: 'own-1', group: 'own' as const, prayer: undefined, title: 'Zakat', when: { type: 'clock' as const, minutes: 540 }, repeat: { type: 'once' as const, date: '2027-01-20' } },
  ];
  const all = plan(input({ reminders }), start, 30);
  const kept = fitted(all, reminders, 60);
  assert.equal(kept.length, 60);
  assert.ok(kept.some((x) => x.id === 'own-1'));
  assert.ok(kept.every((x, i) => i === 0 || x.at >= kept[i - 1].at));
});

test('days that are good to fast', () => {
  const why = (y: number, m: number, d: number) => goodToFast({ y, m, d }, toHijri({ y, m, d }))?.name;
  assert.equal(why(2026, 5, 26), 'Day of Arafah');
  assert.equal(why(2026, 5, 27), undefined); // Eid al-Adha
  assert.equal(why(2026, 3, 20), undefined); // Eid al-Fitr
  assert.equal(why(2026, 3, 2), undefined); // a Monday in Ramadan
  assert.equal(why(2026, 6, 25), 'Ashura');
  const list = goodDays({ y: 2026, m: 12, d: 25 }, 0, 8);
  assert.equal(list.length, 8);
  assert.ok(list.every((x) => [1, 4].includes(weekday(x.day)) || (x.h.d >= 13 && x.h.d <= 15)));
});

test('weeks begin on the usual day of each country', () => {
  assert.deepEqual(['LK', 'GB', 'US', 'EG', 'SA', 'PK', 'MV', ''].map(weekStartIn), [1, 1, 0, 6, 0, 0, 5, 1]);
});

test('text shrinks until its longest word fits', () => {
  assert.equal(fitWords('Fajr', 15, 100), 15);
  const size = fitWords('Tayammum', 25, 96);
  assert.ok(size < 18 && size * textWidth('Tayammum') <= 96);
  assert.equal(fitWords('Al-Muqtadir', 14, 98), 14, 'a name may break after its hyphen');
});

test('the compass is corrected from magnetic to true north', () => {
  const from2025 = Date.UTC(2025, 0, 1);
  // The two places published with the World Magnetic Model 2025, then cities where the needle is far off.
  assert.equal(needleOff(80, 0, from2025), 1.28);
  assert.equal(needleOff(0, 120, from2025), -0.16);
  const now = Date.UTC(2026, 11, 25);
  assert.equal(Math.round(needleOff(6.927, 79.861, now)), -2);
  assert.equal(Math.round(needleOff(-33.92, 18.42, now)), -27);
  assert.equal(Math.round(needleOff(-36.85, 174.76, now)), 20);
});
