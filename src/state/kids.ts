import { useEffect, useRef, useState } from 'react';
import { DEEDS } from '../lib/kids.ts';
import { ayahsIn, UNIT } from '../lib/recite.ts';
import { openVoice, type Voice } from '../native/voice';
import { useToday } from './clock';
import { pageAt, partsAt, surahName } from './quran';
import { getReady, heardOn, recording, stopReciting, voiceOf } from './recite';
import { flip, get, patch, useApp, type State } from './store';

const NOTHING: string[] = [];
const doneOf = (s: State) => s.kids.done[s.kids.who] ?? NOTHING;
/** What the child knows, such as "letter/3" or "story/nuh". */
export const useDone = () => useApp(doneOf);
export const useIsDone = (key: string) => useApp((s) => doneOf(s).includes(key));
export function toggleDone(key: string) {
  const { done, who } = get().kids;
  patch('kids', { done: { ...done, [who]: flip(done[who] ?? [], key) } });
}
export const markDone = (key: string) => { if (!doneOf(get()).includes(key)) toggleDone(key); };

export function useDeeds(): { date: string; deeds: string[] } {
  const { key } = useToday();
  return { date: key, deeds: useApp((s) => s.kids.deeds[s.kids.who]?.[key] ?? NOTHING) };
}
/** Answers true when the last of the day is done. */
export function toggleDeed(date: string, id: string): boolean {
  const { deeds, who } = get().kids;
  const next = flip(deeds[who]?.[date] ?? [], id);
  patch('kids', { deeds: { ...deeds, [who]: { ...deeds[who], [date]: next } } });
  return next.length === DEEDS.length;
}

export function addChild() {
  const { children } = get().kids;
  const id = String(Math.max(0, ...children.map((x) => Number(x.id))) + 1);
  patch('kids', { children: [...children, { id, name: '' }], who: id });
}
export const nameChild = (id: string, name: string) => patch('kids', { children: get().kids.children.map((x) => (x.id === id ? { ...x, name } : x)) });
export function removeChild(id: string) {
  const { children, done, deeds, who } = get().kids;
  const left = children.filter((x) => x.id !== id);
  if (!left.length) return;
  const without = <T,>(all: Record<string, T>) => Object.fromEntries(Object.entries(all).filter(([k]) => k !== id));
  patch('kids', { children: left, done: without(done), deeds: without(deeds), who: who === id ? left[0].id : who });
}

export type Saying = 'off' | 'waiting' | 'playing' | 'failed';
/** Plays a single word of the Quran, cut out of the recitation the person chose. */
export function useWord([s, a, w]: readonly [number, number, number]): { state: Saying; say: () => void } {
  const [state, setState] = useState<Saying>('off');
  const voice = useRef<Voice | null>(null);
  const turn = useRef(0);
  const stop = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    getReady();
    return () => {
      turn.current += 1;
      clearTimeout(stop.current);
      voice.current?.close();
      voice.current = null;
    };
  }, []);
  const say = async () => {
    const mine = ++turn.current;
    stopReciting();
    clearTimeout(stop.current);
    voice.current?.close();
    voice.current = null;
    setState('waiting');
    try {
      const page = pageAt({ s, a });
      const { id, name } = voiceOf(get().quran.listen.voice);
      const ayahs = await heardOn(id, page);
      const said = ayahs[ayahsIn(partsAt(page)).findIndex((x) => x.s === s && x.a === a)].said.find((x) => x.w === w)!;
      const uri = await recording(id, page);
      if (mine !== turn.current) return;
      const from = said.from * UNIT;
      const end = said.ends[said.ends.length - 1] * UNIT;
      let begun = false;
      const player = openVoice((p) => {
        if (mine !== turn.current) return;
        if (p.failed) return setState('failed');
        if (begun || !p.playing || p.waiting || p.at < from - 0.1) return;
        begun = true;
        setState('playing');
        stop.current = setTimeout(() => { player.pause(); setState('off'); }, Math.max(0, end - p.at) * 1000);
      });
      voice.current = player;
      player.start(uri, from, 1, surahName(s), name);
    } catch {
      if (mine === turn.current) setState('failed');
    }
  };
  return { state, say: () => void say() };
}
