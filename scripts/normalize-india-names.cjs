#!/usr/bin/env node
// Clean up India place display names in src/data/places.json:
//  - strip combining diacritics (Nālanda -> Nalanda, Rohtās -> Rohtas), keeping
//    the original spelling as a searchable alt-name;
//  - drop a trailing " District" from names;
//  - merge exact duplicates (same clean name + state + ~coords), keeping the
//    larger population and the union of alt-names.
// Idempotent. Run after build-places.cjs (or standalone on the committed file).
const fs = require("fs");
const path = require("path");

const file = path.resolve(__dirname, "..", "src", "data", "places.json");
const rows = JSON.parse(fs.readFileSync(file, "utf8"));

const strip = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").normalize("NFC");
const clean = (name) => strip(name).replace(/\s+District$/i, "").replace(/\s{2,}/g, " ").trim();

let renamed = 0;
const byKey = new Map();
const out = [];

for (const r of rows) {
  if (r[2] !== "IN") { out.push(r); continue; }
  const orig = r[0];
  const nice = clean(orig);
  const alts = (r[5] || "").split("|").filter(Boolean);
  if (nice !== orig) {
    renamed++;
    const lo = orig.toLowerCase();
    if (!alts.includes(lo)) alts.push(lo); // keep old spelling searchable
    r[0] = nice;
  }
  r[5] = alts.join("|");

  const key = nice.toLowerCase() + "|" + r[1] + "|" + r[3].toFixed(1) + "|" + r[4].toFixed(1);
  const prev = byKey.get(key);
  if (prev) {
    // merge: union alt-names, keep larger population
    const a = new Set([...(prev[5] || "").split("|").filter(Boolean), ...alts]);
    prev[5] = [...a].join("|");
    if ((r[6] || 0) > (prev[6] || 0)) prev[6] = r[6];
    continue;
  }
  byKey.set(key, r);
  out.push(r);
}

fs.writeFileSync(file, JSON.stringify(out));
const india = out.filter((r) => r[2] === "IN").length;
console.log(`India rows: ${rows.filter((r) => r[2] === "IN").length} -> ${india} (renamed ${renamed}, removed ${rows.length - out.length} duplicates)`);
