"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import SeasonButtons from "@/component/anime/SeasonButtons";

export interface SeasonOption {
  name: string;
  // "Continue from" + "Chapter 44"; null when there is nothing to open
  action: { lead: string; chapter: string } | null;
  href: string;
  // shown above the chapter, e.g. that the right one isn't here
  message: string | null;
}

// "I finished [Season 1] [Season 2]" and the chapter to read on from, which
// is the answer people came for, so it's the largest thing here. Every
// season's answer is already worked out by the server, so changing the
// season is instant.
//
// scrollFor: the #hash that points here. Links on /after-anime lead to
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
  const [index, setIndex] = useState(initial);
  const option = options[index] ?? options[options.length - 1];

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollFor && window.location.hash === `#${scrollFor}`) ref.current?.scrollIntoView({ block: "center" });
  }, [scrollFor]);

  return (
    <div ref={ref}>
      <SeasonButtons names={options.map((o) => o.name)} index={index} onChange={setIndex} />

      <div aria-live="polite" className="mt-3 pt-3 border-t border-fg/10">
        {option.message && <p className="mb-2 text-sm text-fg-secondary">{option.message}</p>}
        {option.action && (
          <Link
            href={option.href}
            // the link works out the chapter when followed; fetching that
            // ahead for every card on screen would flood MangaDex
            prefetch={false}
            rel="nofollow"
            className="group flex items-center justify-between gap-2 rounded-md"
          >
            <span className="min-w-0">
              <span className="block text-xs text-fg-secondary">{option.action.lead}</span>{" "}
              <span className="block text-lg lg:text-xl leading-tight text-fg group-hover:text-fg-hover font-(family-name:--font-display)">
                {option.action.chapter}
              </span>
            </span>
            <span className="grid place-items-center w-11 h-11 shrink-0 rounded-md bg-fg text-bg group-hover:bg-fg-hover transition-colors duration-200">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
