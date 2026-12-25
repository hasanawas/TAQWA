import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (f) => JSON.parse(fs.readFileSync(new URL('../src/data/' + f, import.meta.url)));

test('the Quran has 114 surahs and 6236 ayahs, none of them empty', () => {
  const ar = read('quran/ar.txt');
  assert.equal(ar.length, 114);
  assert.equal(ar.flat().length, 6236);
  assert.ok(ar.flat().every((a) => a.length > 1));
});

test('every translation lines up with the Arabic ayah by ayah', () => {
  const ar = read('quran/ar.txt');
  for (const f of fs.readdirSync(new URL('../src/data/quran/', import.meta.url))) {
    if (!f.endsWith('.txt') || f === 'ar.txt' || f === 'times.txt') continue;
    const t = read('quran/' + f);
    assert.deepEqual(t.map((s) => s.length), ar.map((s) => s.length), f);
  }
});

test('the recitation has a moment for the end of every ayah', () => {
  const times = read('quran/times.txt');
  const starts = read('quran/pages.json');
  const counts = read('quran/ar.txt').map((s) => s.length);
  const ends = times.flatMap((page) => page);
  assert.equal(times.length, 604);
  assert.equal(ends.length, 6236);
  const place = ([s, a]) => counts.slice(0, s - 1).reduce((sum, n) => sum + n, 0) + a - 1;
  times.forEach((page, i) => {
    assert.equal(page.length, (starts[i + 1] ? place(starts[i + 1]) : 6236) - place(starts[i]), `page ${i + 1}`);
    page.forEach((end, j) => assert.ok(end > (page[j - 1] ?? 0), `page ${i + 1}, ayah ${j + 1}`));
  });
  // The whole Quran takes a day or more. Times that were made up to try the player are much shorter.
  const hours = times.reduce((sum, page) => sum + page.at(-1), 0) / 360_000;
  assert.ok(hours > 15 && hours < 60, `${hours.toFixed(1)} hours`);
});

test('each name of Allah is in the ayah given for it', () => {
  const ar = read('quran/ar.txt');
  const bare = (s) => s.normalize('NFD').replace(/[^\u0621-\u063a\u0641-\u064a]/g, '').replace(/[أإآاىيئءؤو]/g, '');
  for (const [name, tr, , ref] of read('names.json')) {
    if (!ref || !/^\d/.test(ref)) continue; // a hadith, or an ayah that says it in other words
    const [s, a] = ref.split(':').map(Number);
    // The article, long vowels and endings change with the sentence.
    const word = bare(name.split(' ')[0].replace(/^ٱلل?/, ''));
    assert.ok(bare(ar[s - 1][a - 1]).includes(word), `${tr} ${ref}`);
  }
});
