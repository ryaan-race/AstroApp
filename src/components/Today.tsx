"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { panchang, placementsAt } from "@/lib/astro/chart";
import { lucky } from "@/lib/astro/lucky";
import { moonPhase } from "@/lib/astro/moon";
import { Link } from "@/i18n/routing";
import type { Reading } from "@/lib/astro/reading";
import { setCity, type Active } from "@/lib/profile";
import { zonedDate, zonedInstant } from "@/lib/time";
import { PlaceField } from "./PlaceField";
import { useFormat } from "./useFormat";

const DAY = 86_400_000;
const PERIODS = ["today", "tomorrow", "week", "month"] as const;
type Period = (typeof PERIODS)[number];

export function Today({ profile, reading, now }: { profile: Active; reading: Reading; now: number }) {
  const t = useTranslations(), format = useFormat();
  const [why, setWhy] = useState(false);
  const [sky, setSky] = useState(false);
  const [moving, setMoving] = useState(false);
  const [period, setPeriod] = useState<Period>("today");
  const [copied, setCopied] = useState(false);
  const { city } = profile, { zone } = city;
  const { firstSign } = reading.chart;
  const date = zonedDate(now, zone);
  const almanac = useMemo(() => panchang(zonedInstant(date, "00:00", zone), new Date(date).getUTCDay(), city), [date, zone, city]);
  const natalMoon = reading.chart.placements.find((p) => p.planet === "moon")!;
  const mp = moonPhase(now);
  const litPct = Math.round(mp.illumination * 100);
  const moonBg = mp.phase <= 4
    ? `linear-gradient(90deg, var(--deep) ${100 - litPct}%, #eef3f6 ${100 - litPct}%)`
    : `linear-gradient(90deg, #eef3f6 ${litPct}%, var(--deep) ${litPct}%)`;
  const range = ([from, to]: [number, number]) => `${format.time(from, zone)} – ${format.time(to, zone)}`;

  // Where the Moon sits for the chosen day (today or tomorrow), from real transits.
  const dayMoon = useMemo(() => {
    const instant = period === "tomorrow" ? now + DAY : now;
    return placementsAt(instant, firstSign).find((p) => p.planet === "moon")!;
  }, [period, now, firstSign]);
  // The distinct life areas the Moon passes through over the next seven days.
  const weekTopics = useMemo(() => {
    const houses = new Set<number>();
    for (let d = 0; d < 7; d++) houses.add(placementsAt(now + d * DAY, firstSign).find((p) => p.planet === "moon")!.house);
    return [...houses].map((h) => t(`house.${h}`)).join(", ");
  }, [now, firstSign, t]);
  const sunHouse = reading.transits.find((p) => p.planet === "sun")!.house;
  const dayWeekday = new Date(zonedDate(period === "tomorrow" ? now + DAY : now, zone)).getUTCDay();
  const luck = lucky(natalMoon.sign, dayWeekday);

  const daily = period === "today" || period === "tomorrow";
  const outlook = period === "week" ? t("weekOutlook", { topics: weekTopics })
    : period === "month" ? t("monthOutlook", { topic: t(`house.${sunHouse}`) })
    : t(`guidance.${dayMoon.house}`);

  const share = async () => {
    const lines = [period === "today" ? t("forYou") : t(`span.${period}`), outlook];
    if (daily) lines.push(`\n${t("luckyNo")}: ${luck.numbers.join(", ")} · ${t("luckyColor")}: ${luck.planets.map((pl) => t(`color.${pl}`)).join(", ")}`);
    lines.push("\nAstroVeda");
    const text = lines.join("\n");
    try {
      if (typeof navigator !== "undefined" && navigator.share) { await navigator.share({ title: "AstroVeda", text }); return; }
      await navigator.clipboard?.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* cancelled or blocked */ }
  };

  return (
    <>
      <div className="hero">
        <div className="date">
          <b>{Number(date.slice(8))}</b>
          <div>
            <h1>{t(`weekday.${new Date(date).getUTCDay()}`)}</h1>
            <p>{`${t(`month.${Number(date.slice(5, 7))}`)} ${date.slice(0, 4)}`}</p>
            {almanac && <>
              <p>{t("until", { name: tithiName(almanac.tithi, t), time: format.time(almanac.tithiEnd, zone) })}</p>
              <p>{t("until", { name: t(`nakshatra.${almanac.nakshatra}`), time: format.time(almanac.nakshatraEnd, zone) })}</p>
            </>}
          </div>
        </div>
        {almanac ? <Day {...almanac} now={now} zone={zone} /> : <p>{t("noSun")}</p>}
        {almanac && (
          <ul className="times">
            {now >= almanac.sunrise && now <= almanac.sunset && <li><i className="marker" /><b>{t("now")} {format.time(now, zone)}</b></li>}
            <li><i className="avoid" /><span><b>{range(almanac.rahuKaal)}</b>{t("avoid")}</span></li>
            {almanac.abhijit && <li><i className="good" /><span><b>{range(almanac.abhijit)}</b>{t("good")}</span></li>}
          </ul>
        )}
        <button className="btn plain" aria-expanded={moving} onClick={() => setMoving(!moving)}>{t("times", { city: city.name })}</button>
      </div>
      <div className="section">
        {moving && <PlaceField label={t("change")} value={null} onChange={(place) => { if (place) { setCity(place); setMoving(false); } }} />}
        <div className="moon">
          <span className="moondisc" style={{ background: moonBg }} aria-hidden="true" />
          <div><b>{t(`moonPhase.${mp.phase}`)}</b><span className="muted">{t("moonIn", { sign: t(`sign.${mp.sign}`) })}</span></div>
        </div>
        <div className="periods" role="tablist" aria-label={t("outlook")}>
          {PERIODS.map((p) => (
            <button key={p} type="button" role="tab" aria-selected={period === p} className="chip" onClick={() => { setPeriod(p); setWhy(false); }}>
              {t(`span.${p}`)}
            </button>
          ))}
        </div>
        <h2>{period === "today" ? t("forYou") : t(`span.${period}`)}</h2>
        <p className="lead">{outlook}</p>
        {reading.dasha && <p className="small muted">{t("dashaFocus", { maha: t(`planet.${reading.dasha.maha.lord}`), theme: t(`planetTheme.${reading.dasha.maha.lord}`) })}</p>}
        {daily && <>
          <button className="btn" aria-expanded={why} onClick={() => setWhy(!why)}>{t("why")}</button>
          {why && <p className="note">{t("whyT", { sign: t(`sign.${dayMoon.sign}`), house: dayMoon.house, topic: t(`house.${dayMoon.house}`) })}{reading.chart.ascendant === null && ` ${t("moonFirst")}`}</p>}
          <dl className="lucky">
            <div><dt>{t("luckyNo")}</dt><dd>{luck.numbers.join(", ")}</dd></div>
            <div><dt>{t("luckyColor")}</dt><dd>{luck.planets.map((pl) => t(`color.${pl}`)).join(", ")}</dd></div>
          </dl>
        </>}
        <div className="card">
          <button className="btn plain" aria-expanded={sky} onClick={() => setSky(!sky)}>{t("transitsTitle")}</button>
          {sky && <ul className="transit-list">{reading.transits.map((p) => (
            <li key={p.planet}><b>{t(`planet.${p.planet}`)}</b> — {t(`sign.${p.sign}`)} · {t("houseWord")} {p.house}{p.retrograde && p.planet !== "rahu" && p.planet !== "ketu" ? ` (${t("retro")})` : ""}</li>
          ))}</ul>}
        </div>
        <div className="share-row">
          <button type="button" className="btn share" onClick={share}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
            {copied ? t("copied") : t("share")}
          </button>
        </div>
        {process.env.NEXT_PUBLIC_APK !== "1" && <Link className="btn primary ask-insights" href="/ask">{t("askReva")}</Link>}
      </div>
    </>
  );
}

function tithiName(tithi: number, t: ReturnType<typeof useTranslations>) {
  if (tithi === 14) return t("tithi.14");
  if (tithi === 29) return t("tithi.15");
  return `${t(tithi < 15 ? "bright" : "dark")} ${t(`tithi.${tithi % 15}`)}`;
}

function Day({ sunrise, sunset, rahuKaal, abhijit, now, zone }: NonNullable<ReturnType<typeof panchang>> & { now: number; zone: string }) {
  const t = useTranslations(), format = useFormat();
  const at = (time: number) => ((time - sunrise) / (sunset - sunrise)) * 100;
  const span = ([from, to]: [number, number]) => ({ left: `${at(from)}%`, width: `${at(to) - at(from)}%` });
  const position = at(now), daytime = position >= 0 && position <= 100;
  return (
    <div>
      <div className="ribbon" aria-hidden="true">
        <i className="avoid" style={span(rahuKaal)} />
        {abhijit && <i className="good" style={span(abhijit)} />}
        {daytime && <i className="now" style={{ left: `calc(${position}% - ${position * 0.03}px)` }} />}
      </div>
      <div className="ends">
        <span>{t("sunriseL", { time: format.time(sunrise, zone) })}</span>
        <span>{t("sunsetL", { time: format.time(sunset, zone) })}</span>
      </div>
    </div>
  );
}
