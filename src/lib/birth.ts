import { z } from "zod";

export const placeSchema = z.object({
  name: z.string().max(80), region: z.string().max(80), country: z.string().length(2),
  lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180),
  zone: z.string().max(60).refine((zone) => {
    try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; } catch { return false; }
  }),
});
export type Place = z.infer<typeof placeSchema>;

export const birthSchema = z.object({
  date: z.iso.date().refine((d) => d >= "1800-01-01" && d <= "2100-01-01"),
  /** Null when the person doesn't know it. */
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  place: placeSchema,
});
export type Birth = z.infer<typeof birthSchema>;
