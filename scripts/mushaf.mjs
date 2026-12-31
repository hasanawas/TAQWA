// Makes the pages of the printed mushaf, src/data/mushaf/001.page to 604.page. See scripts/README.md for the sources.
//
// node scripts/mushaf.mjs <folder with pages/001.svg …> <colors.qtd> <output folder> [page…]
//
// A page is packed text. Its first line holds the places: `b` the parts of ayahs [surah, ayah, line, left, top, right, bottom],
// `h` the headings, `m` where the rosettes stand, `v` the part of the sheet that is written on. Each other line is a color and
// the outline that takes it. Nothing is drawn anew: every outline of the King Fahd Complex is kept. It is only moved to one grid, rounded to
// a tenth of a unit (0.4 pixels on a phone with a sharp screen), and sorted by the color it takes.
//
// words.page holds where the letters stand, so that they can light up while a voice recites. src/lib/recite.ts explains and reads it.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { packed as sign } from '../src/lib/recite.ts';

const [, , source, scheme, out, ...only] = process.argv;
const GRID = 10;

/* ---- the colors: which letters of which word take which rule ---- */

const file = fs.readFileSync(scheme);
if (file.toString('latin1', 0, 4) !== 'QTD1' || file[4] !== 1) throw new Error('not a color file');
const headerEnd = 16 + file.readUInt32LE(12);
const header = JSON.parse(file.toString('utf8', 16, headerEnd));
const classes = file[5];
const surahs = file.readUInt16LE(6);
let at = headerEnd + classes * 4;
const first = [0];
for (let s = 0; s < surahs; s++) first.push(first[s] + file.readUInt16LE(at + s * 2));
at += Math.ceil((surahs * 2) / 4) * 4;
const starts = at;
const records = starts + (first[surahs] + 1) * 4;
/** The entry of the printed key that each class belongs to. */
const legendOf = header.classes.map((_, i) => header.legend.findIndex((l) => l.classes.includes(i)));
if (legendOf.includes(-1)) throw new Error('a rule is missing in the key');

/** The rules of one ayah, sorted by word. */
function rulesOf(s, a) {
  const i = starts + (first[s - 1] + a - 1) * 4;
  const rules = new Map();
  for (let r = file.readUInt32LE(i); r < file.readUInt32LE(i + 4); r++) {
    const [word, from, to, cls] = file.subarray(records + r * 4, records + r * 4 + 4);
    if (!rules.has(word)) rules.set(word, []);
    rules.get(word).push({ from, to, marks: cls > 127, color: legendOf[cls & 127], priority: header.classes[cls & 127].priority });
  }
  return rules;
}

/* ---- outlines ---- */

const times = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function matrix(text) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, name, values] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = values.trim().split(/[\s,]+/).map(Number);
    if (name === 'matrix') m = times(m, v);
    else if (name === 'translate') m = times(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    else if (name === 'scale') m = times(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else throw new Error(`unknown transform ${name}`);
  }
  return m;
}

const SIZE = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, Z: 0 };
/** Reads an outline into closed loops of absolute points: { start, parts: [[x, y, …], …] }. A part is a line, a quadratic or a cubic curve. */
function loops(d, m) {
  const p = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi);
  const list = [];
  let loop = null;
  let x = 0, y = 0, sx = 0, sy = 0, hx = 0, hy = 0, before = '', command = '';
  for (let i = 0; i < tokens.length; ) {
    if (/^[a-z]/i.test(tokens[i])) command = tokens[i++];
    const type = command.toUpperCase();
    const n = SIZE[type];
    if (n === undefined) throw new Error(`unknown command ${command}`);
    const rel = command !== type;
    const v = tokens.slice(i, i + n).map(Number);
    if (v.length < n || v.some(Number.isNaN)) throw new Error(`broken outline near ${tokens.slice(i - 3, i + 4)}`);
    i += n;
    if (type === 'Z') { x = sx; y = sy; before = 'Z'; loop = null; continue; }
    for (let k = 0; k < n; k++) if (rel) v[k] += type === 'V' ? y : type === 'H' ? x : k % 2 ? y : x;
    if (type === 'M') {
      [x, y] = v; sx = x; sy = y;
      loop = { start: p(x, y), parts: [] }; list.push(loop);
      command = rel ? 'l' : 'L'; before = 'M';
      continue;
    }
    if (!loop) { loop = { start: p(x, y), parts: [] }; list.push(loop); }
    const mirror = (kinds) => (kinds.includes(before) ? [2 * x - hx, 2 * y - hy] : [x, y]);
    if (type === 'H') { x = v[0]; loop.parts.push(p(x, y)); }
    else if (type === 'V') { y = v[0]; loop.parts.push(p(x, y)); }
    else if (type === 'L') { [x, y] = v; loop.parts.push(p(x, y)); }
    else {
      const c = type === 'S' ? [...mirror('CS'), ...v] : type === 'T' ? [...mirror('QT'), ...v] : v;
      hx = c[c.length - 4]; hy = c[c.length - 3]; x = c[c.length - 2]; y = c[c.length - 1];
      loop.parts.push(c.flatMap((_, k) => (k % 2 ? [] : p(c[k], c[k + 1]))));
    }
    before = type;
  }
  return list.filter((l) => l.parts.length);
}

const between = (a, b, t) => a + (b - a) * t;
/** The corners of a loop, with curves cut into short lines. Enough to tell inside from outside. */
function corners(loop) {
  const pts = [loop.start];
  for (const c of loop.parts) {
    const from = pts[pts.length - 1];
    if (c.length === 2) { pts.push(c); continue; }
    for (let i = 1; i <= 6; i++) {
      let q = [from, ...Array.from({ length: c.length / 2 }, (_, k) => [c[k * 2], c[k * 2 + 1]])];
      while (q.length > 1) q = q.slice(1).map((b, k) => [between(q[k][0], b[0], i / 6), between(q[k][1], b[1], i / 6)]);
      pts.push(q[0]);
    }
  }
  return pts;
}
const area = (pts) => pts.reduce((sum, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return sum + x * ny - nx * y; }, 0) / 2;
const inside = ([x, y], pts) => {
  let is = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i][1] > y !== pts[j][1] > y && x < ((pts[j][0] - pts[i][0]) * (y - pts[i][1])) / (pts[j][1] - pts[i][1]) + pts[i][0]) is = !is;
  return is;
};
function turned(loop) {
  const flat = [...loop.start, ...loop.parts.flat()];
  const sizes = loop.parts.map((c) => c.length).reverse();
  const pts = Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]).reverse();
  let i = 1;
  return { start: pts[0], parts: sizes.map((n) => { const c = pts.slice(i, i + n / 2).flat(); i += n / 2; return c; }) };
}
const extent = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
const joined = (a, b) => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b);
/** Letters turn one way and the holes in them the other way, so that many letters can be drawn as one shape even where they touch. */
function ordered(list) {
  const shapes = list.map(corners);
  return list.map((loop, i) => {
    const probe = shapes[i];
    const mid = [(probe[0][0] + probe[1][0]) / 2, (probe[0][1] + probe[1][1]) / 2];
    const depth = shapes.filter((s, k) => k !== i && inside(mid, s)).length;
    return area(shapes[i]) > 0 === (depth % 2 === 0) ? loop : turned(loop);
  });
}

/** A curve that a simpler one can stand for without anyone seeing it: a cubic as a quadratic, a flat curve as a line. */
function simpler([ax, ay], c) {
  const near = 0.35 / GRID;
  if (c.length === 6) {
    const q = [(3 * (c[0] + c[2]) - ax - c[4]) / 4, (3 * (c[1] + c[3]) - ay - c[5]) / 4];
    // The largest distance between the two curves.
    const off = (Math.hypot(ax - 3 * c[0] + 3 * c[2] - c[4], ay - 3 * c[1] + 3 * c[3] - c[5]) * Math.sqrt(3)) / 36;
    if (off < near) c = [...q, c[4], c[5]];
  }
  if (c.length === 4) {
    const bend = Math.hypot(ax - 2 * c[0] + c[2], ay - 2 * c[1] + c[3]) / 4;
    if (bend < near) c = [c[2], c[3]];
  }
  return c;
}

/** Writes loops as one path with small steps in whole numbers. */
function pen() {
  let x = 0, y = 0, text = '';
  // Every shape is rounded from its own first point. So the same sign looks the same everywhere, and the file packs smaller.
  let from0 = [0, 0], to0 = [0, 0];
  const step = (pts) => {
    let s = '';
    const [ox, oy] = [x, y];
    for (let i = 0; i < pts.length; i += 2) {
      x = to0[0] + Math.round((pts[i] - from0[0]) * GRID); y = to0[1] + Math.round((pts[i + 1] - from0[1]) * GRID);
      for (const n of [x - ox, y - oy]) s += (n < 0 || !s ? '' : ' ') + n;
    }
    return s;
  };
  return {
    add(list) {
      from0 = list[0].start;
      to0 = from0.map((n) => Math.round(n * GRID));
      for (const loop of list) {
        text += `m${step(loop.start)}`;
        const from = [x, y];
        let last = '';
        let exact = loop.start;
        for (const part of loop.parts) {
          const at0 = [x, y];
          const c = simpler(exact, part);
          exact = c.slice(-2);
          let s = step(c);
          let kind = c.length === 2 ? 'l' : c.length === 4 ? 'q' : 'c';
          if (/^[-0 ]*$/.test(s)) continue;
          if (kind === 'l' && y === at0[1]) { kind = 'h'; s = String(x - at0[0]); }
          else if (kind === 'l' && x === at0[0]) { kind = 'v'; s = String(y - at0[1]); }
          text += kind === last ? (s[0] === '-' ? s : ` ${s}`) : kind + s;
          last = kind;
        }
        text += 'z';
        [x, y] = from;
      }
    },
    get text() { return text; },
  };
}

/* ---- pages ---- */

const names = fs.readdirSync(path.join(source, 'pages')).filter((f) => f.endsWith('.svg')).sort();
if (names.length !== 604) throw new Error(`${names.length} pages instead of 604`);
fs.mkdirSync(out, { recursive: true });
let words = 0, ends = 0, colored = 0, bytes = 0, clashes = 0;
const ornaments = new Map();
const unused = new Map();
const alone = [];
const places = [];
let letters = 0;
const begins = [];
const seen = new Set();
for (const name of names) {
  const page = +name.slice(0, 3);
  if (only.length && !only.includes(String(page))) continue;
  const svg = fs.readFileSync(path.join(source, 'pages', name), 'utf8').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
  const stack = [];
  // k: the ink. 0 to 7: the entries of the key. h: names of surahs. s: the basmalah above a surah. n: the numbers of the ayahs.
  const layers = {};
  const boxes = new Map();
  const spots = new Map();
  const marks = [];
  const heads = [];
  const rules = new Map();
  let line = 0;
  for (const [, close, tag, inner] of svg.matchAll(/<(\/?)(\w+)((?:"[^"]*"|[^">])*)>/g)) {
    if (close) { stack.pop(); continue; }
    const get = (k) => new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(inner)?.[1];
    if (tag === 'g' || tag === 'svg') {
      const up = stack[stack.length - 1] ?? { m: [1, 0, 0, 1, 0, 0] };
      const node = { ...up, m: get('transform') ? times(up.m, matrix(get('transform'))) : up.m };
      const kind = get('class');
      if (kind === 'line') line = +get('data-line');
      if (kind === 'surah-name') node.head = +get('data-sid');
      if (kind === 'ayah-mark') node.mark = get('data-ayah-key');
      if (kind === 'word') { node.word = get('data-word-key').split(':').map(Number); words++; }
      if (kind === 'letter') { node.at = +get('data-at'); node.letter = +get('data-index'); }
      if (!inner.endsWith('/')) stack.push(node);
      continue;
    }
    if (tag !== 'path') throw new Error(`${name}: unknown element ${tag}`);
    const here = stack[stack.length - 1];
    const kind = get('data-kind');
    const d = get('d');
    if (kind === 'ayah_mark_ornament') {
      const { m, mark } = here;
      if (!ornaments.has(d)) ornaments.set(d, ornaments.size);
      const at = ordered(loops(d, m)).flatMap(corners);
      marks.push({ key: mark, m, box: extent(at) });
      ends++;
      continue;
    }
    const shape = ordered(loops(d, here.m));
    let layer = 'k';
    if (here.head) { layer = 'h'; heads.push([here.head, ...extent(shape.flatMap(corners))]); }
    else if (kind === 'header_ink') layer = 's';
    else if (kind === 'ayah_number') layer = 'n';
    else if (kind !== 'body' && kind !== 'mark') layer = 'k';
    if (here.word) {
      const [s, a, w] = here.word;
      const key = `${s}:${a}`;
      if (!rules.has(key)) rules.set(key, rulesOf(s, a));
      const own = get('data-at') === undefined ? here.at : +get('data-at');
      const family = get('data-mark-family');
      if (family !== 'waqf' && family !== 'sajdah') {
        const fits = (rules.get(key).get(w) ?? []).filter((r) => (r.marks ? get('data-mark') && family !== 'dots' && own >= r.from && own <= r.to : here.at >= r.from && here.at <= r.to));
        if (new Set(fits.map((r) => r.color)).size > 1) clashes++;
        const rule = fits.sort((x, y) => x.priority - y.priority)[0];
        if (rule) { layer = rule.color; colored++; }
        for (const r of fits) r.used = true;
      }
      const id = `${line}:${key}`;
      const word = `${key}:${w}`;
      if (!spots.has(word)) spots.set(word, { at: [s, a, w, line], box: null, left: [] });
      const spot = spots.get(word);
      const size = extent(shape.flatMap(corners));
      if (kind === 'body') { spot.box = joined(spot.box, size); spot.left[here.letter] = Math.min(spot.left[here.letter] ?? Infinity, size[0]); }
      boxes.set(id, [s, a, line, ...joined(boxes.get(id)?.slice(3), extent(shape.flatMap(corners)))]);
    }
    if (shape.length) (layers[layer] ??= pen()).add(shape);
  }
  for (const [key, byWord] of rules) for (const [w, list] of byWord) for (const r of list) if (!r.used) unused.set(`${page} ${key}:${w}`, r);
  // A rosette belongs to the last line of its ayah, or stands alone at the start of the next line.
  for (const { key, box } of marks) {
    const [s, a] = key.split(':').map(Number);
    const mid = (box[1] + box[3]) / 2;
    const own = [...boxes.entries()].filter(([, b]) => b[0] === s && b[1] === a && b[4] < mid && b[6] > mid).sort((x, y) => y[1][2] - x[1][2])[0];
    if (own) boxes.set(own[0], [...own[1].slice(0, 3), ...joined(own[1].slice(3), box)]);
    else {
      const near = [...boxes.values()].filter((b) => b[4] < mid && b[6] > mid)[0];
      alone.push(`${page} ${key}`);
      boxes.set(`${near?.[2] ?? 0}:${key}:mark`, [s, a, near?.[2] ?? 0, ...box]);
    }
  }
  // In steps of 5 tenths of a unit, about half a pixel on a phone.
  const tight = (n) => Math.round((n * GRID) / 5);
  let ayahNow = '';
  places[page - 1] = [...spots.values()].map(({ at: [s, a, w, line], box, left }) => {
    let edge = tight(box[2]);
    const first = sign(line) + sign(edge);
    const fresh = ayahNow && ayahNow !== `${s}:${a}` ? '"' : '';
    if ((w === 1) !== (ayahNow !== `${s}:${a}`)) throw new Error(`words out of order ${page} ${s}:${a}:${w}`);
    ayahNow = `${s}:${a}`;
    const steps = Array.from({ length: left.length }, (_, i) => {
      const to = i === left.length - 1 ? box[0] : left[i];
      const next = to === undefined ? edge : Math.min(edge, tight(to));
      const step = edge - next;
      edge = next;
      letters++;
      return sign(step);
    });
    return `${fresh}${first}${steps.join('')} `;
  }).join('');
  const whole = [...boxes.values()].map((b) => b.slice(3)).concat(heads.map((h) => h.slice(1))).reduce((x, y) => joined(x, y), undefined);
  const grid = (list, from) => list.map((b) => b.map((n, i) => (i >= from ? Math.round(n * GRID) : n)));
  const starts1 = [...boxes.values()].map((b) => b[0] * 1000 + b[1]).sort((x, y) => x - y)[0];
  begins[page - 1] = [Math.floor(starts1 / 1000), starts1 % 1000];
  for (const b of boxes.values()) seen.add(b[0] * 1000 + b[1]);
  const head = { b: grid([...boxes.values()], 3), h: grid(heads, 1), m: marks.map(({ m }) => m.map((n) => +(n * GRID).toPrecision(6))), v: grid([whole], 0)[0] };
  const text = [JSON.stringify(head), ...Object.entries(layers).map(([k, p]) => `${k}${p.text}`)].join('\n');
  const packed = gzipSync(text, { level: 9 });
  fs.writeFileSync(path.join(out, name.replace('.svg', '.page')), packed);
  bytes += packed.length;
}
console.log({ letters, words, ends, ayahs: seen.size, colored, clashes, unused: unused.size, alone: alone.join(', '), ornaments: ornaments.size, MB: +(bytes / 1e6).toFixed(1) });
if (!only.length) {
  if (words !== 77432 || ends !== 6236 || seen.size !== 6236 || unused.size || ornaments.size !== 1) throw new Error('something is missing');
  const rosette = pen();
  const wide = 0.1; // drawn ten times finer than the page, because it is made smaller again
  rosette.add(ordered(loops([...ornaments.keys()][0], [wide, 0, 0, wide, 0, 0])));
  const starts = begins.map((x) => JSON.stringify(x)).join(',');
  fs.writeFileSync(path.join(out, 'words.page'), gzipSync(places.join('\n'), { level: 9 }));
  fs.writeFileSync(path.join(out, 'rosette.json'), JSON.stringify(rosette.text));
  fs.writeFileSync(path.join(out, '../quran/pages.json'), `[${starts}]\n`);
  fs.writeFileSync(path.join(out, 'files.js'), `// Made by scripts/mushaf.mjs\nmodule.exports = [\n${names.map((n) => `  require('./${n.replace('.svg', '.page')}'),`).join('\n')}\n];\n`);
}
