import { useTranslations } from "next-intl";
import { HeadedPageSkeleton, Rows } from "@/component/PageSkeletons";

export default function HistoryLoading() {
  const t = useTranslations("HistoryPage");
  return (
    <HeadedPageSkeleton title={t("title")} subtitle={<p className="mb-8 text-sm banner-soft">{t("subtitle")}</p>}>
      <div className="max-w-3xl pt-9">
        <Rows count={6} className="h-24" />
      </div>
    </HeadedPageSkeleton>
  );
}
