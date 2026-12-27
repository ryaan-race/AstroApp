import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BirthPage } from "@/components/BirthForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations(await params);
  return { title: t("addH") };
}
export default function Page() { return <BirthPage adding />; }
