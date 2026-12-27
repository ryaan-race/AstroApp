import type { Birth } from "../birth";
import { zonedInstant } from "../time";
import { PLANETS, SIGN_LORDS, buildChart, currentDasha, placementsAt, type Chart, type Placement, type Planet } from "./chart";

export interface Reading { birth: number; chart: Chart; transits: Placement[]; dasha: ReturnType<typeof currentDasha> }

/** Everything the screens and the astrologer know about a person. Unknown birth times use noon and count houses from the Moon. */
export function readBirth({ date, time, place }: Birth, now: number): Reading {
  const birth = zonedInstant(date, time ?? "12:00", place.zone);
  const chart = buildChart(birth, time ? place : null);
  return { birth, chart, transits: placementsAt(now, chart.firstSign), dasha: time ? currentDasha(birth, now) : null };
}

export type Fact =
  | { id: string; kind: "fPlace"; planet: Planet; sign: number; house: number }
  | { id: string; kind: "fLord"; planet: Planet; house: number }
  | { id: string; kind: "fTransit"; planet: Planet; house: number }
  | { id: string; kind: "fDasha"; maha: Planet; antar: Planet; until: number }
  | { id: string; kind: "fRising" | "fMoonSign"; sign: number };

/** Every fact id that can exist, for the AI's answer format. */
export const FACT_IDS = [
  "rising", "moon_sign", "dasha",
  ...PLANETS.map((p) => `place_${p}`), ...PLANETS.map((p) => `transit_${p}`),
  ...Array.from({ length: 12 }, (_, i) => `lord_${i + 1}`),
] as [string, ...string[]];

/** The complete list of statements an answer may cite. */
export function factsOf({ chart, transits, dasha }: Reading): Map<string, Fact> {
  const moon = chart.placements.find((p) => p.planet === "moon")!;
  const facts: Fact[] = [
    ...(chart.ascendant === null ? [] : [{ id: "rising", kind: "fRising" as const, sign: chart.firstSign }]),
    { id: "moon_sign", kind: "fMoonSign", sign: moon.sign },
    ...chart.placements.map((p) => ({ id: `place_${p.planet}`, kind: "fPlace" as const, planet: p.planet, sign: p.sign, house: p.house })),
    ...Array.from({ length: 12 }, (_, i) => ({ id: `lord_${i + 1}`, kind: "fLord" as const, planet: SIGN_LORDS[(chart.firstSign + i) % 12], house: i + 1 })),
    ...transits.map((p) => ({ id: `transit_${p.planet}`, kind: "fTransit" as const, planet: p.planet, house: p.house })),
    ...(dasha ? [{ id: "dasha", kind: "fDasha" as const, maha: dasha.maha.lord, antar: dasha.antar.lord, until: dasha.antar.end }] : []),
  ];
  return new Map(facts.map((fact) => [fact.id, fact]));
}
