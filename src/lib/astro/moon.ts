import { siderealLongitude, signOf } from "./chart";

const mod = (x: number, n: number) => ((x % n) + n) % n;

/** The Moon's phase (0 new … 4 full … 7 waning crescent), its sign, and how lit it is (0–1). */
export function moonPhase(when: number): { phase: number; sign: number; illumination: number } {
  const angle = mod(siderealLongitude("moon", when) - siderealLongitude("sun", when), 360);
  return {
    phase: Math.floor(mod(angle + 22.5, 360) / 45),
    sign: signOf(siderealLongitude("moon", when)),
    illumination: (1 - Math.cos((angle * Math.PI) / 180)) / 2,
  };
}
