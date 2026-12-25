import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { AFTER_PRAYER, backward, beadsFor, DHIKR, forward, litBeads, type Count } from '../src/lib/dhikr.ts';
import { defaultCalc, type Place } from '../src/lib/prayer.ts';
import { defaultReminders, plan, sunnahText, type PlanInput } from '../src/lib/reminders.ts';
import { sunnahLine, SUNNAH } from '../src/lib/sunnah.ts';
import { momentOf } from '../src/lib/time.ts';
import { widgetPlan } from '../src/lib/widget.ts';

const colombo: Place = { name: 'Colombo', country: 'LK', lat: 6.927, lon: 79.861, tz: 'Asia/Colombo' };
const names = { fajr: 'Subah', sunrise: 'Sunrise', dhuhr: 'Luhar', jumuah: 'Jummah', asr: 'Asar', maghrib: 'Magrib', isha: 'Isha' };
const input = (change: Partial<PlanInput> = {}): PlanInput => ({
  reminders: defaultReminders(), place: colombo, calc: defaultCalc, hijriAdjust: 0, jamaah: {}, names, h24: true, pausedUntil: null, prayed: new Set(), ...change,
});
const friday = momentOf({ y: 2026, m: 12, d: 25 }, 0, colombo.tz);
const saturday = momentOf({ y: 2026, m: 12, d: 26 }, 0, colombo.tz);

test("a prayer reminder uses the person's own names, also for the Friday prayer", () => {
  const titles = (from: number) => plan(input(), from, 0).map((x) => x.title.split(',')[0]);
  assert.deepEqual(titles(friday), ['Subah', 'Jummah', 'Asar', 'Magrib', 'Isha']);
  assert.deepEqual(titles(saturday), ['Subah', 'Luhar', 'Asar', 'Magrib', 'Isha']);
});

test('the Sunnah prayers are only mentioned when that is wanted', () => {
  const body = (from: number, sunnahNote: boolean) => plan(input({ sunnahNote }), from, 0)[1].body;
  assert.equal(body(saturday, false), 'It is time to pray Luhar in Colombo.');
  assert.equal(body(saturday, true), 'It is time to pray Luhar in Colombo. Sunnah: four before, two after.');
  assert.match(body(friday, true), /Jummah in Colombo\. Sunnah: .*after/);
  assert.equal(sunnahLine('fajr', false), 'Sunnah: two before.');
  for (const s of SUNNAH) {
    const { title, body: text } = sunnahText(s.id, names);
    assert.ok(title && !/\{|undefined/.test(title + text), s.id);
  }
});

test('reminders that need words of the day get them, and are left out without', () => {
  const reminders = defaultReminders().map((r) => ({ ...r, on: r.fill === 'hadith' }));
  assert.equal(reminders.filter((r) => r.on).length, 1);
  const [one] = plan(input({ reminders, fill: () => ({ title: 'Hadith: A good word', body: 'A good word is charity.' }) }), friday, 0);
  assert.deepEqual([one.title, one.body], ['Hadith: A good word', 'A good word is charity.']);
});

test('the hadith kept for a season exist', () => {
  const known = new Set((JSON.parse(fs.readFileSync('src/data/hadith.json', 'utf8')) as { id: string }[]).map((h) => h.id));
  const code = fs.readFileSync('src/state/daily.ts', 'utf8');
  const season = /const SEASON[^{]*\{([\s\S]*?)\};/.exec(code)![1];
  const ids = [...season.matchAll(/: '(\w+)'/g)].map((x) => x[1]);
  assert.ok(ids.length > 10);
  for (const id of ids) assert.ok(known.has(id), id);
});

test('counting: rounds, going back, and beads', () => {
  let n: Count = { count: 0, rounds: 0 };
  const rang: number[] = [];
  for (let i = 1; i <= 70; i++) {
    const { full, ...next } = forward(n, 33);
    if (full) rang.push(i);
    n = next;
  }
  assert.deepEqual([n, rang], [{ count: 4, rounds: 2 }, [33, 66]]);
  for (let i = 0; i < 70; i++) n = backward(n, 33);
  assert.deepEqual(n, { count: 0, rounds: 0 });
  assert.deepEqual(forward({ count: 32, rounds: 0 }, 0), { count: 33, rounds: 0, full: true }, 'without an end, every 33rd is felt');
  assert.equal(litBeads(33, 33, 33), 33);
  assert.equal(litBeads(50, 100, 33), 16);
  assert.equal(litBeads(34, 0, 33), 1);
  assert.equal(beadsFor(34), 34);
  assert.equal(AFTER_PRAYER.reduce((sum, id) => sum + DHIKR.find((d) => d.id === id)!.target, 0), 100);
});

test('the widget knows every coming time, and which day and prayer it belongs to', () => {
  const now = momentOf({ y: 2026, m: 12, d: 25 }, 14 * 60, colombo.tz); // Friday, two in the afternoon
  const w = widgetPlan({ place: colombo, calc: defaultCalc, names, h24: true, hijriAdjust: -1 }, now, 30);
  assert.equal(w.days.length, 31);
  assert.deepEqual(w.days[0], { date: '15 Rajab', prayers: [['Subah', '04:56'], ['Jummah', '12:12'], ['Asar', '15:33'], ['Magrib', '18:04'], ['Isha', '19:18']] });
  assert.equal(w.days[1].prayers[1][0], 'Luhar');
  const [first, , , fajr, sunrise] = w.times;
  assert.deepEqual(first.slice(1), [0, 2, 'Asar', '15:33']);
  assert.deepEqual(fajr.slice(1, 4), [1, 0, 'Subah']);
  assert.deepEqual(sunrise.slice(1, 4), [1, -1, 'Sunrise']);
  assert.ok(w.times.every((x, i) => x[0] > (i ? w.times[i - 1][0] : now)), 'one after the other');
  assert.equal(w.times.length, 3 + 30 * 6);
  assert.ok(JSON.stringify(w).length < 20_000);
});
