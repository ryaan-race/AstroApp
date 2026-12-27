"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { useRouter } from "@/i18n/routing";
import { birthSchema, type Place } from "@/lib/birth";
import { saveProfile, useProfile, type Profile } from "@/lib/profile";
import { zonedDate } from "@/lib/time";
import { PlaceField } from "./PlaceField";

export function BirthPage() {
  const profile = useProfile(), t = useTranslations();
  if (profile === undefined) return <main className="waiting muted">{t("loading")}</main>;
  return <BirthForm key={profile ? "edit" : "new"} profile={profile} />;
}

type Errors = Partial<Record<"date" | "time" | "place", string>>;

function BirthForm({ profile }: { profile: Profile | null }) {
  const t = useTranslations(), router = useRouter();
  const [name, setName] = useState(profile?.name ?? "");
  const [date, setDate] = useState(profile?.date ?? "");
  const [time, setTime] = useState(profile?.time ?? "");
  const [unknown, setUnknown] = useState(profile ? profile.time === null : false);
  const [place, setPlace] = useState<Place | null>(profile?.place ?? null);
  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const found: Errors = {};
    if (!birthSchema.shape.date.safeParse(date).success) found.date = t("dateRequired");
    else if (date > zonedDate(Date.now(), place?.zone ?? "Asia/Kolkata")) found.date = t("futureDate");
    if (!unknown && !time) found.time = t("timeRequired");
    if (!place) found.place = t("placeRequired");
    setErrors(found);
    if (Object.keys(found).length || !place) return;
    saveProfile({ name: name.trim(), date, time: unknown ? null : time.slice(0, 5), place, city: profile?.city ?? place });
    router.push("/today");
  }

  return (
    <main>
      <form className="form" onSubmit={submit} noValidate>
        <div><h1>{t("birthH")}</h1><p className="muted">{t("birthSub")}</p></div>
        <div className="field">
          <label htmlFor="name">{t("name")}</label>
          <input id="name" className="input" value={name} maxLength={60} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="date">{t("date")}</label>
          <input id="date" className="input" type="date" min="1800-01-01" value={date} aria-invalid={!!errors.date} aria-describedby="date-error" onChange={(e) => setDate(e.target.value)} />
          <p id="date-error" className="error" role="alert">{errors.date}</p>
        </div>
        <div className="field">
          {!unknown && <>
            <label htmlFor="time">{t("time")}</label>
            <input id="time" className="input" type="time" value={time} aria-invalid={!!errors.time} aria-describedby="time-error" onChange={(e) => setTime(e.target.value)} />
            <p id="time-error" className="error" role="alert">{errors.time}</p>
          </>}
          <label className="check"><input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} />{t("noTime")}</label>
          {unknown && <p className="muted">{t("noTimeHelp")}</p>}
        </div>
        <PlaceField label={t("place")} value={place} onChange={setPlace} error={place ? undefined : errors.place} />
        <div className="actions">
          <button className="btn primary">{t(profile ? "save" : "make")}</button>
          <p className="small muted">{t("privacy")}</p>
          {profile && !confirming && <button type="button" className="btn danger" onClick={() => setConfirming(true)}>{t("delete")}</button>}
          {profile && confirming && (
            <div role="alert">
              <p>{t("deleteAsk")}</p>
              <div className="row" style={{ justifyContent: "center", marginTop: 8 }}>
                <button type="button" className="btn danger" onClick={() => { saveProfile(null); router.push("/"); }}>{t("deleteYes")}</button>
                <button type="button" className="btn" onClick={() => setConfirming(false)}>{t("cancel")}</button>
              </div>
            </div>
          )}
          <p className="fine">{t("credit")}</p>
        </div>
      </form>
    </main>
  );
}
