import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { FEELINGS, momentOf, turnOn } from '../src/lib/feelings.ts';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const quran: string[][] = read('quran/ar.txt');
const duas = new Map<string, { ar?: string; en?: string }>(read('duas.json').chapters.flatMap((c: { items: { id: number }[] }) => c.items.map((x) => [String(x.id), x])));
const hadith = new Set<string>(read('hadith.json').map((h: { id: string }) => h.id));

test('every ayah, dua and hadith of a feeling exists', () => {
  assert.equal(new Set(FEELINGS.map((f) => f.id)).size, FEELINGS.length);
  for (const f of FEELINGS) {
    for (const [s, a, b] of f.ayahs) assert.ok(a <= b && quran[s - 1]?.[a - 1] && quran[s - 1][b - 1], `${f.id}: ${s}:${a}-${b}`);
    for (const id of f.duas) assert.ok(duas.get(id)?.ar && duas.get(id)?.en, `${f.id}: dua ${id}`);
    for (const d of f.deeds) assert.ok(hadith.has(d.hadith), `${f.id}: ${d.title}`);
  }
});

test('a feeling shows something else the next day, and never runs out', () => {
  assert.equal(turnOn('2027-01-02'), turnOn('2027-01-01') + 1);
  for (const f of FEELINGS) {
    for (let turn = 0; turn < 30; turn++) {
      const m = momentOf(f, turn);
      assert.ok(m.ayah && m.dua && m.deed);
    }
    assert.notDeepEqual(momentOf(f, 0), momentOf(f, 1));
  }
});
