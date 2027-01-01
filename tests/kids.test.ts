import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { SCENES } from '../src/lib/kid-scenes.ts';
import { DEEDS, formsOf, KID_DUAS, KID_SURAHS, LETTERS, QUESTIONS, QUIZ, STORIES } from '../src/lib/kids.ts';
import { wordsOf } from '../src/lib/recite.ts';

const read = (file: string) => JSON.parse(fs.readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const quran: string[][] = read('quran/ar.txt');

test('28 letters, each with a word of the Quran that begins with it', () => {
  assert.equal(new Set(LETTERS.map((l) => l.ar)).size, 28);
  for (const { ar, word: [s, a, w], quran: text } of LETTERS) {
    assert.equal(wordsOf(quran[s - 1][a - 1]).find((x) => x.n === w)?.word, text, `${s}:${a}:${w}`);
    assert.equal(text[0].replace(/[أإآ]/, 'ا'), ar);
  }
  assert.deepEqual(LETTERS.filter((l) => formsOf(l).length === 2).map((l) => l.ar).join(''), 'ادذرزو');
});

test('every page of a story has a picture and a source that exists', () => {
  const counts = quran.map((s) => s.length);
  const sources = [...STORIES.flatMap((s) => s.pages.map((p) => p.src)), ...QUESTIONS.flatMap((q) => q.src ?? [])];
  for (const s of STORIES) for (const p of s.pages) assert.ok(p.scene in SCENES, p.scene);
  for (const src of sources) {
    assert.match(src, /^(Quran|Sahih al-Bukhari|Jami at-Tirmidhi) \d/);
    for (const [, s, a, b] of src.matchAll(/(\d+):(\d+)(?:-(\d+))?/g)) {
      assert.ok(+a >= 1 && +(b ?? a) <= counts[+s - 1] && +(b ?? a) >= +a, src);
    }
  }
});

test('surahs, duas, good deeds and questions are complete', () => {
  const pages: { s: number; a: number }[] | [number, number][] = read('quran/pages.json');
  // The recitation goes on to the next page only by setting, so a surah for children stands on one page.
  for (const s of KID_SURAHS) assert.ok(!pages.some((p) => { const [x, a] = Array.isArray(p) ? p : [p.s, p.a]; return x === s && a > 1; }), `surah ${s}`);
  const chapters: { id: number; items: { id: number }[] }[] = read('duas.json').chapters;
  for (const { topic, ids } of KID_DUAS) for (const id of ids) assert.ok(chapters.find((c) => c.id === topic)?.items.some((d) => String(d.id) === id), `dua ${id}`);
  assert.equal(new Set(DEEDS.map((d) => d.id)).size, DEEDS.length);
  assert.ok(QUESTIONS.length >= QUIZ * 2);
  for (const q of QUESTIONS) assert.equal(new Set(q.options.map((o) => o.label)).size, 3, q.text);
});
