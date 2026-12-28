import { useTranslations } from "next-intl";
import { Block, CoverGridSkeleton, HeadedPageSkeleton } from "@/component/PageSkeletons";

export default function FavoritesLoading() {
  const t = useTranslations("Favorites");
  return (
    <HeadedPageSkeleton title={t("title")} subtitle={<p className="mb-8 text-sm banner-soft">{t("subtitle")}</p>}>
      <div className="mb-10 pb-3 border-b border-fg/10">
        <Block className="h-6 sm:h-7 w-64" />
      </div>
      <CoverGridSkeleton />
    </HeadedPageSkeleton>
  );
}
