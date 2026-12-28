"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";

// "I finished [Season 1] [Season 2]". An anime with a single season has
// nothing to choose, so that one is just named, in the same space.
export default function SeasonButtons({
  names,
  index,
  onChange,
  oneRow = false,
}: {
  names: string[];
  index: number;
  onChange: (index: number) => void;
  // below desktop, scroll sideways rather than take a second row
  oneRow?: boolean;
}) {
  const t = useTranslations("AfterAnime");
  const group = useId();

  if (names.length <= 1) {
    return (
      <p className="text-sm text-fg-secondary">
        <span className="block mb-1.5">{t("finished")}</span>{" "}
        <span className="flex items-center min-h-10 sm:min-h-9 text-base text-fg">{names[0]}</span>
      </p>
    );
  }
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm text-fg-secondary">{t("finished")}</legend>
      {/* no title has more than a handful of seasons */}
      <div className={oneRow ? "flex lg:flex-wrap gap-1.5 -mx-4 px-4 sm:-mx-6 sm:px-6 -my-1 py-1 overflow-x-auto lg:overflow-visible lg:m-0 lg:p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "flex flex-wrap gap-1.5"}>
        {names.map((name, i) => (
          <label
            key={i}
            className="relative shrink-0 flex items-center min-h-10 sm:min-h-9 px-2.5 py-1 rounded-md border border-fg/20 text-sm text-fg-secondary hover:border-fg/50 hover:text-fg has-checked:border-fg has-checked:bg-fg has-checked:text-bg has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg transition-colors duration-200"
          >
            <input type="radio" name={group} checked={i === index} onChange={() => onChange(i)} className="sr-only" />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
