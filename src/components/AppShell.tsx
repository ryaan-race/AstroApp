"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGUAGES, LOCALES, Link, useRouter, type Locale } from "@/i18n/routing";
import { readBirth } from "@/lib/astro/reading";
import { setActive, useProfile, useStore } from "@/lib/profile";
import { Ask } from "./Ask";
import { Settings } from "./Settings";
import { Kundli } from "./Kundli";
import { Match } from "./Match";
import { Tarot } from "./Tarot";
import { Today } from "./Today";
import { useFormat } from "./useFormat";

const TABS = {
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></>,
  kundli: <path d="M3 3h18v18H3zM12 3l9 9-9 9-9-9z" />,
  match: <path d="M12 20s-7-4.5-7-9.5A3.5 3.5 0 0 1 12 7a3.5 3.5 0 0 1 7 3.5c0 5-7 9.5-7 9.5z" />,
  ask: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
  tarot: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="m12 7 1.1 2.4 2.6.3-1.9 1.8.5 2.6L12 13.6 9.6 15l.5-2.6-1.9-1.8 2.6-.3z" /></>,
};
type Tab = keyof typeof TABS;

function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations(), locale = useLocale() as Locale, router = useRouter(), format = useFormat();
  const tab = (useSelectedLayoutSegment() ?? "today") as Tab;
  const store = useStore(), profile = useProfile(), now = useNow();
  useEffect(() => { if (profile === null) router.replace("/birth"); }, [profile, router]);
  // Placements move slowly, so recalculate each hour rather than each minute.
  const hour = now && Math.floor(now / 3_600_000) * 3_600_000;
  const reading = useMemo(() => (profile && hour ? readBirth(profile, hour) : null), [profile, hour]);
  if (!store || !profile || !now || !reading) return <main className="waiting muted">{t("loading")}</main>;

  // The offline app has no astrologer, so it drops the Ask tab.
  const APK = process.env.NEXT_PUBLIC_APK === "1";
  const tabKeys = (Object.keys(TABS) as Tab[]).filter((key) => !(APK && key === "ask"));

  return (
    <div className={`shell${APK ? " apk" : ""}`} data-tab={tab}>
      <header className="bar">
        <div className="brand">AstroVeda</div>
        <div className="person"><h2>{profile.name || t("unnamed")}</h2><p>{format.born(profile)}</p></div>
        <nav className="langlist" aria-label={t("lang")}>
          <p>{t("lang")}</p>
          {LOCALES.map((id) => <Link key={id} href={`/${tab}`} locale={id} lang={id} aria-current={id === locale || undefined}>{LANGUAGES[id]}</Link>)}
        </nav>
        <div className="bar-end">
          <Link className="langlink" href="/" aria-label={`${t("lang")}: ${LANGUAGES[locale]}`}>{LANGUAGES[locale]}</Link>
          <Settings />
        </div>
      </header>
      <nav className="people" aria-label={t("people")}>
        {store.people.map((p) => (
          <button key={p.id} type="button" className="chip" aria-pressed={p.id === profile.id} onClick={() => setActive(p.id)}>
            {p.name || t("unnamed")}
          </button>
        ))}
        <Link className="chip add" href="/add">+ {t("addPerson")}</Link>
      </nav>
      <main className="panels">
        <section className="panel p-today" aria-label={t("today")} key={`today-${profile.id}`}><Today profile={profile} reading={reading} now={now} /></section>
        <section className="panel p-kundli" aria-label={t("kundli")} key={`kundli-${profile.id}`}><Kundli profile={profile} reading={reading} now={now} /></section>
        <section className="panel p-match" aria-label={t("match")}><Match store={store} now={now} /></section>
        {!APK && <section className="panel p-ask" aria-label={t("ask")} key={`ask-${profile.id}`}><Ask profile={profile} reading={reading} /></section>}
        <section className="panel p-tarot" aria-label={t("tarot")}><Tarot profile={profile} now={now} /></section>
        {children}
      </main>
      <nav className="tabs" aria-label={t("navTitle")}>
        {tabKeys.map((key) => (
          <Link key={key} href={`/${key}`} aria-current={key === tab ? "page" : undefined}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">{TABS[key]}</svg>
            {t(key)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
