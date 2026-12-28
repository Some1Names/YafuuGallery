import { getTranslations } from "next-intl/server";
import ContinueReadingCard from "@/component/titles/ContinueReadingCard";
import HomeRow from "@/component/titles/HomeRow";
import HomeRowItem from "@/component/titles/HomeRowItem";
import { getContinueReading } from "@/lib/continue-reading";

// The home page's Continue reading row. On its own so it can stream in:
// MangaDex chapters have to be looked up first. Nothing to resume, no row.
export default async function ContinueReadingRow({ userId, limit }: { userId: string; limit: number }) {
  const [items, t] = await Promise.all([getContinueReading(userId, limit), getTranslations("Home")]);
  if (items.length === 0) return null;
  return (
    <HomeRow title={t("continueTitle")} link={{ href: "/history", label: t("historyLink") }}>
      {items.map((p) => (
        <HomeRowItem key={p.id}>
          <ContinueReadingCard
            href={p.href}
            badge={p.badge}
            chapterName={p.chapterName}
            coverImageUrl={p.coverImageUrl}
            mangaTitle={p.mangaTitle}
            isNext={p.isNext}
          />
        </HomeRowItem>
      ))}
    </HomeRow>
  );
}
