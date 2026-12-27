import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// APK=1 builds a static, server-free bundle for the offline Android app.
const apk = process.env.APK === "1";

const config: NextConfig = apk
  ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
  : {
      headers: async () => [{
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
        ],
      }],
    };

export default createNextIntlPlugin("./src/i18n/request.ts")(config);
