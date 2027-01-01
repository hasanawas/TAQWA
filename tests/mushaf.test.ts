import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { INKS, readDrawn, sheetOf, touchParts } from '../src/lib/mushaf.ts';
import { partsOf } from '../src/lib/quran.ts';

const data = new URL('../src/data/', import.meta.url);
const json = (f: string) => JSON.parse(fs.readFileSync(new URL(f, data), 'utf8'));
const pages: number[][] = json('quran/pages.json');
const counts = json('quran/surahs.json').map((s: { count: number }) => s.count);

test('each drawn page holds its ayahs, each with its number, and lies inside the sheet', () => {
  let ends = 0;
  const surahs: number[] = [];
  for (let p = 1; p <= 604; p++) {
    const drawn = readDrawn(gunzipSync(fs.readFileSync(new URL(`mushaf/${String(p).padStart(3, '0')}.page`, data))).toString());
    const found = [...new Set(drawn.parts.map((x) => x.s * 1000 + x.a))].sort((a, b) => a - b);
    const wanted = partsOf(pages, counts, p).flatMap(({ s, from, to }) => Array.from({ length: to - from + 1 }, (_, i) => s * 1000 + from + i));
    assert.deepEqual(found, wanted, `page ${p}`);
    assert.equal(drawn.rosettes.length, wanted.length, `numbers on page ${p}`);
    ends += drawn.rosettes.length;
    surahs.push(...drawn.heads.map((h) => h.s).sort((a, b) => a - b));
    const { x, y, w, h } = sheetOf(p, drawn.written);
    const [l, t, r, b] = drawn.written;
    assert.ok(l > x && t > y && r < x + w && b < y + h, `page ${p} is cut off: ${drawn.written}`);
    for (const part of touchParts(drawn.parts)) assert.ok(part.box[3] - part.box[1] > 200 && part.box[3] - part.box[1] < 700, `line on page ${p}: ${part.box}`);
  }
  assert.equal(ends, 6236);
  assert.deepEqual(surahs, Array.from({ length: 114 }, (_, i) => i + 1));
});

test('the tajweed colors can be read on their paper', () => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [inks, paper] of [[INKS.light, '#FFFEFB'], [INKS.dark, '#10291F']] as const) {
    for (const ink of inks) assert.ok(contrast(ink, paper) >= 4.5, `${ink} on ${paper}: ${contrast(ink, paper).toFixed(2)}`);
  }
});

test('each surah has its name as it is written above it, in one size', () => {
  const names = gunzipSync(fs.readFileSync(new URL('mushaf/names.page', data))).toString().split('\n');
  assert.equal(names.length, 114);
  for (const [i, line] of names.entries()) {
    const [, w, h, d] = /^(\d+) (\d+) (m.+)$/.exec(line) ?? [];
    assert.ok(+w > 500 && +w < 900 && +h > 170 && +h < 290, `surah ${i + 1}: ${w} by ${h}`);
    // Only relative commands, so that the name can stand anywhere.
    assert.ok(/^[mlhvqctsz0-9 .-]+$/.test(d) && d.endsWith('z'), `surah ${i + 1} can be drawn`);
  }
  assert.equal(new Set(names).size, 114);
});
