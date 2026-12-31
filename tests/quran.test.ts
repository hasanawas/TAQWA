import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { isArabic, juzOf, markAfter, pageOf, PAGES, partsOf, planState, readRef, skeleton } from '../src/lib/quran.ts';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../src/data/quran/${f}`, import.meta.url), 'utf8'));
const pages: number[][] = read('pages.json');
const juz: number[][] = read('juz.json');
const ar: string[][] = read('ar.txt');
const counts = ar.map((s) => s.length);

test('every ayah is on exactly one page', () => {
  const seen = new Set<string>();
  for (let p = 1; p <= PAGES; p++) {
    for (const { s, from, to } of partsOf(pages, counts, p)) {
      for (let a = from; a <= to; a++) {
        assert.ok(!seen.has(`${s}:${a}`), `${s}:${a} twice`);
        seen.add(`${s}:${a}`);
        assert.equal(pageOf(pages, { s, a }), p);
      }
    }
  }
  assert.equal(seen.size, 6236);
});

test('known places in the Madinah mushaf', () => {
  assert.equal(pageOf(pages, { s: 2, a: 255 }), 42);
  assert.equal(pageOf(pages, { s: 18, a: 1 }), 293);
  assert.equal(pageOf(pages, { s: 36, a: 1 }), 440);
  assert.equal(pageOf(pages, { s: 67, a: 1 }), 562);
  assert.equal(pageOf(pages, { s: 114, a: 6 }), 604);
  assert.equal(juzOf(juz, { s: 2, a: 255 }), 3);
  assert.equal(juzOf(juz, { s: 78, a: 1 }), 30);
  assert.deepEqual(partsOf(pages, counts, 604).map((p) => p.s), [112, 113, 114]);
});

test('references', () => {
  assert.deepEqual(readRef('2:255', counts), { s: 2, a: 255 });
  assert.deepEqual(readRef(' 18 10 ', counts), { s: 18, a: 10 });
  assert.equal(readRef('1:8', counts), null);
  assert.equal(readRef('115:1', counts), null);
  assert.equal(readRef('kahf', counts), null);
});

test('Arabic search does not depend on the spelling', () => {
  assert.ok(skeleton(ar[0][1]).includes(skeleton('رب العالمين')));
  assert.ok(skeleton(ar[1][254]).includes(skeleton('الله لا إله إلا هو الحي القيوم')));
  assert.ok(isArabic('كهف') && !isArabic('kahf'));
});

test('the bookmark goes along only from the page where it lies', () => {
  assert.deepEqual(markAfter({ s: 1, a: 1 }, 1, pages), { s: 2, a: 1 });
  assert.deepEqual(markAfter({ s: 2, a: 4 }, 2, pages), { s: 2, a: 6 });
  assert.equal(markAfter({ s: 2, a: 4 }, 3, pages), null);
  assert.equal(markAfter(null, 3, pages), null);
  assert.deepEqual(markAfter({ s: 114, a: 1 }, 604, pages), { s: 1, a: 1 });
});

test('the reading plan goes on after the last page and skips pages that are read', () => {
  const plan = { pages: 4, from: 603, start: '2026-12-25' };
  assert.equal(planState(plan, {}).next, 603);
  assert.equal(planState(plan, { '2026-12-24': [603] }).next, 603);
  assert.equal(planState(plan, { '2026-12-25': [603, 604] }).next, 1);
  assert.equal(planState(plan, { '2026-12-26': Array.from({ length: 604 }, (_, i) => i + 1) }).next, null);
});
