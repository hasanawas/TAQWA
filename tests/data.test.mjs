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
