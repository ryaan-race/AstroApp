#!/usr/bin/env bash
# Build the static, server-free web bundle (./out) for the offline Android app.
set -euo pipefail
cd "$(dirname "$0")/.."
# The static export can't include the middleware or the API routes, so set them aside.
[ -f src/proxy.ts ] && mv src/proxy.ts /tmp/apk-proxy.ts
[ -d src/app/api ] && mv src/app/api /tmp/apk-api
cleanup() { [ -f /tmp/apk-proxy.ts ] && mv /tmp/apk-proxy.ts src/proxy.ts || true; [ -d /tmp/apk-api ] && mv /tmp/apk-api src/app/api || true; }
trap cleanup EXIT
rm -rf out
APK=1 NEXT_PUBLIC_APK=1 npx next build
# No middleware in a static export, so redirect the root to the default locale.
# Capacitor serves "/" as index.html but does NOT serve a folder like /en/ as its
# index.html, so point the root at a real file.
cat > out/index.html <<'HTML'
<!doctype html><html lang="en"><head><meta charset="utf-8"><title>AstroVeda</title>
<meta http-equiv="refresh" content="0; url=./en/index.html"><script>location.replace("./en/index.html")</script>
</head><body></body></html>
HTML
echo "Static export ready in ./out"
