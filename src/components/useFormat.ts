"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Fact } from "@/lib/astro/reading";
import type { Birth } from "@/lib/birth";
import { placeLabel } from "./PlaceField";

/** Dates, times and chart facts in the reader's language. */
export function useFormat() {
  const t = useTranslations(), locale = useLocale();
  // Browsers differ in which Indian languages they can format, so names come from the messages.
  const day = (at: number) => { const d = new Date(at); return `${d.getUTCDate()} ${t(`month.${d.getUTCMonth() + 1}`)} ${d.getUTCFullYear()}`; };
  const time = (at: number, timeZone: string) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone }).format(at).toLowerCase();
  return {
    time, day,
    born: ({ date, time: clock, place }: Birth) =>
      [day(Date.parse(date)), clock ? time(Date.parse(`${date}T${clock}Z`), "UTC") : t("unknownTime"), placeLabel(place, locale)].join(", "),
    fact: (fact: Fact) => {
      switch (fact.kind) {
        case "fPlace": return t("fPlace", { planet: t(`planet.${fact.planet}`), sign: t(`sign.${fact.sign}`), house: fact.house });
        case "fLord": return t("fLord", { planet: t(`planet.${fact.planet}`), house: fact.house });
        case "fTransit": return t("fTransit", { planet: t(`planet.${fact.planet}`), house: fact.house });
        case "fDasha": return t("fDasha", { maha: t(`planet.${fact.maha}`), antar: t(`planet.${fact.antar}`), date: day(fact.until) });
        default: return t(fact.kind, { sign: t(`sign.${fact.sign}`) });
      }
    },
  };
}
