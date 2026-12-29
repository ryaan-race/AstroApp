"use client";

import { useLocale, useTranslations } from "next-intl";
import { LANGUAGES, LOCALES, Link } from "@/i18n/routing";
import { useProfile } from "@/lib/profile";

export function Welcome() {
  const t = useTranslations(), locale = useLocale(), profile = useProfile();
  return (
    <main className="welcome">
      <div>
        <div className="brand">AstroVeda</div>
        <h1>{t("choose")}</h1>
        <nav className="langs" aria-label={t("lang")}>
          {LOCALES.map((id) => (
            <Link key={id} href="/" locale={id} lang={id} replace aria-current={id === locale || undefined}>{LANGUAGES[id]}</Link>
          ))}
        </nav>
        <Link className="btn primary" href={profile ? "/today" : "/birth"}>{t("cont")}</Link>
      </div>
    </main>
  );
}
