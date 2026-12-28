import type { GenreSlug } from "@/lib/genres";
import type { MdLanguage } from "@/lib/mangadex/types";

// The capsule machine's rules, as plain functions so they can be tested
// without a browser.

export interface CapsuleTitle {
  id: string;
  title: string;
  coverUrl: string | null;
  // its own page, and where "Start reading" goes
  href: string;
  readHref: string;
  genres: GenreSlug[];
  // which chapter languages it can be drawn for
  languages: MdLanguage[];
  // the site's own manga: the rare gold capsule
  gold: boolean;
}

export interface CapsuleChoice {
  language: MdLanguage | "all";
  genre: GenreSlug | null;
}

export const GOLD_CHANCE = 0.1;
// How many drawn titles are remembered, so they aren't drawn again soon.
export const REMEMBERED = 40;
// ...but never more than this share of what is in the machine: a genre
// with four titles must still have something left to give.
const REMEMBERED_SHARE = 0.75;

export function inMachine(titles: readonly CapsuleTitle[], { language, genre }: CapsuleChoice): CapsuleTitle[] {
  return titles.filter(
    (t) => (language === "all" || t.languages.includes(language)) && (genre === null || t.genres.includes(genre)),
  );
}

// `recent` is what was drawn before, oldest first. Null only when the
// machine is empty.
export function pickCapsule(
  titles: readonly CapsuleTitle[],
  recent: readonly string[],
  random: () => number = Math.random,
): CapsuleTitle | null {
  const ids = new Set(titles.map((t) => t.id));
  const keepOut = Math.min(REMEMBERED, Math.floor(titles.length * REMEMBERED_SHARE));
  const drawn = recent.filter((id) => ids.has(id));
  const out = new Set(keepOut > 0 ? drawn.slice(-keepOut) : []);

  const left = titles.filter((t) => !out.has(t.id));
  const gold = left.filter((t) => t.gold);
  const plain = left.filter((t) => !t.gold);
  const from = plain.length === 0 || (gold.length > 0 && random() < GOLD_CHANCE) ? gold : plain;
  return from[Math.floor(random() * from.length)] ?? null;
}

// The list to remember after drawing `id`: each title once, newest last.
export function remember(recent: readonly string[], id: string): string[] {
  return [...recent.filter((r) => r !== id), id].slice(-REMEMBERED);
}
