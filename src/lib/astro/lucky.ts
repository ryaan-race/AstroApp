import { SIGN_LORDS, type Planet } from "./chart";

// Classical planet numbers used in Vedic numerology.
const NUMBER: Record<Planet, number> = {
  sun: 1, moon: 2, jupiter: 3, rahu: 4, mercury: 5, venus: 6, ketu: 7, saturn: 8, mars: 9,
};
// The planet that rules each weekday, Sunday first.
const WEEKDAY_LORD: Planet[] = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];

/** A lucky number and colour for the day: the Moon-sign lord (personal) and the day's lord. */
export function lucky(moonSign: number, weekday: number): { planets: Planet[]; numbers: number[] } {
  const moonLord = SIGN_LORDS[moonSign];
  const dayLord = WEEKDAY_LORD[weekday];
  const planets = moonLord === dayLord ? [moonLord] : [moonLord, dayLord];
  return { planets, numbers: [...new Set(planets.map((p) => NUMBER[p]))] };
}
