import { gunzipSync, strFromU8 } from 'fflate';
import { useEffect, useState, useSyncExternalStore } from 'react';
import SPOTS from '../data/mushaf/words.page';
import akhdar from '../data/voices/akhdar.page';
import ayyoub from '../data/voices/ayyoub.page';
import huthify from '../data/voices/huthify.page';
import muaiqly from '../data/voices/muaiqly.page';
import muhanna from '../data/voices/muhanna.page';
import { REPO_URL } from '../brand';
import { PAGES, type Ayah } from '../lib/quran.ts';
import { afterAyah, ayahsIn, beatAt, beginOf, bitOf, heardAt, pieceAt, piecesOf, readSpots, readTimes, type Beat, type Heard, type Piece, type Spot } from '../lib/recite.ts';
import { readBytes } from '../native/file';
import { recordingAt } from '../native/recordings';
import { openVoice, type Playing, type Voice } from '../native/voice';
import { t } from '../i18n';
import { counts, pageAt, partsAt, refText } from './quran';
import { get, patch, type State } from './store';

/** The voices, all published by the King Fahd Complex. `file` tells when each letter is said, `tag` is the release that holds a recording for each page. */
export const VOICES = [
  { id: 'huthify', name: 'Ali Al-Huthaify', file: huthify },
  { id: 'muaiqly', name: 'Maher Al-Muaiqly', file: muaiqly },
  { id: 'ayyoub', name: 'Muhammad Ayyoub', file: ayyoub },
  { id: 'muhanna', name: 'Khalid Al-Muhanna', file: muhanna },
  { id: 'akhdar', name: 'Ibrahim Al-Akhdar', file: akhdar },
] as const;
export type VoiceId = (typeof VOICES)[number]['id'];
export const voiceOf = (id: string) => VOICES.find((v) => v.id === id) ?? VOICES[0];

const HOME = process.env.EXPO_PUBLIC_RECITATION ?? `${REPO_URL}/releases/download`;
const pageFile = (page: number) => `${String(page).padStart(3, '0')}.m4a`;
/** Where the recording of a page is. */
export const recording = (id: VoiceId, page: number) => recordingAt(`${HOME}/quran-${id}/${pageFile(page)}`, `${id}-${pageFile(page)}`);

/** Something that parts of the app can watch. */
function watched<T>(first: T) {
  let now = first;
  const watching = new Set<() => void>();
  const watch = (f: () => void) => { watching.add(f); return () => void watching.delete(f); };
  return { get: () => now, set: (next: T) => { if (next !== now) { now = next; watching.forEach((f) => f()); } }, watch };
}

export type Recital = { voice: VoiceId; page: number; i: number; at: Ayah; playing: boolean; waiting: boolean; failed: boolean };
const now = watched<Recital | null>(null);
export const useRecital = () => useSyncExternalStore(now.watch, now.get, () => null);
/** The word and letter that are heard at this moment. Changes several times a second, so only what lights up should ask for it. */
const beat = watched<Beat | null>(null);
export const useBeat = () => useSyncExternalStore(beat.watch, beat.get, () => null);
/** The same, but only every few words, for moving the page along. */
export const useStretch = (words: number) => useSyncExternalStore(beat.watch, () => Math.floor(((beat.get()?.w ?? 1) - 1) / words) * words + 1, () => 1);

/** The second of the page that is heard. */
const second = watched(0);
/** When the sleep timer ends the listening, or null. */
const sleep = watched<number | null>(null);
/** The minutes that are left, or null. */
export const useSleep = () => useSyncExternalStore(
  (f) => { const both = [sleep.watch(f), second.watch(f)]; return () => both.forEach((stop) => stop()); },
  () => { const over = sleep.get(); return over && Math.max(1, Math.ceil((over - Date.now()) / 60_000)); },
  () => null,
);
/** Falls silent after so many minutes, once the ayah is over. */
export const sleepIn = (minutes: number | null) => sleep.set(minutes && Date.now() + minutes * 60_000);

const lines = async (file: number) => strFromU8(gunzipSync(await readBytes(file))).split('\n');
/** Reads a packed file once, and again if that failed. */
function once(file: number) {
  let work: Promise<string[]> | null = null;
  const it = { ready: null as string[] | null, read: () => (work ??= lines(file).then((x) => (it.ready = x), (e) => { work = null; throw e; })) };
  return it;
}
const times = Object.fromEntries(VOICES.map((v) => [v.id, once(v.file)])) as Record<VoiceId, ReturnType<typeof once>>;
/** When each word of a page is said. */
export const heardOn = async (id: VoiceId, page: number): Promise<Heard[]> => readTimes((times[id].ready ?? (await times[id].read()))[page - 1]);
/** Called when a page of the Quran opens, so that a tap can begin at once. A browser allows sound only then. */
export const getReady = (id = voiceOf(get().quran.listen.voice).id) => void times[id].read().catch(() => {});

const spots = once(SPOTS);
/** Where the words of a drawn page stand, one list for each ayah. Null until they are read. */
export function useSpots(page: number | null): Spot[][] | null {
  const [found, setFound] = useState<{ page: number; spots: Spot[][] } | null>(null);
  useEffect(() => {
    if (page === null) return;
    let gone = false;
    spots.read().then((all) => { if (!gone) setFound({ page, spots: readSpots(all[page - 1]) }); }, () => {});
    return () => { gone = true; };
  }, [page]);
  return found && found.page === page ? found.spots : null;
}

let whole = { key: '', pieces: [] as Piece[] };
function surahPieces(id: VoiceId, s: number, all: string[]): Piece[] {
  const key = `${id}:${s}`;
  if (whole.key !== key) whole = { key, pieces: piecesOf(s, pageAt({ s, a: 1 }), counts[s - 1], (page) => ayahsIn(partsAt(page)), all) };
  return whole.pieces;
}
/** A surah as one recording over all its pages. Null until the times of the voice are read. */
export function usePieces(s: number, id: VoiceId): Piece[] | null {
  const [, again] = useState(0);
  const all = times[id].ready;
  useEffect(() => {
    if (!times[id].ready) times[id].read().then(() => again((n) => n + 1), () => {});
  }, [id]);
  return all && surahPieces(id, s, all);
}
/** How many seconds of its surah have been heard. */
export function usePassed(pieces: Piece[] | null, at: Ayah): number {
  const on = useSyncExternalStore(second.watch, second.get, () => 0);
  const piece = pieces?.[at.a - 1];
  return piece ? piece.start + Math.min(piece.long, Math.max(0, on - piece.from)) : 0;
}

let player: Voice | null = null;
let ayahs: Heard[] = []; // of the page that is recited
let heard = 1;
/** When only some words are wanted, to learn them: from where to where, and how often. */
let bit: { from: number; to: number; times: number } | null = null;
let bitEnd: ReturnType<typeof setTimeout> | undefined;
/** What was asked for then. It is not where the person is listening, so that place stays as it was. */
let asked: { words: [first: number, last: number]; times: number } | undefined;
let turn = 0; // counts what was asked for, so that a slow download does not start after another choice

// A player says only now and then where it is. In between, the time is counted here, so that each letter lights up when it is said.
let known = { at: 0, when: 0, going: false };
let timer: ReturnType<typeof setTimeout> | undefined;
function follow() {
  clearTimeout(timer);
  const r = now.get();
  if (!r || !ayahs[r.i]) return beat.set(null);
  const speed = get().quran.listen.speed;
  const passed = known.going ? Math.min(0.6, (Date.now() - known.when) / 1000) * speed : 0;
  const next = beatAt(ayahs[r.i], known.at + passed);
  const had = beat.get();
  if (next?.w !== had?.w || next?.letter !== had?.letter || next?.still !== had?.still) beat.set(next);
  if (known.going && next && next.left < 0.6) timer = setTimeout(follow, Math.max(15, (next.left / speed) * 1000));
}

function onPlaying(h: Playing) {
  const r = now.get();
  if (!r || !ayahs.length) return;
  if (h.failed) { known = { ...known, going: false }; now.set({ ...r, playing: false, waiting: false, failed: true }); return; }
  if (bit) return onBit(h, r, bit);
  const { repeat, end } = get().quran.listen;
  const i = h.ended ? ayahs.length - 1 : heardAt(ayahs, h.at);
  if (h.ended || (h.playing && i === r.i + 1)) {
    const over = sleep.get();
    if (over && Date.now() >= over) {
      const page = ayahsIn(partsAt(r.page));
      keepHeard(page[r.i + 1] ?? (r.page < PAGES ? ayahsIn(partsAt(r.page + 1))[0] : { s: 1, a: 1 }));
      return stopReciting(true);
    }
    const next = afterAyah({ ayahs, i: r.i, heard, times: repeat, last: r.page === PAGES, closes: r.at.a === counts[r.at.s - 1], end });
    if (next.go === 'back') {
      heard += 1;
      if (h.ended) return void begin(r.page, r.i, heard);
      return player?.seek(next.to);
    }
    if (next.go === 'page') return void begin(r.page + 1, 0);
    if (next.go === 'again') return recite({ s: r.at.s, a: 1 });
    if (next.go === 'stop') {
      keepHeard(r.at.a === counts[r.at.s - 1] ? { s: r.at.s, a: 1 } : r.at);
      return stopReciting(true);
    }
    heard = 1;
  }
  known = { at: h.at, when: Date.now(), going: h.playing && !h.waiting };
  second.set(Math.floor(h.at));
  if (i !== r.i || h.playing !== r.playing || h.waiting !== r.waiting || r.failed) {
    now.set({ ...r, i, at: ayahsIn(partsAt(r.page))[i], playing: h.playing, waiting: h.waiting, failed: false });
  }
  follow();
}

/** The same for a few words of one ayah. They stop where they end, or are heard again. */
function onBit(h: Playing, r: Recital, b: NonNullable<typeof bit>) {
  clearTimeout(bitEnd);
  const left = (b.to - h.at) / get().quran.listen.speed;
  const over = () => {
    if (bit !== b) return;
    if (heard >= b.times) return stopReciting();
    heard += 1;
    known = { at: b.from, when: Date.now(), going: false };
    player?.seek(b.from);
    if (h.ended) player?.play();
  };
  if (h.ended || left <= 0.02) return over();
  // The player tells its place ten times a second. The next word must not be heard in between.
  if (h.playing && !h.waiting && left < 0.3) bitEnd = setTimeout(over, left * 1000);
  known = { at: h.at, when: Date.now(), going: h.playing && !h.waiting };
  if (h.playing !== r.playing || h.waiting !== r.waiting || r.failed) now.set({ ...r, playing: h.playing, waiting: h.waiting, failed: false });
  follow();
}

/** Remembers the place, so that listening goes on there another day. */
const keepHeard = (heard: Ayah) => patch('quran', { heard });

async function begin(page: number, i: number, again = 1, from?: number, only?: typeof asked) {
  const mine = ++turn;
  bit = null;
  asked = only;
  clearTimeout(bitEnd);
  const { id, name } = voiceOf(get().quran.listen.voice);
  heard = again;
  const at = ayahsIn(partsAt(page))[i];
  known = { ...known, going: false };
  clearTimeout(timer);
  now.set({ voice: id, page, i, at, playing: true, waiting: true, failed: false });
  beat.set(null);
  if (!only) keepHeard(at);
  try {
    const all = times[id].ready ?? (await times[id].read());
    const found = recording(id, page);
    const uri = typeof found === 'string' ? found : await found;
    if (mine !== turn) return;
    ayahs = readTimes(all[page - 1]);
    if (only) bit = { ...bitOf(ayahs[i], at, only.words), times: only.times };
    const first = bit?.from ?? from ?? beginOf(ayahs, i);
    player ??= openVoice(onPlaying, stepSurah);
    second.set(Math.floor(first));
    // The basmalah before a surah is heard when a surah begins, not when one ayah is said again.
    player.start(uri, first, get().quran.listen.speed, refText(at), t(name));
    // The next page comes along now, so that there is no gap between the two.
    if (!only && page < PAGES && get().quran.listen.end !== 'page') void Promise.resolve(recording(id, page + 1)).catch(() => {});
  } catch {
    const r = now.get();
    if (mine === turn && r) now.set({ ...r, playing: false, waiting: false, failed: true });
  }
}

export function recite(x: Ayah) {
  const page = pageAt(x);
  void begin(page, Math.max(0, ayahsIn(partsAt(page)).findIndex((y) => y.s === x.s && y.a === x.a)));
}
/** Only these words of an ayah, a number of times, and then silence. For learning by heart. */
export function reciteBit(x: Ayah, words: [first: number, last: number], times = 1) {
  const page = pageAt(x);
  void begin(page, Math.max(0, ayahsIn(partsAt(page)).findIndex((y) => y.s === x.s && y.a === x.a)), 1, undefined, { words, times });
}
export function pauseOrPlay() {
  const r = now.get();
  if (!r) return;
  if (r.failed || !player) void begin(r.page, r.i, 1, undefined, asked);
  else if (r.playing) {
    player.pause();
    if (!asked) keepHeard(r.at);
  }
  else player.play();
}
/** The ayah before or after, also across pages. */
export function stepAyah(by: 1 | -1) {
  const r = now.get();
  if (!r) return;
  const i = r.i + by;
  if (i >= 0 && i < ayahsIn(partsAt(r.page)).length) void begin(r.page, i);
  else if (r.page + by >= 1 && r.page + by <= PAGES) void begin(r.page + by, by > 0 ? 0 : ayahsIn(partsAt(r.page + by)).length - 1);
}
/** The surah before or after. Back goes to the beginning of this one first, as in any player. */
export function stepSurah(by: 1 | -1) {
  const r = now.get();
  if (!r) return;
  const s = by < 0 && r.at.a > 1 ? r.at.s : r.at.s + by;
  if (s >= 1 && s <= counts.length) recite({ s, a: 1 });
}
/** Goes to a second of the surah that is recited. */
export function goTo(pieces: Piece[], at: number) {
  const { page, i, from, start, long } = pieceAt(pieces, at);
  // Not to the very end of an ayah, where the next one would begin.
  void begin(page, i, 1, from + Math.min(Math.max(0, at - start), Math.max(0, long - 0.3)));
}
/** Changes how it is recited. Another voice goes on from the same ayah. */
export function setListen(some: Partial<State['quran']['listen']>) {
  const old = get().quran.listen;
  patch('quran', { listen: { ...old, ...some } });
  const r = now.get();
  if (some.speed) player?.speed(some.speed);
  if (some.voice && some.voice !== old.voice) {
    if (r) void begin(r.page, r.i, 1, undefined, asked);
    else getReady();
  }
}
/** `kept` when the place for the next time is already known. */
export function stopReciting(kept = false) {
  const r = now.get();
  if (r && !kept && !asked) keepHeard(r.at);
  sleep.set(null);
  turn += 1;
  bit = null;
  asked = undefined;
  clearTimeout(bitEnd);
  clearTimeout(timer);
  player?.close();
  player = null;
  ayahs = [];
  now.set(null);
  beat.set(null);
  second.set(0);
}
