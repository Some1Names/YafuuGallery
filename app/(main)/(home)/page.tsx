import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import Link from "next/link";
import MangaCard from "@/component/MangaCard";
import FeaturedCarousel from "@/component/titles/FeaturedCarousel";
import ContinueReadingRow from "@/component/titles/ContinueReadingRow";
import { getChapterDisplayNumbers } from "@/lib/chapter-number";
import { hasReadAnything } from "@/lib/continue-reading";
import { GenreStrip, GenreStripWithMd } from "@/component/titles/GenreStrip";
import { searchHref } from "@/lib/search-filters";
import MdHomeRow from "@/component/mangadex/MdHomeRow";
import { loadMdRow } from "@/lib/mangadex/load-titles";
import { countGenres } from "@/lib/mangadex/queries";
import HomeRow from "@/component/titles/HomeRow";
import HomeRowItem, { HomeRowSkeleton } from "@/component/titles/HomeRowItem";
import { toMdLanguage } from "@/lib/mangadex/browse-params";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getImageProps } from "next/image";
import { preload } from "react-dom";

// How many of the site's own manga its row holds; the rest are one tap
// away, first in Browse.
const OWN_COUNT = 20;

// Every card needs the manga's chapter list to work out its latest
// chapter's display number (see lib/chapter-number.ts).
const CARD_INCLUDE = {
  author: { select: { name: true } },
  chapters: { select: { id: true, chapter_number: true, chapter_is_ex: true, chapter_name: true } },
} as const;

type CardManga = {
  id: string;
  manga_title: string;
  cover_image_url: string | null;
  updated_at: Date;
  author: { name: string | null };
  chapters: { id: string; chapter_number: number; chapter_is_ex: boolean; chapter_name: string }[];
};

function renderCard(manga: CardManga, unknownAuthor: string) {
  const latest = manga.chapters.slice().sort((a, b) => b.chapter_number - a.chapter_number)[0];
  const displayNumbers = getChapterDisplayNumbers(manga.chapters);
  return (
    <MangaCard
      id={manga.id}
      title={manga.manga_title}
      author={manga.author.name ?? unknownAuthor}
      coverImageUrl={manga.cover_image_url}
      latestChapterDisplayNumber={latest ? (displayNumbers.get(latest.id) ?? null) : null}
      latestChapterIsEx={latest?.chapter_is_ex ?? false}
      latestChapterName={latest?.chapter_name ?? null}
      updatedAt={manga.updated_at}
      compact
    />
  );
}

// A featured banner as the carousel should load it: through the image
// optimizer, 1920px wide, instead of the original upload (banners are
// uploaded up to 7680px wide and run to hundreds of KB). The carousel
// paints banners as CSS backgrounds, which can't use next/image itself,
// so this asks next/image for the URL it would have used.
function heroBannerUrl(src: string | null): string | null {
  if (!src) return null;
  const { props } = getImageProps({ src, alt: "", width: 1920, height: 540 });
  // srcSet is "<1920 url> 1x, <3840 url> 2x"; the 1x one is wide enough
  // for a banner that is capped at the page's content width
  return props.srcSet?.split(", ")[0]?.split(" ")[0] ?? props.src;
}

export default async function HomePage() {
  const t = await getTranslations("Home");
  const mdLocale = toMdLanguage(await getLocale());

  // The rows further down pick these up (they are cache()d). Started here
  // so they load alongside the site's own data, not after it.
  void loadMdRow("views", mdLocale);
  void loadMdRow("updated", mdLocale);
  countGenres(mdLocale).catch(() => {}); // GenreStripWithMd reports it

  // session doesn't depend on the manga queries (or vice versa), so all
  // three run as one round trip instead of two sequential ones.
  const [session, ownManga, curatedFeatured, genreRows] = await Promise.all([
    auth(),
    prisma.manga.findMany({
      orderBy: { updated_at: "desc" },
      take: OWN_COUNT,
      include: CARD_INCLUDE,
    }),
    // Home page hero — admin-curated via the "Featured" toggle in the admin
    // panel (is_featured + featured_order, set in the order manga were
    // toggled on). Falls back to the single most-viewed manga so the hero
    // is never empty on a fresh install where nothing's been curated yet.
    prisma.manga.findMany({
      where: { is_featured: true },
      orderBy: { featured_order: "asc" },
      take: 8,
      include: {
        chapters: { orderBy: { chapter_number: "asc" }, take: 1, select: { id: true } },
      },
    }),
    // How many of the site's manga carry each genre, for the "Browse by
    // genre" strip (MangaDex's are added in GenreStripWithMd)
    prisma.$queryRaw<{ genre: string; count: number }[]>`
      SELECT g AS genre, COUNT(*)::int AS count FROM "Manga", unnest("genres") AS g GROUP BY g`,
  ]);
  const ownGenreCounts = Object.fromEntries(genreRows.map((r) => [r.genre, r.count]));

  let featuredManga = curatedFeatured;
  if (featuredManga.length === 0) {
    const viewStats = await prisma.chapter.groupBy({
      by: ["manga_id"],
      _sum: { view_count: true },
      orderBy: { _sum: { view_count: "desc" } },
      take: 1,
    });
    const fallbackId = viewStats[0]?.manga_id ?? ownManga[0]?.id ?? null;
    const fallbackManga = fallbackId
      ? await prisma.manga.findUnique({
          where: { id: fallbackId },
          include: {
            chapters: { orderBy: { chapter_number: "asc" }, take: 1, select: { id: true } },
          },
        })
      : null;
    featuredManga = fallbackManga ? [fallbackManga] : [];
  }

  const featuredSlides = featuredManga.map((m) => ({
    id: m.id,
    title: m.manga_title,
    synopsis: m.manga_synopsis,
    bannerImageUrl: heroBannerUrl(m.banner_image_url),
    firstChapterId: m.chapters[0]?.id ?? null,
  }));
  // The first banner is the biggest thing on the page, but as a CSS
  // background the browser only finds it late and fetches it at low
  // priority. Ask for it up front.
  if (featuredSlides[0]?.bannerImageUrl) {
    preload(featuredSlides[0].bannerImageUrl, { as: "image", fetchPriority: "high" });
  }


  // Logged-in users with no history yet just skip the section entirely —
  // unlike the profile page's own "no history yet" placeholder, an empty
  // box has no real use on a landing page. Logged-out visitors get a
  // small sign-in nudge instead (below), since for them the section isn't
  // "empty," it's unavailable until they have an account to track against.
  const hasHistory = session?.user?.id ? await hasReadAnything(session.user.id) : false;

  const popular = { title: t("popularTitle"), link: { href: searchHref({ sort: "views" }), label: t("seeAll") } };
  const updated = { title: t("updatedTitle"), link: { href: "/search", label: t("seeAll") } };

  return (
    <div className="bg-bg min-h-screen">

      {/* Hero */}
      <section className="relative sm:px-6 md:px-8 pt-0 sm:pt-6 md:pt-8">
        {/* background image hidden on phone — the featured box itself
            becomes the hero there, edge to edge, no separate backdrop.
            Faded to a texture: at full strength this sketch competed with
            the (also sketch-drawn) featured banner in front of it. Light
            mode needs its own treatment — the sketch is gray lines on white
            paper, so a plain fade over the cream background washed it out
            to nothing; multiply drops the white paper and keeps just the
            lines, as ink, at a higher strength. */}
        <div
          className="hidden sm:block absolute inset-0 bg-cover bg-center opacity-20 [.light_&]:opacity-55 [.light_&]:mix-blend-multiply"
          style={{
            backgroundImage: `url('/mangabg.webp')`,
          }}
        />

        <div className="hidden sm:block absolute inset-0 bg-linear-to-t from-bg via-bg/80 to-transparent" />

        <FeaturedCarousel manga={featuredSlides} />
      </section>

      {/* Signed in with something to resume. A new account isn't told it
          has no history; signed out, the card below Popular says what an
          account is for. */}
      {hasHistory && session?.user?.id && (
        <Suspense
          fallback={
            <HomeRow title={t("continueTitle")} link={{ href: "/history", label: t("historyLink") }}>
              <HomeRowSkeleton square />
            </HomeRow>
          }
        >
          <ContinueReadingRow userId={session.user.id} limit={12} />
        </Suspense>
      )}

      {/* The MangaDex rows stream in: a slow or unreachable MangaDex never
          holds the page up. */}
      <Suspense fallback={<HomeRow {...popular}><HomeRowSkeleton /></HomeRow>}>
        <MdHomeRow {...popular} sort="views" locale={mdLocale} />
      </Suspense>

      {!session?.user?.id && (
        <section className="px-6 md:px-8 pt-8 sm:pt-10">
          <div className="max-w-350 mx-auto">
            {/* The home page's only invitation to make an account — a card
                with real buttons, not a small text link that was easy to miss
                (and 17px tall to tap). */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-border rounded-md bg-surface/60 p-4 sm:p-5">
              <div>
                <p className="text-fg font-medium">{t("signupTitle")}</p>
                <p className="mt-0.5 text-sm text-fg-secondary">
                  {t("signupBody")}
                </p>
              </div>
              <div className="flex gap-2 sm:shrink-0">
                <Link
                  href="/signup"
                  className="flex-1 sm:flex-none flex items-center justify-center h-10 px-4 rounded-md bg-fg text-bg text-sm font-semibold whitespace-nowrap hover:bg-fg-hover transition-colors duration-200"
                >
                  {t("createAccount")}
                </Link>
                <Link
                  href="/login"
                  className="flex-1 sm:flex-none flex items-center justify-center h-10 px-4 rounded-md border border-fg/25 text-fg text-sm font-medium whitespace-nowrap hover:border-fg/60 transition-colors duration-200"
                >
                  {t("signIn")}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <Suspense fallback={<HomeRow {...updated}><HomeRowSkeleton /></HomeRow>}>
        <MdHomeRow {...updated} sort="updated" locale={mdLocale} noteOnFailure />
      </Suspense>

      {ownManga.length > 0 && (
        <HomeRow title={t("ownTitle")} link={{ href: "/search", label: t("seeAll") }}>
          {ownManga.map((m) => (
            <HomeRowItem key={m.id}>{renderCard(m, t("unknownAuthor"))}</HomeRowItem>
          ))}
        </HomeRow>
      )}

      {/* Last on the page: past the rows, picking a genre is the natural
          next step. Shows the site's own numbers until MangaDex's are in. */}
      <section className="px-6 md:px-8 pt-8 sm:pt-10">
        <div className="max-w-350 mx-auto">
          <h2 className="mb-4 text-xl sm:text-2xl text-fg font-(family-name:--font-display)">{t("genresTitle")}</h2>
          <Suspense fallback={<GenreStrip counts={ownGenreCounts} />}>
            <GenreStripWithMd own={ownGenreCounts} />
          </Suspense>
        </div>
      </section>

    </div>
  );
}
