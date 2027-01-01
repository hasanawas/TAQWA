import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { SETS } from '../src/lib/duas.ts';
import { PARTS, POSES, type Picture } from '../src/lib/figures.ts';
import { ALOUD, FARD, GUIDES, guideById, movesOf, SHELVES, stepsOfGuide, type Move } from '../src/lib/guide.ts';
import { oneMore, roundsNow } from '../src/lib/rounds.ts';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const own: { id: string; ar: string; tr: string; en: string; ref: string }[] = read('guide.json');
const { categories, chapters }: { categories: [string, string][]; chapters: { id: number; items: { id: number; ref: string }[] }[] } = read('duas.json');
const quran: string[][] = read('quran/ar.txt');
const refs = new Map([...own.map((w) => [w.id, w.ref] as const), ...chapters.flatMap((c) => c.items.map((d) => [String(d.id), d.ref] as const))]);

const parts = GUIDES.flatMap((g) => g.parts.map((p) => ({ ...p, where: `${g.id}, ${p.title}` })));
const steps = [...parts.flatMap((p) => (p.steps ?? []).map((s) => ({ ...s, where: `${p.where}, ${s.title}` }))), ...movesOf(4, true).map((s) => ({ ...s, where: s.title }))];
const lines = parts.flatMap((p) => (p.lines ?? []).map((l) => ({ ...l, where: `${p.where}, ${l.title}` })));

test('the words of the prayer are complete', () => {
  for (const w of own) assert.ok(w.ref && w.en && w.tr && /[\u064b-\u0652]/.test(w.ar), w.id);
});

test('everything a step or a line says is in the app, with its source', () => {
  for (const x of [...steps, ...lines]) for (const id of x.say ?? []) assert.ok(refs.get(id), `${x.where}: ${id}`);
  for (const s of steps) assert.ok(s.src || s.say?.length, `${s.where} names no source`);
});

test('ayahs named as a source exist', () => {
  const texts = [...GUIDES.flatMap((g) => [g.src, ...(g.differ ?? [])]), ...parts.flatMap((p) => [p.src, p.intro]), ...steps.map((s) => s.src), ...lines.map((l) => l.src)];
  let n = 0;
  for (const text of texts)
    for (const [, s, a, b] of (text ?? '').matchAll(/(\d+):(\d+)(?:-(\d+))?/g)) {
      assert.ok(quran[+s - 1]?.[+a - 1] && (!b || (+b > +a && quran[+s - 1][+b - 1])), text);
      n++;
    }
  assert.ok(n > 20);
});

test('every link in the guide leads to a page', () => {
  const page = (path: string) => [`${path}.tsx`, `${path}/index.tsx`].some((f) => fs.existsSync(new URL(`../src/app${f}`, import.meta.url)));
  const known: Record<string, readonly string[]> = {
    guide: GUIDES.map((g) => g.id),
    dua: chapters.map((c) => String(c.id)),
    topics: categories.map(([id]) => id),
    adhkar: SETS,
  };
  for (const go of [...lines.map((l) => l.go), ...GUIDES.flatMap((g) => (g.see ?? []).map((s) => s.go))]) {
    if (!go || /^maps:\w/.test(go)) continue;
    const [path, query] = go.split('?');
    const [, first, second] = path.split('/');
    assert.ok(page(path) || known[first]?.includes(second), go);
    if (path === '/reader') {
      const q = new URLSearchParams(query);
      assert.ok(quran[Number(q.get('s')) - 1][Number(q.get('a')) - 1], go);
    }
  }
});

test('each page of the guide is on one shelf, and the basics are above them', () => {
  assert.deepEqual([...SHELVES.flatMap((s) => s.ids), 'basics'].sort(), GUIDES.map((g) => g.id).sort());
  for (const g of GUIDES) {
    assert.equal(guideById(g.id), g);
    if (g.walk) assert.ok(stepsOfGuide(g).length > 3, g.id);
  }
});

test('a prayer has its rak\'ahs, sittings and salams in order', () => {
  const pictures = (list: Move[]) => list.map((m) => m.picture);
  const count = (list: Move[], p: Picture) => pictures(list).filter((x) => x === p).length;
  for (const n of [2, 3, 4]) {
    const all = movesOf(n, true);
    assert.equal(all[0].picture, 'takbir');
    assert.equal(count(all, 'takbir'), 1);
    assert.equal(count(all, 'ruku'), n);
    assert.equal(count(all, 'sujud'), 2 * n);
    assert.deepEqual(pictures(all).slice(-2), ['salam-right', 'salam-left']);
    assert.deepEqual(all.map((m) => m.rakah), all.map((m) => m.rakah).sort());
    for (let r = 1; r <= n; r++) {
      const round = all.filter((m) => m.rakah === r);
      const at = (p: Picture) => pictures(round).indexOf(p);
      assert.ok(at('ruku') < at('stand') && at('stand') < at('sujud') && at('sujud') < at('sitting'));
      assert.equal(round.filter((m) => m.say?.includes('fatihah')).length, 1);
      // A surah is added in the first two only, and only those two are recited aloud.
      assert.equal(round.some((m) => m.say?.some((id) => id === 'kawthar' || id === 'ikhlas')), r <= 2);
      assert.deepEqual([...new Set(round.flatMap((m) => m.voice ?? []))], [r <= 2 ? 'aloud' : 'quiet']);
      // "At-tahiyyat" after the second and in the last one.
      assert.equal(round.some((m) => m.say?.includes('51')), r === 2 || r === n);
      assert.equal(round.some((m) => m.say?.includes('52')), r === n);
    }
    assert.ok(movesOf(n, false).every((m) => m.voice !== 'aloud'));
  }
  assert.equal(Object.values(FARD).reduce((a, b) => a + b), 17);
  assert.deepEqual(ALOUD, ['fajr', 'maghrib', 'isha']);
});

test('every position is drawn, for a man and for a woman', () => {
  for (const [name, draw] of Object.entries(POSES))
    for (const woman of [false, true]) {
      const shapes = draw(woman);
      assert.ok(shapes.length > 3, name);
      for (const s of shapes) assert.match(s.d, /^M[\d.\s,MLHVCSQTAZa-z-]+$/, name);
    }
  assert.notDeepEqual(POSES.stand(true), POSES.stand(false));
  for (const s of steps) assert.ok(s.picture in POSES || s.picture in PARTS, s.where);
});

test('the seven rounds are counted one by one, and an old count is over', () => {
  const at = Date.UTC(2026, 11, 25, 9);
  const minutes = (n: number) => at + n * 60_000;
  let times: number[] = [];
  for (let i = 0; i < 9; i++) times = oneMore(times, minutes(i * 5));
  assert.deepEqual(times, [0, 5, 10, 15, 20, 25, 30].map(minutes));
  assert.equal(roundsNow(times, minutes(60)), times);
  assert.deepEqual(roundsNow(times, minutes(30 + 6 * 60 + 1)), []);
  assert.deepEqual(oneMore(times, minutes(24 * 60)), [minutes(24 * 60)]);
});

test('Umrah and Hajj name the days and the words in their order', () => {
  const umrah = stepsOfGuide(guideById('umrah')!);
  assert.deepEqual(umrah.map((s) => s.picture), ['ihram', 'intention', 'kaaba', 'sujud', 'asking', 'hills', 'scissors']);
  assert.deepEqual(umrah.flatMap((s) => s.rounds ?? []), ['tawaf', 'sai']);
  const days = stepsOfGuide(guideById('hajj')!).flatMap((s) => Number(/^(\d+)/.exec(s.title)?.[1] ?? NaN)).filter((n) => !Number.isNaN(n));
  assert.deepEqual(days, [8, 9, 10, 11]);
});
