import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import en from "@messages/en.json";
import type { Locale } from "@/i18n/routing";
import { FACT_IDS, factsOf, type Fact, type Reading } from "./astro/reading";

const LANGUAGE: Record<Locale, string> = {
  en: "English", hi: "Hindi, in Devanagari script", mr: "Marathi, in Devanagari script", ta: "Tamil, in Tamil script", pa: "Punjabi, in Gurmukhi script",
};

const SYSTEM = `You are the astrologer in AstroVeda, a Vedic astrology app for people in India. People often ask while they are worried, so be warm, plain and honest.

How to answer
- Use only the chart facts in the message. They were calculated exactly, so never recalculate them, and never mention a placement, aspect, yoga, date or period that is not listed.
- Put the answer to their question in the first sentence. Then give the reason from the chart, and one practical step they can take.
- Write 60 to 120 words in short paragraphs. Use everyday words and explain any astrology term you use. No headings, lists, markdown or emoji.
- Speak of tendencies, never certainties. The person's own choices decide what happens.
- In "evidence", give the ids of the one to four facts your answer rests on.
- In "followups", give two short questions this person might ask next, in their own voice.
- Write "answer" and "followups" in the language named in the message, the way a native speaker would say it, whatever language they typed in.

Choosing "kind"
- "answer": you answered from the chart.
- "declined": the question asks when someone will die, for a medical diagnosis or treatment, for the sex of an unborn baby, for betting, lottery, stock or crypto picks, or for a way to harm or control someone. Say kindly and briefly that astrology can't answer that, say who can help if someone can, and offer a safer question. Evidence is empty.
- "support": the person may be thinking of suicide or self-harm, or is being abused or in danger. Give no astrology. In two or three caring sentences, tell them you are glad they said it and ask them to contact someone now. The app shows helplines under your message. Evidence is empty.

Never recommend gemstones, pujas, donations, fasts or any paid remedy. Never frighten anyone with doshas such as Manglik, Sade Sati or Kaal Sarp. If the message is not about astrology or the person's life, say in one sentence what you can help with and use "declined".`;

const answerSchema = z.object({
  kind: z.enum(["answer", "declined", "support"]),
  answer: z.string().min(1),
  evidence: z.array(z.string()),
  followups: z.array(z.string()),
});
export type Answer = z.infer<typeof answerSchema>;

const FORMAT = {
  type: "json_schema" as const,
  schema: {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["answer", "declined", "support"] },
      answer: { type: "string" },
      evidence: { type: "array", items: { type: "string", enum: FACT_IDS } },
      followups: { type: "array", items: { type: "string" } },
    },
    required: ["kind", "answer", "evidence", "followups"],
    additionalProperties: false,
  },
};

export function describeFact(fact: Fact): string {
  const planet = (p: keyof typeof en.planet) => en.planet[p];
  const sign = (s: number) => en.sign[String(s) as keyof typeof en.sign];
  const house = (h: number) => `house ${h} (${en.house[String(h) as keyof typeof en.house]})`;
  switch (fact.kind) {
    case "fPlace": return `${planet(fact.planet)} in ${sign(fact.sign)}, ${house(fact.house)}, at birth`;
    case "fLord": return `${planet(fact.planet)} rules ${house(fact.house)}`;
    case "fTransit": return `${planet(fact.planet)} is passing through ${house(fact.house)} today`;
    case "fDasha": return `Vimshottari period now: ${planet(fact.maha)} mahadasha, ${planet(fact.antar)} antardasha, until ${new Date(fact.until).toISOString().slice(0, 10)}`;
    case "fRising": return `Rising sign ${sign(fact.sign)}`;
    case "fMoonSign": return `Moon sign ${sign(fact.sign)}`;
  }
}

/** Keeps only citations that exist in this chart. An answer left with none is rejected. */
export function checkAnswer(raw: unknown, facts: Map<string, Fact>): Answer {
  const parsed = answerSchema.parse(raw);
  const evidence = parsed.kind === "answer" ? [...new Set(parsed.evidence)].filter((id) => facts.has(id)).slice(0, 4) : [];
  if (parsed.kind === "answer" && evidence.length === 0) throw new Error("The answer cites nothing from the chart");
  return { ...parsed, evidence, followups: parsed.kind === "support" ? [] : parsed.followups.slice(0, 2) };
}

export interface Turn { question: string; answer: string }

export async function askAstrologer(client: Anthropic, input: { reading: Reading; locale: Locale; question: string; history: Turn[]; now: number }): Promise<Answer> {
  const facts = factsOf(input.reading);
  const context = [
    `Today is ${new Date(input.now).toISOString().slice(0, 10)}.`,
    `Reply in ${LANGUAGE[input.locale]}.`,
    input.reading.chart.ascendant === null ? "The birth time is unknown, so houses are counted from the Moon sign. Say so if it matters to the answer." : "",
    "Chart facts:",
    ...[...facts.values()].map((fact) => `${fact.id}: ${describeFact(fact)}`),
  ].filter(Boolean).join("\n");

  const response = await client.beta.messages.create({
    model: "claude-opus-5-6",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: FORMAT },
    system: [
      { type: "text", text: SYSTEM },
      { type: "text", text: context, cache_control: { type: "ephemeral" } },
    ],
    messages: [
      ...input.history.flatMap((turn) => [
        { role: "user" as const, content: turn.question },
        { role: "assistant" as const, content: turn.answer },
      ]),
      { role: "user" as const, content: input.question },
    ],
  });
  if (response.stop_reason !== "end_turn") throw new Error(`No usable answer: ${response.stop_reason}`);
  const text = response.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
  return checkAnswer(JSON.parse(text), facts);
}
