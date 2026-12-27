# Building the Android app

The app is a Next.js web app. There are two ways to ship it on Android.

## A. Hosted app, wrapped (full app, including Ask Reva) — the chosen path

1. Deploy the normal build to any Node host and set `ANTHROPIC_API_KEY`:
   `npm ci && npm run build && npm start` (the host provides `PORT`).
   Everything works, including Ask Reva (the chat calls `/api/ask`, which needs the key).
2. Wrap the live URL as an Android app with a Trusted Web Activity
   (Bubblewrap: `npx @bubblewrap/cli init --manifest https://YOUR_URL/manifest.webmanifest`),
   or point Capacitor at the URL with `server.url` in `capacitor.config.json`.

## B. Offline test APK (no server) — delivered now

A static, server-free build. The kundli, daily guidance, horoscope tabs,
moon, lucky number/colour, tarot and matching all run on the phone. City
search uses the bundled city list. **Ask Reva is not in this build** — it
needs the online service (A); the app shows a clear note on that screen.

```bash
# 1. Static, server-free web bundle (sets middleware + /api aside, exports to ./out)
./scripts/build-apk-web.sh

# 2. Native Android project (first time only)
npx cap add android          # regenerates android/ from capacitor.config.json

# 3. Build the APK
export ANDROID_HOME=/path/to/android-sdk
cd android && ./gradlew assembleDebug
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

`npx cap sync android` copies a fresh `./out` into the native project after step 1.

The debug APK is signed with the Android debug key — installable by sideload
("Install unknown apps"), not for the Play Store. For a release APK, sign with
your own keystore (`assembleRelease` + `apksigner`).

Note: on a network that only mirrors Maven Central at `repo1.maven.org`, add
`maven { url 'https://repo1.maven.org/maven2' }` before `mavenCentral()` in
`android/build.gradle`.
