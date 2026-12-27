// Builds lib/anime/guides.json — where the anime of each catalogue title
// starts and ends in the manga.
//
//   bun scripts/build-anime-guides.ts
//
// Run it after scripts/build-mangadex-catalogue.ts, and now and then for
// new seasons; check the diff, commit. Takes a few minutes: one request
// per title, slowly.
//
// The data comes from MangaBaka (https://mangabaka.org), licensed
// CC BY-NC-SA 4.0. Their terms ask for visible credit, no commercial
// use, and no copying of large parts of the database through the API —
// this asks only about the titles Browse lists.

import { writeFileSync } from "node:fs";
import { parseGuide } from "../lib/anime/guide";
import catalogue from "../lib/mangadex/catalogue.json";
import { mdFetch } from "../lib/mangadex/client";
import { MD_CONTENT_RATINGS, type RawCollection, type RawManga } from "../lib/mangadex/types";

const OUT = new URL("../lib/anime/guides.json", import.meta.url);
const PAUSE_MS = 700;
const MAX_TRIES = 5;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface BakaSeries {
  id: number;
  anime: { start: string | null; end: string | null } | null;
}

// MangaBaka's entry for a title, found by its AniList or MyAnimeList id.
async function lookUp(path: string): Promise<BakaSeries | null> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://api.mangabaka.org/v1/source/${path}`, {
      headers: { "User-Agent": "anime-guide-builder/1.0", Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return ((await res.json()) as { data?: { series?: BakaSeries[] } }).data?.series?.[0] ?? null;
    if (res.status === 404) return null;
    // Anything else stops the build in the end: a title skipped because of
    // a busy server would silently lose its guide.
    if (attempt === MAX_TRIES) throw new Error(`MangaBaka answered ${res.status} for ${path}`);
    await sleep((Number(res.headers.get("retry-after")) || 10 * attempt) * 1000);
  }
}

const ids = [...new Set([...catalogue.all, ...catalogue.en, ...catalogue.th])];
const titles: RawManga[] = [];
for (let i = 0; i < ids.length; i += 100) {
  const page = await mdFetch<RawCollection<RawManga>>("/manga", {
    ids: ids.slice(i, i + 100),
    limit: 100,
    contentRating: MD_CONTENT_RATINGS,
  });
  titles.push(...(page.data ?? []));
}
console.log(`${titles.length} of ${ids.length} titles loaded`);

const guides: Record<string, { url: string; start: string | null; end: string | null }> = {};
for (const [i, title] of titles.entries()) {
  const { al, mal } = title.attributes.links ?? {};
  const path = al ? `anilist/${al}` : mal ? `my-anime-list/${mal}` : null;
  if (!path) continue;
  const series = await lookUp(path);
  const { start = null, end = null } = series?.anime ?? {};
  if (series && parseGuide(start, end).stops.length > 0) {
    guides[title.id] = { url: `https://mangabaka.org/${series.id}`, start, end };
  }
  if ((i + 1) % 25 === 0) console.log(`${i + 1} checked, ${Object.keys(guides).length} guides`);
  await sleep(PAUSE_MS);
}

writeFileSync(
  OUT,
  JSON.stringify(
    {
      source: "MangaBaka, https://mangabaka.org",
      license: "CC BY-NC-SA 4.0, https://creativecommons.org/licenses/by-nc-sa/4.0/",
      generatedAt: new Date().toISOString(),
      // sorted, so a re-run's diff shows only what changed
      guides: Object.fromEntries(Object.entries(guides).sort(([a], [b]) => a.localeCompare(b))),
    },
    null,
    2,
  ) + "\n",
);
console.log(`wrote ${Object.keys(guides).length} guides`);
