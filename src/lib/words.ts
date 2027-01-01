// The words of the prayer, and finding them again in the Quran.

/** A word of the Quran without the signs for stopping and stretching, and always written in the same order. */
export const formOf = (word: string) =>
  word.normalize('NFC').replace(/\u0622/g, '\u0627').replace(/[\u0610-\u061a\u0640\u0653\u06d6-\u06ef]/g, '');
