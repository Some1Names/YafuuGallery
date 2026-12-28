import { getLocale, getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import type { ContinueReadingItem } from "@/lib/continue-reading";
import type { ReadingHistoryItem } from "@/lib/reading-history";
import { toMdLanguage } from "./browse-params";
import { adjacentChapters, chapterBadge } from "./map";
import { getChapterFeed, getChaptersByIds, getMangaByIds } from "./queries";
import type { MdChapter, MdMangaSummary } from "./types";

// What a signed-in reader saved from MangaDex. The tables hold ids only, so
// every list here looks its titles up on MangaDex. If that fails, the lists
// still work: a reader can always see and remove what they saved.

async function lookUp<T>(what: string, ask: Promise<Map<string, T>>): Promise<Map<string, T>> {
  try {
    return await ask;
  } catch (err) {
    console.error(`[mangadex] saved ${what} unavailable:`, err);
    return new Map();
  }
}

export interface MdFavorite {
  id: string;
  savedAt: Date;
  // null: MangaDex can't be reached, or no longer has it
  manga: MdMangaSummary | null;
}

export async function getMdFavorites(userId: string): Promise<MdFavorite[]> {
  const rows = await prisma.mdBookmark.findMany({ where: { user_id: userId }, orderBy: { created_at: "desc" } });
  if (rows.length === 0) return [];
  const locale = toMdLanguage(await getLocale());
  const manga = await lookUp("titles", getMangaByIds(rows.map((r) => r.md_manga_id), locale));
  return rows.map((r) => ({ id: r.md_manga_id, savedAt: r.created_at, manga: manga.get(r.md_manga_id) ?? null }));
}

// lib/reading-history.ts's rules, for MangaDex chapters.
export async function getMdReadingHistory(userId: string, limit: number): Promise<ReadingHistoryItem[]> {
  const rows = await prisma.mdReadingProgress.findMany({
    where: { user_id: userId },
    orderBy: [{ updated_at: "desc" }, { id: "desc" }],
    take: limit + 1,
  });
  if (rows.length === 0) return [];

  const [t, locale] = await Promise.all([getTranslations("Browse"), getLocale()]);
  const [manga, chapters] = await Promise.all([
    lookUp("titles", getMangaByIds(rows.map((r) => r.md_manga_id), toMdLanguage(locale))),
    lookUp("chapters", getChaptersByIds(rows.map((r) => r.md_chapter_id))),
  ]);
  return rows.map((r) => {
    const title = manga.get(r.md_manga_id);
    const chapter = chapters.get(r.md_chapter_id);
    return {
      chapterId: r.md_chapter_id,
      href: `/read/${r.md_chapter_id}`,
      removeUrl: `/api/mangadex/chapter/${r.md_chapter_id}/progress`,
      mangaTitle: title?.title ?? null,
      mangaCoverUrl: title?.coverUrl ?? null,
      badge: chapter ? chapterBadge(chapter, t("oneshot")) : "",
      chapterName: chapter?.title ?? "",
      lastPage: r.last_page_read,
      completed: r.completed,
      readAt: r.updated_at,
    };
  });
}

// Finding the chapter after a finished one takes that title's whole chapter
// list. A few at a time: MangaDex allows about five requests a second.
const FEEDS_AT_ONCE = 4;

async function chapterAfter(mangaId: string, chapter: MdChapter): Promise<MdChapter | null> {
  try {
    return adjacentChapters(await getChapterFeed(mangaId, chapter.language), chapter.id).next;
  } catch (err) {
    console.error("[mangadex] next chapter unavailable:", err);
    return null;
  }
}

// lib/continue-reading.ts's rules, for MangaDex titles: one card per title,
// for the chapter last opened or, if that was finished, the one after it.
// A title that can't be looked up is left out.
export async function getMdContinueReading(userId: string, limit: number): Promise<ContinueReadingItem[]> {
  const rows = await prisma.mdReadingProgress.findMany({
    where: { user_id: userId },
    // each title's latest row
    distinct: ["md_manga_id"],
    orderBy: { updated_at: "desc" },
    take: limit,
  });
  if (rows.length === 0) return [];

  const [t, locale] = await Promise.all([getTranslations("Browse"), getLocale()]);
  const [manga, chapters] = await Promise.all([
    lookUp("titles", getMangaByIds(rows.map((r) => r.md_manga_id), toMdLanguage(locale))),
    lookUp("chapters", getChaptersByIds(rows.map((r) => r.md_chapter_id))),
  ]);

  const items: ContinueReadingItem[] = [];
  for (let i = 0; i < rows.length; i += FEEDS_AT_ONCE) {
    const batch = rows.slice(i, i + FEEDS_AT_ONCE).map(async (r): Promise<ContinueReadingItem | null> => {
      const title = manga.get(r.md_manga_id);
      const last = chapters.get(r.md_chapter_id);
      if (!title || !last) return null;
      const target = r.completed ? await chapterAfter(r.md_manga_id, last) : last;
      if (!target) return null; // finished the latest chapter: caught up
      return {
        id: r.id,
        href: `/read/${target.id}`,
        badge: chapterBadge(target, t("oneshot")),
        chapterName: target.title ?? "",
        coverImageUrl: title.coverUrl,
        mangaTitle: title.title,
        readAt: r.updated_at,
        isNext: r.completed,
      };
    });
    items.push(...(await Promise.all(batch)).filter((item) => item !== null));
  }
  return items;
}
