import { describe, expect, it } from "vitest";
import { HARMONY_DIMS, signHarmony } from "@/lib/astro/harmony";

describe("signHarmony", () => {
  it("scores every theme in 0–100 and is symmetric", () => {
    const ab = signHarmony(0, 4), ba = signHarmony(4, 0); // Aries & Leo (same element)
    expect(ab).toEqual(ba);
    for (const d of HARMONY_DIMS) { expect(ab.dims[d]).toBeGreaterThanOrEqual(0); expect(ab.dims[d]).toBeLessThanOrEqual(100); }
  });
  it("rates a same-element trine above a clashing pair", () => {
    const trine = signHarmony(0, 4).overall;      // Aries–Leo, both fire, trine
    const clash = signHarmony(0, 2).overall;      // Aries(fire)–Gemini(air): fire+air but square-ish
    const hard = signHarmony(1, 2).overall;       // Taurus(earth)–Gemini(air): clashing elements
    expect(trine).toBeGreaterThan(hard);
    expect(clash).toBeGreaterThanOrEqual(hard);
  });
});
