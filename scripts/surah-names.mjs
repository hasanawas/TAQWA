// The name of each surah as it is written above it in the Madinah mushaf, cut out of the drawn pages.
// node scripts/surah-names.mjs   reads src/data/mushaf/001.page to 604.page and writes names.page beside them:
// one line for each surah with its width, its height and its path, in the unit of the pages.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readDrawn } from '../src/lib/mushaf.ts';

const folder = path.join(import.meta.dirname, '../src/data/mushaf');
const names = new Map();

/** The closed shapes of a path, each with the place where it begins. All commands of the pages are relative. */
function shapes(d) {
  const out = [];
  let [x, y, x0, y0] = [0, 0, 0, 0];
  for (const [, command, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (command === 'm') {
      // What follows the first pair is a line.
      [x0, y0] = [x + n[0], y + n[1]];
      [x, y] = [x0, y0];
      out.push({ x, y, d: '' });
      if (n.length > 2) throw new Error('A move with lines');
      continue;
    }
    const shape = out.at(-1);
    shape.d += command + rest.trim();
    if (command === 'z') [x, y] = [x0, y0];
    else if (command === 'h') x += n.reduce((a, b) => a + b, 0);
    else if (command === 'v') y += n.reduce((a, b) => a + b, 0);
    else {
      const step = { l: 2, q: 4, c: 6, t: 2, s: 4 }[command];
      if (!step || n.length % step) throw new Error(`Unknown command ${command} with ${n.length} numbers`);
      for (let i = step; i <= n.length; i += step) { x += n[i - 2]; y += n[i - 1]; }
    }
    // The next shape is measured from where this one ends.
    shape.end = [x, y];
  }
  return out;
}

for (let page = 1; page <= 604; page++) {
  const { heads, paths } = readDrawn(gunzipSync(fs.readFileSync(path.join(folder, `${String(page).padStart(3, '0')}.page`))).toString());
  if (!heads.length) continue;
  const all = paths.filter((p) => p.layer === 'h').flatMap((p) => shapes(p.d));
  for (const { s, box: [left, top, right, bottom] } of heads) {
    const own = all.filter(({ x, y }) => x >= left - 2 && x <= right + 2 && y >= top - 2 && y <= bottom + 2);
    if (!own.length) throw new Error(`Surah ${s} has no name on page ${page}`);
    let [px, py] = [left, top];
    const d = own.map((shape) => {
      const move = `m${shape.x - px} ${shape.y - py}`;
      [px, py] = shape.end;
      return move + shape.d;
    }).join('');
    names.set(s, `${right - left} ${bottom - top} ${d}`);
    own.forEach((shape) => { shape.used = true; });
  }
  if (all.some((x) => !x.used)) throw new Error(`Page ${page} has a shape that belongs to no name`);
}
if (names.size !== 114) throw new Error(`${names.size} names`);
const text = Array.from({ length: 114 }, (_, i) => names.get(i + 1)).join('\n');
fs.writeFileSync(path.join(folder, 'names.page'), gzipSync(text, { level: 9 }));
console.log(`114 names, ${Math.round(text.length / 1024)} KB, packed ${Math.round(fs.statSync(path.join(folder, 'names.page')).size / 1024)} KB`);
