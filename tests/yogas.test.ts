import { describe, expect, it } from "vitest";
import type { Chart, Placement, Planet } from "../src/lib/astro/chart";
import { yogasOf } from "../src/lib/astro/yogas";

// Build a chart where each named planet sits in a given sign (0 = Aries).
function chart(signs: Partial<Record<Planet, number>>, ascendant: number | null = 0): Chart {
  const placements = Object.entries(signs).map(([planet, sign]): Placement => ({
    planet: planet as Planet, sign: sign as number, longitude: (sign as number) * 30 + 5,
    house: 1, nakshatra: 0, pada: 1, navamsa: 0, retrograde: false,
  }));
  return { ascendant: ascendant === null ? null : ascendant * 30, firstSign: ascendant ?? 0, placements };
}

describe("yogas", () => {
  it("finds Gajakesari when Jupiter is in a kendra from the Moon", () => {
    expect(yogasOf(chart({ moon: 0, jupiter: 3 }))).toContain("gajakesari"); // 4th from Moon
    expect(yogasOf(chart({ moon: 0, jupiter: 1 }))).not.toContain("gajakesari"); // 2nd from Moon
  });

  it("finds Budhaditya and Chandra-Mangala for conjunctions", () => {
    expect(yogasOf(chart({ sun: 5, mercury: 5 }))).toContain("budhaditya");
    expect(yogasOf(chart({ moon: 7, mars: 7 }))).toContain("chandraMangala");
  });

  it("finds a Mahapurusha yoga only with a birth time (ascendant)", () => {
    // Saturn in Libra (exalted, sign 6) in the 10th from an Aries ascendant -> Sasa.
    const withTime = yogasOf(chart({ saturn: 6 }, 9)); // asc Capricorn(9): Libra is 10th
    expect(withTime).toContain("sasa");
    // Same placement but no birth time -> no Mahapurusha yoga.
    expect(yogasOf(chart({ saturn: 6 }, null))).not.toContain("sasa");
  });

  it("does not invent yogas for a plain chart", () => {
    expect(yogasOf(chart({ sun: 0, moon: 2, mars: 4 }, 0))).toEqual([]);
  });
});
