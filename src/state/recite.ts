import { useSyncExternalStore } from 'react';
import TIMES from '../data/quran/times.txt';
import { REPO_URL } from '../brand';
import { PAGES, type Ayah } from '../lib/quran.ts';
import { afterAyah, ayahsIn, beginOf, heardAt, type Times } from '../lib/recite.ts';
import { readFile } from '../native/file';
import { recordingAt } from '../native/recordings';
import { openVoice, type Heard, type Voice } from '../native/voice';
import { pageAt, partsAt, refText } from './quran';
import { get } from './store';

/** The recitation by Maher Al-Muaiqly, published by the King Fahd Complex. One file for each page. */
const HOME = process.env.EXPO_PUBLIC_RECITATION ?? `${REPO_URL}/releases/download/quran-muaiqly`;
const urlOf = (page: number) => `${HOME}/${String(page).padStart(3, '0')}.m4a`;

export type Recital = { page: number; i: number; at: Ayah; playing: boolean; waiting: boolean; failed: boolean };
let now: Recital | null = null;
let voice: Voice | null = null;
let heard = 1;
let turn = 0; // counts what was asked for, so that a slow download does not start after another choice
const watching = new Set<() => void>();
const tell = (next: Recital | null) => {
  now = next;
  watching.forEach((f) => f());
};
export const useRecital = () => useSyncExternalStore((f) => { watching.add(f); return () => void watching.delete(f); }, () => now, () => null);

let times: Times | null = null;
let reading: Promise<Times> | null = null;
/** Called when a page of the Quran opens, so that a tap can begin at once. A browser allows sound only then. */
export const readTimes = () => (reading ??= readFile<Times>(TIMES).then((x) => (times = x), (e) => { reading = null; throw e; }));

function onHeard(h: Heard) {
  if (!now || !times) return;
  const ends = times[now.page - 1];
  if (h.failed) return tell({ ...now, playing: false, waiting: false, failed: true });
  const { repeat, goOn } = get().quran.listen;
  const i = h.ended ? ends.length - 1 : heardAt(ends, h.at);
  if (h.ended || (h.playing && i === now.i + 1)) {
    const next = afterAyah({ ends, i: now.i, heard, times: repeat, last: now.page === PAGES, goOn });
    if (next.go === 'back') {
      heard += 1;
      if (h.ended) return void begin(now.page, now.i, heard);
      return voice?.seek(next.to);
    }
    if (next.go === 'page') return void begin(now.page + 1, 0);
    if (next.go === 'stop') return stopReciting();
    heard = 1;
  }
  if (i !== now.i || h.playing !== now.playing || h.waiting !== now.waiting || now.failed) {
    tell({ ...now, i, at: ayahsIn(partsAt(now.page))[i], playing: h.playing, waiting: h.waiting, failed: false });
  }
}

async function begin(page: number, i: number, again = 1) {
  const mine = ++turn;
  heard = again;
  const at = ayahsIn(partsAt(page))[i];
  tell({ page, i, at, playing: true, waiting: true, failed: false });
  try {
    const ends = (times ?? (await readTimes()))[page - 1];
    const found = recordingAt(urlOf(page));
    const uri = typeof found === 'string' ? found : await found;
    if (mine !== turn) return;
    voice ??= openVoice(onHeard);
    voice.start(uri, beginOf(ends, i), get().quran.listen.speed, refText(at));
    // The next page comes along now, so that there is no gap between the two.
    if (page < PAGES && get().quran.listen.goOn) void Promise.resolve(recordingAt(urlOf(page + 1))).catch(() => {});
  } catch {
    if (mine === turn && now) tell({ ...now, playing: false, waiting: false, failed: true });
  }
}

export function recite(x: Ayah) {
  const page = pageAt(x);
  void begin(page, Math.max(0, ayahsIn(partsAt(page)).findIndex((y) => y.s === x.s && y.a === x.a)));
}
export function pauseOrPlay() {
  if (!now) return;
  if (now.failed || !voice) void begin(now.page, now.i);
  else if (now.playing) voice.pause();
  else voice.play();
}
/** The ayah before or after, also across pages. */
export function stepAyah(by: 1 | -1) {
  if (!now) return;
  const i = now.i + by;
  if (i >= 0 && i < ayahsIn(partsAt(now.page)).length) void begin(now.page, i);
  else if (now.page + by >= 1 && now.page + by <= PAGES) void begin(now.page + by, by > 0 ? 0 : ayahsIn(partsAt(now.page + by)).length - 1);
}
export const speakAt = (speed: number) => voice?.speed(speed);
export function stopReciting() {
  turn += 1;
  voice?.close();
  voice = null;
  tell(null);
}
