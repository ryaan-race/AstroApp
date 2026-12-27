import { describe, expect, it } from "vitest";
import { MAJOR_ARCANA, draw, hashDate } from "@/lib/tarot";

describe("tarot draw", () => {
  it("is deterministic for a seed", () => {
    expect(draw(hashDate("2026-04-01"), 3)).toEqual(draw(hashDate("2026-04-01"), 3));
  });
  it("draws distinct cards within range", () => {
    const cards = draw(hashDate("2026-07-15"), 3);
    expect(cards).toHaveLength(3);
    expect(new Set(cards).size).toBe(3);
    for (const c of cards) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(MAJOR_ARCANA); }
  });
  it("gives different spreads for different seeds", () => {
    expect(draw(1, 3)).not.toEqual(draw(999, 3));
  });
});
