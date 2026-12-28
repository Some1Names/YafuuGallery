import { useTranslations } from "next-intl";
import MangaBackground from "@/component/titles/MangaBackground";
import { Block } from "@/component/PageSkeletons";
import { FinderSkeleton } from "@/component/anime/AfterAnimeFinderSkeleton";

export default function AfterAnimeLoading() {
  const t = useTranslations("AfterAnime");
  return (
    <div className="relative min-h-screen bg-bg px-6 sm:px-8 py-6 sm:py-12">
      <div className="hidden sm:block">
        <MangaBackground imageUrl="/mangabg.webp" />
      </div>
      <div className="relative z-10 max-w-350 mx-auto">
        <div className="mb-6 sm:mb-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-x-10 gap-y-5">
          <div>
            <h1 className="text-3xl sm:text-4xl text-fg font-(family-name:--font-display) mb-2">{t("title")}</h1>
            <p className="text-sm sm:text-base banner-soft">{t("subtitle")}</p>
          </div>
          <Block className="h-11 w-full max-w-xl lg:max-w-md" />
        </div>
        <FinderSkeleton />
      </div>
    </div>
  );
}
