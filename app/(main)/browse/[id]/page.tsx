import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Languages } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import MangaSynopsis from "@/component/titles/MangaSynopsis";
import MangaFavoriteButton from "@/component/titles/MangaFavoriteButton";
import NoImagePlaceholder from "@/component/NoImagePlaceholder";
import TitleLayout, { TitleHeading } from "@/component/titles/TitleLayout";
import MdChapterSection from "@/component/mangadex/MdChapterSection";
import MdSourceCredit from "@/component/mangadex/MdSourceCredit";
import AfterAnimeBox from "@/component/anime/AfterAnimeBox";
import { pickStop } from "@/lib/anime/guide";
import { getAnimeGuide } from "@/lib/anime/guides";
import { pickLanguage, toMdLanguage } from "@/lib/mangadex/browse-params";
import { adjacentChapters, chapterBadge } from "@/lib/mangadex/map";
import { getManga, getReadableFeeds, preloadFeeds } from "@/lib/mangadex/queries";
import { MangaDexError, type MdLanguage, type MdManga } from "@/lib/mangadex/types";

// /browse/[id] — one MangaDex title: what it is, and its chapters in
// Thai or English. `id` is MangaDex's own manga id.

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// A title that doesn't exist (or that the zone refuses to show) is a 404;
// anything else — MangaDex down, rate limit — goes to browse/error.tsx.
async function loadManga(id: string, locale: MdLanguage): Promise<MdManga> {
  try {
    return await getManga(id, locale);
  } catch (err) {
    if (err instanceof MangaDexError && err.kind === "not_found") notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const robots = { index: false, follow: false };
  try {
    const { id } = await params;
    const manga = await getManga(id, toMdLanguage(await getLocale()));
    return { title: manga.title, robots };
  } catch {
    // the page itself reports the problem; metadata must not crash first
    return { robots };
  }
}

// What the signed-in reader has here: saved or not, and the chapter they
// opened last.
async function loadSaved(mangaId: string) {
  const userId = (await auth())?.user?.id;
  if (!userId) return { favorited: false, lastRead: null };
  const [bookmark, lastRead] = await Promise.all([
    prisma.mdBookmark.findUnique({
      where: { user_id_md_manga_id: { user_id: userId, md_manga_id: mangaId } },
      select: { id: true },
    }),
    prisma.mdReadingProgress.findFirst({
      where: { user_id: userId, md_manga_id: mangaId },
      orderBy: { updated_at: "desc" },
      select: { md_chapter_id: true, completed: true },
    }),
  ]);
  return { favorited: bookmark !== null, lastRead };
}

export default async function BrowseTitlePage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const locale = toMdLanguage(await getLocale());
  preloadFeeds(id);
  const manga = await loadManga(id, locale);
  const [t, tManga, tLanguage] = await Promise.all([
    getTranslations("Browse"),
    getTranslations("Manga"),
    getTranslations("LanguageName"),
  ]);

  const [readable, { favorited, lastRead }] = await Promise.all([getReadableFeeds(manga), loadSaved(manga.id)]);
  const languages = readable.map((f) => f.language);

  const language = pickLanguage(languages, sp.lang, locale);
  const chapters = readable.find((f) => f.language === language)?.chapters ?? [];
  const firstChapter = chapters[0];

  // As on the site's own title page: resume the chapter last opened, or if
  // it was finished the one after it (the same one again if it's the
  // latest). In the language it was read in, whichever is listed now.
  const lastFeed = readable.find((f) => f.chapters.some((c) => c.id === lastRead?.md_chapter_id))?.chapters ?? [];
  const lastChapter = lastFeed.find((c) => c.id === lastRead?.md_chapter_id);
  const resume = lastChapter && lastRead?.completed ? (adjacentChapters(lastFeed, lastChapter.id).next ?? lastChapter) : lastChapter;
  const readTarget = resume ?? firstChapter;
  const guide = getAnimeGuide(manga.id);

  return (
    <TitleLayout
      // MangaDex has no wide banner art, only the cover
      backdrop={manga.coverUrl ? { url: manga.coverUrl, blur: true } : null}
      cover={
        manga.coverUrl ? (
          // Plain <img>: a thumbnail from our own cached cover route (see
          // MdMangaCard).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={manga.coverUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <NoImagePlaceholder />
        )
      }
      heading={
        <>
          <TitleHeading>{manga.title}</TitleHeading>
          {manga.authors.length > 0 && (
            <p className="mt-2 text-fg text-sm sm:text-lg wrap-anywhere">{manga.authors.join(", ")}</p>
          )}
        </>
      }
      actions={
        <div className="flex sm:flex-col gap-2">
          {readTarget ? (
            <Link
              href={`/read/${readTarget.id}`}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 h-11 px-4 rounded-md bg-fg text-bg text-sm font-semibold hover:bg-fg-hover transition-colors duration-200"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              {resume ? tManga("continue", { badge: chapterBadge(resume, t("oneshot")) }) : t("startReading")}
            </Link>
          ) : (
            <span className="flex-1 sm:flex-none flex items-center justify-center h-11 px-4 rounded-md border border-fg/15 text-fg-muted text-sm">
              {tManga("noChaptersYet")}
            </span>
          )}
          <MangaFavoriteButton mangaId={manga.id} source="mangadex" initialFavorited={favorited} />
        </div>
      }
      details={
        <>
          <ul className="flex flex-wrap items-center gap-2" aria-label={tManga("statusAndGenres")}>
            <li
              className={
                "text-xs font-semibold px-2.5 py-1 rounded-full " +
                (manga.status === "completed" ? "bg-fg text-bg" : "border border-fg/40 text-fg")
              }
            >
              {t(`status.${manga.status}`)}
            </li>
            {manga.genres.map((genre) => (
              <li key={genre} className="text-xs px-2.5 py-1 rounded-full border border-border bg-surface text-fg-secondary">
                {genre}
              </li>
            ))}
          </ul>

          {languages.length > 0 && (
            <p className="flex items-center gap-1.5 mt-3 text-sm text-fg-secondary">
              <Languages className="w-4 h-4 shrink-0 text-fg-muted" aria-hidden="true" />
              <span>
                {tManga.rich("availableIn", {
                  languages: languages.map((l) => tLanguage(l)).join(" · "),
                  strong: (chunks) => <span className="text-fg">{chunks}</span>,
                })}
              </span>
            </p>
          )}

          {manga.synopsis && (
            <div className="mt-4">
              <MangaSynopsis text={manga.synopsis} />
            </div>
          )}

          <MdSourceCredit href={manga.mangadexUrl} className="mt-3" />
        </>
      }
      extras={
        guide && chapters.length > 0 ? (
          <AfterAnimeBox
            // another language has other chapters, and ?watched= picks
            // another season: both start the box afresh
            key={`${language}-${sp.watched}`}
            stops={guide.stops}
            notes={guide.notes}
            sourceUrl={guide.sourceUrl}
            chapters={chapters}
            chapterHref="/read/"
            language={tLanguage(language)}
            otherLanguages={readable
              .filter((f) => f.language !== language)
              .map((f) => ({ name: tLanguage(f.language), chapters: f.chapters }))}
            initial={pickStop(sp.watched, guide.stops.length)}
          />
        ) : null
      }
      chapters={
        <MdChapterSection
          // a language switch starts the list (and its sort) afresh
          key={language}
          mangaId={manga.id}
          chapters={chapters}
          coverUrl={manga.coverUrl}
          language={language}
          languages={languages}
        />
      }
    />
  );
}
