import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import MangaCard from "@/component/MangaCard";
import MdMangaCard from "@/component/mangadex/MdMangaCard";
import MangaBackground from "@/component/titles/MangaBackground";
import FavoriteChapterCard from "@/component/titles/FavoriteChapterCard";
import { getChapterDisplayNumbers } from "@/lib/chapter-number";
import { loginHref } from "@/lib/login-redirect";
import { getFavoriteUpdates, getNewChapterCounts } from "@/lib/favorite-updates";
import { getMdFavorites } from "@/lib/mangadex/saved";
import { mergeNewest } from "@/lib/newest-first";
import { parsePageCount, splitExtraRow } from "@/lib/pagination";
import FavoriteUpdateRow from "@/component/titles/FavoriteUpdateRow";
import MarkUpdatesReadButton from "@/component/titles/MarkUpdatesReadButton";
import ShowMoreLink from "@/component/ShowMoreLink";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Favorites");
  return { title: t("title") };
}

type Tab = "manga" | "chapters" | "updates";

const UPDATES_PAGE_SIZE = 20;

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string | string[] }>;
}) {
  const { tab, page } = await searchParams;
  const activeTab: Tab = tab === "chapters" || tab === "updates" ? tab : "manga";
  const updatesLimit = parsePageCount(page) * UPDATES_PAGE_SIZE;

  const session = await auth();
  if (!session?.user?.id) {
    // come straight back here (same tab) once signed in
    redirect(loginHref(activeTab === "manga" ? "/favorites" : `/favorites?tab=${activeTab}`));
  }
  const userId = session.user.id;

  const [bookmarkedManga, mdFavorites, favoritedChapters, newCounts, updateRows] = await Promise.all([
    prisma.bookmark.findMany({
      where: { user_id: userId },
      orderBy: { created_at: "desc" },
      include: {
        manga: {
          include: {
            author: { select: { name: true } },
            // chapter_number is a 0-indexed sort key, not the number shown
            // to readers, and doesn't skip "ex" entries — computing the
            // real display number needs every chapter (see
            // lib/chapter-number.ts)
            chapters: {
              select: { id: true, chapter_number: true, chapter_is_ex: true, chapter_name: true },
            },
          },
        },
      },
    }),
    getMdFavorites(userId),
    prisma.chapterBookmark.findMany({
      where: { user_id: userId },
      orderBy: { created_at: "desc" },
      include: {
        chapter: {
          select: {
            id: true,
            chapter_number: true,
            chapter_is_ex: true,
            chapter_name: true,
            cover_image_url: true,
            manga: { select: { id: true, manga_title: true, cover_image_url: true } },
          },
        },
      },
    }),
    getNewChapterCounts(userId),
    // the feed is only fetched when it's the tab being shown
    activeTab === "updates" ? getFavoriteUpdates(userId, updatesLimit) : Promise.resolve([]),
  ]);
  const { items: updates, hasMore: hasMoreUpdates } = splitExtraRow(updateRows, updatesLimit);
  // the site's own manga and MangaDex titles in one grid, last saved first
  const favorites = mergeNewest(
    bookmarkedManga.map((b) => ({ savedAt: b.created_at, own: b.manga, md: null })),
    mdFavorites.map((f) => ({ savedAt: f.savedAt, own: null, md: f })),
    Infinity,
    (f) => f.savedAt,
  );
  const newTotal = [...newCounts.values()].reduce((sum, n) => sum + n, 0);

  // Chapter favorites can span any number of series — group them by manga
  // so the grid reads as "here's what you've saved from each title" rather
  // than one flat, unlabeled mix.
  const chapterGroups: { mangaId: string; mangaTitle: string; chapters: typeof favoritedChapters }[] = [];
  for (const fav of favoritedChapters) {
    const { id: mangaId, manga_title: mangaTitle } = fav.chapter.manga;
    let group = chapterGroups.find((g) => g.mangaId === mangaId);
    if (!group) {
      group = { mangaId, mangaTitle, chapters: [] };
      chapterGroups.push(group);
    }
    group.chapters.push(fav);
  }

  // chapter_number is a 0-indexed sort key, not the number shown to
  // readers — the display number depends on this chapter's position among
  // its OWN manga's non-ex chapters, so fetch each group's manga's full
  // chapter list to compute it correctly (see lib/chapter-number.ts).
  const favMangaIds = chapterGroups.map((g) => g.mangaId);
  const favSiblingChapters = favMangaIds.length
    ? await prisma.chapter.findMany({
        where: { manga_id: { in: favMangaIds } },
        select: { id: true, manga_id: true, chapter_number: true, chapter_is_ex: true },
      })
    : [];
  const favDisplayNumbers = new Map(
    favMangaIds.map((mangaId) => [
      mangaId,
      getChapterDisplayNumbers(favSiblingChapters.filter((c) => c.manga_id === mangaId)),
    ])
  );

  // Same tab treatment as the manga page's Chapters/Arcs and the navbar:
  // display face, count beside the label, current tab marked by a 2px ink
  // bar sitting on the row's bottom rule.
  // Updates counts NEW chapters (in red when there are any), not every
  // chapter in the feed — it's the tab's "you have something to read".
  const t = await getTranslations("Favorites");
  const tabs: { id: Tab; label: string; count: number; alert?: boolean }[] = [
    { id: "manga", label: t("tabs.manga"), count: favorites.length },
    { id: "chapters", label: t("tabs.chapters"), count: favoritedChapters.length },
    { id: "updates", label: t("tabs.updates"), count: newTotal, alert: newTotal > 0 },
  ];

  return (
    <div className="relative min-h-screen bg-bg px-6 sm:px-8 py-12">
      <div className="hidden sm:block">
        <MangaBackground imageUrl="/mangabg.webp" />
      </div>

      <div className="relative z-10 max-w-350 mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl text-fg font-(family-name:--font-display) mb-2">
            {t("title")}
          </h1>
          <p className="text-sm banner-soft">{t("subtitle")}</p>
        </div>

        {/* Tabs */}
        {/* Tab row: slightly smaller on phones so it fits a 375px screen, and
            sideways-scrollable as a fallback on anything narrower (the border
            and active bar live on the inner row, so the scroller can't clip them). */}
        <div className="mb-10 overflow-x-auto [scrollbar-width:none]">
        <div className="flex gap-3 min-[360px]:gap-4 sm:gap-6 border-b border-fg/10 w-max min-w-full">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Link
                key={tab.id}
                href={`?tab=${tab.id}`}
                aria-current={isActive ? "page" : undefined}
                className={
                  "relative pb-3 whitespace-nowrap text-[15px] min-[360px]:text-base sm:text-xl transition-colors duration-200 font-(family-name:--font-display) " +
                  (isActive ? "text-fg" : "text-fg-muted hover:text-fg-secondary")
                }
              >
                {tab.label}
                <span
                  className={
                    "ml-1.5 sm:ml-2 align-middle text-xs font-(family-name:--font-body) font-medium " +
                    (tab.alert ? "text-red-500 [.light_&]:text-red-700" : "")
                  }
                >
                  {tab.count}
                  {tab.alert && <span className="sr-only">{t("newSuffix")}</span>}
                </span>
                {isActive && <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 bg-fg" />}
              </Link>
            );
          })}
        </div>
        </div>

        {activeTab === "updates" && mdFavorites.length > 0 && (
          <p className="mb-6 text-sm text-fg-muted">{t("mdUpdatesNote")}</p>
        )}

        {activeTab === "updates" ? (
          bookmarkedManga.length === 0 ? (
            <div className="border border-border rounded-md bg-surface/60 py-16 px-6 text-center">
              <p className="text-fg-secondary text-sm">
                {t("updatesEmpty")}
              </p>
            </div>
          ) : updates.length === 0 ? (
            <div className="border border-border rounded-md bg-surface/60 py-16 px-6 text-center">
              <p className="text-fg-secondary text-sm">{t("updatesNoChapters")}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4 mb-4 min-h-6">
                {/* Phones get the short form — side by side with "Mark all
                    as read", the full sentence and the button both wrapped
                    onto two lines. */}
                <p className="min-w-0 text-sm text-fg-secondary">
                  {newTotal > 0 ? (
                    t.rich("newSinceLong", {
                      count: newTotal,
                      long: (chunks) => <span className="hidden sm:inline">{chunks}</span>,
                    })
                  ) : (
                    t("allCaughtUp")
                  )}
                </p>
                {newTotal > 0 && <MarkUpdatesReadButton />}
              </div>
              <div className="flex flex-col gap-2">
                {updates.map((item) => (
                  <FavoriteUpdateRow key={item.chapterId} item={item} />
                ))}
              </div>
              {hasMoreUpdates && (
                <ShowMoreLink href={`/favorites?tab=updates&page=${parsePageCount(page) + 1}`} />
              )}
            </>
          )
        ) : activeTab === "manga" ? (
          favorites.length === 0 ? (
            <div className="border border-border rounded-md bg-surface/60 py-16 px-6 text-center">
              <p className="text-fg-secondary text-sm">
                {t("mangaEmpty")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
              {favorites.map(({ own: manga, md }) => {
                if (!manga) {
                  return (
                    <MdMangaCard
                      key={md.id}
                      manga={md.manga ?? { id: md.id, title: t("mdUnavailable"), coverUrl: null, status: null, languages: [] }}
                      isFavorited
                    />
                  );
                }
                const latest = manga.chapters.slice().sort((a, b) => b.chapter_number - a.chapter_number)[0];
                const displayNumbers = getChapterDisplayNumbers(manga.chapters);
                return (
                  <MangaCard
                    key={manga.id}
                    id={manga.id}
                    title={manga.manga_title}
                    author={manga.author.name ?? t("unknownAuthor")}
                    coverImageUrl={manga.cover_image_url}
                    latestChapterDisplayNumber={latest ? (displayNumbers.get(latest.id) ?? null) : null}
                    latestChapterIsEx={latest?.chapter_is_ex ?? false}
                    latestChapterName={latest?.chapter_name ?? null}
                    updatedAt={manga.updated_at}
                    isFavorited
                    newChapterCount={newCounts.get(manga.id)}
                  />
                );
              })}
            </div>
          )
        ) : favoritedChapters.length === 0 ? (
          <div className="border border-border rounded-md bg-surface/60 py-16 px-6 text-center">
            <p className="text-fg-secondary text-sm">
              {t("chaptersEmpty")}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {chapterGroups.map((group) => (
              <div key={group.mangaId}>
                <Link
                  href={`/manga/titles/${group.mangaId}`}
                  className="inline-block text-xl text-fg hover:text-fg-hover font-(family-name:--font-display) mb-4 transition-colors duration-200"
                >
                  {group.mangaTitle}
                </Link>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
                  {group.chapters.map(({ chapter }) => (
                    <FavoriteChapterCard
                      key={chapter.id}
                      chapterId={chapter.id}
                      displayNumber={favDisplayNumbers.get(group.mangaId)?.get(chapter.id) ?? 0}
                      chapterIsEx={chapter.chapter_is_ex}
                      chapterName={chapter.chapter_name}
                      // no chapter cover → the manga's, not an empty card
                      coverImageUrl={chapter.cover_image_url ?? chapter.manga.cover_image_url}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
