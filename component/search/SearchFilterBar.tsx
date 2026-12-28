import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { GENRES, MANGA_STATUSES } from "@/lib/genres";
import SortDropdown from "@/component/search/SortDropdown";
import { MD_LANG_FILTERS, activeFilterCount, searchHref, type MdLangFilter, type SearchFilters } from "@/lib/search-filters";
import { useTranslations } from "next-intl";

interface SearchFilterBarProps {
  filters: SearchFilters;
  // the MangaDex chapter language in effect (filters.lang, or the
  // page's default when the URL doesn't set one)
  mdLang: MdLangFilter;
}

// Language names in their own language, as in the reader's menus.
const MD_LANG_LABELS: Record<Exclude<MdLangFilter, "all">, string> = { th: "ไทย", en: "English" };

function chipClass(isOn: boolean) {
  return (
    "inline-block whitespace-nowrap px-3 py-1.5 rounded-full border text-sm transition-colors duration-200 " +
    (isOn
      ? "border-fg bg-fg text-bg font-medium"
      : "bg-surface border-border text-fg-secondary hover:text-fg hover:border-fg-secondary")
  );
}

// One segment of the status pill: the current choice is filled with ink,
// the others are plain text inside the shared rounded outline.
function segmentClass(isOn: boolean) {
  return (
    "flex items-center h-full px-3.5 rounded-full text-sm whitespace-nowrap transition-colors duration-200 " +
    (isOn ? "bg-fg text-bg font-medium" : "text-fg-secondary hover:text-fg")
  );
}

function GenreChips({ filters }: { filters: SearchFilters }) {
  const t = useTranslations("Search");
  const tGenre = useTranslations("Genres");
  return (
    <nav aria-label={t("genreNav")}>
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href={searchHref({ ...filters, genre: null })}
            scroll={false}
            aria-current={filters.genre === null ? "true" : undefined}
            className={chipClass(filters.genre === null)}
          >
            {t("allGenres")}
          </Link>
        </li>
        {GENRES.map((g) => {
          const isOn = filters.genre === g.slug;
          return (
            <li key={g.slug}>
              <Link
                // tapping the current genre again clears it
                href={searchHref({ ...filters, genre: isOn ? null : g.slug })}
                scroll={false}
                aria-current={isOn ? "true" : undefined}
                className={chipClass(isOn)}
              >
                {tGenre(g.slug)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function StatusPill({ filters }: { filters: SearchFilters }) {
  const t = useTranslations("Search");
  const tStatus = useTranslations("Status");
  return (
    <nav
      aria-label={t("statusLabel")}
      className="flex items-center h-9 p-0.5 rounded-full border border-border bg-surface"
    >
      {[{ value: null, label: "All" }, ...MANGA_STATUSES].map((s) => {
        const isOn = filters.status === s.value;
        return (
          <Link
            key={s.value ?? "all"}
            href={searchHref({ ...filters, status: s.value })}
            scroll={false}
            aria-current={isOn ? "true" : undefined}
            className={segmentClass(isOn)}
          >
            {tStatus(s.value ?? "all")}
          </Link>
        );
      })}
    </nav>
  );
}

// Which chapter language MangaDex titles must have. The site's own manga
// are listed whatever their languages.
function LanguagePill({ filters, mdLang }: SearchFilterBarProps) {
  const tBrowse = useTranslations("Browse");
  return (
    <nav
      aria-label={tBrowse("langLabel")}
      className="flex items-center h-9 p-0.5 rounded-full border border-border bg-surface"
    >
      {/* says what this second "All" is about — it sits right beside the
          status pill, which starts with "All" too */}
      <span aria-hidden="true" className="max-sm:hidden pl-3 pr-1.5 text-xs text-fg-muted whitespace-nowrap">
        {tBrowse("langShort")}
      </span>
      {MD_LANG_FILTERS.map((l) => {
        const isOn = mdLang === l;
        return (
          <Link
            key={l}
            href={searchHref({ ...filters, lang: l })}
            scroll={false}
            aria-current={isOn ? "true" : undefined}
            className={segmentClass(isOn)}
          >
            {l === "all" ? tBrowse("langAll") : MD_LANG_LABELS[l]}
          </Link>
        );
      })}
    </nav>
  );
}

// Genre / status / language / sort for /search. Every option is a plain
// link to the filtered URL (see lib/search-filters.ts), so filtering works
// with JS off, and each view can be shared. Changing any filter drops
// ?page, so the list starts again from the top. scroll={false} keeps the
// bar where it is instead of jumping to the top of the page on every tap.
export default function SearchFilterBar({ filters, mdLang }: SearchFilterBarProps) {
  const t = useTranslations("Search");
  const tBrowse = useTranslations("Browse");
  const active = activeFilterCount(filters);
  const label = "mb-2 text-xs text-fg-muted";

  return (
    <>
      {/* Phones: one button, so the covers start high up the screen. A
          <details>, which opens in place, works without JS and stays open
          while several filters are picked. */}
      <div className="sm:hidden relative mb-5">
        <details className="group">
          <summary className="list-none [&::-webkit-details-marker]:hidden w-fit flex items-center gap-2 h-10 px-4 rounded-full border border-border bg-surface text-sm text-fg group-open:border-fg-secondary">
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            {t("filters")}
            {active > 0 && (
              <span className="min-w-5 h-5 px-1.5 flex items-center justify-center rounded-full bg-fg text-bg text-xs font-semibold">
                {active}
              </span>
            )}
          </summary>
          <div className="mt-3 p-4 flex flex-col gap-5 rounded-md border border-border bg-surface/60">
            <div>
              <p className={label}>{t("genreNav")}</p>
              <GenreChips filters={filters} />
            </div>
            <div>
              <p className={label}>{t("statusLabel")}</p>
              <div className="flex"><StatusPill filters={filters} /></div>
            </div>
            <div>
              <p className={label}>{tBrowse("langLabel")}</p>
              <div className="flex"><LanguagePill filters={filters} mdLang={mdLang} /></div>
            </div>
            {active > 0 && (
              <Link
                href={searchHref({ q: filters.q, sort: filters.sort })}
                scroll={false}
                className="self-start py-2 -my-2 text-sm text-fg underline underline-offset-2"
              >
                {t("clearFilters")}
              </Link>
            )}
          </div>
        </details>
        <div className="absolute right-0 top-0">
          <SortDropdown filters={filters} />
        </div>
      </div>

      <div className="hidden sm:flex mb-8 flex-col gap-4">
        <GenreChips filters={filters} />
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill filters={filters} />
          <LanguagePill filters={filters} mdLang={mdLang} />
          <div className="ml-auto">
            <SortDropdown filters={filters} />
          </div>
        </div>
      </div>
    </>
  );
}
