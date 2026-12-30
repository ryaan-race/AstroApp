import tzlookup from "tz-lookup";
import rows from "@/data/places.json";
import type { Place } from "@/lib/birth";

// India rows carry two extra fields; world rows keep the original five.
type Row = [name: string, region: string, country: string, lat: number, lon: number, alts?: string, popK?: number];
/** Names people type that differ from the GeoNames spelling. */
const ALIASES: Record<string, string> = {
  howrah: "haora", kochi: "cochin", mysuru: "mysore", bangalore: "bengaluru", bombay: "mumbai", madras: "chennai", calcutta: "kolkata",
  gurugram: "gurgaon", prayagraj: "allahabad", trivandrum: "thiruvananthapuram", vizag: "visakhapatnam", baroda: "vadodara",
  dehradun: "dehra dun", belagavi: "belgaum", poona: "pune", banaras: "varanasi", benares: "varanasi", calicut: "kozhikode",
  mangaluru: "mangalore", trichy: "tiruchirappalli", pondicherry: "puducherry", tuticorin: "thoothukudi", nasik: "nashik",
};
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const foldKey = (s: string) => fold(s).replace(/[^a-z]/g, ""); // letters only, for state matching

// Indian state (and union-territory) names present in the data, so a person can
// type their state — "Bihar", "Tamil Nadu" — and pick from its cities, instead
// of only typing a city name.
const STATES = [...new Set((rows as Row[]).filter((r) => r[2] === "IN").map((r) => r[1]))]
  .filter(Boolean)
  .map((name) => ({ name, key: foldKey(name) }))
  .filter((s) => s.key.length >= 3);

// Each entry carries the city's own name plus any Latin alternate spellings
// (so "Dhule" finds GeoNames "Dhulia", "Bangalore" finds "Bengaluru"), and the
// population so the better-known place of two same-named towns comes first.
const index = (rows as Row[]).map((row) => {
  const keys = [fold(row[0]), ...(row[5] ? row[5].split("|") : [])];
  return { row, keys, india: row[2] === "IN", pop: row[6] ?? 0 };
});

/** Up to seven listed places matching the typed text: name or alias, India and larger places first. */
export function searchPlaces(raw: string): Place[] {
  const typed = fold(raw).slice(0, 60);
  if (typed.length < 2) return [];

  // "Type your state, then pick a city": if the text names an Indian state,
  // list that state's largest cities (the person can type a town to narrow).
  const qKey = foldKey(typed);
  if (qKey.length >= 3) {
    const state = STATES.find((s) => s.key === qKey || (qKey.length >= 4 && s.key.startsWith(qKey)));
    if (state) {
      return index
        .filter((e) => e.india && e.row[1] === state.name)
        .sort((a, b) => b.pop - a.pop || a.row[0].length - b.row[0].length)
        .slice(0, 12)
        .map(({ row }): Place => {
          const [name, region, country, lat, lon] = row;
          return { name, region, country, lat, lon, zone: tzlookup(lat, lon) };
        });
    }
  }

  const alias = ALIASES[typed];
  const queries = alias ? [alias, typed] : [typed];
  const match = (keys: string[]) => {
    let best = 0; // 2 = a name starts with the query, 1 = contains it
    for (const k of keys) {
      if (k.startsWith(typed) || (alias && k.startsWith(alias))) return 2;
      if (queries.some((q) => k.includes(q))) best = 1;
    }
    return best;
  };
  const hits = index
    .map((e) => ({ e, rank: match(e.keys) }))
    .filter((h) => h.rank > 0)
    .sort((a, b) =>
      b.rank - a.rank ||
      Number(b.e.india) - Number(a.e.india) ||
      b.e.pop - a.e.pop ||
      a.e.row[0].length - b.e.row[0].length);
  return hits.slice(0, 7).map(({ e }): Place => {
    const [, region, country, lat, lon] = e.row;
    return { name: display(e.keys, e.row[0]), region, country, lat, lon, zone: tzlookup(lat, lon) };
  });

  // Show the name the person typed (e.g. "Munger", "Chhapra") rather than the
  // archaic GeoNames spelling ("Monghyr", "Chapra"), when an alias matched.
  function display(keys: string[], primary: string): string {
    if (keys[0].startsWith(typed) || (alias && keys[0].startsWith(alias))) return primary;
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if ((k.startsWith(typed) || (alias && k.startsWith(alias))) && k.length >= 4 && /^[\p{L} ]+$/u.test(k)) {
        return k.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
      }
    }
    return primary;
  }
}
