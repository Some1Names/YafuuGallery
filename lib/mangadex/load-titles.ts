import { cache } from "react";
import type { GenreSlug, MangaStatusValue } from "@/lib/genres";
import type { SortValue } from "@/lib/search-filters";
import { pagesToFetch } from "./browse-params";
import { listManga, type MdLanguageFilter } from "./queries";
import type { MdLanguage, MdMangaSummary } from "./types";

// MangaDex titles for a page that must work without them: a failure comes
// back as { ok: false } instead of an error.

export interface MdSearchArgs {
  q: string;
  genre: GenreSlug | null;
  status: MangaStatusValue | null;
  sort: SortValue;
  lang: MdLanguageFilter;
  // how many "Show more" pages are on screen (the page's ?page=)
  pageCount: number;
  locale: MdLanguage;
}

export type MdSearchResult = { ok: true; items: MdMangaSummary[]; total: number; hasMore: boolean } | { ok: false };

// cache(): /search's results heading and its grid both need this within
// one render — they share one set of requests. Plain arguments (not an
// object) because cache() matches calls by argument identity.
const load = cache(
  async (
    q: string,
    genre: GenreSlug | null,
    status: MangaStatusValue | null,
    sort: SortValue,
    lang: MdLanguageFilter,
    pageCount: number,
    locale: MdLanguage,
  ): Promise<MdSearchResult> => {
    try {
      const pages = await Promise.all(
        pagesToFetch(pageCount).map((page) => listManga({ q, genre, status, sort, lang, page, locale })),
      );
      // a title can shift between pages while they load; keep the first
      const seen = new Set<string>();
      const items = pages.flatMap((p) => p.items).filter((m) => !seen.has(m.id) && seen.add(m.id));
      const last = pages[pages.length - 1];
      return { ok: true, items, total: last.total, hasMore: last.hasMore };
    } catch (err) {
      // MangaDex down, rate-limiting us, timed out: the page carries on
      // with the site's own manga.
      console.error("[mangadex] titles unavailable:", err);
      return { ok: false };
    }
  },
);

export const loadMdTitles = (a: MdSearchArgs) => load(a.q, a.genre, a.status, a.sort, a.lang, a.pageCount, a.locale);

// The first page of everything, in one order — the home page's rows.
export const loadMdRow = (sort: SortValue, locale: MdLanguage) => load("", null, null, sort, locale, 1, locale);
