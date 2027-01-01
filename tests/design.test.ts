import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backward, beadsFor, forward, litBeads } from '../src/lib/dhikr.ts';
import { DESIGNS, firstDesign, soundDesign, STONES, type Design } from '../src/lib/design.ts';

test('what the app starts with is the first choice of each part', () => {
  assert.deepEqual(Object.keys(DESIGNS).sort(), Object.keys(firstDesign).sort());
  for (const [part, options] of Object.entries(DESIGNS)) {
    assert.equal(options[0].id, firstDesign[part as keyof Design], part);
    assert.equal(new Set(options.map((o) => o.id)).size, options.length, part);
    assert.equal(new Set(options.map((o) => o.label)).size, options.length, part);
  }
  for (const { id } of DESIGNS.bead) assert.equal(STONES[id].length, 3, id);
});

test('a saved design is kept, and one this version does not know becomes the first choice', () => {
  const own: Design = { tasbih: 'counter', bead: 'wood', sky: 'dial', mark: 'star', qibla: 'rose', pattern: 'none', more: 'list' };
  assert.deepEqual(soundDesign(own), own);
  assert.deepEqual(soundDesign({}), firstDesign);
  assert.deepEqual(soundDesign({ ...own, bead: 'diamond', sky: 7, more: null, extra: 'x' } as never), { ...own, bead: 'emerald', sky: 'window', more: 'pictures' });
});

test('any number can be counted to', () => {
  for (const target of [1, 7, 33, 40, 41, 1000, 99999]) {
    const last = { count: target - 1, rounds: 0 };
    const { full, ...done } = forward(last, target);
    assert.ok(full, String(target));
    assert.deepEqual(done, { count: target, rounds: 1 });
    assert.deepEqual(backward(done, target), last);
    assert.deepEqual(forward(done, target), { count: 1, rounds: target === 1 ? 2 : 1, full: target === 1 }, 'the next one starts a new round');
    const beads = beadsFor(target);
    assert.equal(litBeads(0, target, beads), 0);
    assert.equal(litBeads(target, target, beads), beads, 'all beads are lit at the end');
    assert.ok(litBeads(target - 1, target, beads) < beads, 'and not before');
  }
});
