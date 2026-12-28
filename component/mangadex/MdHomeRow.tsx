import { getTranslations } from "next-intl/server";
import HomeRow from "@/component/titles/HomeRow";
import HomeRowItem from "@/component/titles/HomeRowItem";
import MdMangaCard from "@/component/mangadex/MdMangaCard";
import { loadMdRow } from "@/lib/mangadex/load-titles";
import type { MdLanguage } from "@/lib/mangadex/types";
import type { SortValue } from "@/lib/search-filters";

// A home page row of MangaDex titles. When MangaDex can't be reached the
// row is left out; `noteOnFailure` makes one of the rows say so instead.
export default async function MdHomeRow({
  title,
  link,
  sort,
  locale,
  noteOnFailure = false,
}: {
  title: string;
  link: { href: string; label: string };
  sort: SortValue;
  locale: MdLanguage;
  noteOnFailure?: boolean;
}) {
  const [result, t] = await Promise.all([loadMdRow(sort, locale), getTranslations("Browse")]);
  if (!result.ok) {
    return noteOnFailure ? (
      <p className="px-6 pt-8 text-center text-sm text-fg-muted">{t("unavailable")}</p>
    ) : null;
  }
  if (result.items.length === 0) return null;
  return (
    <HomeRow title={title} link={link}>
      {result.items.map((manga) => (
        <HomeRowItem key={manga.id}>
          <MdMangaCard manga={manga} compact />
        </HomeRowItem>
      ))}
    </HomeRow>
  );
}
