import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { afterAyah, againOf, clock, pieceAt, piecesOf, ayahsIn, beatAt, beginOf, heardAt, inText, packed, readSpots, readTimes, wordsOf } from '../src/lib/recite.ts';
import { pageOf, partsOf } from '../src/lib/quran.ts';

const p = (...n: number[]) => n.map(packed).join('');
// Two ayahs: three words with a step back to the second, and one word after a long basmalah.
const line = `${p(10, 5, 5)} ${p(0, 100)} !${p(1, 30, 90)} ${p(0, 7)} ${p(3)}"${p(300, 50)} ${p(20)}"`;
const ayahs = readTimes(line);

test('reads when each letter is said', () => {
  assert.deepEqual(ayahs, [
    { from: 0, to: 250, said: [{ w: 1, from: 10, ends: [15, 20] }, { w: 2, from: 20, ends: [120] }, { w: 2, from: 150, ends: [240] }, { w: 3, from: 240, ends: [247] }] },
    { from: 250, to: 620, said: [{ w: 1, from: 550, ends: [600] }] },
  ]);
});
test('knows the word and the letter of a moment', () => {
  const at = (s: number) => { const b = beatAt(ayahs[0], s); return b && [b.w, b.letter, +b.left.toFixed(2), b.still]; };
  assert.equal(at(0.1), null);
  assert.deepEqual(at(0.2), [1, 0, 0.1, false]);
  assert.deepEqual(at(0.3), [1, 1, 0.1, false]);
  assert.deepEqual(at(0.4), [2, 0, 2, false]);
  assert.deepEqual(at(2.6), [2, 0, 0.4, true]);
  assert.deepEqual(at(3), [2, 0, 1.8, false]);
  assert.deepEqual(at(4.9), [3, 0, 0.04, false]);
});
test('finds the ayah that is heard', () => {
  assert.deepEqual([0, 4.9, 5, 12, 40].map((s) => heardAt(ayahs, s)), [0, 0, 1, 1, 1]);
  ayahs.forEach((_, i) => assert.equal(heardAt(ayahs, beginOf(ayahs, i)), i));
  assert.equal(againOf(ayahs, 0), 0);
  assert.equal(againOf(ayahs, 1).toFixed(2), '10.60'); // after the basmalah
});
test('a page can hold the end of one surah and the beginning of others', () => {
  assert.deepEqual(ayahsIn([{ s: 112, from: 3, to: 4 }, { s: 113, from: 1, to: 1 }]), [{ s: 112, a: 3 }, { s: 112, a: 4 }, { s: 113, a: 1 }]);
});
test('repeats, goes on, turns the page and stops', () => {
  const at = { ayahs, i: 0, heard: 1, times: 1, last: false, closes: false, end: 'on' as const };
  assert.deepEqual(afterAyah(at), { go: 'on' });
  assert.deepEqual(afterAyah({ ...at, times: 3, heard: 2 }), { go: 'back', to: 0 });
  assert.deepEqual(afterAyah({ ...at, times: 3, heard: 3 }), { go: 'on' });
  assert.deepEqual(afterAyah({ ...at, i: 1 }), { go: 'page' });
  assert.deepEqual(afterAyah({ ...at, i: 1, end: 'page' }), { go: 'stop' });
  assert.deepEqual(afterAyah({ ...at, closes: true }), { go: 'on' });
  assert.deepEqual(afterAyah({ ...at, closes: true, end: 'surah' }), { go: 'stop' });
  assert.deepEqual(afterAyah({ ...at, closes: true, end: 'again' }), { go: 'again' });
  assert.deepEqual(afterAyah({ ...at, closes: true, end: 'again', times: 3 }), { go: 'back', to: 0 });
  assert.deepEqual(afterAyah({ ...at, i: 1, last: true }), { go: 'stop' });
});

test('shows a length as a clock does', () => assert.deepEqual([0, 65.9, 3600, 8615].map(clock), ['0:00', '1:05', '1:00:00', '2:23:35']));

const lines = (file: string) => gunzipSync(readFileSync(new URL(`../src/data/${file}.page`, import.meta.url))).toString().split('\n');
const ar: string[][] = JSON.parse(readFileSync(new URL('../src/data/quran/ar.txt', import.meta.url), 'utf8'));
const places = lines('mushaf/words').map(readSpots);
const verses = ar.flat();

test('every word of the Quran has its place on the drawn pages', () => {
  assert.equal(places.length, 604);
  const drawn = places.flat();
  assert.equal(drawn.length, 6236);
  drawn.forEach((words, i) => {
    const count = wordsOf(verses[i]).filter((x) => x.n).length;
    const joined = ar.slice(0, 14).flat().length + 6 === i; // 15:7, see inText
    assert.equal(words.length + (joined ? 1 : 0), count, verses[i]);
    if (joined) assert.deepEqual(words.flatMap((_, w) => inText({ s: 15, a: 7 }, w + 1)), Array.from({ length: count }, (_, w) => w + 1));
    for (const { line: on, right, reach } of words) assert.ok(on >= 1 && on <= 15 && right <= 3500 && reach.length && right - reach[reach.length - 1] >= 0);
  });
});
for (const voice of ['huthify', 'muaiqly', 'ayyoub', 'muhanna', 'akhdar']) {
  test(`${voice} says every letter of every ayah, in order`, () => {
    const pages = lines(`voices/${voice}`).map(readTimes);
    assert.deepEqual(pages.map((x) => x.length), places.map((x) => x.length));
    pages.forEach((page, n) => page.forEach(({ from, to, said }, i) => {
      const where = `page ${n + 1}, ayah ${i + 1}`;
      const words = places[n][i];
      assert.equal(said.at(-1)!.w, words.length, where);
      let reached = 0;
      let time = from;
      for (const { w, from: begins, ends } of said) {
        assert.ok(w <= reached + 1 && w >= 1, where);
        reached = Math.max(reached, w);
        assert.equal(ends.length, words[w - 1].reach.length, where);
        for (const x of [begins, ...ends]) { assert.ok(x >= time, where); time = x; }
      }
      assert.ok(to >= time, where);
    }));
  });
}

test('a surah is one recording over all its pages', () => {
  const starts = JSON.parse(readFileSync(new URL('../src/data/quran/pages.json', import.meta.url), 'utf8'));
  const counts = ar.map((s) => s.length);
  const of = (page: number) => ayahsIn(partsOf(starts, counts, page));
  const file = lines('voices/muaiqly');
  for (const s of [1, 2, 9, 112, 114]) {
    const pieces = piecesOf(s, pageOf(starts, { s, a: 1 }), counts[s - 1], of, file);
    assert.deepEqual(pieces.map((p) => p.a), ar[s - 1].map((_, i) => i + 1));
    pieces.forEach((p, i) => {
      assert.equal(pieceAt(pieces, p.start + p.long / 2), p);
      if (i) assert.ok(Math.abs(p.start - pieces[i - 1].start - pieces[i - 1].long) < 1e-6);
    });
  }
});
