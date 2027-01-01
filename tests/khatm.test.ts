import assert from 'node:assert/strict';
import { test } from 'node:test';
import JUZ from '../src/data/quran/juz.json' with { type: 'json' };
import STARTS from '../src/data/quran/pages.json' with { type: 'json' };
import { toHijri } from '../src/lib/hijri.ts';
import { juzShares, movedTo, planFor, planOn, planState, type Goal, type Plan } from '../src/lib/khatm.ts';
import { pageOf } from '../src/lib/quran.ts';
import { addDays, dayKey, parseKey } from '../src/lib/time.ts';

const pages = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const asked = (date: string, more = {}) => ({ today: parseKey(date), hijri: toHijri(parseKey(date), 0), adjust: 0, pages: 2, from: 1, read: {}, ...more });

test('the daily reading goes on after the last page and skips pages that are read', () => {
  const plan = { pages: 4, from: 603, start: '2026-12-25' };
  assert.equal(planState(plan, {}).next, 603);
  assert.equal(planState(plan, { '2026-12-24': [603] }).next, 603);
  assert.equal(planState(plan, { '2026-12-25': [603, 604] }).next, 1);
  assert.equal(planState(plan, { '2026-12-26': pages(1, 604) }).next, null);
});

test('a plan for Ramadan waits for the first day and ends before a 30th that may not come', () => {
  const plan = planFor('ramadan', asked('2027-01-01'));
  assert.deepEqual(plan, { goal: 'ramadan', from: 1, start: '2027-02-08', until: '2027-03-08', pages: 21 });
  const before = planOn(plan, { '2027-01-05': [1, 2, 3] }, '2027-01-05');
  assert.equal(before.begun, false);
  assert.equal(before.read, 0);
  assert.equal(before.next, 1);
  // In the month itself it begins at once, and near its end the next one is meant.
  assert.equal(planFor('ramadan', asked('2027-02-17')).start, '2027-02-17');
  assert.equal(planFor('ramadan', asked('2027-02-17')).until, '2027-03-08');
  assert.ok(planFor('ramadan', asked('2027-03-05')).start > '2028-01-01');
});

test('whoever reads the share of each day finishes by the last day, and a missed day is spread over the others', () => {
  for (const goal of ['ramadan', '30', '60', '180', '365'] as Goal[]) {
    const plan = planFor(goal, asked('2027-01-01'));
    const read: Record<string, number[]> = {};
    let day = parseKey(plan.start);
    for (let i = 0; dayKey(day) <= plan.until!; i++, day = addDays(day, 1)) {
      const key = dayKey(day);
      const now = planOn(plan, read, key);
      assert.ok(now.share <= plan.pages + 2, `${goal} ${key}: ${now.share}`);
      // The fourth day is missed.
      if (i === 3) continue;
      if (now.next) read[key] = pages(now.next, now.next + now.share - 1);
      const after = planOn(plan, read, key);
      assert.equal(after.share, now.share, 'the share stays the same all day');
      assert.equal(after.read, now.share);
    }
    assert.equal(planState(plan, read).next, null, goal);
  }
});

test('a pace of one\u2019s own tells the day it ends', () => {
  const plan: Plan = { goal: 'own', pages: 20, from: 1, start: '2027-01-01' };
  // 604 pages are 30 days with 20 and one with 4.
  assert.equal(planOn(plan, {}, '2027-01-01').finish, '2027-01-31');
  assert.equal(planOn(plan, { '2027-01-01': pages(1, 20) }, '2027-01-01').finish, '2027-01-31');
  assert.equal(planOn(plan, { '2027-01-01': pages(1, 24) }, '2027-01-01').finish, '2027-01-30');
  assert.equal(planOn(plan, { '2027-01-01': pages(1, 600) }, '2027-01-02').share, 4);
  assert.equal(planOn(plan, { '2027-01-01': pages(1, 604) }, '2027-01-02').share, 0);
});

test('a new goal keeps what was read', () => {
  const old: Plan = { goal: 'own', pages: 2, from: 1, start: '2026-12-01' };
  const read = { '2026-12-05': pages(1, 304) };
  assert.deepEqual(planFor('30', asked('2027-01-01', { old, read })), { goal: '30', from: 1, start: '2026-12-01', until: '2027-01-30', pages: 10 });
  assert.deepEqual(planFor('own', asked('2027-01-01', { old, read, pages: 5 })), { goal: 'own', from: 1, start: '2026-12-01', pages: 5 });
  // A plan for the next Ramadan begins anew.
  assert.equal(planFor('ramadan', asked('2027-01-01', { old, read })).start, '2027-02-08');
});

test('somebody who reads from a printed Quran says where they are, forwards and back', () => {
  const plan: Plan = { pages: 20, from: 1, start: '2027-01-01' };
  const read = { '2026-12-30': [9], '2027-01-01': pages(1, 20), '2027-01-02': [293, 294] };
  const on = movedTo(plan, read, '2027-01-02', 31);
  assert.equal(planState(plan, on).next, 31);
  assert.deepEqual(on['2027-01-02'], [293, 294, ...pages(21, 30)]);
  // A mistake is put right, and what was read elsewhere stays.
  const wrong = movedTo(plan, on, '2027-01-02', 290);
  const right = movedTo(plan, wrong, '2027-01-02', 31);
  assert.equal(planState(plan, right).next, 31);
  assert.deepEqual([...planState(plan, right).done].sort((a, b) => a - b), [...pages(1, 30), 293, 294]);
  assert.deepEqual(right['2026-12-30'], [9]);
  // The end, and a plan that began in the middle.
  assert.equal(planState(plan, movedTo(plan, read, '2027-01-02', null)).next, null);
  const middle = { ...plan, from: 600 };
  assert.deepEqual(movedTo(middle, {}, '2027-01-02', 3)['2027-01-02'], [600, 601, 602, 603, 604, 1, 2]);
});

test('each juz fills with its pages', () => {
  const first = JUZ.map(([s, a]) => pageOf(STARTS, { s, a }));
  assert.equal(first.length, 30);
  const shares = juzShares(new Set(pages(1, 31)), first);
  assert.equal(shares[0], 1);
  assert.equal(shares[1], 0.5);
  assert.equal(shares[2], 0);
  assert.ok(juzShares(new Set(pages(1, 604)), first).every((x) => x === 1));
});
