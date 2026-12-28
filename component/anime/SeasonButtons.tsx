"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";

// "I finished [Season 1] [Season 2]". An anime with a single season has
// nothing to choose, so that one is just named.
export default function SeasonButtons({
  names,
  index,
  onChange,
}: {
  names: string[];
  index: number;
  onChange: (index: number) => void;
}) {
  const t = useTranslations("AfterAnime");
  const group = useId();

  if (names.length <= 1) {
    return (
      <p className="text-sm text-fg-secondary">
        {t("finished")} <span className="text-fg">{names[0]}</span>
      </p>
    );
  }
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm text-fg-secondary">{t("finished")}</legend>
      {/* no title has more than a handful of seasons */}
      <div className="flex flex-wrap gap-1.5">
        {names.map((name, i) => (
          <label
            key={i}
            className="relative flex items-center min-h-10 sm:min-h-9 px-2.5 py-1 rounded-md border border-fg/20 text-sm text-fg-secondary hover:border-fg/50 hover:text-fg has-checked:border-fg has-checked:bg-fg has-checked:text-bg has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg transition-colors duration-200"
          >
            <input type="radio" name={group} checked={i === index} onChange={() => onChange(i)} className="sr-only" />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
