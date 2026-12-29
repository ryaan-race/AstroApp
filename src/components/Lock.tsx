"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { unlock } from "@/lib/account";

/** Full-screen PIN prompt shown when the app lock is on. */
export function Lock() {
  const t = useTranslations();
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlock(pin)) return; // the gate re-renders the app
    setWrong(true);
    setPin("");
  };

  return (
    <main className="welcome lock">
      <form onSubmit={submit}>
        <div className="brand">AstroVeda</div>
        <div>
          <h1>{t("lockTitle")}</h1>
          <p className="welcome-sub">{t("lockSub")}</p>
        </div>
        <div className="field">
          <label htmlFor="pin">{t("pinLabel")}</label>
          <input
            id="pin" className="input" type="password" inputMode="numeric" autoComplete="off"
            pattern="[0-9]*" maxLength={8} value={pin} autoFocus
            aria-invalid={wrong} aria-describedby="pin-error"
            onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setWrong(false); }}
          />
          <p id="pin-error" className="error" role="alert">{wrong ? t("pinWrong") : ""}</p>
        </div>
        <button type="submit" className="btn primary" disabled={pin.length < 4}>{t("unlock")}</button>
      </form>
    </main>
  );
}
