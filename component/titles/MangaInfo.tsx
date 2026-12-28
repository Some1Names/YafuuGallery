import Link from "next/link";
import type { Language } from "@/lib/language";
import { BookOpen, Languages } from "lucide-react";
import MangaFavoriteButton from "@/component/titles/MangaFavoriteButton";
import MangaSynopsis from "@/component/titles/MangaSynopsis";
import { TitleHeading } from "@/component/titles/TitleLayout";
import { knownGenres, type MangaStatusValue } from "@/lib/genres";
import { useTranslations } from "next-intl";

// The parts of the site's own title page that go into TitleLayout.

export function MangaHeading({ title, author, authorId }: { title: string; author: string; authorId: string }) {
  return (
    <>
      <TitleHeading>{title}</TitleHeading>
      {/* opens the author's page — everything else they've published.
          py-2/-my-2: a 40px-tall tap area in the same space. */}
      <Link
        href={`/manga/authors/${authorId}`}
        className="inline-block py-2 -my-2 mt-0 sm:mt-1 text-fg text-sm sm:text-lg underline-offset-4 hover:underline"
      >
        {author}
      </Link>
    </>
  );
}

export function MangaActions({
  mangaId,
  isFavorited,
  readAction,
}: {
  mangaId: string;
  isFavorited: boolean;
  // "Start reading" (first chapter) or "Continue #003" (last chapter this
  // reader opened) — null when the manga has no chapters yet.
  readAction: { href: string; label: string } | null;
}) {
  const t = useTranslations("Manga");
  return (
    <>
      {/* Reading is the primary action — solid ink, full weight. Favorite
          is secondary, so it's an outline beside it rather than a second
          solid block competing for attention. */}
      <div className="flex sm:flex-col gap-2">
        {readAction ? (
          <Link
            href={readAction.href}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 h-11 px-4 rounded-md bg-fg text-bg text-sm font-semibold hover:bg-fg-hover transition-colors duration-200"
          >
            <BookOpen className="w-4 h-4" />
            {readAction.label}
          </Link>
        ) : (
          <span className="flex-1 sm:flex-none flex items-center justify-center h-11 px-4 rounded-md border border-fg/15 text-fg-muted text-sm">
            {t("noChaptersYet")}
          </span>
        )}
        <MangaFavoriteButton mangaId={mangaId} initialFavorited={isFavorited} />
      </div>
    </>
  );
}

export function MangaDetails({
  synopsis,
  status,
  genres,
  languages,
}: {
  synopsis: string;
  status: MangaStatusValue;
  genres: string[];
  // languages any chapter can be read in — empty while nothing's uploaded
  languages: Language[];
}) {
  const t = useTranslations("Manga");
  const tStatus = useTranslations("Status");
  const tGenre = useTranslations("Genres");
  const tLanguage = useTranslations("LanguageName");
  const shownGenres = knownGenres(genres);

  return (
    <>
      {/* Status, then genres — each genre opens /search filtered to it.
          The ::before stretches each genre's tap area to ~40px tall
          without making the pill itself any bigger. */}
      <ul className="flex flex-wrap items-center gap-2" aria-label={t("statusAndGenres")}>
        <li
          className={
            "text-xs font-semibold px-2.5 py-1 rounded-full " +
            (status === "completed" ? "bg-fg text-bg" : "border border-fg/40 text-fg")
          }
        >
          {tStatus(status)}
        </li>
        {shownGenres.map((slug) => (
          <li key={slug}>
            <Link
              href={`/search?genre=${slug}`}
              className="relative block text-xs px-2.5 py-1 rounded-full before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] border border-border bg-surface text-fg-secondary hover:text-fg hover:border-fg-secondary transition-colors duration-200"
            >
              {tGenre(slug)}
            </Link>
          </li>
        ))}
      </ul>

      {languages.length > 0 && (
        <p className="flex items-center gap-1.5 mt-3 text-sm text-fg-secondary">
          <Languages className="w-4 h-4 shrink-0 text-fg-muted" aria-hidden="true" />
          <span>
            {t.rich("availableIn", {
              languages: languages.map((l) => tLanguage(l)).join(" · "),
              strong: (chunks) => <span className="text-fg">{chunks}</span>,
            })}
          </span>
        </p>
      )}

      <div className="mt-4">
        <MangaSynopsis text={synopsis} />
      </div>
    </>
  );
}
