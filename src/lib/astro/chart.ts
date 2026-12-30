import {
  Body, Ecliptic, EclipticGeoMoon, GeoVector, MakeTime, Observer, SearchRiseSet,
  SiderealTime, SunPosition, e_tilt, type AstroTime,
} from "astronomy-engine";

export const PLANETS = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"] as const;
export type Planet = (typeof PLANETS)[number];

/** Sign lords, Aries to Pisces. */
export const SIGN_LORDS: Planet[] = [
  "mars", "venus", "mercury", "moon", "sun", "mercury", "venus", "mars", "jupiter", "saturn", "saturn", "jupiter",
];

export interface Placement {
  planet: Planet;
  /** Sidereal (Lahiri) longitude, 0 to 360 degrees. */
  longitude: number;
  sign: number;
  /** Whole-sign house, 1 to 12, counted from the rising sign (or the Moon sign when the time is unknown). */
  house: number;
  nakshatra: number;
  pada: number;
  /** Sign in the navamsa (D9) chart. */
  navamsa: number;
  retrograde: boolean;
}

export interface Chart {
  /** Null when the birth time is unknown. */
  ascendant: number | null;
  /** Sign that counts as the first house. */
  firstSign: number;
  placements: Placement[];
}

const RAD = Math.PI / 180;
const DAY = 86_400_000;
const mod = (x: number, n: number) => ((x % n) + n) % n;

/** Mean Lahiri ayanamsa, anchored at J2000 with IAU 2006 precession. */
export function lahiri(time: AstroTime): number {
  const t = time.tt / 36525;
  return 23.857092 + (5028.796195 * t + 1.1054348 * t * t) / 3600;
}

/** Apparent geocentric longitude on the true ecliptic of date. */
function tropical(planet: Planet, time: AstroTime): number {
  switch (planet) {
    case "sun": return SunPosition(time).elon;
    case "moon": return EclipticGeoMoon(time).lon;
    case "rahu":
    case "ketu": {
      const t = time.tt / 36525;
      const node = 125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + (t * t * t) / 467441;
      return node + e_tilt(time).dpsi / 3600 + (planet === "ketu" ? 180 : 0);
    }
    default: {
      const body = { mars: Body.Mars, mercury: Body.Mercury, jupiter: Body.Jupiter, venus: Body.Venus, saturn: Body.Saturn }[planet];
      return Ecliptic(GeoVector(body, time, true)).elon;
    }
  }
}

export function siderealLongitude(planet: Planet, when: number): number {
  const time = MakeTime(new Date(when));
  return mod(tropical(planet, time) - e_tilt(time).dpsi / 3600 - lahiri(time), 360);
}

export function siderealAscendant(when: number, latitude: number, longitude: number): number {
  const time = MakeTime(new Date(when));
  const tilt = e_tilt(time);
  const ramc = mod(SiderealTime(time) * 15 + longitude, 360) * RAD;
  const eps = tilt.tobl * RAD;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(latitude * RAD) * Math.sin(eps))) / RAD;
  return mod(asc - tilt.dpsi / 3600 - lahiri(time), 360);
}

export const signOf = (longitude: number) => Math.floor(longitude / 30);
export const houseFrom = (firstSign: number, sign: number) => mod(sign - firstSign, 12) + 1;

/** Divisional charts (vargas) we offer. D1 is the birth (Rasi) chart. */
export const VARGAS = [1, 3, 7, 9, 10, 12] as const;
export type Varga = (typeof VARGAS)[number];

/**
 * The sign (0..11) a sidereal longitude falls in within divisional chart D<n>,
 * by the classical Parasara starting rules. "Odd sign" means a 1-based odd sign
 * (Aries, Gemini, ... = even 0-based index).
 */
export function vargaSign(longitude: number, n: Varga): number {
  const sign = signOf(longitude);
  if (n === 1) return sign;
  const part = Math.floor(((longitude % 30) * n) / 30); // which of the n divisions, 0..n-1
  const odd = sign % 2 === 0;
  let start: number;
  switch (n) {
    case 3: return mod(sign + [0, 4, 8][part], 12);        // Drekkana: 1st/5th/9th from the sign
    case 7: start = odd ? sign : mod(sign + 6, 12); break; // Saptamsa
    case 9: start = [0, 9, 6, 3][sign % 4]; break;         // Navamsa, by element (fire/earth/air/water)
    case 10: start = odd ? sign : mod(sign + 8, 12); break; // Dasamsa
    case 12: start = sign; break;                           // Dwadasamsa
    default: start = sign;
  }
  return mod(start + part, 12);
}

function isRetrograde(planet: Planet, when: number) {
  if (planet === "sun" || planet === "moon") return false;
  const step = 3_600_000;
  return mod(siderealLongitude(planet, when + step) - siderealLongitude(planet, when - step) + 180, 360) < 180;
}

export function placementsAt(when: number, firstSign: number): Placement[] {
  return PLANETS.map((planet) => {
    const longitude = siderealLongitude(planet, when);
    const sign = signOf(longitude);
    return {
      planet, longitude, sign,
      house: houseFrom(firstSign, sign),
      nakshatra: Math.floor((longitude * 27) / 360),
      pada: Math.floor((longitude * 108) / 360) % 4 + 1,
      navamsa: Math.floor((longitude * 108) / 360) % 12,
      retrograde: isRetrograde(planet, when),
    };
  });
}

export function buildChart(when: number, place: { lat: number; lon: number } | null): Chart {
  const ascendant = place ? siderealAscendant(when, place.lat, place.lon) : null;
  const firstSign = signOf(ascendant ?? siderealLongitude("moon", when));
  return { ascendant, firstSign, placements: placementsAt(when, firstSign) };
}

const DASHA: [Planet, number][] = [
  ["ketu", 7], ["venus", 20], ["sun", 6], ["moon", 10], ["mars", 7], ["rahu", 18], ["jupiter", 16], ["saturn", 19], ["mercury", 17],
];
export interface Period { lord: Planet; start: number; end: number }

function split(first: number, start: number, years: number): Period[] {
  let at = start;
  return DASHA.map((_, i) => {
    const [lord, span] = DASHA[(first + i) % 9];
    const period = { lord, start: at, end: at + ((years * span) / 120) * 365.25 * DAY };
    at = period.end;
    return period;
  });
}

/** Vimshottari mahadashas. The first one began before birth. */
export function mahadashas(birth: number): Period[] {
  const position = (siderealLongitude("moon", birth) * 27) / 360;
  const first = Math.floor(position) % 9;
  return split(first, birth - (position % 1) * DASHA[first][1] * 365.25 * DAY, 120);
}

export function antardashas(maha: Period): Period[] {
  const first = DASHA.findIndex(([lord]) => lord === maha.lord);
  return split(first, maha.start, DASHA[first][1]);
}

export function currentDasha(birth: number, now: number) {
  const maha = mahadashas(birth).find((p) => now >= p.start && now < p.end);
  const antar = maha && antardashas(maha).find((p) => now >= p.start && now < p.end);
  return maha && antar ? { maha, antar } : null;
}

export interface Panchang {
  sunrise: number;
  sunset: number;
  /** 0 to 29; 0 to 14 is the bright half. */
  tithi: number;
  tithiEnd: number;
  nakshatra: number;
  nakshatraEnd: number;
  rahuKaal: [number, number];
  /** Null on Wednesdays, when Abhijit is traditionally skipped. */
  abhijit: [number, number] | null;
}

const RAHU_PART = [7, 1, 6, 4, 5, 3, 2];

/** Finds when a steadily rising angle leaves its current step. */
function stepEnd(angle: (t: number) => number, size: number, from: number): number {
  const target = (Math.floor(angle(from) / size) + 1) * size;
  const passed = (t: number) => mod(angle(t) - target + 180, 360) >= 180;
  let lo = from, hi = from;
  do { lo = hi; hi += DAY / 8; } while (!passed(hi));
  while (hi - lo > 1000) { const mid = (lo + hi) / 2; if (passed(mid)) hi = mid; else lo = mid; }
  return hi;
}

/** Panchang for the local day that starts at `midnight`. Null where the Sun does not rise or set. */
export function panchang(midnight: number, weekday: number, place: { lat: number; lon: number }): Panchang | null {
  const observer = new Observer(place.lat, place.lon, 0);
  const rise = SearchRiseSet(Body.Sun, observer, 1, new Date(midnight), 1);
  const set = rise && SearchRiseSet(Body.Sun, observer, -1, rise, 1);
  if (!rise || !set) return null;
  const sunrise = rise.date.getTime(), sunset = set.date.getTime(), day = sunset - sunrise;
  const elongation = (t: number) => mod(siderealLongitude("moon", t) - siderealLongitude("sun", t), 360);
  const moon = (t: number) => siderealLongitude("moon", t);
  const part = RAHU_PART[weekday];
  return {
    sunrise, sunset,
    tithi: Math.floor(elongation(sunrise) / 12), tithiEnd: stepEnd(elongation, 12, sunrise),
    nakshatra: Math.floor((moon(sunrise) * 27) / 360), nakshatraEnd: stepEnd(moon, 360 / 27, sunrise),
    rahuKaal: [sunrise + (day * part) / 8, sunrise + (day * (part + 1)) / 8],
    abhijit: weekday === 3 ? null : [sunrise + (day * 7) / 15, sunrise + (day * 8) / 15],
  };
}
