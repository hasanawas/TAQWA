import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { fresh, graded, hiddenWords, isDue, knownBefore, partsOfAyah, stagesOf, wordList } from '../src/lib/memorise.ts';
import { PAGES, partsOf } from '../src/lib/quran.ts';
import { ayahsIn, bitOf, readTimes, UNIT, wordsOf } from '../src/lib/recite.ts';
import { formOf } from '../src/lib/words.ts';

const read = (file: string) => JSON.parse(fs.readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const quran: string[][] = read('quran/ar.txt');
const today = '2027-01-01';

test('an ayah comes back after longer and longer times, and sooner when it slips away', () => {
  let card = fresh(today);
  const dates = [card[1]];
  for (let i = 0; i < 6; i++) { card = graded(card, 'knew', card[1]); dates.push(card[1]); }
  assert.deepEqual(dates, ['2027-01-02', '2027-01-05', '2027-01-12', '2027-01-26', '2027-02-25', '2027-04-26', '2027-06-25']);
  assert.deepEqual(graded([3, today], 'nearly', today), [2, '2027-01-08']);
  assert.deepEqual(graded([0, today], 'nearly', today), [0, '2027-01-02']);
  assert.deepEqual(graded([5, today], 'forgot', today), [0, '2027-01-02']);
  // Practising early changes nothing, unless it was forgotten.
  assert.deepEqual(graded([3, '2027-01-09'], 'knew', today), [3, '2027-01-09']);
  assert.ok(isDue([1, '2026-12-20'], today) && isDue([1, today], today) && !isDue([1, '2027-01-02'], today) && !isDue(undefined, today));
});

test('a long surah that is known already is spread over two weeks', () => {
  const cards = Object.values(knownBefore(Array.from({ length: 286 }, (_, i) => `2:${i + 1}`), today));
  const days = new Map<string, number>();
  cards.forEach(([, due]) => days.set(due, (days.get(due) ?? 0) + 1));
  assert.equal(cards.length, 286);
  assert.ok(Math.max(...days.values()) <= 21 && days.size <= 14 && !days.has(today));
});

test('every ayah of the Quran can be learned: all its words, in parts that are not too long', () => {
  quran.forEach((surah, s) => surah.forEach((text, a) => {
    const where = `${s + 1}:${a + 1}`;
    const words = wordList(text);
    assert.equal(words.map((w) => w.text).join(' '), text, where);
    const parts = partsOfAyah(words);
    let next = 1;
    for (const [from, to] of parts) {
      assert.equal(from, next, where);
      assert.ok(to - from < 12 && to >= from, `${where}: ${from} to ${to}`);
      next = to + 1;
    }
    assert.equal(next, words.length + 1, where);
    const stages = stagesOf(words, a > 0);
    assert.deepEqual([stages[0].level, stages.at(-1)!.level, stages.at(-1)!.span], [0, 3, [1, words.length]], where);
  }));
});

test('words are hidden step by step, and none comes back', () => {
  for (const n of [1, 2, 3, 4, 9, 12]) {
    const [none, some, more, all] = ([0, 1, 2, 3] as const).map((level) => hiddenWords([5, 4 + n], level));
    assert.deepEqual([none.size, all.size], [0, n]);
    assert.ok([...some].every((w) => more.has(w)) && some.size >= 1 && some.size <= more.size);
    assert.ok([...all].every((w) => w >= 5 && w <= 4 + n));
  }
  assert.deepEqual(stagesOf(wordList(quran[102][0]), false).map((x) => x.level), [0, 3]);
});

test('every voice has every part of every ayah', () => {
  const starts: number[][] = read('quran/pages.json');
  const counts = quran.map((surah) => surah.length);
  for (const voice of ['akhdar', 'ayyoub', 'huthify', 'muaiqly', 'muhanna']) {
    const pages = gunzipSync(fs.readFileSync(new URL(`../src/data/voices/${voice}.page`, import.meta.url))).toString().split('\n');
    for (let page = 1; page <= PAGES; page++) {
      const heard = readTimes(pages[page - 1]);
      ayahsIn(partsOf(starts, counts, page)).forEach((x, i) => {
        for (const span of partsOfAyah(wordList(quran[x.s - 1][x.a - 1]))) {
          const { from, to } = bitOf(heard[i], x, span);
          assert.ok(from >= heard[i].from * UNIT - 1e-6 && to <= heard[i].to * UNIT + 1e-6 && to - from > 0.15, `${voice} ${x.s}:${x.a} ${span}: ${from} to ${to}`);
        }
      });
    }
  }
});

const words = read('words.json') as { all: number; words: { id: string; n: number; at?: string; forms: string[] }[]; parts: { from: string; words: string[][] }[] };
test('the words of the prayer are found in the Quran as often as the app says', () => {
  const all = quran.flat().flatMap((text) => wordsOf(text).filter((w) => w.n).map((w) => formOf(w.word)));
  assert.equal(all.length, words.all);
  const seen = new Set<string>();
  for (const { id, n, forms, at } of words.words) {
    const own = new Set(forms);
    for (const form of forms) { assert.ok(!seen.has(form), form); seen.add(form); }
    assert.equal(all.filter((form) => own.has(form)).length, n, id);
    // The example really has the word.
    if (at) {
      const [s, a] = at.split(':').map(Number);
      assert.ok(wordsOf(quran[s - 1][a - 1]).some((w) => own.has(formOf(w.word))), `${id} in ${at}`);
    }
  }
  // In Al-Fatihah every word lights up once all are learned.
  for (const text of quran[0]) for (const w of wordsOf(text)) if (w.n) assert.ok(seen.has(formOf(w.word)), w.word);
  const used = new Set(words.parts.flatMap((p) => p.words.map(([, id]) => id)));
  assert.deepEqual(words.words.map((w) => w.id).filter((id) => !used.has(id)), []);
});
