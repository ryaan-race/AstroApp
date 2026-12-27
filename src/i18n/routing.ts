import { createNavigation } from "next-intl/navigation";
import { defineRouting } from "next-intl/routing";

export const LANGUAGES = { en: "English", hi: "हिन्दी", mr: "मराठी", ta: "தமிழ்", pa: "ਪੰਜਾਬੀ" } as const;
export type Locale = keyof typeof LANGUAGES;
export const LOCALES = Object.keys(LANGUAGES) as Locale[];

export const routing = defineRouting({ locales: LOCALES, defaultLocale: "en", localePrefix: "always" });
export const { Link, useRouter, usePathname } = createNavigation(routing);
