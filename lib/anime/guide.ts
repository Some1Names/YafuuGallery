// "I finished the anime — which chapter do I read next?" Pure functions:
// from MangaBaka's text about an anime to its seasons, and from a season
// plus a chapter list to the chapter to open. No fetching here.

export interface AnimeStop {
  // as the source names it: "S1", "S2P2", "Reze Movie"; null when the
  // anime is one season with no name
  label: string | null;
  // the last chapter it covers
  chapter: number;
  // it stops inside that chapter rather than at its end
  partway: boolean;
}

// The source writes one string for all seasons, e.g.
//   "Vol 5, Chap 43 (S1) / Vol 11, Chap 94 (S2) Skips Chap 90"
const BETWEEN_SEASONS = /\s*\/\s*(?=Vol\b|Chap\b|TBA\b)/;
const SEASON = /^(?:Vol \d+(?:\.\d+)?,?\s*)?Chap (\d+(?:\.\d+)?)(\s+Page \d+)?\s*(?:\(([^)]*)\))?\s*(.*)$/;
// Brackets hold either the season's name or a remark about it.
const REMARK = /^(?:Skip|Partly|As of|Abridged|Manga|Both|All|Out of)/i;

const parts = (text: string | null) => (text ?? "").trim().split(BETWEEN_SEASONS);

export function parseGuide(start: string | null, end: string | null): { stops: AnimeStop[]; notes: string[] } {
  const starts = new Set<number>();
  for (const part of parts(start)) {
    const match = SEASON.exec(part);
    if (match) starts.add(Number(match[1]));
  }

  const stops: AnimeStop[] = [];
  const notes = new Set<string>();
  for (const part of parts(end)) {
    const match = SEASON.exec(part);
    if (!match) continue; // "TBA", or a volume with no chapter
    const chapter = Number(match[1]);
    const inBrackets = match[3]?.trim() || null;
    const isRemark = inBrackets !== null && REMARK.test(inBrackets);

    if (isRemark) notes.add(inBrackets);
    const rest = match[4].replace(/^-\s*/, "").trim();
    if (rest) notes.add(rest);

    stops.push({
      label: isRemark ? null : inBrackets,
      chapter,
      // the next season starting on the same chapter means this one
      // didn't finish it
      partway: match[2] !== undefined || (chapter > 1 && starts.has(chapter)),
    });
  }
  return { stops, notes: [...notes] };
}

// The chapter to continue with, as a number: after 43 comes 44, after
// 69.5 comes 70, and a chapter the anime left unfinished is read again.
export function resumeNumber(stop: AnimeStop): number {
  return stop.partway ? stop.chapter : Math.floor(stop.chapter) + 1;
}

export type Resume<T> =
  // the chapter to continue with
  | { status: "ready"; chapter: T }
  // it isn't in the list; this is the first one after it
  | { status: "later"; chapter: T }
  // the list has nothing that far
  | { status: "none" };

// Finds where to continue in a list of chapters. It goes by chapter
// number, not by place in the list: a few mislabelled volumes can leave
// MangaDex's chapters slightly out of order.
export function findResume<T extends { number: string | null }>(chapters: readonly T[], stop: AnimeStop): Resume<T> {
  const wanted = resumeNumber(stop);
  // "12a" counts as 12; "Extra" and unnumbered chapters are skipped
  const numberOf = (c: T) => Number.parseFloat(c.number ?? "");
  let chapter: T | null = null;
  for (const c of chapters) {
    // strictly smaller: of several uploads of one chapter, the first
    if (numberOf(c) >= wanted && (!chapter || numberOf(c) < numberOf(chapter))) chapter = c;
  }
  if (!chapter) return { status: "none" };
  // Some groups split a chapter: 44.1 is where 44 begins. (44.5 on its
  // own is usually an extra, so that one doesn't count as 44.)
  return { status: numberOf(chapter) < wanted + 0.15 ? "ready" : "later", chapter };
}

// Which season ?watched= asks for: its position in the list, else the
// latest one.
export function pickStop(raw: string | string[] | undefined, count: number): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const index = value && /^\d+$/.test(value) ? Number(value) : -1;
  return index >= 0 && index < count ? index : count - 1;
}

// "S2P1" as season 2, part 1, with whatever follows it ("+ OVA"). null:
// a name to show as it is ("Reze Movie").
export function readSeason(label: string): { season: number; part: number | null; rest: string } | null {
  const match = /^S(\d*)(?:P(\d+))?(?![A-Za-z0-9])\s*(.*)$/.exec(label);
  if (!match) return null;
  // the source has a bare "S" for a first season
  return { season: Number(match[1] || 1), part: match[2] ? Number(match[2]) : null, rest: match[3] };
}

// How much there is to read past a stop: how many numbered chapters, and
// the last one's number. Half chapters and second uploads of a chapter
// don't add to the count.
export function chaptersPast(chapters: readonly { number: string | null }[], stop: AnimeStop): { count: number; latest: number } | null {
  const from = resumeNumber(stop);
  const numbers = new Set<number>();
  for (const c of chapters) {
    const number = Math.floor(Number.parseFloat(c.number ?? ""));
    if (number >= from) numbers.add(number);
  }
  return numbers.size > 0 ? { count: numbers.size, latest: Math.max(...numbers) } : null;
}

// Whether the source's remarks say the anime left things out or told them
// differently, rather than something neutral ("As of EP 9").
export function changesStory(notes: readonly string[]): boolean {
  return notes.some((note) => /\bskip|abridged|different|out of order/i.test(note));
}
