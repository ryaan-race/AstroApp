"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { gunaMilan, matchInputOf, type Koota } from "@/lib/astro/match";
import { HARMONY_DIMS, signHarmony } from "@/lib/astro/harmony";
import { readBirth } from "@/lib/astro/reading";
import { Link } from "@/i18n/routing";
import type { Store } from "@/lib/profile";

const PLANETS = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];

export function Match({ store, now }: { store: Store; now: number }) {
  const t = useTranslations();
  const { people } = store;
  const [aId, setAId] = useState(store.activeId);
  const [bId, setBId] = useState(people.find((p) => p.id !== store.activeId)?.id ?? store.activeId);
  const hour = Math.floor(now / 3_600_000) * 3_600_000;
  const a = people.find((p) => p.id === aId) ?? people[0];
  const b = people.find((p) => p.id === bId) ?? people.find((p) => p.id !== a.id) ?? people[0];
  const data = useMemo(() => {
    if (people.length < 2) return null;
    const ra = readBirth({ date: a.date, time: a.time, place: a.place }, hour);
    const rb = readBirth({ date: b.date, time: b.time, place: b.place }, hour);
    const moon = (r: typeof ra) => r.chart.placements.find((p) => p.planet === "moon")!.sign;
    return { guna: gunaMilan(matchInputOf(ra), matchInputOf(rb)), harmony: signHarmony(moon(ra), moon(rb)) };
  }, [a.id, b.id, hour, people.length]);
  const result = data?.guna;

  if (people.length < 2 || !data || !result) {
    return (
      <div className="section center">
        <h1>{t("match")}</h1>
        <p className="lead">{t("matchEmpty")}</p>
        <Link className="btn primary" href="/add">+ {t("addPerson")}</Link>
      </div>
    );
  }

  const band = result.total >= 32 ? 3 : result.total >= 25 ? 2 : result.total >= 18 ? 1 : 0;
  const names = { a: a.name || t("unnamed"), b: b.name || t("unnamed") };

  return (
    <>
      <div className="hero match-hero">
        <h1>{t("match")}</h1>
        <div className="row pick">
          <label>{t("personA")}<select className="input" value={aId} onChange={(e) => setAId(e.target.value)}>{people.map((p) => <option key={p.id} value={p.id}>{p.name || t("unnamed")}</option>)}</select></label>
          <label>{t("personB")}<select className="input" value={bId} onChange={(e) => setBId(e.target.value)}>{people.map((p) => <option key={p.id} value={p.id}>{p.name || t("unnamed")}</option>)}</select></label>
        </div>
        <div className="score"><b>{result.total}</b><span>/ {result.max}</span></div>
        <p className={`band b${band}`}>{t(`band.${band}`)}</p>
        <div className="meter" aria-hidden="true"><i style={{ width: `${(result.total / result.max) * 100}%` }} /></div>
      </div>
      <div className="section">
        <ul className="kootas">
          {result.kootas.map((k) => (
            <li key={k.key}>
              <div className="krow">
                <b>{t(`koota.${k.key}`)}</b>
                <span className="kscore">{k.score} / {k.max}</span>
              </div>
              <p className="muted">{reason(k, t)}</p>
              <div className="meter small" aria-hidden="true"><i style={{ width: `${(k.score / k.max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
        <h2>{t("manglik")}</h2>
        <p className="lead">{t(result.manglik.a === result.manglik.b ? "manglikBalanced" : "manglikOne", names)}</p>
        <p className="note">
          {t(result.manglik.a ? "manglikYes" : "manglikNo", { name: names.a })} {t(result.manglik.b ? "manglikYes" : "manglikNo", { name: names.b })}
          {result.manglik.fromMoon ? ` ${t("manglikMoon")}` : ""}
        </p>
        <h2>{t("harmonyTitle")}</h2>
        <p className="muted">{t("harmonyNote")}</p>
        <div className="hoverall"><b>{data.harmony.overall}%</b><span className="muted">{t("harmonyOverall")}</span></div>
        <ul className="hbars">
          {HARMONY_DIMS.map((d) => (
            <li key={d}>
              <div className="krow"><span>{t(`harmony.${d}`)}</span><span className="kscore">{data.harmony.dims[d]}%</span></div>
              <div className="meter small" aria-hidden="true"><i style={{ width: `${data.harmony.dims[d]}%` }} /></div>
            </li>
          ))}
        </ul>
        <p className="fine">{t("matchNote")}</p>
      </div>
    </>
  );
}

function reason(k: Koota, t: ReturnType<typeof useTranslations>): string {
  const d = k.detail;
  switch (k.key) {
    case "varna": return `${t(`varnaN.${d.a}`)} · ${t(`varnaN.${d.b}`)}`;
    case "vashya": return `${t(`vashyaC.${d.a}`)} · ${t(`vashyaC.${d.b}`)}`;
    case "tara": return t("taraR");
    case "yoni": return `${t(`yoniA.${d.a}`)} · ${t(`yoniA.${d.b}`)}${d.enemy ? ` — ${t("yoniEnemy")}` : ""}`;
    case "maitri": return `${t(`planet.${PLANETS[d.a as number]}`)} · ${t(`planet.${PLANETS[d.b as number]}`)}`;
    case "gana": return `${t(`ganaN.${d.a}`)} · ${t(`ganaN.${d.b}`)}`;
    case "bhakoot": return d.dosha ? t("bhakootDosha") : t("bhakootOk");
    case "nadi": return `${t(`nadiN.${d.a}`)} · ${t(`nadiN.${d.b}`)}${d.dosha ? ` — ${t("nadiDosha")}` : ""}`;
  }
}
