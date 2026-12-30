import { describe, expect, it } from "vitest";
import { searchPlaces } from "@/lib/places-search";

describe("place search", () => {
  it("needs at least two letters", () => {
    expect(searchPlaces("p")).toHaveLength(0);
  });

  it("finds a city by its common modern name and shows that name, not the archaic one", () => {
    expect(searchPlaces("dhule")[0].name).toBe("Dhule"); // GeoNames: Dhulia
    expect(searchPlaces("munger")[0]).toMatchObject({ name: "Munger", region: "Bihar" }); // GeoNames: Monghyr
    expect(searchPlaces("chhapra")[0]).toMatchObject({ name: "Chhapra", region: "Bihar" }); // GeoNames: Chapra
    expect(searchPlaces("chandrapur")[0]).toMatchObject({ name: "Chandrapur", region: "Maharashtra" }); // GeoNames: Chanda
    expect(searchPlaces("bangalore")[0].name).toBe("Bengaluru");
  });

  it("covers Bihar towns and district headquarters", () => {
    for (const q of ["patna", "gaya", "bhagalpur", "darbhanga", "muzaffarpur"]) {
      expect(searchPlaces(q).some((p) => p.region === "Bihar")).toBe(true);
    }
    // District seats that the open datasets omit, added by hand.
    expect(searchPlaces("sasaram")[0]).toMatchObject({ name: "Sasaram", region: "Bihar" });
    expect(searchPlaces("nagarkurnool")[0].region).toBe("Telangana");
    expect(searchPlaces("chamarajanagar")[0].region).toBe("Karnataka");
  });

  it("lists a state's cities when the person types the state name", () => {
    const bihar = searchPlaces("bihar");
    expect(bihar.length).toBeGreaterThan(5);
    expect(bihar.every((p) => p.region === "Bihar")).toBe(true);
    expect(bihar.map((p) => p.name)).toContain("Patna");
    // Multi-word and partial state names work too.
    expect(searchPlaces("tamil nadu").map((p) => p.name)).toContain("Chennai");
    expect(searchPlaces("tamil").every((p) => p.region === "Tamil Nadu")).toBe(true);
    // A city name still searches by city, not state.
    expect(searchPlaces("patna")[0]).toMatchObject({ name: "Patna", region: "Bihar" });
  });

  it("shows clean names, with no combining diacritics or 'District' suffix", () => {
    // Nalanda/Rohtas/Vaishali used to display as Nālanda/Rohtās/Vaishāli.
    for (const q of ["nalanda", "rohtas", "vaishali"]) {
      const top = searchPlaces(q)[0];
      expect(top.region).toBe("Bihar");
      expect(top.name.normalize("NFD")).toBe(top.name); // no combining marks
      expect(top.name).not.toMatch(/ District$/i);
    }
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
