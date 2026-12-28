import { NextRequest, NextResponse } from "next/server";
import { getLocale } from "next-intl/server";
import { chaptersPast, findResume } from "@/lib/anime/guide";
import { getAnimeGuide } from "@/lib/anime/guides";
import { pickLanguage, toMdLanguage } from "@/lib/mangadex/browse-params";
import { mdErrorResponse } from "@/lib/mangadex/error-response";
import { getManga, getReadableFeeds } from "@/lib/mangadex/queries";
import type { MdLanguage } from "@/lib/mangadex/types";

// What there is to read here after each season of one title's anime, in
// the reader's language if the title has it.
export interface AfterAnimeChapters {
  language: MdLanguage | null;
  // one per season of the guide, in the same order
  stops: { here: boolean; past: { count: number; latest: number } | null }[];
}

// GET /api/after-anime/[id] — asked by /after-anime for the title in its
// panel only: doing it for the whole list would mean dozens of chapter
// lists from MangaDex per visit.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const guide = getAnimeGuide(id);
  if (!guide) return NextResponse.json({ error: "No anime guide for this title" }, { status: 404 });

  try {
    const locale = toMdLanguage(await getLocale());
    const feeds = await getReadableFeeds(await getManga(id, locale));
    // the same choice /after-anime/[id] makes when the button is pressed
    const language = pickLanguage(feeds.map((f) => f.language), undefined, locale);
    const feed = feeds.find((f) => f.language === language);
    const chapters = feed?.chapters ?? [];
    const answer: AfterAnimeChapters = {
      language: feed ? language : null,
      stops: guide.stops.map((stop) => ({
        here: findResume(chapters, stop).status === "ready",
        past: chaptersPast(chapters, stop),
      })),
    };
    return NextResponse.json(answer);
  } catch (err) {
    return mdErrorResponse("after-anime", err);
  }
}
