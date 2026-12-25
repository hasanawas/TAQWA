// How wide a text will be, so that a size that fits can be chosen before it is drawn.
// Measured on Figtree and Outfit, in parts of the text size.
const GROUPS: [letters: string, width: number][] = [
  ["ijlI.,:;'’!| ·", 0.26],
  ['rtf()-', 0.39],
  ['mMwW%', 0.88],
  ['ACDGHNOQUV', 0.74],
  ['BEFKLPRSTXYZ&+–', 0.63],
];
// Tamil and Sinhala, by the numbers of their letters, measured on Hind Madurai and Noto Sans Sinhala.
// Joined letters come out a little wider, hence the 5%. Letters of any other script count as average ones.
const OTHERS = new Map(Object.entries({
  0: 'b82 bc0 bcd d81 dca dd2 dd3 dd4 dd6', 0.3: 'bbf bc1 d83 dcf dd0 dd1', 0.5: 'bc2 d82 dd8', 0.6: 'bb0 bbe daf ddf',
  0.7: 'b83 b9a bc7 d85 d8a d8b db3 dbb dd9 dda', 0.8: 'b88 b8e b8f b95 b9f ba4 ba8 baa bc6 d89 d91 d92 da0 da1 da2 da7 dae db4 db5 dba dc0 dc2 dc5',
  0.9: 'b89 b90 b9c bae bb1 bb4 d94 d95 d9b d9c d9d d9e da8 da9 daa db0 db6 db8 db9 dbd dc1 dc3 dc6', 1: 'b85 b92 b93 baf bb2 bb3 bb5 bd7 d9a da6 dac dad db1 db7 dc4 ddc ddd',
  1.1: 'b87 b99 d86 d87 d88 d8f d9f', 1.2: 'ba9 bb6 bc8 da5 dab dde', 1.3: 'b86 b9e bb7 bb8 bcb d8c d8d da4 ddb', 1.4: 'b8a bca',
  1.5: 'd93 d96 da3', 1.6: 'bb9', 1.7: 'ba3 d90', 1.8: 'd8e', 1.9: 'bcc', 2: 'b94',
}).flatMap(([width, codes]) => codes.split(' ').map((code) => [parseInt(code, 16), +width * 1.05] as const)));
export function textWidth(s: string): number {
  let sum = 0;
  for (const ch of s) sum += OTHERS.get(ch.codePointAt(0)!) ?? GROUPS.find(([letters]) => letters.includes(ch))?.[1] ?? 0.575;
  return sum;
}
/** How wide the longest word of a text will be. A word with a hyphen can be broken there. */
export const longestWord = (s: string) => Math.max(0.1, ...s.replaceAll('-', '- ').split(/\s+/).map(textWidth));
/** The largest size up to `size` at which no word of the text has to be broken in this width. */
export const fitWords = (s: string, size: number, width: number) => Math.min(size, Math.floor((width / longestWord(s)) * 10) / 10);
