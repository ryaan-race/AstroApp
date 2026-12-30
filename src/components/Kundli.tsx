"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/routing";
import { houseFrom, mahadashas, vargaSign, VARGAS, type Planet, type Varga } from "@/lib/astro/chart";
import { yogasOf } from "@/lib/astro/yogas";
import type { Reading } from "@/lib/astro/reading";
import type { Active } from "@/lib/profile";
import { useFormat } from "./useFormat";

/** Per house: polygon, planet label centre, number position, on a 300 by 300 grid. */
const NORTH: [string, number, number, number, number][] = [
  ["150,0 225,75 150,150 75,75", 150, 80, 150, 138], ["0,0 150,0 75,75", 75, 30, 75, 64], ["0,0 75,75 0,150", 27, 79, 60, 79],
  ["0,150 75,75 150,150 75,225", 75, 155, 138, 153], ["0,150 75,225 0,300", 27, 229, 60, 229], ["0,300 75,225 150,300", 75, 284, 75, 244],
  ["150,300 75,225 150,150 225,225", 150, 230, 150, 168], ["150,300 225,225 300,300", 225, 284, 225, 244], ["300,300 225,225 300,150", 273, 229, 240, 229],
  ["300,150 225,225 150,150 225,75", 225, 155, 162, 153], ["300,150 225,75 300,0", 273, 79, 240, 79], ["300,0 225,75 150,0", 225, 30, 225, 64],
];
/** North chart: [x, y, rotation] for each house's life-area label, just outside its cell. */
const NORTH_BHAVA: [number, number, number][] = [
  [150, -7, 0], [62, -7, 0], [-14, 75, -90], [-14, 150, -90], [-14, 225, -90], [62, 313, 0],
  [150, 313, 0], [238, 313, 0], [314, 225, 90], [314, 150, 90], [314, 75, 90], [238, -7, 0],
];
/** Column and row of each sign, Aries first. */
const SOUTH = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];

export function Kundli({ profile, reading, now }: { profile: Active; reading: Reading; now: number }) {
  const t = useTranslations(), locale = useLocale(), format = useFormat();
  const [style, setStyle] = useState<"north" | "south">(locale === "ta" ? "south" : "north");
  const [varga, setVarga] = useState<Varga>(1);
  const [house, setHouse] = useState(1);
  const { chart, dasha } = reading;

  // A divisional chart's rising sign needs an exact birth time, so without one it also starts from the Moon.
  const moon = chart.placements.find((p) => p.planet === "moon")!;
  const first = vargaSign(chart.ascendant ?? moon.longitude, varga);
  const inHouse = (h: number) => chart.placements.filter((p) => houseFrom(first, vargaSign(p.longitude, varga)) === h);
  const signIn = (h: number) => (first + h - 1) % 12;

  return (
    <div className="section">
      <div>
        <h2 className="name">{profile.name || t("kundli")}</h2>
        <p className="small muted">{format.born(profile)}</p>
        <p className="small muted">{chart.ascendant === null ? t("moonFirst") : t("fRising", { sign: t(`sign.${chart.firstSign}`) })}</p>
      </div>
      <div className="toggle" role="group" aria-label={t("birthChart")}>
        {VARGAS.map((n) => <button key={n} className="btn" aria-pressed={varga === n} onClick={() => setVarga(n)}>D{n}</button>)}
      </div>
      <p className="small muted"><b>{t(`varga.${varga}.name`)}</b> (D{varga}) — {t(`varga.${varga}.use`)}</p>
      <div className="toggle">
        {(["north", "south"] as const).map((s) => <button key={s} className="btn" aria-pressed={style === s} onClick={() => setStyle(s)}>{t(s)}</button>)}
      </div>
      <svg className="kundli" viewBox={style === "north" ? "-38 -20 376 340" : "0 0 300 300"} role="img" aria-label={t(`varga.${varga}.name`)}>
        {Array.from({ length: 12 }, (_, i) => {
          const h = i + 1;
          const [col, row] = SOUTH[signIn(h)].map((n) => n * 75);
          const [points, x, y, nx, ny] = style === "north" ? NORTH[i]
            : [`${col},${row} ${col + 75},${row} ${col + 75},${row + 75} ${col},${row + 75}`, col + 37.5, row + 46, col + 12, row + 15] as const;
          return (
            <g key={h} className={house === h ? "on" : undefined} onClick={() => setHouse(h)}>
              <polygon points={points} />
              <text className="num" x={nx} y={ny}>{style === "north" ? signIn(h) + 1 : h}</text>
              {style === "north"
                ? (() => { const [bx, by, rot] = NORTH_BHAVA[i]; return <text className="bhava" x={bx} y={by} transform={rot ? `rotate(${rot} ${bx} ${by})` : undefined}>{t(`bhava.${h}`)}</text>; })()
                : <text className="bhava" x={x} y={ny + 12}>{t(`bhava.${h}`)}</text>}
              <Labels planets={inHouse(h).map((p) => p.planet)} x={x} y={y} wide={style === "north" && [1, 4, 7, 10, 2, 6, 8, 12].includes(h)} />
            </g>
          );
        })}
      </svg>
      <div className="houses" role="group" aria-label={t("houseWord")}>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <button key={h} aria-label={`${t("houseWord")} ${h}`} aria-pressed={house === h} onClick={() => setHouse(h)}>{h}</button>)}
      </div>
      <div className="card" aria-live="polite">
        <p className="small muted">{t("houseWord")} {house}, {t(`sign.${signIn(house)}`)}</p>
        <h3>{t(`house.${house}`)}</h3>
        {inHouse(house).length === 0 ? <p>{t("empty")}</p> : <ul>{inHouse(house).map((p) => <li key={p.planet}>{t(`planet.${p.planet}`)}{p.retrograde && p.planet !== "rahu" && p.planet !== "ketu" && ` (${t("retro")})`}</li>)}</ul>}
      </div>
      <div className="card">
        <p className="small muted">{t("yogasTitle")}</p>
        {(() => {
          const yogas = yogasOf(chart);
          return yogas.length === 0
            ? <p className="small">{t("yogasNone")}</p>
            : <ul>{yogas.map((y) => <li key={y}><b>{t(`yoga.${y}.name`)}</b> — {t(`yoga.${y}.text`)}</li>)}</ul>;
        })()}
      </div>
      {dasha && (
        <div className="period">
          <p className="small muted">{t("period")}</p>
          <h3>{t("dashaName", { maha: t(`planet.${dasha.maha.lord}`), antar: t(`planet.${dasha.antar.lord}`) })}</h3>
          <div className="track" aria-hidden="true"><div style={{ width: `${((now - dasha.antar.start) / (dasha.antar.end - dasha.antar.start)) * 100}%` }} /></div>
          <p className="small muted">{t("from", { start: format.day(dasha.antar.start), end: format.day(dasha.antar.end) })}</p>
          <details>
            <summary>{t("allPeriods")}</summary>
            <ul>{mahadashas(reading.birth).map((p) => <li key={p.start}><b>{t(`planet.${p.lord}`)}</b><br />{t("from", { start: format.day(Math.max(p.start, reading.birth)), end: format.day(p.end) })}</li>)}</ul>
          </details>
        </div>
      )}
      {dasha && (
        <div className="card">
          <p className="small muted">{t("remediesTitle")}</p>
          <h3>{t(`planet.${dasha.maha.lord}`)}</h3>
          <p>{t(`remedy.${dasha.maha.lord}`)}</p>
          <p className="small muted">{t("remediesNote")}</p>
        </div>
      )}
      <Link className="btn" href="/birth">{t("edit")}</Link>
    </div>
  );
}

/** Planet abbreviations, wrapped and shrunk so that a crowded house stays inside its cell. */
function Labels({ planets, x, y, wide }: { planets: Planet[]; x: number; y: number; wide: boolean }) {
  const t = useTranslations();
  const perLine = wide ? 3 : 2;
  const lines = Array.from({ length: Math.ceil(planets.length / perLine) }, (_, i) => planets.slice(i * perLine, (i + 1) * perLine));
  const size = lines.length > 1 ? 13 : 16;
  return lines.map((line, i) => (
    <text key={i} x={x} y={y + (i - (lines.length - 1) / 2) * size} fontSize={size}>{line.map((p) => t(`abbr.${p}`)).join(" ")}</text>
  ));
}
