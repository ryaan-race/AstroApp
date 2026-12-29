import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import "@fontsource-variable/anek-latin";
import "@fontsource-variable/anek-devanagari";
import "@fontsource-variable/anek-tamil";
import "@fontsource-variable/anek-gurmukhi";
import "../globals.css";
import { routing } from "@/i18n/routing";
import { Gate } from "@/components/Gate";

// Runs before paint so the saved theme and lock state apply with no flash.
const BOOT = `try{var a=JSON.parse(localStorage.getItem('vedaai.account')||'{}');var t=a.theme;if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;if(a.pin&&sessionStorage.getItem('vedaai.open')!=='1')document.documentElement.classList.add('locked');}catch(e){}`;

type Params = { params: Promise<{ locale: string }> };

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: "#0e3b34", viewportFit: "cover" };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale });
  return { title: { default: "AstroVeda", template: "%s | AstroVeda" }, description: t("askEmpty") };
}

export default async function LocaleLayout({ children, params }: Params & { children: ReactNode }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html lang={locale}>
      <head><script dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body><NextIntlClientProvider><Gate>{children}</Gate></NextIntlClientProvider></body>
    </html>
  );
}
