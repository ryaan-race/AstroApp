// Ashtakoota (Guna Milan) compatibility and Mangal Dosha, North Indian Parashari tradition.
// Tables are cited where they vary between texts; see README. Intermediate Yoni values are
// contested across classical sources, so Yoni here uses a simplified three-tier scale
// (same / neutral / bitter-enemy). An astrologer should confirm a real match.
import type { Reading } from "./reading";

/** The Moon-based facts a match needs, plus Mars for Mangal Dosha. */
export interface MatchInput {
  moonSign: number;      // 0 = Aries
  moonDegree: number;    // degrees within the sign, 0..30
  nakshatra: number;     // 0 = Ashwini
  marsHouse: number;     // Mars's house, from the ascendant if known, else from the Moon
  knownTime: boolean;    // false when birth time is unknown (houses counted from the Moon)
}

export function matchInputOf({ chart }: Reading): MatchInput {
  const moon = chart.placements.find((p) => p.planet === "moon")!;
  const mars = chart.placements.find((p) => p.planet === "mars")!;
  return {
    moonSign: moon.sign,
    moonDegree: moon.longitude % 30,
    nakshatra: moon.nakshatra,
    marsHouse: mars.house,
    knownTime: chart.ascendant !== null,
  };
}

// --- Koota tables -----------------------------------------------------------

// Varna by sign element: water = Brahmin (4) down to air = Shudra (1).
const VARNA = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4]; // Aries..Pisces

// Vashya class per sign (Sagittarius and Capricorn split at 15 degrees).
// 0 Chatushpad, 1 Dwipad, 2 Jalachar, 3 Vanchar, 4 Keet.
function vashyaClass(sign: number, degree: number): number {
  if (sign === 8) return degree < 15 ? 1 : 0; // Sagittarius
  if (sign === 9) return degree < 15 ? 0 : 2; // Capricorn
  return [0, 0, 1, 2, 3, 1, 1, 4, 0, 0, 1, 2][sign];
}
// Directional [bride class][groom class]; source: vedicmarga.com Guna Milan table.
const VASHYA: number[][] = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0, 0, 0, 2, 0],
  [1, 1, 1, 0, 2],
];

// Yoni animal per nakshatra (0 = Ashwini). 14 animals.
const YONI = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
// The seven agreed "bitter enemy" pairs score 0.
const YONI_ENEMIES: [number, number][] = [
  [0, 8], [1, 13], [2, 11], [3, 12], [4, 10], [5, 6], [7, 9],
];

// Natural friendship of the sign lords, 0..5; symmetric. Source: onlinejyotish.com.
// Planet order: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn.
const LORD = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4]; // sign -> planet index
const MAITRI: number[][] = [
  [5, 5, 5, 4, 5, 0, 0],
  [5, 5, 4, 1, 4, 0.5, 0.5],
  [5, 4, 5, 0.5, 5, 3, 0.5],
  [4, 1, 0.5, 5, 0.5, 5, 4],
  [5, 4, 5, 0.5, 5, 0.5, 3],
  [0, 0.5, 3, 5, 0.5, 5, 5],
  [0, 0.5, 0.5, 4, 3, 5, 5],
];

// Gana per nakshatra: 0 Deva, 1 Manushya, 2 Rakshasa.
const GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];

// Nadi per nakshatra: 0 Aadi/Vata, 1 Madhya/Pitta, 2 Antya/Kapha. Period-6 pattern.
const nadiOf = (nak: number) => [0, 1, 2, 2, 1, 0][nak % 6];

const MANGLIK_HOUSES = new Set([1, 4, 7, 8, 12]);

// --- Scoring ----------------------------------------------------------------

export interface Koota {
  key: "varna" | "vashya" | "tara" | "yoni" | "maitri" | "gana" | "bhakoot" | "nadi";
  score: number;
  max: number;
  /** Trait indices for the two people, for the localized reason line. */
  detail: Record<string, number | boolean>;
}

export interface MatchResult {
  kootas: Koota[];
  total: number;
  max: 36;
  manglik: { a: boolean; b: boolean; fromMoon: boolean };
}

const pairIs = (x: number, y: number, pairs: [number, number][]) =>
  pairs.some(([p, q]) => (p === x && q === y) || (p === y && q === x));

function tara(nakA: number, nakB: number): number {
  const good = (from: number, to: number) => {
    const count = ((to - from + 27) % 27) + 1;
    return [3, 5, 7].includes(count % 9) ? 0 : 1.5;
  };
  return good(nakA, nakB) + good(nakB, nakA);
}

function bhakoot(signA: number, signB: number): number {
  const c1 = ((signB - signA + 12) % 12) + 1;
  const c2 = ((signA - signB + 12) % 12) + 1;
  const pair = [c1, c2].sort((m, n) => m - n).join("-");
  return ["2-12", "5-9", "6-8"].includes(pair) ? 0 : 7;
}

/** Guna Milan from person A (first) to person B (second). Varna, Vashya and Tara read A as the
 *  bride's role and B as the groom's; the other six kootas are symmetric. */
export function gunaMilan(a: MatchInput, b: MatchInput): MatchResult {
  const varnaScore = VARNA[b.moonSign] >= VARNA[a.moonSign] ? 1 : 0;
  const classA = vashyaClass(a.moonSign, a.moonDegree), classB = vashyaClass(b.moonSign, b.moonDegree);
  const yoniA = YONI[a.nakshatra], yoniB = YONI[b.nakshatra];
  const yoniScore = yoniA === yoniB ? 4 : pairIs(yoniA, yoniB, YONI_ENEMIES) ? 0 : 2;
  const ganaA = GANA[a.nakshatra], ganaB = GANA[b.nakshatra];
  const ganaScore = ganaA === ganaB ? 6 : Math.abs(ganaA - ganaB) === 2 ? 1 : ganaA + ganaB === 3 ? 0 : 5;
  const nadiA = nadiOf(a.nakshatra), nadiB = nadiOf(b.nakshatra);

  const kootas: Koota[] = [
    { key: "varna", score: varnaScore, max: 1, detail: { a: VARNA[a.moonSign], b: VARNA[b.moonSign] } },
    { key: "vashya", score: VASHYA[classA][classB], max: 2, detail: { a: classA, b: classB } },
    { key: "tara", score: tara(a.nakshatra, b.nakshatra), max: 3, detail: {} },
    { key: "yoni", score: yoniScore, max: 4, detail: { a: yoniA, b: yoniB, enemy: yoniScore === 0 } },
    { key: "maitri", score: MAITRI[LORD[a.moonSign]][LORD[b.moonSign]], max: 5, detail: { a: LORD[a.moonSign], b: LORD[b.moonSign] } },
    { key: "gana", score: ganaScore, max: 6, detail: { a: ganaA, b: ganaB } },
    { key: "bhakoot", score: bhakoot(a.moonSign, b.moonSign), max: 7, detail: { dosha: bhakoot(a.moonSign, b.moonSign) === 0 } },
    { key: "nadi", score: nadiA === nadiB ? 0 : 8, max: 8, detail: { a: nadiA, b: nadiB, dosha: nadiA === nadiB } },
  ];
  const total = kootas.reduce((sum, k) => sum + k.score, 0);
  return {
    kootas,
    total,
    max: 36,
    manglik: {
      a: MANGLIK_HOUSES.has(a.marsHouse),
      b: MANGLIK_HOUSES.has(b.marsHouse),
      fromMoon: !a.knownTime || !b.knownTime,
    },
  };
}
