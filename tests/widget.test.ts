import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { defaultCalc, type Place } from '../src/lib/prayer.ts';
import { momentOf } from '../src/lib/time.ts';
import { WIDGET_COLORS, widgetPlan, type WidgetInput } from '../src/lib/widget.ts';

const colombo: Place = { name: 'Colombo', country: 'LK', lat: 6.927, lon: 79.861, tz: 'Asia/Colombo' };
const names = { fajr: 'Subah', sunrise: 'Sunrise', dhuhr: 'Luhar', jumuah: 'Jummah', asr: 'Asar', maghrib: 'Magrib', isha: 'Isha' };
const now = momentOf({ y: 2026, m: 12, d: 25 }, 14 * 60, colombo.tz); // Friday, two in the afternoon
const input: WidgetInput = {
  place: colombo, calc: defaultCalc, names, h24: true, hijriAdjust: -1, look: 'emerald', countdown: true, say: (x) => x,
  prayed: (date, p) => date === '2026-12-25' && (p === 'fajr' || p === 'dhuhr'),
};

test('the widget knows every coming time, and which day and prayer it belongs to', () => {
  const w = widgetPlan(input, now, 30);
  assert.equal(w.days.length, 31);
  assert.deepEqual(w.days[0], { date: '15 Rajab', prayers: [['Subah', '04:56', 1], ['Jummah', '12:12', 1], ['Asar', '15:33', 0], ['Magrib', '18:04', 0], ['Isha', '19:18', 0]] });
  assert.deepEqual(w.days[1].prayers[1].slice(0, 1), ['Luhar']);
  const [first, , , fajr, sunrise] = w.times;
  assert.deepEqual(first.slice(1), [0, 2, 'Asar', '15:33']);
  assert.deepEqual(fajr.slice(1, 4), [1, 0, 'Subah']);
  assert.deepEqual(sunrise.slice(1, 4), [1, -1, 'Sunrise']);
  assert.ok(w.times.every((x, i) => x[0] > (i ? w.times[i - 1][0] : now)), 'one after the other');
  assert.equal(w.times.length, 3 + 30 * 6);
  assert.ok(JSON.stringify(w).length < 20_000);
});

test('with a 12-hour clock, only the next time says AM or PM', () => {
  const w = widgetPlan({ ...input, h24: false }, now, 0);
  assert.equal(w.days[0].prayers[2][1], '3:33');
  assert.equal(w.times[0][4], '3:33 PM');
});

test('the widget has the same colors in the app and on the home screen', () => {
  const file = (dir: string) => fs.readFileSync(new URL(`../modules/widget/android/src/main/res/${dir}/widget.xml`, import.meta.url), 'utf8');
  /** Android writes the transparency first. */
  const css = (x: string) => (x.length === 9 ? `#${x.slice(3)}${x.slice(1, 3)}` : x);
  const style = (name: string) => Object.fromEntries([...new RegExp(`name="TaqwaWidget\\.${name}"[\\s\\S]*?</style>`).exec(file('values'))![0].matchAll(/name="widget(\w+)">(#\w+)</g)].map(([, k, v]) => [k.toLowerCase(), css(v)]));
  const colors = (dir: string) => Object.fromEntries([...file(dir).matchAll(/<color name="widget_(\w+)">(#\w+)</g)].map(([, k, v]) => [k, css(v)]));
  assert.deepEqual({ emerald: style('Emerald'), light: colors('values'), dark: colors('values-night'), clear: style('Clear') }, WIDGET_COLORS);
});
