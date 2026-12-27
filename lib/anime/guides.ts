import { catalogueIds } from "@/lib/mangadex/catalogue";
import { parseGuide, type AnimeStop } from "./guide";
import file from "./guides.json";

// Anime guides for the MangaDex titles Browse lists, collected ahead of
// time by scripts/build-anime-guides.ts (see there for how to refresh).
// The data is MangaBaka's, under CC BY-NC-SA 4.0: every page showing it
// must credit them (component/anime/GuideCredit), and it may not be used
// commercially.

export interface AnimeGuide {
  // oldest season first, never empty
  stops: AnimeStop[];
  // remarks about the adaptation, in English as the source wrote them
  notes: string[];
  // the title's page on MangaBaka
  sourceUrl: string;
}

const entries = file.guides as Record<string, { url: string; start: string | null; end: string | null }>;

// null: no anime, or nothing known about where it ends.
export function getAnimeGuide(mangadexId: string): AnimeGuide | null {
  const entry = Object.hasOwn(entries, mangadexId) ? entries[mangadexId] : null;
  if (!entry) return null;
  const { stops, notes } = parseGuide(entry.start, entry.end);
  return stops.length > 0 ? { stops, notes, sourceUrl: entry.url } : null;
}

// Every title with a guide, most followed first as far as the catalogue
// says. At most 100: MangaDex takes no more ids than that in one request.
export function guideIds(): string[] {
  const listed = [...catalogueIds("all"), ...catalogueIds("en"), ...catalogueIds("th")];
  return [...new Set(listed)].filter((id) => getAnimeGuide(id) !== null).slice(0, 100);
}
