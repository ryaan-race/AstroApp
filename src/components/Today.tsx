"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { panchang } from "@/lib/astro/chart";
import { lucky } from "@/lib/astro/lucky";
import { moonPhase } from "@/lib/astro/moon";
import { Link } from "@/i18n/routing";
import type { Reading } from "@/lib/astro/reading";
import { setCity, type Active } from "@/lib/profile";
import { zonedDate, zonedInstant } from "@/lib/time";
import { PlaceField } from "./PlaceField";
import { useFormat } from "./useFormat";

export function Today({ profile, reading, now }: { profile: Active; reading: Reading; now: number }) {
  const t = useTranslations(), format = useFormat();
  const [why, setWhy] = useState(false);
  const [moving, setMoving] = useState(false);
  const { city } = profile, { zone } = city;
  const date = zonedDate(now, zone);
  const almanac = useMemo(() => panchang(zonedInstant(date, "00:00", zone), new Date(date).getUTCDay(), city), [date, zone, city]);
  const moon = reading.transits.find((p) => p.planet === "moon")!;
  const natalMoon = reading.chart.placements.find((p) => p.planet === "moon")!;
  const luck = lucky(natalMoon.sign, new Date(date).getUTCDay());
  const mp = moonPhase(now);
  const litPct = Math.round(mp.illumination * 100);
  const moonBg = mp.phase <= 4
    ? `linear-gradient(90deg, var(--deep) ${100 - litPct}%, #eef3f6 ${100 - litPct}%)`
    : `linear-gradient(90deg, #eef3f6 ${litPct}%, var(--deep) ${litPct}%)`;
  const range = ([from, to]: [number, number]) => `${format.time(from, zone)} – ${format.time(to, zone)}`;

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
        <h2>{t("forYou")}</h2>
        <p className="lead">{t(`guidance.${moon.house}`)}</p>
        <button className="btn" aria-expanded={why} onClick={() => setWhy(!why)}>{t("why")}</button>
        {why && <p className="note">{t("whyT", { sign: t(`sign.${moon.sign}`), house: moon.house, topic: t(`house.${moon.house}`) })}{reading.chart.ascendant === null && ` ${t("moonFirst")}`}</p>}
        <dl className="lucky">
          <div><dt>{t("luckyNo")}</dt><dd>{luck.numbers.join(", ")}</dd></div>
          <div><dt>{t("luckyColor")}</dt><dd>{luck.planets.map((pl) => t(`color.${pl}`)).join(", ")}</dd></div>
        </dl>
        <Link className="btn primary ask-insights" href="/ask">{t("askReva")}</Link>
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
