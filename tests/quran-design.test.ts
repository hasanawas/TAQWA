import assert from 'node:assert/strict';
import { test } from 'node:test';
import { archTrace, OFTEN, oftenNow } from '../src/lib/quran-design.ts';

test('the light runs along the arch without a jump', () => {
  const { at, long, d } = archTrace(100, 116, 5, 7);
  assert.deepEqual(at(0), [5, 123]);
  assert.deepEqual(at(0.5), [55, 7]);
  assert.deepEqual(at(1), [105, 123]);
  assert.deepEqual([at(-1), at(2)], [at(0), at(1)]);
  assert.ok(d.startsWith('M5 123V') && d.endsWith('V123'));
  let way = 0;
  for (let i = 1; i <= 400; i++) {
    const [a, b] = [at((i - 1) / 400), at(i / 400)];
    const step = Math.hypot(b[0] - a[0], b[1] - a[1]);
    assert.ok(Math.abs(step - long / 400) < 0.05, `${i}: ${step}`);
    way += step;
  }
  assert.ok(Math.abs(way - long) < 0.5);
});

test('the surah for this hour comes first, if the person keeps it', () => {
  assert.deepEqual(oftenNow([36, 67, 18], { friday: false, night: false }), [36, 67, 18]);
  assert.deepEqual(oftenNow([36, 67, 18], { friday: true, night: false }), [18, 36, 67]);
  assert.deepEqual(oftenNow([36, 67, 18], { friday: true, night: true }), [18, 67, 36]);
  assert.deepEqual(oftenNow([36, 55], { friday: true, night: true }), [36, 55]);
  assert.equal(new Set(OFTEN).size, OFTEN.length);
});
