/** The 22 Major Arcana. Readings are upright-only and drawn deterministically from a seed. */
export const MAJOR_ARCANA = 22;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 32-bit seed from a date string such as "2026-04-01". */
export function hashDate(date: string): number {
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) {
    h ^= date.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Draw `n` distinct Major Arcana indices (0–21) for a seed. The same seed always gives the same cards. */
export function draw(seed: number, n: number): number[] {
  const rng = mulberry32(seed);
  const deck = Array.from({ length: MAJOR_ARCANA }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, n);
}
