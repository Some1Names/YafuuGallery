import { prisma } from "@/lib/prisma";
import { knownGenres } from "@/lib/genres";
import { getCatalogue } from "@/lib/mangadex/queries";
import { MD_LANGUAGES, type MdLanguage } from "@/lib/mangadex/types";
import type { CapsuleTitle } from "./pick";

async function ownTitles(): Promise<CapsuleTitle[]> {
  const manga = await prisma.manga.findMany({
    // only what can be read right away
    where: { chapters: { some: { translations: { some: {} } } } },
    select: {
      id: true,
      manga_title: true,
      cover_image_url: true,
      genres: true,
      chapters: {
        where: { translations: { some: {} } },
        orderBy: { chapter_number: "asc" },
        select: { id: true, translations: { select: { language: true } } },
      },
    },
  });
  return manga.map((m) => {
    const languages = new Set<string>(m.chapters.flatMap((c) => c.translations.map((t) => t.language)));
    return {
      id: m.id,
      title: m.manga_title,
      coverUrl: m.cover_image_url,
      href: `/manga/titles/${m.id}`,
      readHref: `/viewer/${m.chapters[0].id}`,
      genres: knownGenres(m.genres),
      languages: MD_LANGUAGES.filter((l) => languages.has(l)),
      gold: true,
    };
  });
}

async function mdTitles(locale: MdLanguage): Promise<CapsuleTitle[]> {
  try {
    return (await getCatalogue(locale)).map(({ manga, genres }) => ({
      id: manga.id,
      title: manga.title,
      coverUrl: manga.coverUrl,
      href: `/browse/${manga.id}`,
      readHref: `/capsule/${manga.id}`,
      genres,
      languages: manga.languages,
      gold: false,
    }));
  } catch (err) {
    console.error("[capsule] MangaDex titles unavailable:", err);
    return [];
  }
}

// Everything in the capsule machine. Without MangaDex, just our own.
export async function loadCapsuleTitles(locale: MdLanguage): Promise<CapsuleTitle[]> {
  const [own, md] = await Promise.all([ownTitles(), mdTitles(locale)]);
  return [...own, ...md];
}
