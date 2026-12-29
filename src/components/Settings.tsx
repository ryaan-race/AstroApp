"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/routing";
import { logout, setPin, setTheme, useAccount, type Theme } from "@/lib/account";

const THEMES: Theme[] = ["auto", "light", "dark"];

/** A gear button that opens a sheet: appearance, app lock (PIN) and log out. */
export function Settings() {
  const t = useTranslations();
  const router = useRouter();
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const [pinMode, setPinMode] = useState(false);
  const [draft, setDraft] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) { setPinMode(false); setDraft(""); }
  }, [open]);

  const savePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.length < 4) return;
    setPin(draft);
    setPinMode(false);
    setDraft("");
  };

  const doLogout = () => {
    setOpen(false);
    logout();
    // With a PIN, the lock screen takes over in place and returns here on unlock.
    // Without one, there is nothing to unlock, so fall back to the welcome screen.
    if (!account.pin) router.push("/");
  };

  return (
    <>
      <button type="button" className="iconbtn" aria-label={t("settings")} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {open && (
        <div className="sheet-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={t("settings")} ref={dialogRef}>
            <div className="sheet-head">
              <h2>{t("settings")}</h2>
              <button type="button" className="iconbtn" aria-label={t("close")} onClick={() => setOpen(false)}>
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>

            <section className="sheet-row">
              <h3>{t("theme")}</h3>
              <div className="seg" role="group" aria-label={t("theme")}>
                {THEMES.map((th) => (
                  <button key={th} type="button" aria-pressed={account.theme === th} onClick={() => setTheme(th)}>
                    {t(`theme_${th}`)}
                  </button>
                ))}
              </div>
            </section>

            <section className="sheet-row">
              <h3>{t("appLock")}</h3>
              {pinMode ? (
                <form className="pinset" onSubmit={savePin}>
                  <input
                    className="input" type="password" inputMode="numeric" pattern="[0-9]*" maxLength={8}
                    placeholder={t("pinNew")} autoFocus value={draft}
                    onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
                  />
                  <button type="submit" className="btn primary" disabled={draft.length < 4}>{t("save")}</button>
                </form>
              ) : account.pin ? (
                <div className="sheet-actions">
                  <p className="muted small">{t("lockOnNote")}</p>
                  <button type="button" className="btn" onClick={() => setPin(null)}>{t("removePin")}</button>
                </div>
              ) : (
                <div className="sheet-actions">
                  <p className="muted small">{t("lockOffNote")}</p>
                  <button type="button" className="btn" onClick={() => setPinMode(true)}>{t("setPin")}</button>
                </div>
              )}
            </section>

            <section className="sheet-row">
              <button type="button" className="btn logout" onClick={doLogout}>{t("logout")}</button>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
