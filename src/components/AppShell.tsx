"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LANGUAGES, LOCALES, Link, useRouter, type Locale } from "@/i18n/routing";
import { readBirth } from "@/lib/astro/reading";
import { useProfile } from "@/lib/profile";
import { Ask } from "./Ask";
import { Kundli } from "./Kundli";
import { Today } from "./Today";
import { useFormat } from "./useFormat";

const TABS = {
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></>,
  kundli: <path d="M3 3h18v18H3zM12 3l9 9-9 9-9-9z" />,
  ask: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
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
  const profile = useProfile(), now = useNow();
  useEffect(() => { if (profile === null) router.replace("/birth"); }, [profile, router]);
  // Placements move slowly, so recalculate each hour rather than each minute.
  const hour = now && Math.floor(now / 3_600_000) * 3_600_000;
  const reading = useMemo(() => (profile && hour ? readBirth(profile, hour) : null), [profile, hour]);
  if (!profile || !now || !reading) return <main className="waiting muted">{t("loading")}</main>;

  return (
    <div className="shell" data-tab={tab}>
      <header className="bar">
        <div className="brand">AstroApp</div>
        <div className="person"><h2>{profile.name}</h2><p>{format.born(profile)}</p></div>
        <nav className="langlist" aria-label={t("lang")}>
          <p>{t("lang")}</p>
          {LOCALES.map((id) => <Link key={id} href={`/${tab}`} locale={id} lang={id} aria-current={id === locale || undefined}>{LANGUAGES[id]}</Link>)}
        </nav>
        <Link className="langlink" href="/" aria-label={`${t("lang")}: ${LANGUAGES[locale]}`}>{LANGUAGES[locale]}</Link>
      </header>
      <main className="panels">
        <section className="panel p-today" aria-label={t("today")}><Today profile={profile} reading={reading} now={now} /></section>
        <section className="panel p-kundli" aria-label={t("kundli")}><Kundli profile={profile} reading={reading} now={now} /></section>
        <section className="panel p-ask" aria-label={t("ask")}><Ask profile={profile} reading={reading} /></section>
        {children}
      </main>
      <nav className="tabs" aria-label={t("navTitle")}>
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <Link key={key} href={`/${key}`} aria-current={key === tab ? "page" : undefined}>
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">{TABS[key]}</svg>
            {t(key)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
