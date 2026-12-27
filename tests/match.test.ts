import { describe, expect, it } from "vitest";
import { gunaMilan, type MatchInput } from "@/lib/astro/match";

const mk = (moonSign: number, nakshatra: number, extra: Partial<MatchInput> = {}): MatchInput => ({
  moonSign, nakshatra, moonDegree: 5, marsHouse: 2, knownTime: true, ...extra,
});
const score = (a: MatchInput, b: MatchInput, key: string) =>
  gunaMilan(a, b).kootas.find((k) => k.key === key)!.score;

describe("Guna Milan", () => {
  it("scores two identical charts at 28, with a Nadi dosha", () => {
    const r = gunaMilan(mk(0, 0), mk(0, 0));
    expect(r.total).toBe(28); // 1+2+3+4+5+6+7+0
    const by = Object.fromEntries(r.kootas.map((k) => [k.key, k.score]));
    expect(by).toEqual({ varna: 1, vashya: 2, tara: 3, yoni: 4, maitri: 5, gana: 6, bhakoot: 7, nadi: 0 });
    expect(r.kootas.find((k) => k.key === "nadi")!.detail.dosha).toBe(true);
  });

  it("never exceeds 36 and keeps each koota within its max", () => {
    for (let sa = 0; sa < 12; sa++)
      for (let na = 0; na < 27; na += 5) {
        const r = gunaMilan(mk(sa, na), mk((sa + 5) % 12, (na + 7) % 27));
        expect(r.total).toBeLessThanOrEqual(36);
        for (const k of r.kootas) { expect(k.score).toBeGreaterThanOrEqual(0); expect(k.score).toBeLessThanOrEqual(k.max); }
      }
  });

  it("Yoni: same animal 4, bitter enemy 0, otherwise 2", () => {
    expect(score(mk(0, 0), mk(0, 23), "yoni")).toBe(4); // Ashwini & Shatabhisha both Horse
    expect(score(mk(0, 0), mk(0, 12), "yoni")).toBe(0); // Horse vs Buffalo (enemy)
    expect(score(mk(0, 0), mk(0, 3), "yoni")).toBe(2);  // Horse vs Serpent (neutral)
  });

  it("Gana: same 6, Deva-Rakshasa 1, Manushya-Rakshasa 0, Deva-Manushya 5", () => {
    expect(score(mk(0, 0), mk(0, 2), "gana")).toBe(1); // Ashwini Deva, Krittika Rakshasa
    expect(score(mk(0, 1), mk(0, 2), "gana")).toBe(0); // Bharani Manushya, Krittika Rakshasa
    expect(score(mk(0, 0), mk(0, 1), "gana")).toBe(5); // Deva, Manushya
  });

  it("Bhakoot: 6/8, 5/9, 2/12 are doshas (0), others 7", () => {
    expect(score(mk(0, 0), mk(5, 0), "bhakoot")).toBe(0); // Aries-Virgo = 6/8
    expect(score(mk(0, 0), mk(1, 0), "bhakoot")).toBe(0); // Aries-Taurus = 2/12
    expect(score(mk(0, 0), mk(4, 0), "bhakoot")).toBe(0); // Aries-Leo = 5/9
    expect(score(mk(0, 0), mk(2, 0), "bhakoot")).toBe(7); // Aries-Gemini = 3/11
  });

  it("Nadi: different nadis score 8", () => {
    expect(score(mk(0, 0), mk(0, 1), "nadi")).toBe(8); // Ashwini Vata, Bharani Pitta
  });

  it("Varna is directional (groom's varna must meet the bride's)", () => {
    expect(score(mk(2, 0), mk(0, 0), "varna")).toBe(1); // bride Shudra, groom Kshatriya
    expect(score(mk(0, 0), mk(2, 0), "varna")).toBe(0); // bride Kshatriya, groom Shudra
  });

  it("Vashya is directional and splits Sagittarius/Capricorn by degree", () => {
    expect(score(mk(4, 0), mk(0, 0), "vashya")).toBe(0);   // Vanchar bride, Chatushpad groom
    expect(score(mk(0, 0), mk(4, 0), "vashya")).toBe(0.5); // Chatushpad bride, Vanchar groom
    const sagEarly = gunaMilan(mk(8, 0, { moonDegree: 5 }), mk(8, 0, { moonDegree: 5 }));
    expect(sagEarly.kootas.find((k) => k.key === "vashya")!.detail.a).toBe(1); // Dwipad
    const sagLate = gunaMilan(mk(8, 0, { moonDegree: 20 }), mk(8, 0, { moonDegree: 20 }));
    expect(sagLate.kootas.find((k) => k.key === "vashya")!.detail.a).toBe(0); // Chatushpad
  });

  it("flags Manglik when Mars sits in 1, 4, 7, 8 or 12, and notes a Moon reference", () => {
    const r = gunaMilan(mk(0, 0, { marsHouse: 7 }), mk(0, 0, { marsHouse: 2, knownTime: false }));
    expect(r.manglik.a).toBe(true);
    expect(r.manglik.b).toBe(false);
    expect(r.manglik.fromMoon).toBe(true);
  });
});
