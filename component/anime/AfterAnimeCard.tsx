import Link from "next/link";
import NoImagePlaceholder from "@/component/NoImagePlaceholder";
import SeasonPicker, { type SeasonOption } from "@/component/anime/SeasonPicker";

// One title on /after-anime: cover, name, and the season picker.
export default function AfterAnimeCard({
  title,
  titleHref,
  coverUrl,
  options,
  notes = [],
}: {
  title: string;
  titleHref: string;
  coverUrl: string | null;
  options: SeasonOption[];
  notes?: string[];
}) {
  return (
    <li className="flex gap-4 p-3 rounded-md bg-surface/95 border border-border min-w-0">
      {/* the title beside it is the same link, so this one stays out of
          the keyboard's and screen reader's way */}
      <Link
        href={titleHref}
        tabIndex={-1}
        aria-hidden="true"
        className="relative w-24 sm:w-28 aspect-2/3 shrink-0 self-start rounded-sm overflow-hidden bg-surface"
      >
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <NoImagePlaceholder />
        )}
      </Link>
      <div className="min-w-0 flex-1 flex flex-col">
        <h2 className="mb-1 text-base font-bold leading-snug">
          <Link href={titleHref} className="line-clamp-2 wrap-anywhere text-fg hover:text-fg-hover">
            {title}
          </Link>
        </h2>
        {notes.length > 0 && (
          <p lang="en" title={notes.join(". ")} className="mb-1 text-xs text-fg-muted line-clamp-2 wrap-anywhere">
            {notes.join(". ")}
          </p>
        )}
        <div className="mt-auto">
          <SeasonPicker options={options} initial={options.length - 1} />
        </div>
      </div>
    </li>
  );
}
