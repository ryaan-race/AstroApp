"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { factsOf, type Reading } from "@/lib/astro/reading";
import type { Answer } from "@/lib/astrologer";
import type { Active } from "@/lib/profile";
import { useFormat } from "./useFormat";

interface Exchange { question: string; answer?: Answer; error?: "off" | "limit" | "failed" }

export function Ask({ profile, reading }: { profile: Active; reading: Reading }) {
  const t = useTranslations(), locale = useLocale(), format = useFormat();
  const facts = useMemo(() => factsOf(reading), [reading]);
  const [chat, setChat] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (chat.length) end.current?.scrollIntoView({ block: "nearest" }); }, [chat]);

  async function ask(question: string) {
    if (busy || !question.trim()) return;
    // A retry replaces the failed attempt.
    const earlier = chat.filter((x) => x.answer);
    const finish = (result: Partial<Exchange>) => setChat([...earlier, { question, ...result }]);
    setBusy(true); setDraft(""); finish({});
    try {
      const { date, time, place } = profile;
      const history = earlier.slice(-6).map((x) => ({ question: x.question, answer: x.answer!.answer }));
      const response = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ birth: { date, time, place }, locale, question: question.trim(), history }),
      });
      if (response.ok) finish({ answer: await response.json() });
      else finish({ error: response.status === 503 ? "off" : response.status === 429 ? "limit" : "failed" });
    } catch { finish({ error: "failed" }); }
    setBusy(false);
  }

  // The offline app ships without the astrologer, which needs the online service.
  if (process.env.NEXT_PUBLIC_APK === "1") {
    return (
      <div className="chat">
        <header className="persona">
          <span className="avatar" aria-hidden="true">R</span>
          <div><h2>{t("astrologer")}</h2><p>{t("revaSub")}</p></div>
        </header>
        <div className="card"><p>{t("apkChat")}</p></div>
      </div>
    );
  }

  const last = chat.at(-1);
  const suggestions = busy || last?.error ? [] : last?.answer ? last.answer.followups : [t("f1"), t("f2"), t("f3")];
  return (
    <>
      <div className="chat">
        <header className="persona">
          <span className="avatar" aria-hidden="true">R</span>
          <div><h2>{t("astrologer")}</h2><p>{t("revaSub")}</p></div>
        </header>
        {!chat.length && <p>{t("askEmpty")}</p>}
        <div role="log" aria-busy={busy} style={{ display: "contents" }}>
          {chat.map((x, i) => (
            <div key={i} style={{ display: "contents" }}>
              <div className="mine"><span className="sr">{t("you")}: </span>{x.question}</div>
              {x.answer && <p className="theirs"><span className="sr">{t("astrologer")}: </span>{x.answer.answer}</p>}
              {x.answer?.kind === "support" && (
                <div className="card" role="alert">
                  <h3>{t("helpTitle")}</h3><p>{t("helpText")}</p>
                  <a className="btn primary" href="tel:14416">Tele MANAS 14416</a><a className="btn" href="tel:112">{t("help112")}</a>
                </div>
              )}
              {!!x.answer?.evidence.length && (
                <div className="card"><h4>{t("based")}</h4><ul>{x.answer.evidence.map((id) => { const fact = facts.get(id); return fact && <li key={id}>{format.fact(fact)}</li>; })}</ul></div>
              )}
              {x.error && <p className="note" role="alert">{t({ off: "askOff", limit: "askLimit", failed: "askError" }[x.error])}</p>}
              {x.error === "failed" && <button className="btn" style={{ alignSelf: "flex-start" }} onClick={() => ask(x.question)}>{t("retry")}</button>}
            </div>
          ))}
          {busy && <p className="muted" role="status">{t("thinking")}…</p>}
        </div>
        {!!suggestions.length && <div className="row">{suggestions.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}</div>}
        <div ref={end} />
      </div>
      <form className="composer" onSubmit={(event: FormEvent) => { event.preventDefault(); ask(draft); }}>
        <div className="row">
          <input className="input" aria-label={t("ph")} placeholder={t("ph")} value={draft} maxLength={600} enterKeyHint="send" onChange={(e) => setDraft(e.target.value)} />
          <button className="send" aria-label={t("send")} disabled={busy || !draft.trim()}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M6 11l6-6 6 6" /></svg>
          </button>
        </div>
        <p className="fine">{t("disclaimer")}</p>
      </form>
    </>
  );
}
