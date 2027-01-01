# Taqwa (تقوى)

**Your Everyday Islamic Companion.** Prayer times, Quran, tasbih, duas and reminders you control.
Free, with no ads, no account and no tracking.

The app is for Android and iPhone. The live version at https://hasanawas.github.io/TAQWA/
is the same app running in a browser, so progress can be checked from anywhere.
It updates itself each time `main` changes, and also opens without internet (`scripts/service-worker.js`).
Until the app is in the App Store, iPhone owners can put it on their home screen.

The newest Android test version is on the [releases page](https://github.com/hasanawas/TAQWA/releases/tag/android-test).
GitHub builds it, uses it on an emulator, and only publishes it when everything works (`.github/workflows/android.yml`).

## Run it

```
npm ci
npm run web        # in a browser
npm run android    # on an Android phone or emulator
```

## Check it

```
npm run typecheck
npm test
```

## Where things are

- `src/app` holds the screens. Each file is one screen.
- `src/components` holds shared pieces of the interface. Every page is built from those in `ui.tsx`: cards, rows, buttons and panels.
- `src/lib/design.ts` lists the designs people can choose from, and `src/lib/colors.ts` the color themes.
- `src/lib` holds the logic: prayer times, Hijri dates, Qibla, reminders.
- `modules/widget` is the Android widget with the next prayer. The app sends it its plan from `src/lib/widget.ts`.
- `src/i18n` holds the languages. Every text in the code is English inside `t('…')`, and a file per language, such as `ar.txt`, holds
  its translation. `node scripts/strings.mjs` tells what is missing.
- `src/data` holds the offline data. Rebuild it with `npm run build-data`, see `scripts/README.md`.
