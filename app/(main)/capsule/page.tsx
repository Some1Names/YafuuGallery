import type { Metadata } from "next";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import CapsuleMachine from "@/component/capsule/CapsuleMachine";
import MangaBackground from "@/component/titles/MangaBackground";
import { loadCapsuleTitles } from "@/lib/capsule/load-titles";
import { toMdLanguage } from "@/lib/mangadex/browse-params";

// /capsule — the capsule machine: turn the crank, get a random manga.

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Capsule");
  return { title: t("title"), description: t("subtitle") };
}

async function Machine() {
  const language = toMdLanguage(await getLocale());
  return <CapsuleMachine titles={await loadCapsuleTitles(language)} startLanguage={language} />;
}

export default async function CapsulePage() {
  const t = await getTranslations("Capsule");
  return (
    <div className="relative min-h-screen bg-bg px-6 sm:px-8 py-6 sm:py-12">
      <div className="hidden sm:block">
        <MangaBackground imageUrl="/mangabg.webp" />
      </div>
      <div className="relative z-10 max-w-md mx-auto">
        <div className="text-center mb-5 sm:mb-8">
          <h1 className="text-3xl text-fg font-(family-name:--font-display) mb-2">{t("title")}</h1>
          <p className="text-sm banner-soft">{t("subtitle")}</p>
        </div>
        <Suspense fallback={<div aria-hidden="true" className="shimmer h-118 rounded-lg" />}>
          <Machine />
        </Suspense>
      </div>
    </div>
  );
}
