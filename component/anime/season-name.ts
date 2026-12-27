import type { useTranslations } from "next-intl";
import { readSeason, type AnimeStop } from "@/lib/anime/guide";

// A season's name for readers: "Season 2, part 1", "Reze Movie", or, for
// an anime that is one unnamed season, "The anime so far".
export function seasonName(stop: AnimeStop, t: ReturnType<typeof useTranslations<"AfterAnime">>): string {
  if (stop.label === null) return t("wholeAnime");
  const read = readSeason(stop.label);
  if (!read) return stop.label;
  const name = read.part
    ? t("seasonPart", { season: read.season, part: read.part })
    : t("season", { season: read.season });
  return read.rest ? `${name} ${read.rest}` : name;
}
