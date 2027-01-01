// Lists the texts of the app, for translators and for the test of the translations.
//   node scripts/strings.mjs            how much of each language is done
//   node scripts/strings.mjs ar         the texts that Arabic does not have yet, as JSON to fill in
// Fill in the empty texts and put them into src/i18n/ar.txt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { BOOKS, rare } from '../src/i18n/index.ts';
import { DHIKR } from '../src/lib/dhikr.ts';
import { GUIDES, SHELVES } from '../src/lib/guide.ts';

const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');
const read = (file) => fs.readFileSync(path.join(src, file), 'utf8');

/** Properties of tables whose text is shown to people. */
const SHOWN = new Set(['label', 'hint', 'title', 'about', 'text', 'name', 'short', 'note', 'intro', 'where', 'rakahs', 'brief', 'body', 'en', 'hadith', 'now', 'more', 'lesson']);
/** Files with other texts: data, names of translators, and the guide, which is read below. */
const LEFT_OUT = /^(data|i18n)\/|^lib\/(guide|fit|figures)\.ts$|^state\/quran\.ts$|^components\/(logo|icon)-paths\.ts$|^(theme|brand)\./;
/** Names of calculation methods, and the sets of prayer names. */
const NAMES = { 'lib/prayer.ts': ['name'], 'state/clock.ts': ['label', 'name'] };

function textsOf(file) {
  const found = new Set();
  const isText = (node) => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
  /** The texts an expression can become, such as both sides of a ? b : c. */
  const add = (node) => {
    if (!node) return;
    if (isText(node)) found.add(node.text);
    else if (ts.isConditionalExpression(node)) [node.whenTrue, node.whenFalse].forEach(add);
    else if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) add(node.expression);
  };
  /** In tables, words for people begin with a capital letter. Names of icons and colors do not. */
  const addShown = (node) => {
    if (isText(node) && /^["“]?[A-Z]/.test(node.text) && !/^[A-Z_\d]+$/.test(node.text)) found.add(node.text);
    else if (ts.isConditionalExpression(node)) [node.whenTrue, node.whenFalse].forEach(addShown);
  };
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      if (['t', 'say'].includes(node.expression.text)) add(node.arguments[0]);
      if (node.expression.text === 'count') node.arguments.slice(1).forEach(add);
    }
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.getText(tree);
      if (name === 'brief' || name === 'rakahs') add(node.initializer);
      else if (SHOWN.has(name) && !NAMES[file]?.includes(name)) addShown(node.initializer);
    }
    if (ts.isArrayLiteralExpression(node)) node.elements.forEach(addShown);
    ts.forEachChild(node, visit);
  };
  const tree = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  visit(tree);
  return found;
}

/** Every text of the interface, with the file it was first seen in. */
export function interfaceTexts() {
  const texts = new Map();
  const add = (list, file) => list.forEach((text) => texts.has(text) || texts.set(text, file));
  const files = fs.readdirSync(src, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.tsx?$/.test(f) && !LEFT_OUT.test(f)).sort();
  for (const file of files) add(textsOf(file), file);
  add(JSON.parse(read('data/names.json')).map(([, , meaning]) => meaning), 'data/names.json');
  add([...BOOKS, 'and'], 'i18n/index.ts');
  // The guide: everything people read in it. What is said in the prayer, and where it is from, is not translated.
  const guide = (part) => (Array.isArray(part) ? part.flatMap(guide) : Object.entries(part).flatMap(([key, value]) => (['differ', 'title', 'text', 'intro', 'about'].includes(key) ? value : value instanceof Object ? guide(value) : [])));
  add([...SHELVES.map((shelf) => shelf.title), ...guide(GUIDES)], 'lib/guide.ts');
  // Names, in the letters of each language: surahs, the names of Allah and words of remembrance.
  add(JSON.parse(read('data/quran/surahs.json')).map((surah) => surah.en), 'data/quran/surahs.json');
  add(JSON.parse(read('data/names.json')).map(([, name]) => name), 'data/names.json');
  add(DHIKR.map((dhikr) => dhikr.tr), 'lib/dhikr.ts');
  add(['Mecca', 'Medina'], 'data/cities.txt');
  add(['N', 'E', 'S', 'W'], 'screens/Qibla.tsx');
  // The council of Sri Lanka writes its name in the languages of its country.
  add(['All Ceylon Jamiyyathul Ulama (ACJU)'], 'lib/prayer.ts');
  const duas = JSON.parse(read('data/duas.json'));
  add([...duas.categories.map(([, title]) => title), ...duas.chapters.map((chapter) => chapter.title)], 'data/duas.json');
  // What to do with a dua and what is known about it. The Arabic itself needs no translation.
  const notes = (list) => list.flatMap((dua) => [dua.before, dua.after]).filter(Boolean);
  add(notes(duas.chapters.flatMap((chapter) => chapter.items)), 'data/duas.json');
  for (const file of ['data/adhkar.json', 'data/guide.json']) add(notes(JSON.parse(read(file))), file);
  const prayer = JSON.parse(read('data/words.json'));
  add([...prayer.parts.map((part) => part.title), ...prayer.words.map((word) => word.note).filter(Boolean)], 'data/words.json');
  const sources = [];
  for (const table of [GUIDES, duas, JSON.parse(read('data/adhkar.json')), JSON.parse(read('data/guide.json'))]) {
    JSON.stringify(table, (key, value) => ((key === 'src' || key === 'ref') && value ? sources.push(value) && value : value));
  }
  add(sources.filter(rare), 'data/duas.json');
  add(JSON.parse(read('data/hadith.json')).flatMap((hadith) => [hadith.title, hadith.ctx]).filter(Boolean), 'data/hadith.json');
  return texts;
}
export const wordsOf = (language) => JSON.parse(read(`i18n/${language}.txt`));
export const TRANSLATED = fs.readdirSync(path.join(src, 'i18n')).filter((f) => f.endsWith('.txt')).map((f) => f.replace('.txt', ''));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const texts = [...interfaceTexts().keys()];
  const language = process.argv[2];
  if (language) {
    const words = wordsOf(language);
    console.log(JSON.stringify(Object.fromEntries(texts.filter((text) => !words[text]).map((text) => [text, ''])), null, 1));
  } else {
    for (const id of TRANSLATED) console.log(`${id}: ${texts.filter((text) => wordsOf(id)[text]).length} of ${texts.length} texts`);
  }
}
