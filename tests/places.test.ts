import { describe, expect, it } from "vitest";
import { searchPlaces } from "@/lib/places-search";

describe("place search", () => {
  it("needs at least two letters", () => {
    expect(searchPlaces("p")).toHaveLength(0);
  });

  it("finds a city by its common modern name even when GeoNames uses an old one", () => {
    expect(searchPlaces("dhule")[0].name.toLowerCase()).toContain("dhul"); // Dhulia
    expect(searchPlaces("chandrapur").some((p) => p.region === "Maharashtra")).toBe(true); // Chanda
    expect(searchPlaces("bangalore")[0].name).toBe("Bengaluru");
  });

  it("puts the larger place first for a shared prefix", () => {
    const r = searchPlaces("mumb").map((p) => p.name);
    expect(r[0]).toBe("Mumbai");
  });

  it("labels every Indian result with its state and a timezone", () => {
    for (const p of searchPlaces("pune")) {
      if (p.country !== "IN") continue;
      expect(p.region).not.toBe("");
      expect(p.zone).toBe("Asia/Kolkata");
    }
  });

  it("ranks an exact prefix above a mid-word match", () => {
    const r = searchPlaces("pune");
    expect(r[0].name).toBe("Pune");
  });
});
