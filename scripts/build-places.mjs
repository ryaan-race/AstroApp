// Rebuilds src/data/places.json from GeoNames data (CC BY 4.0) in the all-the-cities package.
import { writeFileSync } from "node:fs";
import cities from "all-the-cities";

const STATES = {
  "01": "Andaman and Nicobar", "02": "Andhra Pradesh", "03": "Assam", "05": "Chandigarh", "06": "Dadra and Nagar Haveli",
  "07": "Delhi", "09": "Gujarat", 10: "Haryana", 11: "Himachal Pradesh", 12: "Jammu and Kashmir", 13: "Kerala",
  14: "Lakshadweep", 16: "Maharashtra", 17: "Manipur", 18: "Meghalaya", 19: "Karnataka", 20: "Nagaland", 21: "Odisha",
  22: "Puducherry", 23: "Punjab", 24: "Rajasthan", 25: "Tamil Nadu", 26: "Tripura", 28: "West Bengal", 29: "Sikkim",
  30: "Arunachal Pradesh", 31: "Mizoram", 32: "Daman and Diu", 33: "Goa", 34: "Bihar", 35: "Madhya Pradesh",
  36: "Uttar Pradesh", 37: "Chhattisgarh", 38: "Jharkhand", 39: "Uttarakhand", 40: "Telangana", 41: "Ladakh",
};
const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "");

const rows = cities
  .filter((c) => c.country === "IN" || c.population >= 100_000)
  .sort((a, b) => b.population - a.population)
  .map((c) => [
    plain(c.name), c.country === "IN" ? (STATES[c.adminCode] ?? "") : "", c.country,
    +c.loc.coordinates[1].toFixed(4), +c.loc.coordinates[0].toFixed(4),
  ]);
writeFileSync(new URL("../src/data/places.json", import.meta.url), `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`${rows.length} places`);
