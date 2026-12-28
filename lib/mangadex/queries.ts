import type { GenreSlug, MangaStatusValue } from "@/lib/genres";
import { DEFAULT_SORT, type SortValue } from "@/lib/search-filters";
import { cleanSearchText, isUuid, mdFetch, type MdParams } from "./client";
import { catalogueIds } from "./catalogue";
import { GENRE_TAG_IDS } from "./genre-tags";
import { coverPath, isReadable, sortChapters, toChapter, toManga, toMangaSummary } from "./map";
import {
  MD_CONTENT_RATINGS,
  MD_LANGUAGES,
  MangaDexError,
  type MdChapter,
  type MdLanguage,
  type MdManga,
  type MdMangaSummary,
  type RawAtHome,
  type RawChapter,
  type RawCollection,
  type RawEntity,
  type RawManga,
} from "./types";

// Every question the MangaDex zone asks the API. Pages call these, never
// mdFetch directly, so the rules that must hold everywhere (content
// rating, languages, caching times) live in one file.

export type MdLanguageFilter = MdLanguage | "all";
export const MD_PAGE_SIZE = 24;

// MangaDex refuses offset + limit > 10000.
const MAX_PAGE = 400;

const CACHE = { lists: 300, manga: 3600, feed: 600, chapter: 3600 } as const;

const FEED_PAGE_SIZE = 500;
const FEED_MAX_REQUESTS = 10;

// /search's sort choices in MangaDex's terms. "views" has no equal
// there (MangaDex doesn't publish view counts); follows is its measure
// of popularity.
const ORDER: Record<SortValue, Record<string, string>> = {
  updated: { latestUploadedChapter: "desc" },
  new: { createdAt: "desc" },
  views: { followedCount: "desc" },
  title: { title: "asc" },
};

// Which of the given titles are listed at all, whatever else is filtered.
function listable(ids: readonly string[], lang: MdLanguageFilter): MdParams {
  return {
    ids,
    contentRating: MD_CONTENT_RATINGS,
    availableTranslatedLanguage: lang === "all" ? MD_LANGUAGES : [lang],
    hasAvailableChapters: "true",
  };
}

function siteGenres(manga: RawManga): GenreSlug[] {
  const tags = new Set(manga.attributes?.tags?.map((tag) => tag.id));
  return (Object.entries(GENRE_TAG_IDS) as [GenreSlug, string][]).filter(([, id]) => tags.has(id)).map(([genre]) => genre);
}

// How many of the titles listManga has for `lang` carry each of the
// site's genres. One request: the catalogue never holds more than
// MangaDex returns at once.
export async function countGenres(
  lang: MdLanguageFilter,
  ids: readonly string[] = catalogueIds(lang),
): Promise<Partial<Record<GenreSlug, number>>> {
  if (ids.length === 0) return {};
  const res = await mdFetch<RawCollection<RawManga>>(
    "/manga",
    { limit: 100, ...listable(ids.slice(0, 100), lang) },
    { revalidate: CACHE.manga },
  );
  const counts: Partial<Record<GenreSlug, number>> = {};
  for (const manga of res.data ?? []) {
    for (const genre of siteGenres(manga)) counts[genre] = (counts[genre] ?? 0) + 1;
  }
  return counts;
}

// The whole catalogue, for the capsule machine: every title once, with the
// site's genres it carries and the languages whose list it is on.
export async function getCatalogue(
  locale: MdLanguage,
  idsFor: (lang: MdLanguage) => readonly string[] = catalogueIds,
): Promise<{ manga: MdMangaSummary; genres: GenreSlug[] }[]> {
  const lists = await Promise.all(
    MD_LANGUAGES.map(async (lang) => {
      const ids = idsFor(lang).slice(0, 100);
      if (ids.length === 0) return { lang, data: [] };
      const res = await mdFetch<RawCollection<RawManga>>(
        "/manga",
        { limit: 100, ...listable(ids, lang), includes: ["cover_art"] },
        { revalidate: CACHE.manga },
      );
      return { lang, data: res.data ?? [] };
    }),
  );

  const found = new Map<string, { manga: MdMangaSummary; genres: GenreSlug[] }>();
  for (const { lang, data } of lists) {
    for (const raw of data) {
      const known = found.get(raw.id);
      if (known) {
        known.manga.languages.push(lang);
        continue;
      }
      found.set(raw.id, {
        manga: { ...toMangaSummary(raw, locale), coverUrl: coverPath(raw.id, raw.relationships, 512), languages: [lang] },
        genres: siteGenres(raw),
      });
    }
  }
  return [...found.values()];
}

// One page of MangaDex titles for /search, under the same filters as
// the site's own manga: search text, genre, status and sort, plus the
// chapter language (which only MangaDex has).
//
// Only titles in the catalogue (./catalogue.ts) are ever listed: MangaDex
// is asked for exactly those ids, with the filters narrowing them down.
export async function listManga(a: {
  q: string;
  genre: GenreSlug | null;
  status: MangaStatusValue | null;
  sort: SortValue;
  lang: MdLanguageFilter;
  page: number;
  locale: MdLanguage;
  // the titles to choose from; the catalogue's list for `lang` unless given
  ids?: readonly string[];
}): Promise<{ items: MdMangaSummary[]; total: number; hasMore: boolean }> {
  // MangaDex takes at most 100 ids — and treats "no ids" as "everything"
  const ids = (a.ids ?? catalogueIds(a.lang)).slice(0, 100);
  if (ids.length === 0) return { items: [], total: 0, hasMore: false };

  const q = cleanSearchText(a.q);
  const page = Math.min(Math.max(Math.trunc(a.page) || 1, 1), MAX_PAGE);
  const offset = (page - 1) * MD_PAGE_SIZE;
  // A search left on the default sort is ordered by how well titles
  // match — "recently updated" would bury the title that was typed.
  const order = q && a.sort === DEFAULT_SORT ? { relevance: "desc" } : ORDER[a.sort];

  const params: MdParams = {
    ...(q ? { title: q } : {}),
    limit: MD_PAGE_SIZE,
    offset,
    ...listable(ids, a.lang),
    includes: ["cover_art"],
    ...(a.genre ? { includedTags: [GENRE_TAG_IDS[a.genre]] } : {}),
    ...(a.status ? { status: [a.status] } : {}),
    order,
  };

  const res = await mdFetch<RawCollection<RawManga>>("/manga", params, { revalidate: CACHE.lists });
  const total = res.total ?? 0;

  return {
    items: (res.data ?? []).map((m) => toMangaSummary(m, a.locale)),
    total,
    hasMore: page < MAX_PAGE && offset + MD_PAGE_SIZE < total,
  };
}

function allowedRating(raw: RawManga): boolean {
  return (MD_CONTENT_RATINGS as readonly string[]).includes(raw.attributes?.contentRating ?? "");
}

// One title. A title outside the allowed content ratings is reported as
// not found — same as one that doesn't exist — so a direct link to it
// shows the 404 page.
export async function getManga(id: string, locale: MdLanguage): Promise<MdManga> {
  if (!isUuid(id)) throw new MangaDexError("not_found");
  const res = await mdFetch<RawEntity<RawManga>>(
    `/manga/${id}`,
    { includes: ["cover_art", "author", "artist"] },
    { revalidate: CACHE.manga },
  );
  if (!res.data || !allowedRating(res.data)) throw new MangaDexError("not_found");
  return toManga(res.data, locale);
}

// MangaDex's limit on ids (and results) in one request.
const IDS_PER_REQUEST = 100;

function idBatches(ids: readonly string[]): string[][] {
  // sorted, so the same titles make the same (cached) request in any order
  const unique = [...new Set(ids)].filter(isUuid).sort();
  const batches: string[][] = [];
  for (let i = 0; i < unique.length; i += IDS_PER_REQUEST) batches.push(unique.slice(i, i + IDS_PER_REQUEST));
  return batches;
}

// The titles a reader saved, by id. One that MangaDex no longer has (or
// that is outside the allowed content ratings) is simply missing.
export async function getMangaByIds(ids: readonly string[], locale: MdLanguage): Promise<Map<string, MdMangaSummary>> {
  const found = new Map<string, MdMangaSummary>();
  for (const batch of idBatches(ids)) {
    const res = await mdFetch<RawCollection<RawManga>>(
      "/manga",
      { limit: IDS_PER_REQUEST, ids: batch, contentRating: MD_CONTENT_RATINGS, includes: ["cover_art"] },
      { revalidate: CACHE.manga },
    );
    for (const raw of res.data ?? []) found.set(raw.id, toMangaSummary(raw, locale));
  }
  return found;
}

// The chapters a reader opened, by id; missing ones as above.
export async function getChaptersByIds(ids: readonly string[]): Promise<Map<string, MdChapter>> {
  const found = new Map<string, MdChapter>();
  for (const batch of idBatches(ids)) {
    const res = await mdFetch<RawCollection<RawChapter>>(
      "/chapter",
      { limit: IDS_PER_REQUEST, ids: batch, contentRating: MD_CONTENT_RATINGS, includes: ["scanlation_group"] },
      { revalidate: CACHE.chapter },
    );
    for (const raw of res.data ?? []) {
      const chapter = toChapter(raw);
      if (chapter) found.set(chapter.id, chapter);
    }
  }
  return found;
}

// Every chapter of a title in one language, in reading order. The API
// gives at most 500 per request, and long series have more (One Piece
// has over a thousand), so this keeps asking until it has them all.
export async function getChapterFeed(mangaId: string, language: MdLanguage): Promise<MdChapter[]> {
  if (!isUuid(mangaId)) throw new MangaDexError("not_found");

  const chapters: MdChapter[] = [];
  const seen = new Set<string>();
  for (let request = 0; request < FEED_MAX_REQUESTS; request++) {
    const offset = request * FEED_PAGE_SIZE;
    const res = await mdFetch<RawCollection<RawChapter>>(
      `/manga/${mangaId}/feed`,
      {
        limit: FEED_PAGE_SIZE,
        offset,
        translatedLanguage: [language],
        contentRating: MD_CONTENT_RATINGS,
        includes: ["scanlation_group"],
        order: { chapter: "asc" },
      },
      { revalidate: CACHE.feed },
    );
    for (const raw of res.data ?? []) {
      // The feed's pages are fetched (and cached) one by one, so a
      // chapter added in between can shift one onto two pages.
      if (seen.has(raw.id)) continue;
      seen.add(raw.id);
      const chapter = toChapter(raw);
      if (chapter) chapters.push(chapter);
    }
    if (offset + FEED_PAGE_SIZE >= (res.total ?? 0)) break;
  }

  return sortChapters(chapters);
}

// A title's chapters that can be read here, per language. Ones that just
// link to an official site are left out, and so is a language with
// nothing else (a title can be "available in Thai" on MangaDex with
// nothing but links).
export async function getReadableFeeds(
  manga: Pick<MdManga, "id" | "languages">,
): Promise<{ language: MdLanguage; chapters: MdChapter[] }[]> {
  const feeds = await Promise.all(
    manga.languages.map(async (language) => ({
      language,
      chapters: (await getChapterFeed(manga.id, language)).filter(isReadable),
    })),
  );
  return feeds.filter((f) => f.chapters.length > 0);
}

// One chapter and the title it belongs to. Also loads that title, so a
// chapter of a title outside the allowed content ratings is not found.
export async function getChapter(id: string): Promise<{ chapter: MdChapter; mangaId: string }> {
  if (!isUuid(id)) throw new MangaDexError("not_found");
  const res = await mdFetch<RawEntity<RawChapter>>(
    `/chapter/${id}`,
    { includes: ["scanlation_group", "manga"] },
    { revalidate: CACHE.chapter },
  );

  const chapter = res.data ? toChapter(res.data) : null;
  const mangaId = res.data?.relationships?.find((r) => r.type === "manga")?.id;
  if (!chapter || !mangaId) throw new MangaDexError("not_found");

  await getManga(mangaId, "en");
  return { chapter, mangaId };
}

// How long one chapter's page addresses are reused. They stay valid for
// several minutes, so a minute is safe — and it means reloads, several
// readers on one chapter, or someone hammering the pages route cost one
// MangaDex request a minute per chapter, not one each (the at-home
// endpoint has the tightest rate limit of the API).
export const PAGES_CACHE_MS = 60_000;
const PAGES_CACHE_MAX = 500;
const pagesCache = new Map<string, { at: number; urls: string[] }>();

// Empties that cache. Tests use it to start clean.
export function forgetChapterPages(): void {
  pagesCache.clear();
}

// The page images of a chapter, as URLs the reader's browser loads
// straight from MangaDex's image network (data-saver quality). Kept out
// of Next's data cache (the server address in them is short-lived) and
// held in memory for PAGES_CACHE_MS only.
export async function getChapterPages(id: string): Promise<string[]> {
  if (!isUuid(id)) throw new MangaDexError("not_found");

  const cached = pagesCache.get(id);
  if (cached && Date.now() - cached.at < PAGES_CACHE_MS) return cached.urls;

  const res = await mdFetch<RawAtHome>(`/at-home/server/${id}`, undefined, { revalidate: false });

  const files = res.chapter?.dataSaver;
  const hash = res.chapter?.hash;
  if (!Array.isArray(files) || files.length === 0 || !hash || !/^https:\/\//.test(res.baseUrl ?? "")) {
    throw new MangaDexError("unavailable", "MangaDex returned no pages for this chapter");
  }
  const urls = files.map((file) => `${res.baseUrl}/data-saver/${hash}/${encodeURIComponent(file)}`);

  // Map keeps insertion order, so the first key is the oldest entry.
  if (pagesCache.size >= PAGES_CACHE_MAX) pagesCache.delete(pagesCache.keys().next().value as string);
  pagesCache.delete(id);
  pagesCache.set(id, { at: Date.now(), urls });
  return urls;
}
