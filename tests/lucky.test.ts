import { describe, expect, it } from "vitest";
import { lucky } from "@/lib/astro/lucky";

describe("lucky", () => {
  it("uses the Moon-sign lord and the day lord", () => {
    // Moon in Cancer (lord Moon=2), Thursday (lord Jupiter=3).
    const r = lucky(3, 4);
    expect(r.planets).toEqual(["moon", "jupiter"]);
    expect(r.numbers).toEqual([2, 3]);
  });
  it("collapses to one when the two lords are the same", () => {
    // Moon in Leo (lord Sun=1), Sunday (lord Sun=1).
    const r = lucky(4, 0);
    expect(r.planets).toEqual(["sun"]);
    expect(r.numbers).toEqual([1]);
  });
});
