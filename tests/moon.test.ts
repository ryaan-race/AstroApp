import { describe, expect, it } from "vitest";
import { moonPhase } from "@/lib/astro/moon";

describe("moonPhase", () => {
  it("returns a phase 0-7, a sign 0-11 and illumination in [0,1]", () => {
    const m = moonPhase(Date.UTC(2026, 3, 1));
    expect(m.phase).toBeGreaterThanOrEqual(0);
    expect(m.phase).toBeLessThanOrEqual(7);
    expect(m.sign).toBeGreaterThanOrEqual(0);
    expect(m.sign).toBeLessThanOrEqual(11);
    expect(m.illumination).toBeGreaterThanOrEqual(0);
    expect(m.illumination).toBeLessThanOrEqual(1);
  });
  it("is near full at a known full moon and near new at a known new moon", () => {
    // Full moon 2 April 2026, new moon 17 April 2026 (UTC, approx).
    expect(moonPhase(Date.UTC(2026, 3, 2, 14)).illumination).toBeGreaterThan(0.9);
    expect(moonPhase(Date.UTC(2026, 3, 17, 12)).illumination).toBeLessThan(0.1);
  });
});
