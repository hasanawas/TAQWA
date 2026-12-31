import { gunzipSync, strFromU8 } from 'fflate';
import { useEffect, useState } from 'react';
import files from '../data/mushaf/files.js';
import { readDrawn, type Drawn } from '../lib/mushaf.ts';
import { readBytes } from '../native/file';

// A drawn page takes about 200 KB of memory, so only the last few are kept.
const KEEP = 8;
const ready = new Map<number, Drawn>();

/** A drawn page, or null while it is being read. Only a browser without internet may not get it: then `failed` is true. */
export function useDrawn(page: number): { drawn: Drawn | null; failed: boolean; again: () => void } {
  const [drawn, setDrawn] = useState<Drawn | null>(() => ready.get(page) ?? null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (ready.has(page)) return;
    let gone = false;
    readBytes(files[page - 1]).then((bytes) => {
      const made = readDrawn(strFromU8(gunzipSync(bytes)));
      ready.set(page, made);
      if (ready.size > KEEP) ready.delete(ready.keys().next().value!);
      if (!gone) setDrawn(made);
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [page, tries]);
  return { drawn, failed, again: () => { setFailed(false); setTries((n) => n + 1); } };
}
