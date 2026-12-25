// The seven rounds around the Kaaba (tawaf), and the seven ways between Safa and Marwah (sa'i).
// Each is remembered by the moment it was finished, so that nobody has to wonder whether they counted it.

export type Rounds = 'tawaf' | 'sai';
export const SEVEN = 7;
/** After this long, a count belongs to another visit. */
const OVER = 6 * 3_600_000;

export const roundsNow = (times: number[], now: number): number[] => (times.length && now - times[times.length - 1] > OVER ? [] : times);
export function oneMore(times: number[], now: number): number[] {
  const going = roundsNow(times, now);
  return going.length < SEVEN ? [...going, now] : going;
}
