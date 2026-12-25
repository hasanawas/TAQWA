# Offline data

`npm run build-data` rebuilds everything in `src/data` from its sources and stops
if the Quran text does not pass its checks.

Sources go in `.data-src/` (not committed):

```
mkdir .data-src && cd .data-src && npm init -y
npm i quran-json@3.1.2 quran-validator@1.3.0 quran-meta@7.1.0 all-the-cities@3.1.0 tz-lookup@6.1.25
```

- `adhkar-en.json`: `en.json` from github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB (MIT)
- `hisn-ar.json`: `data/ar.json` from github.com/YousefAsalya/Islamic-Pro-azkar-API (MIT)

The Arabic Quran text comes from QUL (Uthmani, Unicode) and is compared letter by
letter with the King Fahd Complex text from QuranEnc. Do not edit it by hand.
`everyday-duas.json` picks which duas appear and holds their English meaning and
hadith reference. Have a qualified person review changes to it.
