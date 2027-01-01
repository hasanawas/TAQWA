// Learning by heart: how an ayah is hidden bit by bit, and when it comes back.
import { addDays, dayKey, parseKey } from './time.ts';
import { wordsOf } from './recite.ts';

// ------------------------------------------------------------ When something comes back
/** Days until something is asked again. Each time it was known, the wait grows. After the last one it stays. */
export const GAPS = [1, 3, 7, 14, 30, 60];
/** Which of the waits it is in, and the date it is due. */
export type Card = [step: number, due: string];
export type Cards = Record<string, Card>;
export type Grade = 'knew' | 'nearly' | 'forgot';

const later = (today: string, days: number) => dayKey(addDays(parseKey(today), days));
/** What was just learned is asked tomorrow. */
export const fresh = (today: string): Card => [0, later(today, GAPS[0])];
/** Known: a longer wait. Nearly: a shorter one. Forgotten: tomorrow again. */
export function graded([step, due]: Card, grade: Grade, today: string): Card {
  // Going over something before its day is good, but says little about how long it stays.
  if (grade === 'knew' && due > today) return [step, due];
  const next = grade === 'knew' ? Math.min(GAPS.length - 1, step + 1) : grade === 'nearly' ? Math.max(0, step - 1) : 0;
  return [next, later(today, GAPS[next])];
}
export const isDue = (card: Card | undefined, today: string) => !!card && card[1] <= today;
/** What someone knew before the app: asked for the first time in the next two weeks, a few a day and in order. */
export function knownBefore(keys: string[], today: string): Cards {
  const each = Math.max(5, Math.ceil(keys.length / GAPS[3]));
  return Object.fromEntries(keys.map((key, i) => [key, [3, later(today, 1 + Math.floor(i / each))] as Card]));
}
/** How firmly it is known, from a little above 0 to 1. */
export const firmness = (card?: Card) => (card ? (card[0] + 1) / GAPS.length : 0);

// ------------------------------------------------------------ The words of an ayah
/** A written word with the signs that stand after it. `n` counts from 1, as in src/lib/recite.ts. */
export type Word = { n: number; text: string; /** A reader may stop here. */ rest: boolean };
export function wordList(text: string): Word[] {
  const out: Word[] = [];
  let before = ''; // a sign that stands before the first word, such as the one of a new quarter
  for (const { word, n } of wordsOf(text)) {
    if (n) { out.push({ n, text: before + word, rest: false }); before = ''; }
    else if (!out.length) before = `${word} `;
    else {
      const last = out[out.length - 1];
      last.text += ` ${word}`;
      last.rest ||= /[\u06d6-\u06d8\u06da\u06db]/.test(word);
    }
  }
  return out;
}

export type Span = [first: number, last: number];
const LONG = 12;
const SHORT = 4;
/** A long ayah in parts that can be held in mind, cut where a reader may stop. */
export function partsOfAyah(words: Word[]): Span[] {
  if (words.length <= LONG) return [[1, words.length]];
  const out: Span[] = [];
  let from = 1;
  const close = (to: number) => {
    // No place to stop for a long while: parts of about the same size.
    const n = Math.ceil((to - from + 1) / LONG);
    const size = (to - from + 1) / n;
    for (let i = 0; i < n; i++) out.push([from + Math.round(i * size), from + Math.round((i + 1) * size) - 1]);
    from = to + 1;
  };
  let stop = 0; // the last place where a part could end
  for (const { n, rest } of words) {
    if (n - from + 1 > LONG && stop >= from) close(stop);
    if (rest && n - from + 1 >= SHORT && words.length - n >= SHORT) stop = n;
  }
  if (words.length - from + 1 > LONG && stop >= from) close(stop);
  close(words.length);
  return out;
}

/** 0 shows every word, 3 none. In between, a third and two thirds are hidden, and what is hidden stays hidden. */
export type Level = 0 | 1 | 2 | 3;
export function hiddenWords([first, last]: Span, level: Level): Set<number> {
  const all = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  // Spread over the line, and always the same for the same words.
  const order = [...all].sort((a, b) => ((a * 0.618) % 1) - ((b * 0.618) % 1));
  return new Set(order.slice(0, Math.ceil((all.length * level) / 3)));
}

/** One step of learning an ayah. `before`: the ayah before it is said first. */
export type Stage = { span: Span; level: Level; before?: boolean };
/** First each part, then the whole ayah, then together with the one before. */
export function stagesOf(words: Word[], hasBefore: boolean): Stage[] {
  const whole: Span = [1, words.length];
  const parts = partsOfAyah(words);
  const levels = (span: Span, list: Level[]): Stage[] => {
    const size = span[1] - span[0] + 1;
    // One or two words need no steps in between.
    return list.filter((level) => level === 0 || level === 3 || size > level).map((level) => ({ span, level }));
  };
  const out = parts.length === 1 ? levels(whole, [0, 1, 2, 3]) : [...parts.flatMap((span) => levels(span, [0, 2, 3])), ...levels(whole, [1, 3])];
  return hasBefore ? [...out, { span: whole, level: 3, before: true }] : out;
}
