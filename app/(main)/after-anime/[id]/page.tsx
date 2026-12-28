import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { findResume, pickStop } from "@/lib/anime/guide";
import { getAnimeGuide } from "@/lib/anime/guides";
import { pickLanguage, toMdLanguage } from "@/lib/mangadex/browse-params";
import { getManga, getReadableFeeds, preloadFeeds } from "@/lib/mangadex/queries";
import { MangaDexError } from "@/lib/mangadex/types";

// /after-anime/[id]?watched=1 — where the buttons on /after-anime lead.
// Shows nothing itself: it finds the chapter that follows that season and
// goes there. (Working that out for every card on the list up front would
// mean asking MangaDex for dozens of chapter lists.) When the chapter
// isn't here, it goes to the title page instead, whose box says so and
// offers the next one.

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function destination(id: string, watched: string | string[] | undefined): Promise<string | null> {
  const guide = getAnimeGuide(id);
  if (!guide) return null;
  const index = pickStop(watched, guide.stops.length);
  const locale = toMdLanguage(await getLocale());
  preloadFeeds(id);
  try {
    const feeds = await getReadableFeeds(await getManga(id, locale));
    const language = pickLanguage(
      feeds.map((f) => f.language),
      undefined,
      locale,
    );
    const resume = findResume(feeds.find((f) => f.language === language)?.chapters ?? [], guide.stops[index]);
    if (resume.status === "ready") return `/read/${resume.chapter.id}`;
  } catch (err) {
    if (err instanceof MangaDexError && err.kind === "not_found") return null;
    throw err; // MangaDex down: (main)/error.tsx
  }
  return `/browse/${id}?watched=${index}#after-anime`;
}

export default async function AfterAnimeGoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, { watched }] = await Promise.all([params, searchParams]);
  const href = await destination(id, watched);
  if (!href) notFound();
  redirect(href);
}
