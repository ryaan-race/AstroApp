#!/usr/bin/env bash
# Full, repeatable offline-APK build for AstroVeda.
# Produces android/app/build/outputs/apk/debug/app-debug.apk
#
# Needs: Android SDK (ANDROID_HOME), Java 21 (JAVA_HOME), Capacitor deps installed.
# Env overrides: VERSION_NAME, VERSION_CODE, ANDROID_HOME, JAVA_HOME.
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION_NAME="${VERSION_NAME:-1.2}"
VERSION_CODE="${VERSION_CODE:-3}"
export ANDROID_HOME="${ANDROID_HOME:-/root/android-sdk}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"

echo "== 1. Static web bundle =="
./scripts/build-apk-web.sh

echo "== 2. Regenerate native Android project =="
rm -rf android
npx cap add android

echo "== 3. Patch Maven mirror (repo1 before Central) =="
sed -i "s#mavenCentral()#maven { url 'https://repo1.maven.org/maven2' }\n        mavenCentral()#g" android/build.gradle

echo "sdk.dir=${ANDROID_HOME}" > android/local.properties

echo "== 4. Version (${VERSION_NAME} / ${VERSION_CODE}) =="
sed -i "s/versionCode [0-9][0-9]*/versionCode ${VERSION_CODE}/" android/app/build.gradle
sed -i "s/versionName \"[^\"]*\"/versionName \"${VERSION_NAME}\"/" android/app/build.gradle

echo "== 5. Launcher icons =="
node scripts/apply-android-icons.cjs

echo "== 6. Sync web assets into native project =="
npx cap sync android

echo "== 7. Assemble debug APK =="
cd android && ./gradlew assembleDebug
echo "APK: android/app/build/outputs/apk/debug/app-debug.apk"
