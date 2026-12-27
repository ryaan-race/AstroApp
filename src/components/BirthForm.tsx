"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Link, useRouter } from "@/i18n/routing";
import { birthSchema, type Place } from "@/lib/birth";
import { removePerson, savePerson, useProfile, useStore, type Active } from "@/lib/profile";
import { zonedDate } from "@/lib/time";
import { PlaceField } from "./PlaceField";

export function BirthPage({ adding = false }: { adding?: boolean }) {
  const store = useStore(), active = useProfile(), t = useTranslations();
  if (store === undefined) return <main className="waiting muted">{t("loading")}</main>;
  const person = adding ? null : active ?? null;
  return <BirthForm key={adding ? "add" : person?.id ?? "new"} person={person} count={store?.people.length ?? 0} />;
}

type Errors = Partial<Record<"date" | "time" | "place", string>>;

function BirthForm({ person, count }: { person: Active | null; count: number }) {
  const t = useTranslations(), router = useRouter();
  const [name, setName] = useState(person?.name ?? "");
  const [date, setDate] = useState(person?.date ?? "");
  const [time, setTime] = useState(person?.time ?? "");
  const [unknown, setUnknown] = useState(person ? person.time === null : false);
  const [place, setPlace] = useState<Place | null>(person?.place ?? null);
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
    savePerson({ id: person?.id, name: name.trim(), date, time: unknown ? null : time.slice(0, 5), place });
    router.push("/today");
  }

  function remove() {
    if (!person) return;
    removePerson(person.id);
    router.push(count > 1 ? "/today" : "/");
  }

  return (
    <main>
      <form className="form" onSubmit={submit} noValidate>
        <div>
          <h1>{t(person ? "editH" : count ? "addH" : "birthH")}</h1>
          <p className="muted">{t("birthSub")}</p>
        </div>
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
          <button className="btn primary">{t(person ? "save" : "make")}</button>
          {count > 0 && <Link className="btn plain" href="/today">{t("cancel")}</Link>}
          <p className="small muted">{t("privacy")}</p>
          {person && !confirming && <button type="button" className="btn danger" onClick={() => setConfirming(true)}>{t("delete")}</button>}
          {person && confirming && (
            <div role="alert">
              <p>{t("deleteAsk")}</p>
              <div className="row" style={{ justifyContent: "center", marginTop: 8 }}>
                <button type="button" className="btn danger" onClick={remove}>{t("deleteYes")}</button>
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
