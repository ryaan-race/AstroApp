import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { LOCALES } from "@/i18n/routing";
import { readBirth } from "@/lib/astro/reading";
import { askAstrologer } from "@/lib/astrologer";
import { birthSchema } from "@/lib/birth";
import { createLimiter } from "@/lib/rate-limit";

export const maxDuration = 60;

const bodySchema = z.object({
  birth: birthSchema,
  locale: z.enum(LOCALES),
  question: z.string().trim().min(1).max(600),
  history: z.array(z.object({ question: z.string().max(600), answer: z.string().max(4000) })).max(6),
});
const allow = createLimiter(20);

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "off" }, { status: 503 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "invalid" }, { status: 400 });
  const now = Date.now();
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (!allow(address, now)) return Response.json({ error: "limit" }, { status: 429 });
  const { birth, ...rest } = body.data;
  try {
    const answer = await askAstrologer(new Anthropic({ timeout: 55_000, maxRetries: 1 }), { ...rest, reading: readBirth(birth, now), now });
    return Response.json(answer);
  } catch (error) {
    // The message only: never the question or the birth details.
    console.error("ask failed:", error instanceof Error ? `${error.name}: ${error.message.slice(0, 200)}` : "unknown");
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
