"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, RotateCw, Sparkle } from "lucide-react";
import { useTranslations } from "next-intl";
import MachineArt from "@/component/capsule/MachineArt";
import NoImagePlaceholder from "@/component/NoImagePlaceholder";
import SavedCover from "@/component/SavedCover";
import { inMachine, pickCapsule, remember, type CapsuleChoice, type CapsuleTitle } from "@/lib/capsule/pick";
import { GENRES, isGenreSlug } from "@/lib/genres";
import type { MdLanguage } from "@/lib/mangadex/types";

// Turn the crank and a capsule drops, shakes and opens on a random manga.
// The draw itself is instant (every title is already here); the steps
// below are only the show, and pressing again skips to the end of it.

type Step = "idle" | "turning" | "falling" | "shaking" | "open";
const SHOW: Partial<Record<Step, { ms: number; next: Step }>> = {
  turning: { ms: 750, next: "falling" },
  falling: { ms: 650, next: "shaking" },
  shaking: { ms: 850, next: "open" },
};

const RECENT_KEY = "yfgll_capsules";

function readRecent(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return []; // storage blocked, or not ours
  }
}

function saveRecent(ids: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids));
  } catch {
    // titles may repeat sooner, nothing worse
  }
}

// where the sparks around a gold capsule sit, and when each one lights up
const SPARKS = [
  "left-2 top-10 [animation-delay:0ms]",
  "right-3 top-4 [animation-delay:160ms]",
  "left-8 bottom-40 [animation-delay:320ms]",
  "right-6 bottom-48 [animation-delay:80ms]",
  "left-0 top-1/2 [animation-delay:240ms]",
  "right-0 top-1/3 [animation-delay:400ms]",
];

export default function CapsuleMachine({ titles, startLanguage }: { titles: CapsuleTitle[]; startLanguage: MdLanguage }) {
  const t = useTranslations("Capsule");
  const tGenre = useTranslations("Genres");
  const [choice, setChoice] = useState<CapsuleChoice>({ language: startLanguage, genre: null });
  const [step, setStep] = useState<Step>("idle");
  const [drawn, setDrawn] = useState<CapsuleTitle | null>(null);
  // the language it was drawn for: the choice can change afterwards
  const [drawnFor, setDrawnFor] = useState<CapsuleChoice["language"]>(startLanguage);
  // storage may be blocked; within a visit titles still shouldn't repeat
  const recent = useRef<string[] | null>(null);
  const crank = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLHeadingElement>(null);

  const inside = useMemo(() => inMachine(titles, choice), [titles, choice]);
  const genres = useMemo(() => {
    const here = new Set(inMachine(titles, { ...choice, genre: null }).flatMap((title) => title.genres));
    return GENRES.filter((g) => here.has(g.slug));
  }, [titles, choice]);

  useEffect(() => {
    const show = SHOW[step];
    if (!show) return;
    const timer = window.setTimeout(() => setStep(show.next), show.ms);
    return () => window.clearTimeout(timer);
  }, [step]);

  // Keyboard and screen reader users land on what came out.
  useEffect(() => {
    if (step === "open") result.current?.focus({ preventScroll: true });
  }, [step]);

  function draw() {
    recent.current ??= readRecent();
    const next = pickCapsule(inside, recent.current);
    if (!next) return;
    recent.current = remember(recent.current, next.id);
    saveRecent(recent.current);
    setDrawn(next);
    setDrawnFor(choice.language);
    if (next.coverUrl?.startsWith("/api/")) new Image().src = next.coverUrl; // ready by the time it opens
    setStep(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "open" : "turning");
  }

  function turnCrank() {
    if (step === "idle") draw();
    else setStep("open");
  }

  function drawAgain() {
    // this button is about to go; the crank takes the focus
    crank.current?.focus({ preventScroll: true });
    draw();
  }

  function setLanguage(language: CapsuleChoice["language"]) {
    setChoice((old) => {
      const kept = old.genre && inMachine(titles, { language, genre: old.genre }).length > 0;
      return { language, genre: kept ? old.genre : null };
    });
  }

  const running = step === "turning" || step === "falling" || step === "shaking";
  const covered = step === "shaking" || step === "open";
  const empty = inside.length === 0;

  return (
    <div>
      {/* The machine and what came out of it share one grid cell, so the
          page doesn't jump when a capsule opens. */}
      <div className="grid min-h-114">
        <div className="col-start-1 row-start-1 flex justify-center">
          <button
            ref={crank}
            type="button"
            onClick={turnCrank}
            disabled={empty}
            // out of reach once the result is on top of it
            tabIndex={step === "open" ? -1 : undefined}
            aria-hidden={step === "open" ? true : undefined}
            className="group self-start flex flex-col items-center gap-5 rounded-lg outline-none disabled:opacity-40"
          >
            <MachineArt
              motion={step === "turning" || step === "falling" ? step : "still"}
              gold={drawn?.gold}
              className={"h-90 w-auto transition-opacity duration-300 " + (covered ? "opacity-15" : "")}
            />
            <span
              className={
                "flex items-center justify-center gap-2 h-12 min-w-56 px-6 rounded-md bg-fg text-bg font-semibold group-enabled:group-hover:bg-fg-hover group-focus-visible:ring-2 group-focus-visible:ring-fg group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-bg transition-colors duration-200 " +
                // the result's own buttons sit here once it's open
                (step === "open" ? "invisible" : "")
              }
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              {running ? t("skip") : t("turn")}
            </span>
          </button>
        </div>

        {step === "shaking" && (
          <div className="col-start-1 row-start-1 z-10 flex items-center justify-center pointer-events-none pb-16">
            <div className="capsule-shake w-32 h-32 rounded-full overflow-hidden border-4 border-bg shadow-lg">
              <div className={"h-1/2 border-b-4 border-bg " + (drawn?.gold ? "bg-warning" : "bg-danger")} />
              <div className="h-1/2 bg-surface-hover" />
            </div>
          </div>
        )}

        {step === "open" && drawn && (
          <div className="relative col-start-1 row-start-1 z-10 flex flex-col items-center text-center capsule-reveal">
            {drawn.gold &&
              SPARKS.map((spot) => (
                <Sparkle
                  key={spot}
                  aria-hidden="true"
                  className={"capsule-spark absolute w-6 h-6 fill-warning text-warning " + spot}
                />
              ))}
            <Link
              href={drawn.href}
              rel={drawn.gold ? undefined : "nofollow"}
              tabIndex={-1}
              aria-hidden="true"
              className={
                "relative block w-43 aspect-2/3 rounded-lg overflow-hidden bg-surface shadow-lg ring-4 " +
                (drawn.gold ? "ring-warning" : "ring-danger")
              }
            >
              {drawn.coverUrl ? (
                <SavedCover key={drawn.id} src={drawn.coverUrl} alt="" sizes="172px" className="object-cover" />
              ) : (
                <NoImagePlaceholder />
              )}
            </Link>
            <p className={"mt-4 text-sm " + (drawn.gold ? "text-fg font-semibold" : "text-fg-secondary")}>
              {drawn.gold ? t("gold") : t("gotOne")}
            </p>
            <h2
              ref={result}
              tabIndex={-1}
              className="mt-1 text-xl leading-snug text-fg line-clamp-2 wrap-anywhere outline-none font-(family-name:--font-display)"
            >
              {drawn.title}
            </h2>
            <div className="flex w-full max-w-sm gap-2 mt-4">
              <Link
                href={drawn.gold ? drawn.readHref : `${drawn.readHref}?lang=${drawnFor}`}
                // finding a MangaDex title's first chapter takes requests:
                // only when it's asked for
                prefetch={false}
                rel={drawn.gold ? undefined : "nofollow"}
                className="flex-1 flex items-center justify-center gap-2 h-11 px-3 rounded-md bg-fg text-bg text-sm font-semibold hover:bg-fg-hover transition-colors duration-200"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                {t("startReading")}
              </Link>
              <button
                type="button"
                onClick={drawAgain}
                disabled={empty}
                className="flex-1 flex items-center justify-center gap-2 h-11 px-3 rounded-md border border-fg/25 bg-bg text-fg text-sm font-medium hover:border-fg/60 transition-colors duration-200 disabled:opacity-40"
              >
                <RotateCw className="w-4 h-4" aria-hidden="true" />
                {t("again")}
              </button>
            </div>
            <Link
              href={drawn.href}
              rel={drawn.gold ? undefined : "nofollow"}
              className="mt-1 px-3 py-2.5 text-sm text-fg-secondary underline underline-offset-4 hover:text-fg"
            >
              {t("details")}
            </Link>
          </div>
        )}
      </div>

      {/* What's in the machine. Applies to the next draw. */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-3 mt-6">
        <div role="group" aria-label={t("languageLabel")} className="flex items-center h-10 p-0.5 rounded-full border border-border bg-surface">
          {(["all", "th", "en"] as const).map((language) => (
            <button
              key={language}
              type="button"
              aria-pressed={choice.language === language}
              onClick={() => setLanguage(language)}
              className={
                "h-full px-3.5 rounded-full text-sm transition-colors duration-200 " +
                (choice.language === language ? "bg-fg text-bg font-medium" : "text-fg-secondary hover:text-fg")
              }
            >
              {language === "all" ? t("allLanguages") : language === "th" ? "ไทย" : "English"}
            </button>
          ))}
        </div>
        <select
          aria-label={t("genreLabel")}
          value={choice.genre ?? ""}
          onChange={(e) => {
            const genre = isGenreSlug(e.target.value) ? e.target.value : null;
            setChoice((old) => ({ ...old, genre }));
          }}
          className="h-10 px-3 rounded-full border border-border bg-surface text-sm text-fg"
        >
          <option value="">{t("anyGenre")}</option>
          {genres.map((g) => (
            <option key={g.slug} value={g.slug}>
              {tGenre(g.slug)}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-3 text-center text-sm text-fg-muted" aria-live="polite">
        {empty ? t("empty") : t("inside", { count: inside.length })}
      </p>
    </div>
  );
}
