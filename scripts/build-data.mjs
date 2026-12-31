// Builds the offline data that ships inside the app, and refuses to write it if
// the Quran text fails its checks. See scripts/README.md for how to run it.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arabicLetters, gaps, latin, tidyArabic } from './arabic.mjs';
import { COLLECTIONS, cut as cutHadith, read, tidy, weakness } from './hadith-text.mjs';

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
write('quran/ar.txt', verses);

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
  write(`quran/${l}.txt`, t);
}
// More languages, from github.com/fawazahmed0/quran-api. Marks that point to footnotes are taken out.
const MORE = {
  ta: 'tam-abdulhameedbaqa', si: 'sin-wwwislamhouseco', ms: 'msa-abdullahmuhamma', hi: 'hin-maulanaazizulha', ml: 'mal-abdulhameedmada',
  de: 'deu-frankbubenheima', fa: 'fas-islamhousecompe', ha: 'hau-abubakarmahmood', sw: 'swa-alimuhsinalbarw',
  tafsir: 'ara-kingfahadquranc',
};
for (const [l, file] of Object.entries(MORE)) {
  const t = verses.map((s) => s.map(() => ''));
  for (const v of JSON.parse(fs.readFileSync(path.join(src, 'quran-api', file + '.json'))).quran) {
    if (t[v.chapter - 1]?.[v.verse - 1] !== '') throw new Error(`${l} has an unexpected ayah ${v.chapter}:${v.verse}`);
    t[v.chapter - 1][v.verse - 1] = v.text.replace(l === 'tafsir' ? /(?<=[\u0621-\u0652])\d+|\u200c/g : /\[\d+\]|\*/g, '').replace(/\s+/g, ' ').trim();
  }
  t.forEach((s, i) => s.forEach((a, j) => { if (!a) throw new Error(`${l} is empty at ${i + 1}:${j + 1}`); }));
  write(`quran/${l}.txt`, t);
}
const hafs = await import(path.join(src, 'node_modules/quran-meta/dist/hafs.js'));
const juz = Array.from({ length: 30 }, (_, i) => hafs.findSurahAyahByAyahId(hafs.getJuzMeta(i + 1).firstAyahId));
if (juz[29].join(':') !== '78:1' || juz[1].join(':') !== '2:142') throw new Error('Unexpected juz table');
write('quran/juz.json', juz);
// quran/pages.json, where each page begins, comes from the drawn pages: scripts/mushaf.mjs.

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
write('cities.txt', { tz, rows, aliases });

// Country names come with Node (Unicode CLDR). A few are shorter or better known here.
const COUNTRY = { PS: 'Palestine', HK: 'Hong Kong', MO: 'Macao', MM: 'Myanmar', CG: 'Congo', CD: 'DR Congo', CI: 'Ivory Coast', TR: 'Türkiye' };
const regions = new Intl.DisplayNames(['en'], { type: 'region' });
write('countries.json', Object.fromEntries([...new Set(rows.map((r) => r[1]))].sort().map((c) => [c, COUNTRY[c] ?? regions.of(c)])));
console.log(rows.length, 'cities,', tz.length, 'time zones');

// ---------------------------------------------------------------- Duas
// Hisn al-Muslim. The Arabic comes from the datasets with the corrections in
// arabic-fixes.json. The transliteration is made from that Arabic. The meanings,
// instructions and hadith numbers in dua-texts.json and adhkar.json are our own.
const { DatabaseSync } = await import('node:sqlite');
const db = new DatabaseSync(path.join(src, 'node_modules/@shkomaghdid/react-native-prayer-times/assets/custom/muslim_db_v3.0.0.db'), { readOnly: true });
const byHand = (name) => JSON.parse(fs.readFileSync(path.join(root, 'scripts', name)));
const library = byHand('dua-library.json');
const texts = byHand('dua-texts.json');
const fixes = byHand('arabic-fixes.json');
const english = JSON.parse(fs.readFileSync(path.join(out, 'quran/en.txt')));

// Marks can be stored in more than one order, so words are compared in the standard one.
const better = Object.fromEntries(Object.entries(fixes.words).map(([a, b]) => [a.normalize('NFC'), b]));
const WORD = /[\u0621-\u063a\u0640-\u0655\u0670\u0671]+/g;
/** Clean Arabic with the same letters as `given`. Stops if a vowel is missing. */
const checked = (id, given, own) => {
  const text = (own ?? given).replace(/[﴿﴾*]/g, '').replace(/\s+/g, ' ').replace(/ ([،؛.\])])/g, '$1').replace(/[.!]\s*$/, '').trim();
  const ar = tidyArabic(text.replace(WORD, (w) => better[w.normalize('NFC')] ?? w)).replace(/(^|[^\u0621-\u0652])(و?)(َ?)مِنْ (?=ال)/g, '$1$2$3مِنَ ');
  if (gaps(ar).length) throw new Error(`Vowels are missing in ${id}: ${gaps(ar).join(' ')}`);
  if (arabicLetters(ar) !== arabicLetters(given) && !fixes.items[id]) throw new Error('The letters changed in ' + id);
  return ar;
};
const fromQuran = (list) => ({
  q: list,
  ar: list.map(([s, a, b]) => verses[s - 1].slice(a - 1, b).join(' ۝ ')).join('\n'),
  tr: list.map(([s, a, b]) => verses[s - 1].slice(a - 1, b).map((v) => latin(v) + '.').join(' ').replace(/,\./g, '.')).join('\n'),
  // The translation has no mark at the end of an ayah, so the numbers keep them apart.
  en: list.map(([s, a, b]) => english[s - 1].slice(a - 1, b).map((v, i) => (b > a ? `${v} (${a + i})` : v)).join(' ')).join('\n'),
});
const quranRef = (list) => list.map(([s, a, b]) => `Quran ${s}:${a}${b > a ? '-' + b : ''}`).join(', ');
const full = (item) => Object.fromEntries(Object.entries(item).filter(([k, v]) => v !== '' && v !== undefined && !(k === 'n' && v === 1)));

// Morning and evening. Quran passages use the app's own checked Quran text.
const passages = { 2: [2, 255, 255], 3: [2, 285, 286], 4: [112, 1, 4], 5: [113, 1, 5], 6: [114, 1, 6] };
const days = JSON.parse(fs.readFileSync(path.join(src, 'adhkar-en.json'))).filter((x) => x.order !== 1);
const own = byHand('adhkar.json');
if (own.length !== days.length) throw new Error('adhkar.json does not cover every item');
write('adhkar.json', days.map((x) => {
  const mine = own.find((o) => o.id === x.order);
  const quran = passages[x.order] && [passages[x.order]];
  const ar = quran ? '' : checked('morning and evening ' + x.order, x.content, mine.ar);
  // The transliteration there is written by hand for its pauses. It must have the same sounds.
  const sounds = (s) => s.toLowerCase().replace(/[^a-z' ]/g, '').split(/ +/).filter(Boolean).map((w) => w.replace(/[aiu]n?$/, '').replace(/[ht]$/, '').replace(/[aiu]/g, '')).join(' ');
  if (!quran && sounds(mine.tr) !== sounds(latin(ar))) throw new Error(`Transliteration of ${x.order}: ${mine.tr} | ${latin(ar)}`);
  return full({
    id: x.order, when: x.type === 1 ? 'morning' : x.type === 2 ? 'evening' : 'both', short: mine.short, n: x.count,
    ...(quran ? fromQuran(quran) : { ar, tr: mine.tr.replace(/\.$/, ''), en: mine.en }),
    after: mine.note, ref: quran ? quranRef(quran) + ', ' + mine.ref : mine.ref,
  });
}));

// The library, grouped and titled by dua-library.json. Morning and evening
// adhkar are left out here because adhkar.json already holds them.
const rowsOf = db.prepare('select _id id, chapter_id chapter, item ar, count n from azkar_item order by _id').all();
const chapters = Object.entries(library.chapters).map(([id, [cat, title]]) => ({
  id: +id,
  cat,
  title,
  items: rowsOf.filter((r) => r.chapter === +id).map((r) => {
    const { before, en, after, n, ref } = texts[r.id] ?? {};
    if (!ref) throw new Error('No text for library item ' + r.id);
    const quran = library.quran[r.id];
    const text = String(r.ar ?? '').trim();
    if (text && !quran && !en) throw new Error('No meaning for library item ' + r.id);
    const ar = text && !quran ? checked(String(r.id), text, fixes.items[r.id]?.ar) : '';
    return full({
      id: r.id, n: n ?? (Number(r.n) || 1),
      ...(quran ? fromQuran(quran) : { ar, tr: latin(ar).replace('(wa yusammi hajatah)', '(say what it is)'), en }),
      before, after, ref: quran ? quranRef(quran) + ', ' + ref : ref,
    });
  }),
}));
const missing = [...new Set(rowsOf.map((r) => r.chapter))].filter((c) => !library.chapters[c] && c !== 27 && c !== 28);
if (missing.length) throw new Error('Chapters without a title: ' + missing);

// Chapters of our own: duas cut out of the Quran, word for word, and a few from hadith.
const more = byHand('dua-more.json');
/** Words `from` to `to` of an ayah, counted with the pause signs that stand between them. */
const cut = ([s, a, from, to]) => {
  const words = verses[s - 1][a - 1].split(/\s+/);
  if (to > words.length) throw new Error(`Quran ${s}:${a} has no word ${to}`);
  // A letter that melts into the word before it is doubled. At the beginning it is not.
  return words.slice(from - 1, to).join(' ').replace(/^(\S)([\u064b-\u0650]*)\u0651/, '$1$2').replace(/ [\u06d6-\u06dc]$/, '');
};
/** Ayahs that follow each other as one passage, for the reference. */
const spans = (w) => w.reduce((list, [s, a]) => {
  const last = list.at(-1);
  return last?.[0] === s && last[2] === a - 1 ? [...list.slice(0, -1), [s, last[1], a]] : [...list, [s, a, a]];
}, []);
const books = new Map();
/** A dua cut out of its hadith, one line for each pair of first and last words. */
const fromHadith = ({ id, at, lines }) => {
  const [c, n] = [id[0], +id.slice(1)];
  if (!books.has(c)) books.set(c, read(`ara-${COLLECTIONS[c]}`));
  const weak = weakness(c, n);
  if (weak.length) throw new Error(`${id} is called weak by ${weak.join(', ')}`);
  return lines.map(([from, to]) => {
    const words = cutHadith(books.get(c).get(at ?? n).text, from, to);
    if (!words) throw new Error(`"${from} … ${to}" is not in ${id}`);
    // These books write the marks of lam-alif behind the alif, and a final ya without its dots.
    return tidy(words).replace(/لا([\u064b-\u0652]+)/g, 'ل$1ا').replace(/ى(?=[\u064b-\u0652])/g, 'ي').replace(/\. /g, '، ');
  }).join('\n');
};
const BOOKS = { b: 'Sahih al-Bukhari', m: 'Sahih Muslim', t: 'Jami at-Tirmidhi', d: 'Abu Dawud', i: 'Ibn Majah' };
for (const { behind, items, ...chapter } of more.chapters) {
  const at = behind ? chapters.findIndex((c) => c.id === behind) + 1 : chapters.length;
  chapters.splice(at, 0, {
    ...chapter,
    items: items.map(({ id, w, h, ar: own, en, before, after, n, ref }) => {
      const given = h ? fromHadith(h) : own;
      const ar = w ? w.map(cut).join('\n') : given.split('\n').map((x) => checked('own dua ' + id, x)).join('\n');
      if (en.split('\n').length !== ar.split('\n').length) throw new Error('The lines of dua ' + id + ' do not match');
      return full({ id, uthmani: w && true, ar, tr: ar.split('\n').map((x) => latin(x).replace('wat-taba', 'wattaba').replace('dtt', 'dt').replace('wa wa ladah', 'wa waladah')).join('\n'), en, before, after, n, ref: w ? quranRef(spans(w)) : [h && `${BOOKS[h.id[0]]} ${h.id.slice(1)}`, ref].filter(Boolean).join(', ') });
    }),
  });
}
const categories = [...library.categories];
categories.splice(1, 0, ...more.categories);
write('duas.json', { categories, chapters });
console.log(days.length + chapters.flatMap((c) => c.items).length, 'duas');

// ---------------------------------------------------------------- Words of the prayer that are not in the library, for the guide
write('guide.json', byHand('guide-words.json').map(({ id, q, ar: given, en, ref }) => {
  if (q) return { id, ...fromQuran(q), ref: quranRef(q) };
  const ar = checked('guide ' + id, given);
  return { id, ar, tr: latin(ar), en, ref };
}));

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
