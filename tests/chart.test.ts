import { describe, expect, test } from "vitest";
import { buildChart, currentDasha, panchang, placementsAt, siderealAscendant, siderealLongitude, type Planet } from "@/lib/astro/chart";
import { factsOf, readBirth } from "@/lib/astro/reading";
import { zonedDate, zonedInstant } from "@/lib/time";
import fixtures from "./swiss-fixtures.json";

const pune = { name: "Pune", region: "Maharashtra", country: "IN", lat: 18.5204, lon: 73.8567, zone: "Asia/Kolkata" };
const birth = zonedInstant("1996-08-14", "06:42", pune.zone);
const now = zonedInstant("2026-12-28", "09:00", pune.zone);
const arcseconds = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180) * 3600;

describe("against Swiss Ephemeris (Lahiri, 1925 to 2040)", () => {
  test.each(fixtures)("chart at $t", ({ t, lat, lon, asc, lonx, retro }) => {
    for (const [planet, expected] of Object.entries(lonx)) expect(arcseconds(siderealLongitude(planet as Planet, t), expected), planet).toBeLessThan(20);
    expect(arcseconds(siderealAscendant(t, lat, lon), asc)).toBeLessThan(5);
    const backwards = placementsAt(t, 0).filter((p) => p.retrograde && p.planet !== "ketu").map((p) => p.planet);
    expect(backwards.sort()).toEqual([...retro].sort());
  });
});

test("houses, nakshatra and pada", () => {
  const chart = buildChart(birth, pune);
  expect(chart.firstSign).toBe(4);
  const houses = Object.fromEntries(chart.placements.map((p) => [p.planet, p.house]));
  expect(houses).toEqual({ sun: 12, moon: 12, mars: 11, mercury: 1, jupiter: 5, venus: 11, saturn: 8, rahu: 2, ketu: 8 });
  expect(chart.placements[1]).toMatchObject({ sign: 3, nakshatra: 8, pada: 3 });
});

test("Vimshottari dasha", () => {
  const dasha = currentDasha(birth, now)!;
  expect([dasha.maha.lord, dasha.antar.lord]).toEqual(["venus", "mercury"]);
  expect(Math.abs(dasha.antar.end - Date.parse("2029-01-18T05:58:00Z"))).toBeLessThan(12 * 3_600_000);
});

test("panchang for Pune on 28 December 2026", () => {
  const p = panchang(zonedInstant("2026-12-28", "00:00", pune.zone), 1, pune)!;
  const near = (at: number, clock: string) => expect(Math.abs(at - zonedInstant("2026-12-28", clock, pune.zone)), clock).toBeLessThan(120_000);
  near(p.sunrise, "07:05"); near(p.sunset, "18:06");
  near(p.rahuKaal[0], "08:27"); near(p.rahuKaal[1], "09:50");
  near(p.abhijit![0], "12:13"); near(p.abhijit![1], "12:58");
  expect(p.tithi).toBe(19); near(p.tithiEnd, "14:59");
  expect(p.nakshatra).toBe(9); near(p.nakshatraEnd, "16:34");
});

test("panchang is null in polar night, and skips Abhijit on Wednesday", () => {
  expect(panchang(Date.parse("2026-12-28T00:00Z"), 1, { lat: 78.2, lon: 15.6 })).toBeNull();
  expect(panchang(zonedInstant("2026-12-30", "00:00", pune.zone), 3, pune)!.abhijit).toBeNull();
});

test("time zones, including India's wartime offset and daylight saving", () => {
  expect(new Date(birth).toISOString()).toBe("1996-08-14T01:12:00.000Z");
  expect(new Date(zonedInstant("1943-06-01", "06:30", pune.zone)).toISOString()).toBe("1943-06-01T00:00:00.000Z");
  expect(new Date(zonedInstant("2020-07-01", "12:00", "America/New_York")).toISOString()).toBe("2020-07-01T16:00:00.000Z");
  expect(zonedDate(Date.parse("2026-12-27T21:00Z"), pune.zone)).toBe("2026-12-28");
});

test("an unknown birth time leaves out the rising sign and dasha", () => {
  const known = factsOf(readBirth({ date: "1996-08-14", time: "06:42", place: pune }, now));
  const reading = readBirth({ date: "1996-08-14", time: null, place: pune }, now), unknown = factsOf(reading);
  expect(known.has("rising") && known.has("dasha")).toBe(true);
  expect(unknown.has("rising") || unknown.has("dasha")).toBe(false);
  expect(reading.chart.placements[1].house).toBe(1);
  expect(known.get("lord_10")).toMatchObject({ planet: "venus", house: 10 });
});
