"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useState, type KeyboardEvent } from "react";
import type { Place } from "@/lib/birth";

export function placeLabel(place: Place, locale: string) {
  const country = place.country === "IN" ? "" : new Intl.DisplayNames(locale, { type: "region" }).of(place.country);
  return [...new Set([place.name, place.region, country])].filter(Boolean).join(", ");
}

/** A city search that only accepts a listed city, because the chart needs its coordinates and time zone. */
export function PlaceField({ label, value, onChange, error }: { label: string; value: Place | null; onChange: (place: Place | null) => void; error?: string }) {
  const t = useTranslations(), locale = useLocale(), id = useId();
  const [text, setText] = useState(value ? placeLabel(value, locale) : "");
  const [results, setResults] = useState<Place[] | null>(null);
  const [active, setActive] = useState(0);
  const query = value ? "" : text.trim();

  useEffect(() => {
    setResults(null);
    if (query.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        // The offline app has no server, so it searches the bundled city list in the browser.
        if (process.env.NEXT_PUBLIC_APK === "1") {
          const { searchPlaces } = await import("@/lib/places-search");
          setActive(0);
          setResults(searchPlaces(query));
          return;
        }
        const response = await fetch(`/api/places?q=${encodeURIComponent(query)}`, { signal: abort.signal });
        setActive(0);
        setResults(response.ok ? await response.json() : []);
      } catch { if (!abort.signal.aborted) setResults([]); }
    }, 200);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [query]);

  const pick = (place: Place) => { setText(placeLabel(place, locale)); setResults(null); onChange(place); };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!results?.length) return;
    if (event.key === "ArrowDown") setActive((active + 1) % results.length);
    else if (event.key === "ArrowUp") setActive((active + results.length - 1) % results.length);
    else if (event.key === "Enter") pick(results[active]);
    else return;
    event.preventDefault();
  };

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id} className="input" role="combobox" autoComplete="off" value={text} placeholder={t("placeHint")}
        aria-expanded={!!results?.length} aria-controls={`${id}-list`} aria-autocomplete="list" aria-invalid={!!error} aria-describedby={`${id}-note`}
        aria-activedescendant={results?.length ? `${id}-${active}` : undefined}
        onChange={(event) => { setText(event.target.value); if (value) onChange(null); }} onKeyDown={onKeyDown}
      />
      <ul id={`${id}-list`} className="options" role="listbox" aria-label={label} hidden={!results?.length}>
        {results?.map((place, i) => (
          <li key={`${place.lat},${place.lon}`} id={`${id}-${i}`} role="option" aria-selected={i === active}
            onPointerEnter={() => setActive(i)} onMouseDown={(event) => event.preventDefault()} onClick={() => pick(place)}>
            {placeLabel(place, locale)}
          </li>
        ))}
      </ul>
      <p id={`${id}-note`} className={error ? "error" : "small muted"} aria-live="polite">
        {error ?? (query.length < 2 ? "" : results === null ? t("searching") : results.length ? "" : t("noPlace"))}
      </p>
    </div>
  );
}
