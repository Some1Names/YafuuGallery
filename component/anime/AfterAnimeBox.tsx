import { useTranslations } from "next-intl";
import GuideCredit from "@/component/anime/GuideCredit";
import SeasonPicker, { type SeasonOption } from "@/component/anime/SeasonPicker";
import { seasonName } from "@/component/anime/season-name";
import { findResume, resumeNumber, type AnimeStop } from "@/lib/anime/guide";

interface Chapter {
  id: string;
  number: string | null;
}

// "Watched the anime?" on a title page: which season, and the chapter to
// continue with out of the chapters this page lists.
export default function AfterAnimeBox({
  stops,
  notes = [],
  sourceUrl = null,
  chapters,
  chapterHref,
  language = null,
  otherLanguages = [],
  initial,
}: {
  stops: AnimeStop[];
  notes?: string[];
  // null: the author entered it, so there is no source to credit
  sourceUrl?: string | null;
  // in reading order
  chapters: Chapter[];
  // where a chapter opens, up to its id: "/read/"
  chapterHref: string;
  // the name of the chapters' language, when the page lists one at a time
  language?: string | null;
  // the title's chapters in its other languages: better the right chapter
  // in one of those than a jump far ahead in this one
  otherLanguages?: { name: string; chapters: Chapter[] }[];
  initial: number;
}) {
  const t = useTranslations("AfterAnime");

  const options = stops.map((stop): SeasonOption => {
    const name = seasonName(stop, t);
    const wanted = String(resumeNumber(stop));
    const missing = language ? t("missingIn", { chapter: wanted, language }) : t("missing", { chapter: wanted });
    const resume = findResume(chapters, stop);

    if (resume.status !== "ready") {
      for (const other of otherLanguages) {
        const there = findResume(other.chapters, stop);
        if (there.status !== "ready") continue;
        return {
          name,
          action: {
            lead: t("readInLead", { language: other.name }),
            chapter: t("chapter", { chapter: there.chapter.number ?? wanted }),
          },
          href: chapterHref + there.chapter.id,
          message: missing,
        };
      }
    }
    if (resume.status === "none") return { name, action: null, href: "", message: missing };

    const chapter = t("chapter", { chapter: resume.chapter.number ?? wanted });
    const href = chapterHref + resume.chapter.id;
    return resume.status === "ready"
      ? { name, action: { lead: t("continueLead"), chapter }, href, message: stop.partway ? t("partway") : null }
      : { name, action: { lead: t("nextLead"), chapter }, href, message: missing };
  });

  return (
    <section
      id="after-anime"
      aria-labelledby="after-anime-heading"
      className="p-4 rounded-md bg-surface border border-border scroll-mt-24"
    >
      <h2 id="after-anime-heading" className="mb-3 text-base text-fg font-(family-name:--font-display)">
        {t("boxTitle")}
      </h2>
      <SeasonPicker options={options} initial={initial} scrollFor="after-anime" />
      {notes.length > 0 && (
        <p className="mt-3 text-sm text-fg-secondary wrap-anywhere">
          {t("notes")} <span lang="en">{notes.join(". ")}</span>
        </p>
      )}
      {sourceUrl && <GuideCredit href={sourceUrl} className="mt-3" />}
    </section>
  );
}
