import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import AfterAnimeCard from "@/component/anime/AfterAnimeCard";
import GuideCredit from "@/component/anime/GuideCredit";
import { seasonName } from "@/component/anime/season-name";
import ShowMoreLink from "@/component/ShowMoreLink";
import MangaBackground from "@/component/titles/MangaBackground";
import { resumeNumber } from "@/lib/anime/guide";
import { getAnimeGuide, guideIds } from "@/lib/anime/guides";
import { toMdLanguage } from "@/lib/mangadex/browse-params";
import { listManga } from "@/lib/mangadex/queries";
import type { MdMangaSummary } from "@/lib/mangadex/types";
import { parsePageCount } from "@/lib/pagination";
import { DEFAULT_SORT } from "@/lib/search-filters";

// /after-anime — titles with an anime: pick the season you finished, open
// the chapter that follows it.

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AfterAnime");
  return { title: t("title"), description: t("subtitle") };
}

const GRID = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4";

// Page 1 up to pageCount of the titles with a guide. guideIds() holds at
// most 100, so this is never more than five requests.
async function loadTitles(q: string, pageCount: number): Promise<{ items: MdMangaSummary[]; hasMore: boolean } | null> {
  const locale = toMdLanguage(await getLocale());
  const ids = guideIds();
  try {
    const pages = await Promise.all(
      Array.from({ length: Math.min(pageCount, 5) }, (_, i) =>
        listManga({
          q,
          genre: null,
          status: null,
          // a search is ordered by match, the full list by popularity
          sort: q ? DEFAULT_SORT : "views",
          lang: "all",
          page: i + 1,
          locale,
          ids,
        }),
      ),
    );
    const byId = new Map(pages.flatMap((p) => p.items).map((m) => [m.id, m]));
    return { items: [...byId.values()], hasMore: pages[pages.length - 1].hasMore };
  } catch (err) {
    console.error("[after-anime] MangaDex titles unavailable:", err);
    return null;
  }
}

async function Titles({ q, pageCount }: { q: string; pageCount: number }) {
  const [result, t] = await Promise.all([loadTitles(q, pageCount), getTranslations("AfterAnime")]);
  if (!result) return <p className="py-8 text-sm text-fg-secondary">{t("unavailable")}</p>;
  if (result.items.length === 0) {
    return <p className="py-8 text-sm text-fg-secondary wrap-anywhere">{t("noResults", { query: q })}</p>;
  }

  return (
    <>
      <ul className={GRID}>
        {result.items.map((manga) => {
          const guide = getAnimeGuide(manga.id);
          if (!guide) return null;
          return (
            <AfterAnimeCard
              key={manga.id}
              title={manga.title}
              titleHref={`/browse/${manga.id}`}
              coverUrl={manga.coverUrl}
              notes={guide.notes}
              options={guide.stops.map((stop, i) => ({
                name: seasonName(stop, t),
                action: {
                  lead: t("continueLead"),
                  chapter: t("chapter", { chapter: String(resumeNumber(stop)) }),
                },
                href: `/after-anime/${manga.id}?watched=${i}`,
                message: null,
              }))}
            />
          );
        })}
      </ul>
      {result.hasMore && (
        <ShowMoreLink href={`/after-anime?${new URLSearchParams({ ...(q ? { q } : {}), page: String(pageCount + 1) })}`} />
      )}
    </>
  );
}

function TitlesFallback() {
  return (
    <div aria-hidden="true" className={GRID}>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-51 sm:h-54 rounded-md bg-surface animate-pulse" />
      ))}
    </div>
  );
}

export default async function AfterAnimePage({ searchParams }: Props) {
  const sp = await searchParams;
  const t = await getTranslations("AfterAnime");
  const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "").trim();
  const pageCount = parsePageCount(sp.page);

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
          <Titles q={q} pageCount={pageCount} />
        </Suspense>

        <GuideCredit href="https://mangabaka.org/" className="mt-8" />
      </div>
    </div>
  );
}
