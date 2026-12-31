// A shuffled round, like a pack of cards: nothing comes twice before everything has come once.

/** The numbers 0 to n - 1 in an order that depends only on `seed`. */
export function shuffled(n: number, seed: number): number[] {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The card for this turn. A new round never begins with the card that ended the one before. */
export function drawn(turn: number, n: number, seed: number): number {
  const round = Math.floor(turn / n);
  const order = shuffled(n, seed + round);
  if (round > 0 && n > 2 && order[0] === shuffled(n, seed + round - 1)[n - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order[turn % n];
}
