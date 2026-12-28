"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BookOpen, Check, Link2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { AfterAnimeChapters } from "@/app/api/after-anime/[id]/route";
import NoImagePlaceholder from "@/component/NoImagePlaceholder";
import SeasonButtons from "@/component/anime/SeasonButtons";

// /after-anime below its heading: a large panel answering for one title,
// and the list to pick another from. Everything the panel needs is already
// here except what the site has to read past the anime, so picking is
// instant and that line follows a moment later.

export interface FinderTitle {
  id: string;
  title: string;
  coverUrl: string | null;
  coverLargeUrl: string | null;
  // oldest first; chapter: the one to continue with
  seasons: { name: string; chapter: string; partway: boolean }[];
  // the source's remarks, in English
  notes: string[];
  changed: boolean;
}

interface Pick {
  id: string;
  season: number;
}

const FILTERS = ["all", "seasons", "changed"] as const;
type Filter = (typeof FILTERS)[number];
const PAGE = 24;

// The last pick, kept in this browser (named on the privacy page).
const LAST_KEY = "yfgll_after_anime";
const noSubscription = () => () => {};
function readLast(): string | null {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null; // storage blocked
  }
}
function parseLast(raw: string | null): Pick | null {
  const [id, season] = raw?.split(" ") ?? [];
  return id && /^\d+$/.test(season ?? "") ? { id, season: Number(season) } : null;
}

export default function AfterAnimeFinder({
  titles,
  initial,
  query,
}: {
  // never empty
  titles: FinderTitle[];
  // the title and season in the address
  initial: Pick | null;
  query: string;
}) {
  const t = useTranslations("AfterAnime");
  const tCommon = useTranslations("Common");
  const tLanguage = useTranslations("LanguageName");
  const [picked, setPicked] = useState<Pick | null>(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  const [copy, setCopy] = useState<{ of: string; ok: boolean } | null>(null);
  const [chapters, setChapters] = useState<{ of: string; data: AfterAnimeChapters | null } | null>(null);
  const panel = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // unknown on the server, which shows the most popular title instead
  const last = parseLast(useSyncExternalStore(noSubscription, readLast, () => null));
  const byId = (pick: Pick | null) => titles.find((title) => title.id === pick?.id);
  const wanted = byId(picked) ? picked : query ? null : last;
  const current = byId(wanted) ?? titles[0];
  const latest = current.seasons.length - 1;
  const index = wanted && wanted.id === current.id && wanted.season <= latest ? wanted.season : latest;
  const season = current.seasons[index];

  const { id } = current;
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/after-anime/${id}`, { signal: abort.signal })
      .then((res) => (res.ok ? (res.json() as Promise<AfterAnimeChapters>) : null))
      .then((data) => setChapters({ of: id, data }))
      .catch(() => {
        if (!abort.signal.aborted) setChapters({ of: id, data: null });
      });
    return () => abort.abort();
  }, [id]);

  const loaded = chapters?.of === id ? chapters : null;
  const stop = loaded?.data?.stops[index] ?? null;
  const language = loaded?.data?.language ? tLanguage(loaded.data.language) : null;

  const missing = stop !== null && !stop.here;

  const address = (pick: Pick) =>
    `/after-anime?${new URLSearchParams({ ...(query ? { q: query } : {}), title: pick.id, watched: String(pick.season) })}`;

  function pick(next: Pick) {
    setPicked(next);
    window.history.replaceState(null, "", address(next));
    try {
      localStorage.setItem(LAST_KEY, `${next.id} ${next.season}`);
    } catch {
      // only not remembered
    }
  }

  function pickFromList(e: React.MouseEvent, title: FinderTitle) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab
    e.preventDefault();
    pick({ id: title.id, season: title.seasons.length - 1 });
    panel.current?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }

  const here = `${id} ${index}`;
  const copied = copy?.of === here ? copy : null;
  async function copyLink() {
    try {
      // without the search it was found by
      const link = `/after-anime?${new URLSearchParams({ title: id, watched: String(index) })}`;
      await navigator.clipboard.writeText(window.location.origin + link);
      setCopy({ of: here, ok: true });
    } catch {
      setCopy({ of: here, ok: false });
    }
  }

  const matching: Record<Filter, FinderTitle[]> = {
    all: titles,
    seasons: titles.filter((title) => title.seasons.length > 1),
    changed: titles.filter((title) => title.changed),
  };
  const filterNames: Record<Filter, string> = {
    all: t("filterAll"),
    seasons: t("filterSeasons"),
    changed: t("filterChanged"),
  };
  const list = matching[filter];

  return (
    <>
      <section
        ref={panel}
        aria-labelledby="after-anime-pick"
        className="scroll-mt-20 grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[18rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] rounded-md overflow-hidden bg-surface border border-border"
      >
        <div className="relative aspect-2/3 sm:aspect-auto sm:min-h-90 lg:min-h-108 sm:row-span-2 bg-surface-hover">
          {current.coverLargeUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={id}
              src={current.coverLargeUrl}
              alt=""
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <NoImagePlaceholder />
          )}
        </div>

        <div className="p-4 sm:p-6 lg:p-8 sm:pb-0 lg:pb-0 min-w-0 self-center sm:self-start">
          <h2
            ref={heading}
            tabIndex={-1}
            id="after-anime-pick"
            className="text-xl sm:text-2xl lg:text-3xl leading-tight text-fg line-clamp-4 sm:line-clamp-2 wrap-anywhere outline-none font-(family-name:--font-display)"
          >
            {current.title}
          </h2>
          <Link
            href={`/browse/${id}`}
            className="inline-block mt-1 py-1.5 text-sm text-fg-secondary underline underline-offset-4 hover:text-fg"
          >
            {t("titlePage")}
          </Link>
        </div>

        <div className="col-span-2 sm:col-span-1 sm:col-start-2 min-w-0 flex flex-col p-4 sm:p-6 lg:p-8 border-t sm:border-t-0 border-fg/10">
          <SeasonButtons names={current.seasons.map((s) => s.name)} index={index} onChange={(i) => pick({ id, season: i })} />

          <div className="mt-5 sm:mt-auto sm:pt-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-x-6 gap-y-4">
            <p aria-live="polite" className="min-w-0">
              <span className="block text-sm text-fg-secondary">{t("continueLead")}</span>{" "}
              <span className="block text-4xl lg:text-6xl leading-none mt-1 text-fg font-(family-name:--font-display)">
                {t("chapter", { chapter: season.chapter })}
              </span>
            </p>
            <Link
              href={`/after-anime/${id}?watched=${index}`}
              // the link works out the chapter when followed; when it
              // isn't here, that is the title page, which offers the next one
              prefetch={false}
              rel="nofollow"
              className="flex items-center justify-center gap-2 h-12 px-6 rounded-md bg-fg text-bg font-semibold whitespace-nowrap hover:bg-fg-hover transition-colors duration-200"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              {t(missing ? "seeWhatsHere" : "startReading")}
            </Link>
          </div>

          <div className="mt-3 text-sm text-fg-secondary">
            <p>{season.partway ? t("partway") : t("firstAfter")}</p>
            {/* keeps its line while loading, so nothing below moves */}
            <p className="min-h-5">
              {!loaded
                ? " "
                : missing && language
                  ? t("missingIn", { chapter: season.chapter, language })
                  : stop?.past && language
                    ? t("past", { count: stop.past.count, latest: String(stop.past.latest), language })
                    : null}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-fg/10 flex flex-wrap items-start justify-between gap-x-6 gap-y-2 text-sm text-fg-secondary">
            {current.notes.length > 0 && (
              <p className="flex-1 basis-60 py-1 wrap-anywhere">
                {t("notes")} <span lang="en">{current.notes.join(". ")}</span>
              </p>
            )}
            <button
              type="button"
              onClick={copyLink}
              className="flex items-center gap-1.5 py-1 min-h-8 hover:text-fg transition-colors duration-200"
            >
              {copied?.ok ? <Check className="w-4 h-4" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
              <span aria-live="polite">{copied ? t(copied.ok ? "copied" : "copyFailed") : t("copyLink")}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="mt-8 sm:mt-10 mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 aria-live="polite" className="text-xl sm:text-2xl text-fg font-(family-name:--font-display)">
          {t("listTitle", { count: list.length })}
        </h2>
        <div role="group" aria-label={t("filterLabel")} className="flex flex-wrap gap-1.5">
          {FILTERS.filter((f) => f === "all" || matching[f].length > 0).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={f === filter}
              onClick={() => {
                setFilter(f);
                setShown(PAGE);
              }}
              className={
                "min-h-9 px-3 py-1.5 rounded-full border text-sm transition-colors duration-200 " +
                (f === filter
                  ? "bg-fg border-fg text-bg font-medium"
                  : "bg-surface border-border text-fg-secondary hover:text-fg hover:border-fg-secondary")
              }
            >
              {filterNames[f]}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
        {list.slice(0, shown).map((title) => {
          const newest = title.seasons[title.seasons.length - 1];
          const isCurrent = title.id === id;
          return (
            <li key={title.id} className="min-w-0">
              <Link
                href={address({ id: title.id, season: title.seasons.length - 1 })}
                onClick={(e) => pickFromList(e, title)}
                prefetch={false}
                aria-current={isCurrent ? "true" : undefined}
                className={
                  "flex h-full rounded-md overflow-hidden border bg-surface hover:bg-surface-hover transition-colors duration-200 " +
                  (isCurrent ? "border-fg" : "border-border")
                }
              >
                <span className="relative w-18 min-h-26 shrink-0 bg-surface-hover">
                  {title.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={title.coverUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <NoImagePlaceholder />
                  )}
                </span>
                <span className="min-w-0 flex-1 flex flex-col p-3">
                  <span className="text-sm font-semibold leading-snug text-fg line-clamp-2 wrap-anywhere">{title.title}</span>
                  <span className="mt-auto pt-1.5 flex items-baseline justify-between gap-3 text-xs text-fg-secondary">
                    <span className="min-w-0 truncate">{newest.name}</span>{" "}
                    <span className="shrink-0 text-sm text-fg font-(family-name:--font-display)">
                      {t("chapter", { chapter: newest.chapter })}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown < list.length && (
        <div className="flex justify-center mt-8">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="h-11 px-6 rounded-md border border-fg/25 text-fg text-sm font-medium hover:border-fg/60 transition-colors duration-200"
          >
            {tCommon("showMore")}
          </button>
        </div>
      )}
    </>
  );
}
