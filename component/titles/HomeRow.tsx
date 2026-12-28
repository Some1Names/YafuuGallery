"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

// One row of the home page: a heading with "See all", and cards that
// scroll sideways. Phones swipe (the row runs to the screen edges, so a
// cut-off card shows there is more); a mouse gets a pair of arrows, shown
// only when the cards don't all fit.
export default function HomeRow({
  title,
  link = null,
  children,
}: {
  title: string;
  link?: { href: string; label: string } | null;
  // <li> items (HomeRowItem)
  children: ReactNode;
}) {
  const t = useTranslations("Home");
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    // 2px of slack: scrollLeft is fractional on scaled screens
    const measure = () =>
      setEdges({ start: row.scrollLeft < 2, end: row.scrollLeft + row.clientWidth > row.scrollWidth - 2 });
    measure();
    row.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => {
      row.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [children]);

  function page(direction: 1 | -1) {
    const row = ref.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row?.scrollBy({ left: direction * row.clientWidth * 0.85, behavior: reduced ? "auto" : "smooth" });
  }

  const arrow =
    "w-9 h-9 flex items-center justify-center rounded-full border border-border bg-surface text-fg-secondary transition-colors duration-200 enabled:hover:text-fg enabled:hover:border-fg-secondary disabled:opacity-40";

  return (
    <section className="px-6 md:px-8 pt-8 sm:pt-10">
      <div className="max-w-350 mx-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="min-w-0 text-xl sm:text-2xl text-fg font-(family-name:--font-display)">{title}</h2>
          <div className="flex items-center gap-4 shrink-0">
            {link && (
              <Link
                href={link.href}
                // py/-my: a 40px-tall tap area without adding height
                className="whitespace-nowrap py-2.5 -my-2.5 text-sm text-fg-secondary hover:text-fg transition-colors duration-200"
              >
                {link.label} <span aria-hidden="true">→</span>
              </Link>
            )}
            {!(edges.start && edges.end) && (
              <div className="hidden md:flex gap-2">
                <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label={t("scrollBack", { row: title })} className={arrow}>
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => page(1)} disabled={edges.end} aria-label={t("scrollOn", { row: title })} className={arrow}>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        <ul
          ref={ref}
          // py/-my: room for a card's hover zoom, which the scroll box clips
          className="flex gap-3 sm:gap-4 md:gap-5 -mx-6 px-6 scroll-px-6 md:mx-0 md:px-0 md:scroll-px-0 py-2 -my-2 overflow-x-auto overscroll-x-contain snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </ul>
      </div>
    </section>
  );
}
