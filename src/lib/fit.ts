// How wide a text will be, so that a size that fits can be chosen before it is drawn.
// Measured on Figtree and Outfit, in parts of the text size. Other scripts count as average letters.
const GROUPS: [letters: string, width: number][] = [
  ["ijlI.,:;'’!| ·", 0.26],
  ['rtf()-', 0.39],
  ['mMwW%', 0.88],
  ['ACDGHNOQUV', 0.74],
  ['BEFKLPRSTXYZ&+–', 0.63],
];
export function textWidth(s: string): number {
  let sum = 0;
  for (const ch of s) sum += GROUPS.find(([letters]) => letters.includes(ch))?.[1] ?? 0.575;
  return sum;
}
/** The largest size up to `size` at which no word of the text has to be broken in this width. */
export const fitWords = (s: string, size: number, width: number) =>
  Math.min(size, Math.floor((width / Math.max(0.1, ...s.replaceAll('-', '- ').split(/\s+/).map(textWidth))) * 10) / 10);
