import tzlookup from "tz-lookup";
import rows from "@/data/places.json";
import type { Place } from "@/lib/birth";

type Row = [name: string, region: string, country: string, lat: number, lon: number];
/** Names people type that differ from the GeoNames spelling. */
const ALIASES: Record<string, string> = {
  howrah: "haora", kochi: "cochin", mysuru: "mysore", bangalore: "bengaluru", bombay: "mumbai", madras: "chennai", calcutta: "kolkata",
  gurugram: "gurgaon", prayagraj: "allahabad", trivandrum: "thiruvananthapuram", vizag: "visakhapatnam", baroda: "vadodara",
  dehradun: "dehra dun", belagavi: "belgaum", poona: "pune", banaras: "varanasi", benares: "varanasi", calicut: "kozhikode",
  mangaluru: "mangalore", trichy: "tiruchirappalli", pondicherry: "puducherry", tuticorin: "thoothukudi", nasik: "nashik",
};
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const index = (rows as Row[]).map((row) => ({ row, key: fold(row[0]) }));

/** Up to seven listed cities whose name starts with the typed text, India first. Shared by the API route and the offline app. */
export function searchPlaces(raw: string): Place[] {
  const typed = fold(raw).slice(0, 60);
  if (typed.length < 2) return [];
  const alias = typed.length >= 4 ? Object.keys(ALIASES).find((k) => k.startsWith(typed)) : undefined;
  const keys = alias ? [ALIASES[alias], typed] : [typed];
  const hits = keys.flatMap((q) => index.filter((c) => c.key.startsWith(q)))
    .sort((a, b) => Number(b.row[2] === "IN") - Number(a.row[2] === "IN"));
  return [...new Set(hits)].slice(0, 7).map(({ row: [name, region, country, lat, lon] }): Place =>
    ({ name, region, country, lat, lon, zone: tzlookup(lat, lon) }));
}
