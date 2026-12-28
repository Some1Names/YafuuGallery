import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { GENRES } from "@/lib/genres";
import { toMdLanguage } from "@/lib/mangadex/browse-params";
import { countGenres } from "@/lib/mangadex/queries";
import { searchHref } from "@/lib/search-filters";

export type GenreCounts = Partial<Record<string, number>>;

// The home page's genre chips, each with how many titles its page lists.
// Only genres something is tagged with, so no chip leads to an empty
// page; one sideways-scrolling row on phones (bleeding to the screen
// edges), wrapping from md up.
export async function GenreStrip({ counts }: { counts: GenreCounts }) {
  const tGenre = await getTranslations("Genres");
  return (
    <div className="-mx-6 px-6 md:mx-0 md:px-0 overflow-x-auto [scrollbar-width:none]">
      <ul className="flex gap-2 w-max md:w-auto md:flex-wrap">
        {GENRES.filter((g) => counts[g.slug]).map((g) => (
          <li key={g.slug}>
            <Link
              href={searchHref({ genre: g.slug })}
              className="inline-flex items-center gap-2 whitespace-nowrap px-4 py-2 rounded-full border border-border bg-surface text-sm text-fg-secondary hover:text-fg hover:border-fg-secondary transition-colors duration-200"
            >
              {tGenre(g.slug)}
              <span className="text-xs text-fg-muted">{counts[g.slug]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The same with MangaDex's titles counted in: those /search lists for the
// interface language, which is what a chip's link opens. If MangaDex
// can't be reached the numbers are the site's own manga only.
export async function GenreStripWithMd({ own }: { own: GenreCounts }) {
  let md: GenreCounts = {};
  try {
    md = await countGenres(toMdLanguage(await getLocale()));
  } catch (err) {
    console.error("[mangadex] genre counts unavailable:", err);
  }
  const counts = Object.fromEntries(GENRES.map((g) => [g.slug, (own[g.slug] ?? 0) + (md[g.slug] ?? 0)]));
  return <GenreStrip counts={counts} />;
}
