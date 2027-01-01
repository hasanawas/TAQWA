// What a person can choose about the look of the Quran pages.
import type { Paper } from './colors.ts';

export type QuranDesign = {
  /** The color of the page while reading. */
  paper: Paper;
  /** The player: the surah's window, the words as they are recited, or the name in a star. */
  player: 'window' | 'words' | 'star';
  /** What stands above a surah in the reader. */
  heading: 'band' | 'frame' | 'window';
  /** The mark around the number of a surah. */
  number: 'arch' | 'star' | 'plain';
};
export const QURAN_DESIGN: QuranDesign = { paper: 'app', player: 'window', heading: 'band', number: 'arch' };

/** Surahs that many people read or hear often. The person can change them. */
export const OFTEN = [18, 36, 67, 55, 56, 2, 32, 19];
/** The same, with the one that fits this hour in front: Al-Kahf on Friday, Al-Mulk before sleep. Only what the person keeps there. */
export function oftenNow(often: number[], { friday, night }: { friday: boolean; night: boolean }): number[] {
  const first = [friday && 18, night && 67].filter((s): s is number => !!s && often.includes(s));
  return [...first, ...often.filter((s) => !first.includes(s))];
}

/**
 * The outline of a pointed arch without its floor, from the left foot over the top to the right foot. `at` gives the point
 * after a share of the way. It fits around `archPath` of the same size.
 */
export function archTrace(w: number, h: number, x = 0, y = 0) {
  const spring = Math.min(w * 0.764, h);
  const r = ((w / 2) ** 2 + spring ** 2) / w;
  const side = h - spring;
  const arc = r * Math.atan2(spring, r - w / 2);
  const long = 2 * (side + arc);
  const n = (v: number) => +v.toFixed(2);
  return {
    d: `M${n(x)} ${n(y + h)}V${n(y + spring)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w / 2)} ${n(y)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(y + spring)}V${n(y + h)}`,
    long,
    at: (share: number): [x: number, y: number] => {
      const way = Math.min(1, Math.max(0, share)) * long;
      const left = way <= long / 2;
      const up = left ? way : long - way;
      const turn = Math.max(0, up - side) / r;
      const across = up <= side ? 0 : r - r * Math.cos(turn);
      return [n(left ? x + across : x + w - across), n(y + (up <= side ? h - up : spring - r * Math.sin(turn)))];
    },
  };
}

/** A lying frame that ends in an arch on both sides, as above the surahs in many printed copies. `gap` is its distance to the edge. */
export function framePath(w: number, h: number, gap: number): string {
  const high = h - 2 * gap;
  const deep = high * 0.6;
  const r = +((deep ** 2 + (high / 2) ** 2) / high).toFixed(2);
  const [l, rt, t, b] = [gap + deep, w - gap - deep, gap, h - gap].map((v) => +v.toFixed(2));
  return `M${l} ${t}H${rt}A${r} ${r} 0 0 1 ${w - gap} ${h / 2}A${r} ${r} 0 0 1 ${rt} ${b}H${l}A${r} ${r} 0 0 1 ${gap} ${h / 2}A${r} ${r} 0 0 1 ${l} ${t}Z`;
}

/** An eight-pointed star made of two squares, one point up. */
export function khatam(x: number, y: number, r: number): string {
  const inner = (r * Math.SQRT1_2) / Math.cos(Math.PI / 8);
  return `${Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const d = i % 2 ? inner : r;
    return `${i ? 'L' : 'M'}${+(x + d * Math.cos(a)).toFixed(2)} ${+(y + d * Math.sin(a)).toFixed(2)}`;
  }).join('')}Z`;
}
