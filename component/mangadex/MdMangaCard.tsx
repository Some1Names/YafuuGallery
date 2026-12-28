import Link from "next/link";
import { useTranslations } from "next-intl";
import NoImagePlaceholder from "@/component/NoImagePlaceholder";
import MangaFavoriteButton from "@/component/titles/MangaFavoriteButton";
import type { MdMangaSummary } from "@/lib/mangadex/types";

// A MangaDex title in the home and /search grids, beside the site's own
// manga.
// Shaped like MangaCard (same cover box, same text sizes) so the two sit
// in one grid, but separate from it: MangaCard is built around our own
// manga (Prisma fields, favorites, /manga/titles). Where the title comes
// from is credited on its own page and in the reader (MdSourceCredit).
export default function MdMangaCard({
  manga,
  compact = false,
  isFavorited,
}: {
  // status is null for a saved title MangaDex can't tell us about
  manga: Omit<MdMangaSummary, "status"> & { status: MdMangaSummary["status"] | null };
  // smaller text, for the home page's narrow cards
  compact?: boolean;
  // omit to hide the heart, as on MangaCard
  isFavorited?: boolean;
}) {
  const t = useTranslations("Browse");

  const card = (
    // nofollow: the title page is fetched live from MangaDex and marked
    // noindex; crawlers have no reason to walk into it from here.
    <Link href={`/browse/${manga.id}`} rel="nofollow" className="group flex flex-col gap-2 min-w-0 cursor-pointer">
      <div className="relative w-full aspect-2/3 rounded-lg overflow-hidden bg-surface transition-transform duration-300 group-hover:scale-[1.03]">
        {manga.coverUrl ? (
          // A plain <img>, not next/image: the src is already our own
          // cached pass-through route serving a 256px thumbnail, so the
          // image optimizer would only fetch and re-encode it a second time.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={manga.coverUrl}
            alt={manga.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <NoImagePlaceholder />
        )}

        {/* Which languages it can be read in. Fixed colors, not theme
            tokens: it sits on cover art. */}
        {manga.languages.length > 0 && (
          <div className="absolute bottom-2 left-2 flex gap-1">
            {manga.languages.map((language) => (
              <span
                key={language}
                className="px-1.5 py-0.5 rounded-sm bg-neutral-900/80 text-white text-[11px] font-semibold uppercase tracking-wide"
              >
                {language}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col min-w-0">
        <div className={"line-clamp-2 wrap-break-word " + (compact ? "font-semibold text-sm sm:text-base" : "font-bold text-xl")}>{manga.title}</div>
        <div className={"text-fg-muted " + (compact ? "text-xs sm:text-sm" : "text-base")}>{manga.status && t(`status.${manga.status}`)}</div>
      </div>
    </Link>
  );
  if (isFavorited === undefined) return card;

  // a sibling of the link, in the cover's corner — see MangaCard
  return (
    <div className="relative min-w-0">
      {card}
      <div className="absolute inset-x-0 top-0 aspect-2/3 z-10 pointer-events-none">
        <div className="pointer-events-auto absolute bottom-2 right-2 w-8 h-8 rounded-full bg-bg/60 backdrop-blur-sm">
          <MangaFavoriteButton mangaId={manga.id} source="mangadex" initialFavorited={isFavorited} variant="icon" />
        </div>
      </div>
    </div>
  );
}
