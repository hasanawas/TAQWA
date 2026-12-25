import type { Prayer } from '../lib/prayer.ts';
import { set, type Mark } from './store';

/** Records how a prayer went. Leaving `mark` out clears it. A missed prayer joins the make-up list. */
export function markPrayer(date: string, prayer: Prayer, mark?: Mark) {
  set((s) => {
    const before = s.log[date]?.[prayer];
    const day = { ...s.log[date] };
    if (mark) day[prayer] = mark;
    else delete day[prayer];
    const log = { ...s.log, [date]: day };
    if (!Object.keys(day).length) delete log[date];
    const change = (mark === 'missed' ? 1 : 0) - (before === 'missed' ? 1 : 0);
    return { log, makeUp: change ? { ...s.makeUp, [prayer]: Math.max(0, s.makeUp[prayer] + change) } : s.makeUp };
  });
}
