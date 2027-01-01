import { AFTER_PRAYER, backward, DHIKR, forward, type Dhikr } from '../lib/dhikr.ts';
import { knock, tick } from '../native/haptics';
import { todayKey } from './clock';
import { get, patch, set, type State } from './store';

export const allDhikr = (t: State['tasbih']): Dhikr[] => [...DHIKR, ...t.own];
export const dhikrById = (t: State['tasbih'], id: string) => allDhikr(t).find((d) => d.id === id) ?? DHIKR[0];
export const targetOf = (t: State['tasbih'], d: Dhikr) => (t.step >= 0 ? t.after[t.step] : (t.targets[d.id] ?? d.target));

const today = (s: State) => todayKey(s.place);
function total(s: State, id: string, by: number) {
  const key = today(s);
  const day = s.tasbih.totals[key] ?? {};
  return { ...s.tasbih.totals, [key]: { ...day, [id]: Math.max(0, (day[id] ?? 0) + by) } };
}

/** Counts one. */
export function beat() {
  const s = get();
  const { tasbih: t } = s;
  const d = dhikrById(t, t.current);
  // A finished step of the after-prayer set hands over to the next phrase.
  if (t.step >= 0 && t.count >= t.after[t.step]) {
    if (t.step >= AFTER_PRAYER.length - 1) return;
    const next = AFTER_PRAYER[t.step + 1];
    tick();
    patch('tasbih', { step: t.step + 1, current: next, count: 1, rounds: 0, totals: total(s, next, 1) });
    return;
  }
  const { full, ...n } = forward(t, targetOf(t, d));
  if (full) knock();
  else tick();
  patch('tasbih', { ...n, totals: total(s, d.id, 1) });
}

export function undo() {
  const s = get();
  const { tasbih: t } = s;
  const d = dhikrById(t, t.current);
  if (t.count === 0 && t.step > 0) {
    const last = dhikrById(t, AFTER_PRAYER[t.step - 1]);
    patch('tasbih', { step: t.step - 1, current: last.id, count: t.after[t.step - 1] - 1, rounds: 0, totals: total(s, last.id, -1) });
    return;
  }
  const n = backward(t, targetOf(t, d));
  if (n.count === t.count && n.rounds === t.rounds) return;
  patch('tasbih', { ...n, totals: total(s, d.id, -1) });
}

export const restart = () => set((s) => ({ tasbih: { ...s.tasbih, count: 0, rounds: 0, ...(s.tasbih.step >= 0 ? { step: 0, current: AFTER_PRAYER[0] } : {}) } }));
export const choose = (id: string) => patch('tasbih', { current: id, step: -1, count: 0, rounds: 0 });
export const startAfterPrayer = () => patch('tasbih', { current: AFTER_PRAYER[0], step: 0, count: 0, rounds: 0 });
const NOTHING: Record<string, number> = {};
export const countedToday = (s: State) => s.tasbih.totals[today(s)] ?? NOTHING;
