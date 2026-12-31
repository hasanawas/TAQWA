// The drawn pages of the printed mushaf. scripts/mushaf.mjs makes them and explains the file.
import type { Ayah } from './quran.ts';

/** left, top, right, bottom, in tenths of the sheet's own unit. */
export type Box = [number, number, number, number];
export type Drawn = {
  /** What to draw: k ink, 0 to 7 the tajweed colors, h names of surahs, s the basmalah above a surah, n numbers of ayahs. */
  paths: { layer: string; d: string }[];
  rosettes: number[][];
  heads: { s: number; box: Box }[];
  parts: (Ayah & { line: number; box: Box })[];
  written: Box;
};

export function readDrawn(text: string): Drawn {
  const [first, ...rest] = text.split('\n');
  const { b, h, m, v } = JSON.parse(first) as { b: number[][]; h: number[][]; m: number[][]; v: Box };
  return {
    paths: rest.map((l) => ({ layer: l[0], d: l.slice(1) })),
    rosettes: m,
    heads: h.map(([s, ...box]) => ({ s, box: box as Box })),
    parts: b.map(([s, a, line, ...box]) => ({ s, a, line, box: box as Box })),
    written: v,
  };
}

/** The part of the sheet to show. The first two pages hold a smaller text in the middle, so they are shown larger. */
export function sheetOf(page: number, written: Box): { x: number; y: number; w: number; h: number } {
  if (page > 2) return { x: 16, y: 28, w: 3364, h: 5462 };
  const room = 110;
  return { x: written[0] - room, y: written[1] - room, w: written[2] - written[0] + 2 * room, h: written[3] - written[1] + 2 * room };
}

/** Each part of an ayah as high as its line, so that lines meet and a finger always finds one. */
export function touchParts(parts: Drawn['parts']): Drawn['parts'] {
  const lines = new Map<number, [number, number]>();
  for (const { line, box } of parts) {
    const had = lines.get(line);
    lines.set(line, had ? [Math.min(had[0], box[1]), Math.max(had[1], box[3])] : [box[1], box[3]]);
  }
  const middle = (n: number) => { const l = lines.get(n); return l ? (l[0] + l[1]) / 2 : null; };
  return parts.map((p) => {
    const own = middle(p.line)!;
    const above = middle(p.line - 1);
    const below = middle(p.line + 1);
    const top = above === null ? p.box[1] - 20 : (above + own) / 2;
    const bottom = below === null ? p.box[3] + 20 : (below + own) / 2;
    return { ...p, box: [p.box[0] - 12, top, p.box[2] + 12, bottom] };
  });
}

/** The tajweed colors of a printed mushaf, made darker for ivory paper and lighter for the dark. In the order of the drawn layers 0 to 7. */
export const INKS = {
  light: ['#8E1042', '#D3202F', '#B4500A', '#80650A', '#69716D', '#1F7A3F', '#2C4FA3', '#0A72AD'],
  dark: ['#FF8DBB', '#FF7A70', '#F79A4B', '#E3C45A', '#8B9A92', '#62CF86', '#A3B2FA', '#55BDF2'],
};
