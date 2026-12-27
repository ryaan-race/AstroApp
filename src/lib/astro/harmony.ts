/**
 * A light sign-harmony read between two Moon signs (rashis), scored 0–100 across
 * five relationship themes. It is the traditional Western-style sign reckoning —
 * element, modality, polarity and the angle between the signs — kept transparent.
 * The rigorous match stays Ashtakoota Guna Milan; this is the quick, playful view.
 */
export const HARMONY_DIMS = ["love", "friendship", "communication", "values", "trust"] as const;
export type HarmonyDim = (typeof HARMONY_DIMS)[number];

const element = (s: number) => s % 4; // 0 fire, 1 earth, 2 air, 3 water
const modality = (s: number) => s % 3; // 0 cardinal, 1 fixed, 2 mutable
const polarity = (s: number) => s % 2; // 0 positive/yang, 1 negative/yin

function elementScore(a: number, b: number): number {
  const [x, y] = [element(a), element(b)];
  if (x === y) return 90;
  const pair = new Set([x, y]);
  if (pair.has(0) && pair.has(2)) return 80; // fire + air
  if (pair.has(1) && pair.has(3)) return 80; // earth + water
  if ((pair.has(0) && pair.has(1)) || (pair.has(2) && pair.has(3))) return 60;
  return 45; // fire+water or earth+air
}

// Harmony by the angle (signs apart, 0–6): trine and sextile flow, square strains.
const ASPECT = [75, 55, 80, 45, 90, 55, 70];
const aspectScore = (a: number, b: number) => ASPECT[Math.min((a - b + 12) % 12, (b - a + 12) % 12)];

export function signHarmony(a: number, b: number): { overall: number; dims: Record<HarmonyDim, number> } {
  const el = elementScore(a, b);
  const asp = aspectScore(a, b);
  const mod = modality(a) === modality(b) ? 60 : 80;
  const pol = polarity(a) === polarity(b) ? 80 : 65;
  const blend = (...parts: [number, number][]) =>
    Math.round(parts.reduce((sum, [v, w]) => sum + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0));
  const dims: Record<HarmonyDim, number> = {
    love: blend([el, 5], [asp, 3], [pol, 2]),
    friendship: blend([asp, 5], [el, 3], [mod, 2]),
    communication: blend([mod, 4], [asp, 4], [el, 2]),
    values: blend([el, 5], [mod, 3], [pol, 2]),
    trust: blend([el, 4], [pol, 3], [asp, 3]),
  };
  const overall = Math.round(HARMONY_DIMS.reduce((s, d) => s + dims[d], 0) / HARMONY_DIMS.length);
  return { overall, dims };
}
