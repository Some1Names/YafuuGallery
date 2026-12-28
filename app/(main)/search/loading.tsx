import { useTranslations } from "next-intl";
import { Block, CoverGridSkeleton, HeadedPageSkeleton } from "@/component/PageSkeletons";

// Not shown for a new search or filter: that is the same page, whose
// results have placeholders of their own.
export default function SearchLoading() {
  const t = useTranslations("Search");
  return (
    <HeadedPageSkeleton
      title={t("title")}
      subtitle={<p className="max-sm:hidden text-sm banner-soft">{t("subtitle")}</p>}
      className="py-6 sm:py-12"
    >
      <Block className="mt-4 sm:mt-8 mb-4 sm:mb-10 h-11 max-w-xl" />
      <Block className="sm:hidden mb-5 h-10 w-28 rounded-full" />
      <Block className="max-sm:hidden mb-4 h-9 w-full rounded-full" />
      <Block className="max-sm:hidden mb-[4.4rem] h-9 w-80 rounded-full" />
      <Block className="mb-5 h-7 w-36" />
      <CoverGridSkeleton />
    </HeadedPageSkeleton>
  );
}
