// Builds the offline data that ships inside the app, and refuses to write it if
// the Quran text fails its checks. See scripts/README.md for how to run it.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, '.data-src');
const out = path.join(root, 'src/data');
const require = createRequire(path.join(src, 'package.json'));
// Ayahs where the two sources mark the same reading differently. The app follows
// the Uthmani (QUL) marks. A Quran teacher should confirm these four before release.
const REVIEWED = {
  '2:72': 'the sukun on the hamza is written in one source and left out in the other',
  '12:11': 'the ishmam sign uses a different Unicode character',
  '17:7': 'the small waw that shows the long vowel is left out in one source',
  '52:37': 'the small sin is placed below the sad in one source and above it in the other',
};
const write = (file, data) => {
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  fs.writeFileSync(path.join(out, file), JSON.stringify(data));
  console.log(file, (fs.statSync(path.join(out, file)).size / 1024).toFixed(0) + ' KB');
};

// ---------------------------------------------------------------- Quran
const uthmani = JSON.parse(fs.readFileSync(path.join(src, 'node_modules/quran-validator/data/quran-verses.json')));
const kfgqpc = JSON.parse(fs.readFileSync(path.join(src, 'node_modules/quran-json/dist/quran.json')));
if (uthmani.length !== 6236) throw new Error('Expected 6236 ayahs, got ' + uthmani.length);

const verses = Array.from({ length: 114 }, () => []);
for (const v of uthmani) verses[v.surah - 1][v.ayah - 1] = v.text.replace(/\u200f/g, '').trim();

// The two sources write the same mushaf with different Unicode conventions.
// Put both into one convention, then every letter AND every vowel mark has to agree.
const base = (s) =>
  s
    .replace(/[\u200f\u2009\s\u06d6-\u06dc\u06de\u06e9\u06e4]/g, '') // spaces, pause signs, sajda and hizb signs
    .replace(/\u0649/g, '\u064a') // final ya is written with or without dots
    .replace(/\u0640\u0654\u064e\u0627/g, '\u0623\u0653') // two ways to write hamza + long a
    .replace(/\u0640/g, '')
    .normalize('NFD')
    .replace(/\u0655/g, '\u0654') // hamza above or below its seat
    .replace(/[\u065c\u06ea]/g, '') // imala sign, 11:41
    .replace(/([\u064b\u064c\u064d])([\u0651\u0653-\u0655]*)([\u06e2\u06ed])/g, (_, t, sh, m) => ({ '\u064b': '\u064e', '\u064c': '\u064f', '\u064d': '\u0650' })[t] + sh + m) // tanween before a small meem
    .replace(/[\u064b-\u065f\u0670\u06df-\u06ed]+/g, (m) => [...m].sort().join(''));
const fromKfgqpc = (s) =>
  base(
    s
      .replace(/\u0652/g, '\u06df') // silent letter
      .replace(/\u06e1/g, '\u0652') // sukun
      .replace(/\u0657/g, '\u064b') // open tanween
      .replace(/\u065e/g, '\u064c')
      .replace(/\u0656/g, '\u064d'),
  );
const lettersOnly = (s) => s.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '');
const letterDiffs = [];
const markDiffs = [];
kfgqpc.forEach((s, i) => {
  if (s.verses.length !== verses[i].length) throw new Error('Ayah count differs in surah ' + (i + 1));
  s.verses.forEach((a, j) => {
    const mine = base(verses[i][j]);
    const theirs = fromKfgqpc(a.text);
    if (lettersOnly(mine) !== lettersOnly(theirs)) letterDiffs.push(`${i + 1}:${j + 1}`);
    else if (mine !== theirs && !REVIEWED[`${i + 1}:${j + 1}`]) markDiffs.push(`${i + 1}:${j + 1}\n  ${mine}\n  ${theirs}`);
  });
});
if (letterDiffs.length) throw new Error('Quran letters differ between sources: ' + letterDiffs.join(', '));
if (markDiffs.length) throw new Error(markDiffs.length + ' ayahs have vowel marks that differ between sources:\n' + markDiffs.join('\n'));
console.log('Quran text: 114 surahs, 6236 ayahs. Every letter agrees between the two sources, and every vowel mark except in ' + Object.keys(REVIEWED).join(', ') + '.');
write('quran/ar.json', verses);

write('quran/surahs.json', kfgqpc.map((s) => ({ n: s.id, ar: s.name, en: s.transliteration, type: s.type, count: s.total_verses })));
const load = (l) => JSON.parse(fs.readFileSync(path.join(src, `node_modules/quran-json/dist/quran_${l}.json`)));
const meanings = load('en');
write('quran/surah-meanings.json', meanings.map((s) => s.translation));
for (const l of ['en', 'ur', 'id', 'tr', 'bn', 'fr', 'es', 'ru', 'sv', 'zh', 'transliteration']) {
  const t = load(l).map((s, i) => {
    if (s.verses.length !== verses[i].length) throw new Error(`${l} ayah count differs in surah ${i + 1}`);
    return s.verses.map((v) => {
      const text = (v.translation ?? v.transliteration ?? '').replace(/<[^>]+>/g, '').trim();
      if (!text) throw new Error(`${l} is empty at ${i + 1}:${v.id}`);
      return text;
    });
  });
  write(`quran/${l}.json`, t);
}
// More languages, from github.com/fawazahmed0/quran-api. Marks that point to footnotes are taken out.
const MORE = {
  ta: 'tam-abdulhameedbaqa', si: 'sin-wwwislamhouseco', ms: 'msa-abdullahmuhamma', hi: 'hin-maulanaazizulha', ml: 'mal-abdulhameedmada',
  de: 'deu-frankbubenheima', fa: 'fas-islamhousecompe', ha: 'hau-abubakarmahmood', sw: 'swa-alimuhsinalbarw',
};
for (const [l, file] of Object.entries(MORE)) {
  const t = verses.map((s) => s.map(() => ''));
  for (const v of JSON.parse(fs.readFileSync(path.join(src, 'quran-api', file + '.json'))).quran) {
    if (t[v.chapter - 1]?.[v.verse - 1] !== '') throw new Error(`${l} has an unexpected ayah ${v.chapter}:${v.verse}`);
    t[v.chapter - 1][v.verse - 1] = v.text.replace(/\[\d+\]|\*/g, '').replace(/\s+/g, ' ').trim();
  }
  t.forEach((s, i) => s.forEach((a, j) => { if (!a) throw new Error(`${l} is empty at ${i + 1}:${j + 1}`); }));
  write(`quran/${l}.json`, t);
}
const hafs = await import(path.join(src, 'node_modules/quran-meta/dist/hafs.js'));
const juz = Array.from({ length: 30 }, (_, i) => hafs.findSurahAyahByAyahId(hafs.getJuzMeta(i + 1).firstAyahId));
if (juz[29].join(':') !== '78:1' || juz[1].join(':') !== '2:142') throw new Error('Unexpected juz table');
write('quran/juz.json', juz);
const pages = Array.from({ length: 604 }, (_, i) => hafs.findSurahAyahByAyahId(hafs.getPageMeta(i + 1).firstAyahId));
if (pages[1].join(':') !== '2:1' || pages[603].join(':') !== '112:1' || pages[49].join(':') !== '3:1') throw new Error('Unexpected page table');
write('quran/pages.json', pages);

// ---------------------------------------------------------------- Cities
const cities = require('all-the-cities');
const tzOf = require('tz-lookup');
const tz = [];
const rows = cities
  .filter((c) => c.population >= 5000 && c.featureCode !== 'PPLX')
  .sort((a, b) => b.population - a.population)
  .map((c) => {
    const [lon, lat] = c.loc.coordinates;
    const zone = tzOf(lat, lon);
    let z = tz.indexOf(zone);
    if (z < 0) z = tz.push(zone) - 1;
    return [c.name, c.country, +lat.toFixed(3), +lon.toFixed(3), z];
  });
const { places, aliases } = JSON.parse(fs.readFileSync(path.join(root, 'scripts/extra-places.json')));
for (const [name, country, lat, lon] of places) {
  if (rows.some((r) => r[0] === name && r[1] === country)) throw new Error(name + ' is already in the city list');
  rows.push([name, country, lat, lon, tz.indexOf(tzOf(lat, lon))]);
}
for (const target of Object.values(aliases)) {
  const [name, country] = target.split('|');
  if (!rows.some((r) => r[0] === name && r[1] === country)) throw new Error('No such city: ' + target);
}
write('cities.json', { tz, rows, aliases });

// Country names come with Node (Unicode CLDR). A few are shorter or better known here.
const COUNTRY = { PS: 'Palestine', HK: 'Hong Kong', MO: 'Macao', MM: 'Myanmar', CG: 'Congo', CD: 'DR Congo', CI: 'Ivory Coast', TR: 'Türkiye' };
const regions = new Intl.DisplayNames(['en'], { type: 'region' });
write('countries.json', Object.fromEntries([...new Set(rows.map((r) => r[1]))].sort().map((c) => [c, COUNTRY[c] ?? regions.of(c)])));
console.log(rows.length, 'cities,', tz.length, 'time zones');

// ---------------------------------------------------------------- Adhkar
// Arabic for the everyday duas is taken from the dataset, never retyped.
const hisn = JSON.parse(fs.readFileSync(path.join(src, 'hisn-ar.json')));
const pick = JSON.parse(fs.readFileSync(path.join(root, 'scripts/everyday-duas.json')));
const clean = (s) => s.replace(/\(\(|\)\)|[﴿﴾]/g, '').replace(/^\s*\(|\)\.?\s*$/g, '').replace(/\s+/g, ' ').replace(/\s*\.+\s*$/, '').trim();
// Finds a phrase while ignoring vowel marks, so excerpts do not depend on mark order.
const bare = (s) => {
  const at = [];
  let text = '';
  [...s].forEach((c, i) => {
    if (/[\u064b-\u065f\u0670]/.test(c)) return;
    at.push(i);
    text += c;
  });
  return { text, at };
};
const excerpt = (ar, start, end, label) => {
  const chars = [...ar];
  const { text, at } = bare(ar);
  const a = start ? text.indexOf(bare(start).text) : 0;
  const endText = end ? bare(end).text : '';
  const b = end ? text.indexOf(endText, a) : text.length;
  if (a < 0 || b < 0) throw new Error('Excerpt not found: ' + label);
  const stop = end ? (at[b + endText.length] ?? chars.length) : chars.length;
  return chars.slice(at[a], stop).join('');
};
write('duas-everyday.json', pick.map((g) => ({
  title: g.title,
  items: g.items.map((it) => {
    let ar = clean(hisn.find((c) => c.id === it.from[0]).array.find((x) => x.id === it.from[1]).text);
    if (it.start || it.end) ar = excerpt(ar, it.start, it.end, it.when);
    return { when: it.when, ar: clean(ar).replace(/[،؛]\s*$/, ''), en: it.en, ref: it.ref, count: it.count ?? 1 };
  }),
})));
const fromQuran = (order) => {
  if (!passages[order]) return {};
  const [s, a, b] = passages[order];
  return { quran: `${s}:${a}`, ar: verses[s - 1].slice(a - 1, b).join(' ۝ '), en: english[s - 1].slice(a - 1, b).join('. ') };
};
const adhkar = JSON.parse(fs.readFileSync(path.join(src, 'adhkar-en.json')));
// Quran passages recited as adhkar use the app's own checked Quran text.
const passages = { 2: [2, 255, 255], 3: [2, 285, 286], 4: [112, 1, 4], 5: [113, 1, 5], 6: [114, 1, 6] };
const english = JSON.parse(fs.readFileSync(path.join(out, 'quran/en.json')));
const tidy = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/^\((.*)\)$/, '$1').trim();
write('adhkar.json', adhkar.filter((x) => x.order !== 1).map((x) => ({
  id: x.order, when: x.type === 1 ? 'morning' : x.type === 2 ? 'evening' : 'both', count: x.count,
  ar: tidy(x.content.replace(/[﴿﴾]/g, '')), en: tidy(x.translation), ...fromQuran(x.order), tr: passages[x.order] ? '' : tidy(x.transliteration), ref: tidy(x.source), note: tidy(x.fadl),
})));

// ---------------------------------------------------------------- Dua library
// Hisn al-Muslim, grouped and titled by dua-library.json. Morning and evening
// adhkar are left out here because adhkar.json already holds them.
const { DatabaseSync } = await import('node:sqlite');
const db = new DatabaseSync(path.join(src, 'node_modules/@shkomaghdid/react-native-prayer-times/assets/custom/muslim_db_v3.0.0.db'), { readOnly: true });
const library = JSON.parse(fs.readFileSync(path.join(root, 'scripts/dua-library.json')));
const wording = JSON.parse(fs.readFileSync(path.join(root, 'scripts/dua-wording.json')));
const rowsOf = db.prepare(`select i._id id, i.chapter_id chapter, i.item ar, i.transliteration tr, i.count n, t.top_note before, t.item_translation en, t.bottom_note after, t.reference ref
  from azkar_item i join azkar_item_translation t on t.item_id = i._id where t.language = 'en' order by i._id`).all();
const words = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/ ([,.:;])/g, '$1').trim();
const fixed = (s) => Object.entries(wording.replace).reduce((t, [from, to]) => t.replaceAll(from, to), words(s));
const arabicFixed = (s) => Object.entries(wording.arabic).reduce((t, [from, to]) => t.replaceAll(from, to), words(s));
const chapters = Object.entries(library.chapters).map(([id, [cat, title]]) => ({
  id: +id,
  cat,
  title,
  items: rowsOf.filter((r) => r.chapter === +id).map((r) => {
    const own = wording.items[r.id] ?? {};
    const refs = library.quran[r.id];
    const item = {
      id: r.id,
      ar: refs ? refs.map(([s, a, b]) => verses[s - 1].slice(a - 1, b).join(' ۝ ')).join('\n') : arabicFixed(r.ar),
      tr: refs ? '' : words(r.tr),
      en: own.en ?? (refs ? refs.map(([s, a, b]) => english[s - 1].slice(a - 1, b).join(' ')).join('\n') : fixed(r.en)),
      n: Number(r.n) || 1,
      before: own.before ?? fixed(r.before),
      after: own.after ?? fixed(r.after),
      ref: refs ? refs.map(([s, a, b]) => `Quran ${s}:${a}${b > a ? '-' + b : ''}`).join(', ') : fixed(r.ref),
    };
    if (/[\u0400-\u04ff]/.test(item.en + item.before + item.after + item.ref)) throw new Error('Wrong language in library item ' + r.id);
    return Object.fromEntries(Object.entries(item).filter(([k, v]) => v !== '' && !(k === 'n' && v === 1)));
  }),
}));
const missing = [...new Set(rowsOf.map((r) => r.chapter))].filter((c) => !library.chapters[c] && c !== 27 && c !== 28);
if (missing.length) throw new Error('Chapters without a title: ' + missing);
write('duas.json', { categories: library.categories, chapters });

// ---------------------------------------------------------------- Names of Allah
// names.json is written by hand. Its letters must match two other lists.
const plain = (s) => s.normalize('NFD').replace(/[\u0640\u064b-\u065f\u0670\s]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ئ/g, 'ي').replace(/ء/g, '');
const names = JSON.parse(fs.readFileSync(path.join(out, 'names.json')));
const listA = db.prepare('select name from name order by _id').all().map((r) => plain(r.name));
const listB = JSON.parse(fs.readFileSync(path.join(src, 'node_modules/imanikurd/data/names_of_allah.json'))).map((r) => plain(r.arabic));
names.forEach(([ar], i) => {
  const agree = [listA[i], listB[i]].filter((x) => x === plain(ar)).length;
  if (agree < 2) console.log(`Name ${i + 1}: ${plain(ar)} | ${listA[i]} | ${listB[i]}`);
});
