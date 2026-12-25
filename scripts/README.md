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
- `quran-api/`: nine translations (`MORE` in build-data.mjs) from the `editions` of github.com/fawazahmed0/quran-api
- `hisn-ar.json`: `data/ar.json` from github.com/YousefAsalya/Islamic-Pro-azkar-API (MIT)

The Arabic Quran text comes from QUL (Uthmani, Unicode) and is compared letter by
letter with the King Fahd Complex text from QuranEnc. Do not edit it by hand.

Files here that are edited by hand. Have a qualified person review changes to them:

- `everyday-duas.json`: the short everyday list, with English meanings and hadith references
- `dua-library.json`: names and order of the chapters in the full library
- `dua-wording.json`: corrections to the library's Arabic marks and English
- `hadith.json`: the hadith of the day. English in our own words; the Arabic is cut from the collections by the script
- `extra-places.json`: towns missing from the city list, and other spellings
- `../src/data/names.json`: the 99 names, checked letter by letter against two lists
