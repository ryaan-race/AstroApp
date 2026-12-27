"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { draw, hashDate } from "@/lib/tarot";
import { zonedDate } from "@/lib/time";
import type { Active } from "@/lib/profile";

const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
const POSITIONS = ["past", "present", "future"] as const;

export function Tarot({ profile, now }: { profile: Active; now: number }) {
  const t = useTranslations();
  const date = zonedDate(now, profile.city.zone);
  const [spread, setSpread] = useState(false);
  const [nonce, setNonce] = useState(0);
  const dayCard = draw(hashDate(date), 1)[0];
  const three = draw((hashDate(date) + nonce * 0x9e3779b1) >>> 0, 3);

  return (
    <div className="tarot section">
      <h2>{t("tarotTitle")}</h2>
      <p className="muted">{t("tarotIntro")}</p>
      {spread ? (
        <>
          <div className="spread">
            {three.map((c, i) => <Card key={POSITIONS[i]} index={c} label={t(POSITIONS[i])} />)}
          </div>
          <div className="trow">
            <button type="button" className="btn primary" onClick={() => setNonce((n) => n + 1)}>{t("shuffle")}</button>
            <button type="button" className="btn plain" onClick={() => setSpread(false)}>{t("cardOfDay")}</button>
          </div>
        </>
      ) : (
        <>
          <Card index={dayCard} label={t("cardOfDay")} />
          <button type="button" className="btn primary" onClick={() => setSpread(true)}>{t("drawThree")}</button>
        </>
      )}
    </div>
  );
}

function Card({ index, label }: { index: number; label: string }) {
  const t = useTranslations();
  return (
    <article className="tcard">
      <p className="tlabel">{label}</p>
      <div className="tface">
        <span className="troman" aria-hidden="true">{ROMAN[index]}</span>
        <b>{t(`card.name.${index}`)}</b>
        <span className="tkw">{t(`card.kw.${index}`)}</span>
      </div>
      <p className="tmean">{t(`card.mean.${index}`)}</p>
    </article>
  );
}
