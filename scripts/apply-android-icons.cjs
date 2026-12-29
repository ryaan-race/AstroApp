#!/usr/bin/env node
// Render AstroVeda launcher icons from resources/*.svg into the Android project.
// Run after `npx cap sync android`. Overwrites the default Capacitor icons and
// writes the adaptive-icon XML + background colour.
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const res = path.join(root, "resources");
const androidRes = path.join(root, "android", "app", "src", "main", "res");

const icon = fs.readFileSync(path.join(res, "icon.svg"));
const fg = fs.readFileSync(path.join(res, "icon-foreground.svg"));
const bg = fs.readFileSync(path.join(res, "icon-background.svg"));

// Legacy launcher px per density (48dp), and adaptive size (108dp).
const dens = [
  ["mdpi", 48, 108],
  ["hdpi", 72, 162],
  ["xhdpi", 96, 216],
  ["xxhdpi", 144, 324],
  ["xxxhdpi", 192, 432],
];

async function png(svg, size) {
  return sharp(svg, { density: 384 }).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
}
// Round legacy icon: circular mask over the full-bleed icon.
async function roundPng(svg, size) {
  const base = await png(svg, size);
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`);
  return sharp(base).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}

(async () => {
  for (const [d, legacy, adaptive] of dens) {
    const dir = path.join(androidRes, `mipmap-${d}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "ic_launcher.png"), await png(icon, legacy));
    fs.writeFileSync(path.join(dir, "ic_launcher_round.png"), await roundPng(icon, legacy));
    fs.writeFileSync(path.join(dir, "ic_launcher_foreground.png"), await png(fg, adaptive));
    fs.writeFileSync(path.join(dir, "ic_launcher_background.png"), await png(bg, adaptive));
  }

  // Adaptive-icon XML referencing the foreground + background PNGs.
  const anydpi = path.join(androidRes, "mipmap-anydpi-v26");
  fs.mkdirSync(anydpi, { recursive: true });
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  fs.writeFileSync(path.join(anydpi, "ic_launcher.xml"), xml);
  fs.writeFileSync(path.join(anydpi, "ic_launcher_round.xml"), xml);

  // Splash/notification safety: Capacitor may reference ic_launcher only.
  console.log("AstroVeda launcher icons written to android/app/src/main/res");
})().catch((e) => { console.error(e); process.exit(1); });
