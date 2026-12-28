import type { ReactNode } from "react";

// The page of one manga, for the site's own (/manga/titles/[id]) and
// MangaDex's (/browse/[id]) alike.
//
// Phones: the cover sits beside the heading, then the actions, details,
// extras and chapters below each other. From sm up the cover, actions and
// extras are a left column that stays in view down a long chapter list
// (only where the window is tall enough to hold it), and the rest is on
// the right. The left column is `max-sm:contents`: on phones its parts
// join the page's grid themselves, so each exists only once.
export default function TitleLayout({
  backdrop,
  cover,
  heading,
  actions,
  details,
  extras = null,
  chapters,
}: {
  // a picture behind the top of the page, faded to a texture; `blur` for
  // a cover, which would be stretched far past its size
  backdrop: { url: string; blur: boolean } | null;
  // fills a 2:3 box
  cover: ReactNode;
  heading: ReactNode;
  actions: ReactNode;
  details: ReactNode;
  extras?: ReactNode;
  chapters: ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-bg text-fg">
      {backdrop && (
        // masked, not covered by a gradient: a cover-up leaves a hairline
        // at the bottom edge on screens with fractional scaling
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-72 md:h-96 overflow-hidden mask-[linear-gradient(to_bottom,black,transparent)]"
        >
          <div
            className={"absolute inset-0 bg-cover bg-center " + (backdrop.blur ? "scale-125 blur-2xl" : "")}
            style={{ backgroundImage: `url(${JSON.stringify(backdrop.url)})` }}
          />
          {/* the page's own colour over it, so text keeps its contrast in
              both themes whatever the picture is */}
          <div className="absolute inset-0 bg-bg/70" />
        </div>
      )}

      <div
        className={
          "relative max-w-350 mx-auto px-6 md:px-8 pt-6 sm:pt-10 pb-8 grid items-start gap-x-4 gap-y-5 " +
          "grid-cols-[7rem_minmax(0,1fr)] sm:grid-cols-[13rem_minmax(0,1fr)] md:grid-cols-[16rem_minmax(0,1fr)] " +
          "sm:gap-x-8 md:gap-x-10 sm:grid-rows-[auto_auto_1fr]"
        }
      >
        <div className="max-sm:contents sm:row-span-3 sm:flex sm:flex-col sm:gap-5 [@media(min-height:800px)]:sm:sticky sm:top-24">
          <div className="relative w-full aspect-2/3 rounded-lg overflow-hidden bg-surface shadow-lg max-sm:order-1">
            {cover}
          </div>
          <div className="max-sm:order-3 max-sm:col-span-2">{actions}</div>
          {extras && <div className="max-sm:order-5 max-sm:col-span-2">{extras}</div>}
        </div>

        <div className="min-w-0 max-sm:order-2">{heading}</div>
        <div className="min-w-0 max-sm:order-4 max-sm:col-span-2">{details}</div>
        <div className="min-w-0 max-sm:order-6 max-sm:col-span-2 sm:mt-3">{chapters}</div>
      </div>
    </div>
  );
}

// A title in the display face, smaller the longer it is: some run past a
// hundred letters, which at full size filled a phone's first screen.
export function TitleHeading({ children }: { children: string }) {
  const size =
    children.length > 60
      ? "text-lg sm:text-2xl md:text-3xl"
      : children.length > 28
        ? "text-xl sm:text-3xl md:text-4xl"
        : "text-2xl sm:text-4xl md:text-5xl";
  return (
    <h1 className={`${size} leading-tight sm:leading-tight md:leading-tight wrap-anywhere font-(family-name:--font-display)`}>
      {children}
    </h1>
  );
}
