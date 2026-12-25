# Offline data

`npm run build-data` rebuilds everything in `src/data` from its sources and stops
if the Quran text does not pass its checks.

Sources go in `.data-src/` (not committed):

```
mkdir .data-src && cd .data-src && npm init -y
npm i quran-json@3.1.2 quran-validator@1.3.0 quran-meta@7.1.0 all-the-cities@3.1.0 tz-lookup@6.1.25
npm i @shkomaghdid/react-native-prayer-times@1.0.1 imanikurd@1.1.1 --ignore-scripts --legacy-peer-deps
```

- `adhkar-en.json`: `en.json` from github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB (MIT)
- `hadith/`: `ara-*.min.json` and `eng-*.min.json` for bukhari, muslim, tirmidhi, abudawud and ibnmajah from
  github.com/fawazahmed0/hadith-api (public domain), saved without `.min`
- `quran-api/`: nine translations and the explanation in Arabic, al-Tafsir al-Muyassar of the King Fahd Complex (`MORE` in build-data.mjs), from the `editions` of github.com/fawazahmed0/quran-api
- `hisn-ar.json`: `data/ar.json` from github.com/YousefAsalya/Islamic-Pro-azkar-API (MIT)

The Arabic Quran text comes from QUL (Uthmani, Unicode) and is compared letter by
letter with the King Fahd Complex text from QuranEnc. Do not edit it by hand.

The Arabic of the duas comes from the datasets. `arabic.mjs` completes its marks and
makes the transliteration from it, and the build stops if a letter changes or a vowel
is missing. On 2026-12-25 every word was compared with a second copy of the book and,
for 3,100 of the 3,900 words, with the vowelled text of the hadith it comes from. The
hadith numbers for al-Bukhari, Muslim, Abu Dawud, at-Tirmidhi and Ibn Majah were
checked against those collections. The other references still need a reader with the
books at hand.

Files here that are edited by hand. Have a qualified person review changes to them:

- `dua-library.json`: names and order of the chapters of the dua library
- `dua-texts.json`: meanings, instructions and hadith numbers of the library, in our own simple English
- `adhkar.json`: the same for the morning and evening adhkar, plus `short` for the short version
- `arabic-fixes.json`: corrections to the Arabic marks of the duas
- `guide-words.json`: words of the prayer that are not in the dua library
- `hadith.json`: the hadith of the day. English in our own words; the Arabic is cut from the collections by the script
- `extra-places.json`: towns missing from the city list, and other spellings
- `../src/data/names.json`: the 99 names, checked letter by letter against two lists
- `../src/lib/guide.ts`: the guide to wudu, the prayer, fasting and more. Each hadith number was looked up in the collections on 2026-12-25
