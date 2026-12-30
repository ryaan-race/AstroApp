import { houseFrom, type Chart, type Planet } from "./chart";

/**
 * A small, deliberately conservative set of classical yogas with unambiguous
 * rules, so what we show is defensible. Each id maps to i18n keys
 * `yoga.<id>.name` and `yoga.<id>.text`.
 *
 * Not exhaustive: many yogas have disputed definitions or need divisional
 * strength, which we don't claim to judge. We report only these clear ones.
 */
export const YOGA_IDS = ["gajakesari", "budhaditya", "chandraMangala", "ruchaka", "bhadra", "hamsa", "malavya", "sasa"] as const;
export type YogaId = (typeof YOGA_IDS)[number];

const KENDRA = new Set([1, 4, 7, 10]);
// Signs where each planet is in its own or exaltation sign (0 = Aries .. 11 = Pisces).
const DIGNIFIED: Partial<Record<Planet, number[]>> = {
  mars: [0, 7, 9], mercury: [2, 5], jupiter: [3, 8, 11], venus: [1, 6, 11], saturn: [6, 9, 10],
};
// Pancha Mahapurusha yoga ids by the planet that forms them.
const MAHAPURUSHA: Record<string, YogaId> = { mars: "ruchaka", mercury: "bhadra", jupiter: "hamsa", venus: "malavya", saturn: "sasa" };

export function yogasOf(chart: Chart): YogaId[] {
  const sign = (p: Planet) => chart.placements.find((x) => x.planet === p)?.sign;
  const found: YogaId[] = [];

  const moon = sign("moon"), jup = sign("jupiter"), sun = sign("sun"), mars = sign("mars"), merc = sign("mercury");

  // Gajakesari: Jupiter in a kendra (1/4/7/10) from the Moon.
  if (moon != null && jup != null && KENDRA.has(houseFrom(moon, jup))) found.push("gajakesari");
  // Budhaditya: Sun and Mercury together in one sign.
  if (sun != null && merc != null && sun === merc) found.push("budhaditya");
  // Chandra-Mangala: Moon and Mars together in one sign.
  if (moon != null && mars != null && moon === mars) found.push("chandraMangala");

  // Pancha Mahapurusha: a planet in its own/exaltation sign AND in a kendra
  // from the ascendant (whole-sign). Needs a birth time for the ascendant.
  if (chart.ascendant != null) {
    for (const [planet, yoga] of Object.entries(MAHAPURUSHA) as [Planet, YogaId][]) {
      const s = sign(planet);
      if (s != null && DIGNIFIED[planet]!.includes(s) && KENDRA.has(houseFrom(chart.firstSign, s))) found.push(yoga);
    }
  }

  return found;
}
