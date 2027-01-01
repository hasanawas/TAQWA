import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colorAt, colorsOf, DAY_COLORS, PAPERS, paperOf, THEME_COLORS, toneOf, type Colors } from '../src/lib/colors.ts';
import { INKS } from '../src/lib/mushaf.ts';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
type Key = { [K in keyof Colors]: Colors[K] extends string ? K : never }[keyof Colors];
const READ: [Key, Key][] = [
  ['text', 'bg'], ['text', 'raised'], ['text', 'sunken'], ['soft', 'bg'], ['soft', 'raised'], ['soft', 'sunken'], ['primary', 'bg'], ['onPrimary', 'primary'], ['onTint', 'tint'],
  ['text', 'tint'], ['onWall', 'wall'], ['onWallSoft', 'wall'], ['onWall', 'wallRaised'], ['gold', 'wall'], ['danger', 'bg'], ['onGold', 'gold'],
];

test('every theme can be read, in light, dark and black', () => {
  const bad: string[] = [];
  for (const { id } of THEME_COLORS) for (const [dark, black] of [[false, false], [true, false], [true, true]]) {
    const c = colorsOf(id, dark, black);
    for (const [ink, paper] of READ) if (contrast(c[ink], c[paper]) < 4.5) bad.push(`${id} ${dark ? (black ? 'black' : 'dark') : 'light'}: ${ink} on ${paper} ${contrast(c[ink], c[paper]).toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});
test('the Quran can be read on every paper, in every theme, and so can the tajweed colors', () => {
  const bad: string[] = [];
  for (const { id } of THEME_COLORS) for (const { id: paper } of PAPERS) {
    if (paper === 'app') continue;
    const c = paperOf(id, paper);
    for (const [ink, page] of READ) if (contrast(c[ink], c[page]) < 4.5) bad.push(`${id} on ${paper}: ${ink} on ${page} ${contrast(c[ink], c[page]).toFixed(2)}`);
    if (!c.dark) for (const ink of INKS.light) if (contrast(ink, c.raised) < 4.5) bad.push(`${ink} on ${paper} ${contrast(ink, c.raised).toFixed(2)}`);
    assert.equal(c.dark, paper === 'night' || paper === 'black');
    assert.equal(paperOf(id, paper), c);
  }
  assert.deepEqual(bad, []);
});
test('the brand keeps its colors, and gold and ivory stay in every theme', () => {
  assert.equal(colorsOf('emerald', false).wall, '#064E3B');
  assert.equal(toneOf('emerald')('#0B6B50'), '#0B6B50');
  for (const { id } of THEME_COLORS) assert.deepEqual(['#D6B56D', '#FAF8F0'].map(toneOf(id)), ['#D6B56D', '#FAF8F0']);
  assert.match(toneOf('night')('#A7C4AE33'), /^#[0-9A-F]{6}33$/);
  assert.equal(colorsOf('rose', true), colorsOf('rose', true));
});
test('with the prayers, each part of the day has its own color and the night lasts until Fajr', () => {
  const day = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 15, maghrib: 18, isha: 19 };
  assert.deepEqual([4, 5, 5.9, 6, 12, 15, 18, 19, 23].map((h) => colorAt(h, day)), ['plum', 'night', 'night', 'ocean', 'emerald', 'sand', 'rose', 'plum', 'plum']);
  assert.equal(new Set(DAY_COLORS.map((x) => x.color)).size, DAY_COLORS.length);
});
