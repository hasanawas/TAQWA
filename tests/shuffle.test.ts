import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawn, shuffled } from '../src/lib/shuffle.ts';

test('a round shows every hadith once', () => {
  for (const seed of [1, 7, 123456789]) assert.deepEqual(shuffled(199, seed).sort((a, b) => a - b), Array.from({ length: 199 }, (_, i) => i));
  const round = Array.from({ length: 199 }, (_, i) => drawn(i, 199, 42));
  assert.equal(new Set(round).size, 199);
});

test('the same hadith never comes twice in a row', () => {
  for (let seed = 1; seed < 400; seed++) {
    let last = -1;
    for (let turn = 0; turn < 24; turn++) {
      const x = drawn(turn, 4, seed);
      assert.notEqual(x, last);
      last = x;
    }
  }
});

test('each phone and each round has its own order', () => {
  assert.notDeepEqual(shuffled(199, 1), shuffled(199, 2));
  const at = (from: number) => Array.from({ length: 10 }, (_, i) => drawn(from + i, 199, 5));
  assert.notDeepEqual(at(0), at(199));
});
