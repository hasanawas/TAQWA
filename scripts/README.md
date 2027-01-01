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
- `dua-more.json`: duas that are not in Hisn al-Muslim. Those from the hadith are cut from the collections, and the build stops if a scholar named there called one weak
- `hadith.json`: the hadith of the day and of the greeting. Add new ones at the end, because saved ones are kept by their place. English in our own words; the Arabic is cut from the collections by the script
- `build-words.mjs`: the words of the prayer with their meanings in our own words, and the patterns that find them in the Quran. `node scripts/build-words.mjs list` shows every form that was found
- `extra-places.json`: towns missing from the city list, and other spellings
- `../src/data/names.json`: the 99 names, checked letter by letter against two lists
- `../src/lib/guide.ts`: the guide to wudu, the prayer, fasting and more. Each hadith number was looked up in the collections on 2026-12-25
- `../src/lib/feelings.ts`: which ayahs, duas and deeds belong to a feeling. It only names them by number; the one line of company and the wording of the deeds are our own

## The airports

`src/data/airports.txt` holds every airport with a scheduled service and a code of three letters: code, town, name, country, place and
time zone. It comes from `airports.csv` of OurAirports (public domain), https://github.com/davidmegginson/ourairports-data.
`node scripts/build-airports.mjs <airports.csv>` makes it, with `tz-lookup` from `.data-src/` for the time zones.

## The printed mushaf

`src/data/mushaf/` holds the 604 drawn pages of the Madinah mushaf (King Fahd Complex, 1441 AH) and
`src/data/quran/pages.json` the ayah each page begins with. Both are made by `scripts/mushaf.mjs`, which stops if a word
or an ayah is missing. It needs, unpacked outside this repo:

- `quran-svg-elements-hafs-kfgqpc-1441-letters.tar.gz` from https://github.com/quran-ws/quran-svg-elements/releases/tag/v5.0.0
- `draws/dar-al-maarifa.qtd` from the npm package `@quran.ws/tajweed-schemes` 0.3.1

`node scripts/mushaf.mjs <folder with pages/> <dar-al-maarifa.qtd> src/data/mushaf`

Credits: the page drawings are the work of the King Fahd Complex for the Printing of the Holy Quran. Data from
quran-svg-elements by Quran.ws, licensed CC BY 4.0. Source: https://github.com/quran-ws/quran-svg-elements. Version v5.0.0.
Modified: yes (sorted by color, rounded, packed). Letter division by DigitalKhatt (MIT). Tajweed rules: Tajweed Rule Corpus,
Quranpedia, https://github.com/quranpedia/tajweed-engine, CC BY 4.0, and tajweed-schemes by Quran.ws, CC BY 4.0. The app uses
colors of its own for the same rules, see `INKS` in `src/lib/mushaf.ts`.

`words.page` in the same folder says where each letter stands. `src/lib/recite.ts` explains it.

`names.page` holds the 114 names that stand above the surahs, cut out of these pages by `node scripts/surah-names.mjs`. The
same credits apply.

## The recitations

Five voices, all Hafs: Ali Al-Huthaify, Maher Al-Muaiqly, Muhammad Ayyoub, Khalid Al-Muhanna and Ibrahim Al-Akhdar. They are
published by the King Fahd Complex, which offers its recordings for free use in apps
(https://qurancomplex.gov.sa/en/?p=3979). The Complex took the files by ayah off its website, so they come from
https://github.com/quran-ws/kfgqpc-resources, an archive of its publications.

The sound is not in this repo. `.github/workflows/recitations.yml` joins the ayahs of each page (`voices/pages.py`) and puts them into a
release for each voice. `src/data/voices/` says when each letter is heard. Pages and times belong together: `pages.py` stops when a
page is not as long as its times say.

How the times were made, in a folder outside this repo:

1. `voices/decode.py` turns the ayahs of a voice into plain sound. `common.py` knows the few files of the archive that carry a wrong name.
2. `voices/prep.py` writes the features of the sound and a net of what may be said in each ayah: the sounds of each word when joined and
   when stopping on it, silences, and going back some words after a breath.
   For Ayyoub and Al-Muhanna `voices/even.py` follows, because some of their ayahs sound as if from another room.
3. `voices/align.c` (`gcc -O3 -march=native -ffast-math -fopenmp align.c -lm`) learns how each sound is said by this voice and finds the best way through the net:
   `align <voice>.feat <voice>.graph <voice>.path 12 24 5`.
4. `voices/letters.py`, once, and `voices/times.py` give each sound to a letter as the printed page draws it, and pack the times.

The sounds of the words come from `quran_hafs.dict` of https://huggingface.co/Quran-Lab/mfa-quran-hafs (Apache 2.0), derived from
quran-transcript, https://github.com/obadx/quran-transcript. Only the dictionary is used, not the model. The result was compared with the word
times of 11 other reciters, and of the five with each other. No person has checked all of it by ear.
