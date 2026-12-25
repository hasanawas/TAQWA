# Hidayah (هداية)

**Your Everyday Islamic Companion.** Prayer times, Quran, tasbih, duas and reminders you control.
Free, with no ads, no account and no tracking.

The app is for Android and iPhone. The live version at https://hasanawas.github.io/Hidayah/
is the same app running in a browser, so progress can be checked from anywhere.
It updates itself each time `main` changes.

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
- `src/components` holds shared pieces of the interface.
- `src/lib` holds the logic: prayer times, Hijri dates, Qibla, reminders.
- `src/data` holds the offline data. Rebuild it with `npm run build-data`, see `scripts/README.md`.
