#!/usr/bin/env node
/*
 * Rebuilds src/data/places.json.
 *
 * India: taken from the GeoNames cities-500 tier (every populated place with a
 * population of 500+), which covers far more towns than the cities-1000 set we
 * shipped before. GeoNames gives each place a numeric admin1 (state) code, not
 * a state name, so we learn the code->state-name map from the India rows we
 * already had (both are GeoNames-derived, so their names line up), then label
 * every cities-500 row with it. Any India city we had before that cities-500
 * lacks is kept too, so coverage only grows.
 *
 * Rest of the world: kept exactly as it was.
 *
 * Run from the repo root with the cities-500-structured package installed:
 *   npm install --no-save cities-500-structured
 *   node scripts/build-places.cjs
 *   npm uninstall cities-500-structured   # dev-only, not a runtime dep
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "src/data/places.json");
const TXT = path.join(ROOT, "node_modules/cities-500-structured/dist/cities500.txt");

const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

// --- existing data (for the world + the state-name map) -----------------------
const existing = JSON.parse(fs.readFileSync(OUT, "utf8")); // [name, region, cc, lat, lon]
const world = existing.filter((r) => r[2] !== "IN");
const oldIndia = existing.filter((r) => r[2] === "IN");

// --- parse GeoNames cities500 India rows --------------------------------------
// Columns: 0 geonameid 1 name 2 asciiname 3 altnames 4 lat 5 lon 6 fclass
// 7 fcode 8 cc ... 10 admin1 ... 14 population ... 17 timezone
const lines = fs.readFileSync(TXT, "utf8").split("\n");
const isLatin = (s) => /^[\x20-\x7E\u00C0-\u024F]+$/.test(s); // ASCII + Latin-1/extended
const inRows = [];
for (const line of lines) {
  if (!line) continue;
  const f = line.split("\t");
  if (f[8] !== "IN") continue;
  const name = f[2] || f[1]; // ascii name, matches our existing style
  // Latin alternate names people might type (e.g. "Dhule" for GeoNames "Dhulia",
  // "Chandrapur" for "Chanda", "Bangalore" for "Bengaluru"), folded & deduped.
  const alts = [...new Set((f[3] || "").split(",")
    .map((a) => a.trim()).filter((a) => a && isLatin(a))
    .map((a) => fold(a)))].filter((a) => a && a !== fold(name)).slice(0, 5);
  inRows.push({
    name, admin1: f[10],
    lat: Math.round(+f[4] * 1e4) / 1e4,
    lon: Math.round(+f[5] * 1e4) / 1e4,
    pop: +f[14] || 0,
    alts,
  });
}

// --- learn admin1 code -> state name from the old India rows ------------------
const oldByName = new Map();
for (const [name, region] of oldIndia) if (region) oldByName.set(fold(name), region);
const votes = {}; // admin1 -> { state: count }
for (const r of inRows) {
  const region = oldByName.get(fold(r.name));
  if (!region) continue;
  (votes[r.admin1] ||= {})[region] = ((votes[r.admin1] || {})[region] || 0) + 1;
}
const stateOf = {};
for (const code of Object.keys(votes)) {
  stateOf[code] = Object.entries(votes[code]).sort((a, b) => b[1] - a[1])[0][0];
}

// --- assemble India rows ------------------------------------------------------
const india = [];
for (const r of inRows) {
  const region = oldByName.get(fold(r.name)) || stateOf[r.admin1] || "";
  // Tuple: [name, region, cc, lat, lon, altNames(pipe-joined), popThousands]
  india.push([r.name, region, "IN", r.lat, r.lon, r.alts.join("|"), Math.round(r.pop / 1000)]);
}
// keep any old India city cities500 didn't carry (dedupe loosely by name+region)
const indiaNames = new Set(india.map((r) => fold(r[0]) + "|" + fold(r[1])));
let kept = 0;
for (const r of oldIndia) {
  if (indiaNames.has(fold(r[0]) + "|" + fold(r[1]))) continue;
  india.push(r);
  kept++;
}

// --- merge the dr5hn countries-states-cities set ------------------------------
// It aggregates sources beyond GeoNames, so it carries towns GeoNames omits
// (Arwal, Jehanabad, Madhepura, and many district seats). We keep our GeoNames
// coordinates where a town already exists (more precise) and only ADD new names.
const seenName = new Set(india.map((r) => fold(r[0])));
let added = 0;
try {
  const csc = require("countries-states-cities/dist/lib/cities.json");
  const stateJson = require("countries-states-cities/dist/lib/states.json");
  const stateName = new Map(stateJson.filter((s) => s.country_code === "IN").map((s) => [s.id, s.name]));
  for (const c of csc) {
    if (c.country_code !== "IN") continue;
    const name = (c.name || "").trim();
    const lat = +c.latitude, lon = +c.longitude;
    if (!/^[\p{L}][\p{L} .'-]{1,48}$/u.test(name)) continue;        // sane name
    if (!(lat >= 6 && lat <= 37 && lon >= 68 && lon <= 98)) continue; // inside India
    const key = fold(name);
    if (seenName.has(key)) continue;
    seenName.add(key);
    india.push([name, stateName.get(c.state_id) || "", "IN", Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4, "", 0]);
    added++;
  }
} catch { console.log("(countries-states-cities not installed — skipping dr5hn merge)"); }

// --- curated district headquarters missing from every open dataset ------------
// Hand-added with coordinates verified against official / Wikipedia sources,
// because GeoNames and dr5hn both omit them. Keep this list short and accurate.
const SUPPLEMENT = require("./places-supplement.json"); // [name, region, lat, lon]
let supp = 0;
for (const [name, region, lat, lon] of SUPPLEMENT) {
  if (seenName.has(fold(name))) continue;
  seenName.add(fold(name));
  india.push([name, region, "IN", lat, lon, "", 0]);
  supp++;
}

// --- write --------------------------------------------------------------------
const out = [...india, ...world];
fs.writeFileSync(OUT, JSON.stringify(out));
const labelled = india.filter((r) => r[1]).length;
console.log(`India: ${india.length} (cities500 ${inRows.length}, +${kept} kept, +${added} dr5hn, +${supp} curated), state-labelled ${labelled}/${india.length}`);
console.log(`admin1 codes mapped to a state: ${Object.keys(stateOf).length}`);
console.log(`World (unchanged): ${world.length}. Total: ${out.length}. Wrote ${OUT}`);

// Clean India display names (strip diacritics / "District", dedupe).
require("./normalize-india-names.cjs");
