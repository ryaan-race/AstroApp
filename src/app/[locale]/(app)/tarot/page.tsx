import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations(await params);
  return { title: t("tarot") };
}

/** The shared layout draws every panel, so the draw survives a change of tab. */
export default function Page() { return null; }
