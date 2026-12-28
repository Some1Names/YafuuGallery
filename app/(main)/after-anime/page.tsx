import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import AfterAnimeFinder, { type FinderTitle } from "@/component/anime/AfterAnimeFinder";
import GuideCredit from "@/component/anime/GuideCredit";
import { seasonName } from "@/component/anime/season-name";
import MangaBackground from "@/component/titles/MangaBackground";
import { changesStory, pickStop, resumeNumber } from "@/lib/anime/guide";
import { getAnimeGuide, guideIds } from "@/lib/anime/guides";
import { toMdLanguage } from "@/lib/mangadex/browse-params";
import { getMangaByIds, listManga } from "@/lib/mangadex/queries";
import type { MdMangaSummary } from "@/lib/mangadex/types";
import { DEFAULT_SORT } from "@/lib/search-filters";

// /after-anime — pick a title and the season you finished, open the
// chapter that follows it. ?title= and ?watched= open it on one answer, so
// it can be shared.

type Param = string | string[] | undefined;
type Props = { searchParams: Promise<Record<string, Param>> };

const first = (value: Param) => (Array.isArray(value) ? value[0] : value) ?? "";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AfterAnime");
  // one page to search engines, whatever is picked on it
  return { title: t("title"), description: t("subtitle"), alternates: { canonical: "/after-anime" } };
}

// Every title with a guide, most followed first, or the ones a search
// finds, best match first. There are at most 100, so a search never needs
// more than five pages.
async function loadTitles(q: string): Promise<MdMangaSummary[] | null> {
  const locale = toMdLanguage(await getLocale());
  const ids = guideIds();
  try {
    if (!q) {
      const found = await getMangaByIds(ids, locale);
      return ids.flatMap((id) => found.get(id) ?? []);
    }
    const found = new Map<string, MdMangaSummary>();
    for (let page = 1; page <= 5; page++) {
      const { items, hasMore } = await listManga({
        q,
        genre: null,
        status: null,
        sort: DEFAULT_SORT,
        lang: "all",
        page,
        locale,
        ids,
      });
      for (const manga of items) found.set(manga.id, manga);
      if (!hasMore) break;
    }
    return [...found.values()];
  } catch (err) {
    console.error("[after-anime] MangaDex titles unavailable:", err);
    return null;
  }
}

async function Titles({ q, title, watched }: { q: string; title: string; watched: Param }) {
  const [found, t] = await Promise.all([loadTitles(q), getTranslations("AfterAnime")]);
  if (!found) return <p className="py-8 text-sm text-fg-secondary">{t("unavailable")}</p>;

  const titles = found.flatMap((manga): FinderTitle[] => {
    const guide = getAnimeGuide(manga.id);
    if (!guide) return [];
    return [
      {
        id: manga.id,
        title: manga.title,
        coverUrl: manga.coverUrl,
        // the same cover, in the larger of the two sizes there are
        coverLargeUrl: manga.coverUrl?.replace(/size=256$/, "size=512") ?? null,
        seasons: guide.stops.map((stop) => ({
          name: seasonName(stop, t),
          chapter: String(resumeNumber(stop)),
          partway: stop.partway,
        })),
        notes: guide.notes,
        changed: changesStory(guide.notes),
      },
    ];
  });
  if (titles.length === 0) {
    return <p className="py-8 text-sm text-fg-secondary wrap-anywhere">{t("noResults", { query: q })}</p>;
  }

  const asked = titles.find((m) => m.id === title);
  return (
    <AfterAnimeFinder
      titles={titles}
      query={q}
      initial={asked ? { id: asked.id, season: pickStop(watched, asked.seasons.length) } : null}
    />
  );
}

function TitlesFallback() {
  return (
    <div aria-hidden="true">
      <div className="h-120 sm:h-90 lg:h-108 rounded-md bg-surface animate-pulse" />
      <div className="mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-26 rounded-md bg-surface animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export default async function AfterAnimePage({ searchParams }: Props) {
  const sp = await searchParams;
  const t = await getTranslations("AfterAnime");
  const q = first(sp.q).trim();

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

          <form action="/after-anime" method="GET" role="search" className="w-full max-w-xl lg:max-w-md flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="after-anime-search" className="sr-only">
                {t("searchLabel")}
              </label>
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted"
                aria-hidden="true"
              />
              <input
                // a new search (or going back) shows that search's text
                key={q}
                id="after-anime-search"
                type="search"
                name="q"
                defaultValue={q}
                maxLength={200}
                placeholder={t("searchPlaceholder")}
                autoComplete="off"
                className="w-full h-11 pl-10 pr-3 rounded-md bg-surface border border-border text-base sm:text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:border-fg-secondary transition-colors duration-200"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-5 rounded-md border border-fg/25 bg-bg text-sm font-medium text-fg hover:border-fg/60 transition-colors duration-200"
            >
              {t("search")}
            </button>
            {q && (
              <Link href="/after-anime" className="px-2 py-3 text-sm text-fg underline underline-offset-2 hover:no-underline">
                {t("clear")}
              </Link>
            )}
          </form>
        </div>

        <Suspense key={q} fallback={<TitlesFallback />}>
          <Titles q={q} title={first(sp.title)} watched={sp.watched} />
        </Suspense>

        <GuideCredit href="https://mangabaka.org/" className="mt-8" />
      </div>
    </div>
  );
}
