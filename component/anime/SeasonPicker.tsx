"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { useTranslations } from "next-intl";

export interface SeasonOption {
  name: string;
  // "Continue from chapter 44"; null when there is nothing to open
  button: string | null;
  href: string;
  // shown above the button, e.g. that the chapter isn't here
  message: string | null;
}

// "I finished [Season 2]" and the button for where to read on. Every
// season's answer is already worked out by the server, so changing the
// season is instant.
//
// scrollFor: the #hash that points here. Buttons on /after-anime lead to
// it when a chapter is missing, through a redirect while the page is still
// loading in, and the browser's own jump to a hash doesn't survive that.
export default function SeasonPicker({
  options,
  initial,
  scrollFor,
}: {
  options: SeasonOption[];
  initial: number;
  scrollFor?: string;
}) {
  const t = useTranslations("AfterAnime");
  const id = useId();
  const [index, setIndex] = useState(initial);
  const option = options[index] ?? options[options.length - 1];

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollFor && window.location.hash === `#${scrollFor}`) ref.current?.scrollIntoView({ block: "center" });
  }, [scrollFor]);

  return (
    <div ref={ref} className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2 text-sm">
        <label htmlFor={options.length > 1 ? id : undefined} className="shrink-0 text-fg-secondary">
          {t("finished")}
        </label>
        {options.length > 1 ? (
          <select
            id={id}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            // text-base on phones: iOS zooms the page into anything smaller
            className="min-w-0 flex-1 h-10 px-2.5 rounded-md bg-bg border border-border text-base sm:text-sm text-fg focus:outline-none focus:border-fg-secondary transition-colors duration-200"
          >
            {options.map((o, i) => (
              <option key={i} value={i}>
                {o.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="min-w-0 h-10 flex items-center text-fg">{option.name}</span>
        )}
      </div>

      <div aria-live="polite" className="flex flex-col gap-2.5">
        {option.message && <p className="text-sm text-fg-secondary">{option.message}</p>}
        {option.button && (
          <Link
            href={option.href}
            // the link works out the chapter when followed; fetching that
            // ahead for every card on screen would flood MangaDex
            prefetch={false}
            rel="nofollow"
            className="flex items-center justify-center gap-2 min-h-11 px-2 py-2 rounded-md bg-fg text-bg text-sm font-semibold text-center hover:bg-fg-hover transition-colors duration-200"
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            {option.button}
          </Link>
        )}
      </div>
    </div>
  );
}
