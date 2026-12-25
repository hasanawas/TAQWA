import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (f) => JSON.parse(fs.readFileSync(new URL('../src/data/' + f, import.meta.url)));

test('the Quran has 114 surahs and 6236 ayahs, none of them empty', () => {
  const ar = read('quran/ar.json');
  assert.equal(ar.length, 114);
  assert.equal(ar.flat().length, 6236);
  assert.ok(ar.flat().every((a) => a.length > 1));
});

test('every translation lines up with the Arabic ayah by ayah', () => {
  const ar = read('quran/ar.json');
  for (const f of fs.readdirSync(new URL('../src/data/quran/', import.meta.url))) {
    if (!/^([a-z]{2}|transliteration)\.json$/.test(f) || f === 'ar.json') continue;
    const t = read('quran/' + f);
    assert.deepEqual(t.map((s) => s.length), ar.map((s) => s.length), f);
  }
});

test('each name of Allah is in the ayah given for it', () => {
  const ar = read('quran/ar.json');
  const bare = (s) => s.normalize('NFD').replace(/[^\u0621-\u063a\u0641-\u064a]/g, '').replace(/[أإآاىيئءؤو]/g, '');
  for (const [name, tr, , ref] of read('names.json')) {
    if (!ref || !/^\d/.test(ref)) continue; // a hadith, or an ayah that says it in other words
    const [s, a] = ref.split(':').map(Number);
    // The article, long vowels and endings change with the sentence.
    const word = bare(name.split(' ')[0].replace(/^ٱلل?/, ''));
    assert.ok(bare(ar[s - 1][a - 1]).includes(word), `${tr} ${ref}`);
  }
});
