import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { interfaceTexts, TRANSLATED, wordsOf } from '../scripts/strings.mjs';
import { count, LANGUAGES, setWords, source, t } from '../src/i18n/index.ts';

const texts = [...interfaceTexts().keys()];
const holders = (text: string) => (text.match(/\{\w*\}/g) ?? []).sort().join(' ');
const numbers = (text: string) => text.replace(/\{\w+\}/g, '').match(/\d+/g) ?? [];

test('every language that can be chosen has its words', () => {
  assert.deepEqual(TRANSLATED.toSorted(), LANGUAGES.map((l) => l.id).filter((id) => id !== 'en').toSorted());
  const files = fs.readFileSync(new URL('../src/state/language.ts', import.meta.url), 'utf8');
  for (const id of TRANSLATED) assert.match(files, new RegExp(`i18n/${id}\\.txt`));
});

for (const id of TRANSLATED) {
  const words = wordsOf(id);
  test(`${id}: no text is missing, and none is left over from an older version`, () => {
    assert.deepEqual(texts.filter((text) => !words[text]?.trim()), []);
    const known = new Set(texts);
    assert.deepEqual(Object.keys(words).filter((text) => !known.has(text)), []);
  });
  test(`${id}: names, numbers and full stops are where the English has them`, () => {
    for (const [text, own] of Object.entries<string>(words)) {
      assert.equal(holders(own), holders(text), text);
      for (const n of numbers(text)) assert.ok(numbers(own).includes(n), `${text}: ${n} is missing`);
      assert.equal(/[.!?]$/.test(own), /[.!?]$/.test(text), text);
      assert.equal(own, own.trim(), text);
    }
  });
}

test('a text finds its translation, and stays English without one', () => {
  setWords({ '{n} pages': '{n} Seiten', '1 page': '1 Seite', 'Sahih Muslim': 'Buch', and: 'und', Quran: 'Koran' });
  assert.equal(count(1, '1 page', '{n} pages'), '1 Seite');
  assert.equal(count(3, '1 page', '{n} pages'), '3 Seiten');
  assert.equal(t('Not in the list, {name}', { name: 'x' }), 'Not in the list, x');
  assert.equal(source('Sahih Muslim 37 and 38, Quran 2:255'), 'Buch 37 und 38, Koran 2:255');
  // Half a sentence in another language would be worse than none.
  assert.equal(source('Reported by al-Hakim and Sahih Muslim 3'), 'Reported by al-Hakim and Sahih Muslim 3');
  setWords();
  assert.equal(source('Sahih Muslim 37 and 38'), 'Sahih Muslim 37 and 38');
});
