// How wide a text will be, so that a size that fits can be chosen before it is drawn.
// Measured on Figtree and Outfit, in parts of the text size.
const GROUPS: [letters: string, width: number][] = [
  ["ijlI.,:;'’!| ·", 0.26],
  ['rtf()-', 0.39],
  ['mMwW%', 0.88],
  ['ACDGHNOQUV', 0.74],
  ['BEFKLPRSTXYZ&+–', 0.63],
];
// Letters of any other script count as average ones.
export function textWidth(s: string): number {
  let sum = 0;
  for (const ch of s) sum += GROUPS.find(([letters]) => letters.includes(ch))?.[1] ?? 0.575;
  return sum;
}
/** How wide the longest word of a text will be. A word with a hyphen can be broken there. */
export const longestWord = (s: string) => Math.max(0.1, ...s.replaceAll('-', '- ').split(/\s+/).map(textWidth));
/** The largest size up to `size` at which no word of the text has to be broken in this width. */
export const fitWords = (s: string, size: number, width: number) => Math.min(size, Math.floor((width / longestWord(s)) * 10) / 10);
