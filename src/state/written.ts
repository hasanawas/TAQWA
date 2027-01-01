import { gunzipSync, strFromU8 } from 'fflate';
import { useEffect, useState } from 'react';
import NAMES from '../data/mushaf/names.page';
import { readBytes } from '../native/file';

/** The name of a surah as the printed mushaf writes it, in the unit of its pages. */
export type Written = { w: number; h: number; d: string };
let ready: Written[] | null = null;
let work: Promise<Written[]> | null = null;
const read = () => (work ??= readBytes(NAMES).then((bytes) => (ready = strFromU8(gunzipSync(bytes)).split('\n').map((line) => {
  const [w, h] = line.split(' ', 2);
  return { w: +w, h: +h, d: line.slice(w.length + h.length + 2) };
})), (e) => { work = null; throw e; }));

/** Null while it is being read, and in a browser that has no internet and never had the file. */
export function useWritten(s: number): Written | null {
  const [, again] = useState(0);
  useEffect(() => {
    if (ready) return;
    let gone = false;
    read().then(() => { if (!gone) again((n) => n + 1); }, () => {});
    return () => { gone = true; };
  }, []);
  return ready?.[s - 1] ?? null;
}
