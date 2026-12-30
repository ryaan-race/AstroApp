import { describe, expect, it } from "vitest";
import { signOf, vargaSign, VARGAS } from "../src/lib/astro/chart";

describe("divisional charts (vargas)", () => {
  it("D1 is the Rasi sign itself", () => {
    for (let lon = 0; lon < 360; lon += 7.3) expect(vargaSign(lon, 1)).toBe(signOf(lon));
  });

  it("D9 matches the continuous navamsa formula", () => {
    for (let lon = 0; lon < 360; lon += 0.37) {
      expect(vargaSign(lon, 9)).toBe(Math.floor((lon * 108) / 360) % 12);
    }
  });

  it("D3 Drekkana: thirds map to the 1st, 5th and 9th from the sign", () => {
    expect(vargaSign(2, 3)).toBe(0);        // Aries, 1st third -> Aries
    expect(vargaSign(12, 3)).toBe(4);       // Aries, 2nd third -> Leo (5th)
    expect(vargaSign(22, 3)).toBe(8);       // Aries, 3rd third -> Sagittarius (9th)
  });

  it("D10 Dasamsa: odd signs start from themselves, even signs from the 9th", () => {
    expect(vargaSign(1, 10)).toBe(0);                 // Aries (odd) 1st part -> Aries
    expect(vargaSign(31, 10)).toBe((1 + 8) % 12);     // Taurus (even) 1st part -> 9th from Taurus (Capricorn)
  });

  it("D12 Dwadasamsa starts from the sign itself", () => {
    expect(vargaSign(0, 12)).toBe(0);                 // Aries, 1st part -> Aries
    expect(vargaSign(30 - 0.1, 12)).toBe(11);         // Aries, last part -> Pisces
  });

  it("always returns a valid sign for every varga", () => {
    for (const n of VARGAS) for (let lon = 0; lon < 360; lon += 1.1) {
      const s = vargaSign(lon, n);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThan(12);
    }
  });
});
