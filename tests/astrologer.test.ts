import type Anthropic from "@anthropic-ai/sdk";
import { expect, test, vi } from "vitest";
import { factsOf, FACT_IDS, readBirth } from "@/lib/astro/reading";
import { askAstrologer, checkAnswer } from "@/lib/astrologer";
import { createLimiter } from "@/lib/rate-limit";

const now = Date.parse("2026-12-28T03:30Z");
const place = { name: "Pune", region: "Maharashtra", country: "IN", lat: 18.52, lon: 73.86, zone: "Asia/Kolkata" };
const birth = { date: "1996-08-14", time: "06:42", place };
const facts = factsOf(readBirth(birth, now));
const good = { kind: "answer", answer: "Yes.", evidence: ["lord_10", "dasha"], followups: ["a", "b", "c"] };

test("citations must exist in this chart", () => {
  const timeless = factsOf(readBirth({ ...birth, time: null }, now));
  expect(checkAnswer(good, facts).evidence).toEqual(["lord_10", "dasha"]);
  expect(checkAnswer(good, timeless).evidence).toEqual(["lord_10"]);
  expect(() => checkAnswer({ ...good, evidence: ["dasha"] }, timeless)).toThrow();
  expect(() => checkAnswer({ ...good, evidence: [] }, facts)).toThrow();
});

test("a support reply carries no astrology", () => {
  expect(checkAnswer({ ...good, kind: "support" }, facts)).toMatchObject({ evidence: [], followups: [] });
});

test("the answer format covers every fact", () => {
  expect([...facts.keys()].filter((id) => !FACT_IDS.includes(id))).toEqual([]);
});

function client(reply: object) {
  const create = vi.fn().mockResolvedValue(reply);
  return { create, api: { beta: { messages: { create } } } as unknown as Anthropic };
}
const ask = (api: Anthropic) => askAstrologer(api, { reading: readBirth(birth, now), locale: "ta", question: "வேலை?", history: [{ question: "q", answer: "a" }], now });

test("the request names the language and facts, and leaves out birth details", async () => {
  const { create, api } = client({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(good) }] });
  expect((await ask(api)).followups).toEqual(["a", "b"]);
  const sent = JSON.stringify(create.mock.calls[0][0]);
  expect(sent).toContain("Reply in Tamil");
  expect(sent).toContain("lord_10: Venus rules house 10 (Career)");
  expect(sent).not.toMatch(/1996|06:42|Pune|18\.52/);
  expect(create.mock.calls[0][0].messages).toHaveLength(3);
});

test.each(["refusal", "max_tokens", "schema_enforcement_failed"])("%s is not shown as an answer", async (stop_reason) => {
  await expect(ask(client({ stop_reason, content: [{ type: "text", text: JSON.stringify(good) }] }).api)).rejects.toThrow(stop_reason);
});

test("rate limit clears after an hour", () => {
  const allow = createLimiter(2);
  expect([allow("a", 0), allow("a", 1), allow("a", 2), allow("b", 2), allow("a", 3_600_002)]).toEqual([true, true, false, true, true]);
});
