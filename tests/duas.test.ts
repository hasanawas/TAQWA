import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { arabicOf, findDuas, minutesFor, passagesOf, roundOf, setFor, SETS, SET_TOPIC, sounds, stepsOf, wholeSet, type Adhkar, type Dua, type Topic } from '../src/lib/duas.ts';
import { BASMALAH, skeleton } from '../src/lib/quran.ts';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
type Raw = Omit<Dua, 'id' | 'n'> & { id: number; n?: number };
const quran: string[][] = read('quran/ar.txt');
const adhkar: Adhkar[] = read('adhkar.json').map((x: Raw) => ({ ...x, id: `m${x.id}`, n: x.n ?? 1 }));
const topics: Topic[] = read('duas.json').chapters.map((c: { items: Raw[] }) => ({ ...c, items: c.items.map((x) => ({ ...x, id: String(x.id), n: x.n ?? 1 })) }));
const everything = [...adhkar, ...topics.flatMap((x) => x.items)];
const input = { adhkar, topics, mine: [] };
const ids = (list: Dua[]) => list.map((d) => d.id);

test('every dua has a source, a meaning and marks on its Arabic', () => {
  assert.equal(new Set(ids(everything)).size, everything.length);
  for (const d of everything) {
    assert.ok(d.ref, `${d.id} has no source`);
    if (!d.ar) assert.ok(d.before, `${d.id} says nothing`);
    else assert.ok(d.en && d.tr && /[\u064b-\u0652]/.test(d.ar), `${d.id} is not complete`);
  }
});

test('passages from the Quran are the same as in the Quran', () => {
  assert.equal(BASMALAH, quran[0][0]);
  for (const d of everything.filter((x) => x.q)) {
    const wanted = d.q!.map(([s, a, b]) => quran[s - 1].slice(a - 1, b));
    assert.equal(d.ar, wanted.map((p) => p.join(' ۝ ')).join('\n'), d.id);
    passagesOf(d).forEach((p, i) => assert.equal((p.text.match(/\u06dd/g) ?? []).length, wanted[i].length));
    assert.ok(!arabicOf(d).includes('\u06dd ') || d.q!.some(([, a, b]) => b > a));
  }
});

test('words cut out of an ayah are written as in the Quran', () => {
  const cuts = everything.filter((x) => x.uthmani);
  assert.ok(cuts.length > 40);
  // Only a doubled first letter may differ, because it belongs to the word before it.
  const plain = (s: string) => s.replace(/\u0651/g, '');
  for (const d of cuts) {
    const [, s, a, b] = /^Quran (\d+):(\d+)(?:-(\d+))?$/.exec(d.ref!)!.map(Number);
    const lines = d.ar!.split('\n');
    assert.equal(lines.length, (b || a) - a + 1, d.id);
    assert.equal(d.en!.split('\n').length, lines.length, d.id);
    lines.forEach((line, i) => {
      const ayah = quran[s - 1][a - 1 + i];
      assert.ok(` ${plain(ayah)} `.includes(` ${plain(line)} `), `${d.id}: ${line}`);
      assert.ok(ayah.includes(line.slice(3)), `${d.id}: ${line}`);
    });
  }
});

test('the short form of each set is part of the full one', () => {
  for (const set of SETS) {
    const short = ids(wholeSet(set, input, false));
    const full = ids(wholeSet(set, input, true));
    assert.ok(short.length >= 7 && short.length < full.length, set);
    assert.deepEqual(short, full.filter((x) => short.includes(x)), set);
  }
  assert.ok(ids(wholeSet('evening', input, true)).every((x) => adhkar.find((a) => a.id === x)!.when !== 'morning'));
});

test('some duas belong to one prayer only', () => {
  const after = (p: 'fajr' | 'dhuhr' | 'maghrib') => wholeSet('prayer', input, true, p);
  assert.ok(ids(after('fajr')).includes('79') && ids(after('fajr')).includes('78'));
  assert.ok(!ids(after('maghrib')).includes('79') && ids(after('maghrib')).includes('78'));
  assert.ok(!ids(after('dhuhr')).includes('78'));
  assert.deepEqual(['fajr', 'dhuhr', 'maghrib'].map((p) => after(p as 'fajr').find((d) => d.id === '74')!.n), [3, 1, 3]);
  // Subhan Allah, Alhamdu lillah and Allahu akbar with the last phrase make a hundred.
  assert.equal(after('dhuhr').filter((d) => ['70', '71', '72', '73'].includes(d.id)).reduce((n, d) => n + d.n, 0), 100);
});

test('hidden duas, own numbers and own duas', () => {
  const mine = [{ id: 'own-1', title: 'Mine', n: 1, en: 'For my parents', sets: ['sleep' as const] }];
  const all = wholeSet('sleep', { ...input, mine }, false);
  assert.equal(all.at(-1)!.id, 'own-1');
  const steps = stepsOf('sleep', all, ['sleep/130', 'morning/129'], { 'sleep/136': 10 });
  assert.ok(!ids(steps).includes('130') && ids(steps).includes('129'));
  assert.equal(steps.find((d) => d.id === '136')!.n, 10);
  assert.ok(!ids(wholeSet('morning', { ...input, mine }, true)).includes('own-1'));
  assert.ok(minutesFor(all) < minutesFor(wholeSet('sleep', input, true)));
});

const hour = 3_600_000;
const today = { fajr: 5 * hour, sunrise: 6.3 * hour, dhuhr: 12.2 * hour, asr: 15.5 * hour, maghrib: 18 * hour, isha: 19.3 * hour };
const moment = (h: number, now: 'fajr' | 'dhuhr' | 'isha' | null) => ({ ms: h * hour, key: '2026-12-25', day: { y: 2026, m: 12, d: 25 }, today, current: { now } });

test('after midnight it is still the same night', () => {
  assert.deepEqual(roundOf('sleep', moment(1, 'isha')), { key: '2026-12-24', prayer: null });
  assert.deepEqual(roundOf('prayer', moment(1, 'isha')), { key: '2026-12-24 isha', prayer: 'isha' });
  assert.equal(roundOf('sleep', moment(22, 'isha')).key, '2026-12-25');
  assert.equal(roundOf('morning', moment(6, 'fajr')).key, '2026-12-25');
  assert.deepEqual(roundOf('prayer', moment(9, null)), { key: '2026-12-25 fajr', prayer: 'fajr' });
});

test('the set that fits the hour', () => {
  assert.deepEqual([1, 5.1, 6, 12.5, 16, 18.5, 21].map((h) => setFor(moment(h, null))), ['sleep', 'prayer', 'morning', 'prayer', 'evening', 'evening', 'sleep']);
});

test('finding a dua by title, meaning, sound and Arabic', () => {
  const first = (q: string) => findDuas(q, topics)[0];
  assert.equal(first('istikhara').topic!.id, 26);
  assert.ok(findDuas('auzu', topics).some((x) => x.topic!.id === 6));
  assert.equal(sounds("A'ūdhu"), sounds('Auzu'));
  assert.equal(sounds('Subhaan Allaah'), sounds('subhanallah'));
  assert.ok(findDuas('سبحان الله', topics).length > 5);
  assert.ok(findDuas('leaving home', topics)[0].topic!.id === 10);
  assert.equal(findDuas('  ', topics).length, 0);
  assert.equal(findDuas('zzzz', topics).length, 0);
  assert.ok(skeleton('ٱلْحَمْدُ').length > 0);
});

test('the topics that are said step by step exist', () => {
  for (const id of Object.values(SET_TOPIC)) assert.ok(topics.some((x) => x.id === id));
});
