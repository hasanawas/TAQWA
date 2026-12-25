import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afterAyah, ayahsIn, beginOf, heardAt } from '../src/lib/recite.ts';

const ends = [500, 1200, 1210, 3000];
test('finds the ayah that is heard', () => {
  assert.deepEqual([0, 4.9, 5, 11.9, 12, 12.1, 29, 40].map((s) => heardAt(ends, s)), [0, 0, 1, 1, 2, 3, 3, 3]);
  // Every beginning leads back to its own ayah.
  ends.forEach((_, i) => assert.equal(heardAt(ends, beginOf(ends, i)), i));
});
test('a page can hold the end of one surah and the beginning of others', () => {
  assert.deepEqual(ayahsIn([{ s: 112, from: 3, to: 4 }, { s: 113, from: 1, to: 1 }]), [{ s: 112, a: 3 }, { s: 112, a: 4 }, { s: 113, a: 1 }]);
});
test('repeats, goes on, turns the page and stops', () => {
  const at = { ends, i: 1, heard: 1, times: 1, last: false, goOn: true };
  assert.deepEqual(afterAyah(at), { go: 'on' });
  assert.deepEqual(afterAyah({ ...at, times: 3, heard: 2 }), { go: 'back', to: 5 });
  assert.deepEqual(afterAyah({ ...at, times: 3, heard: 3 }), { go: 'on' });
  assert.deepEqual(afterAyah({ ...at, i: 3 }), { go: 'page' });
  assert.deepEqual(afterAyah({ ...at, i: 3, goOn: false }), { go: 'stop' });
  assert.deepEqual(afterAyah({ ...at, i: 3, last: true }), { go: 'stop' });
});
