import type { ReactNode } from "react";

// One card's place in a HomeRow. The width leaves the last card on a
// phone partly cut off, which is what says "swipe".
export default function HomeRowItem({ children }: { children: ReactNode }) {
  return <li className="w-[37vw] max-w-40 sm:w-40 md:w-44 md:max-w-none shrink-0 snap-start">{children}</li>;
}

// Blank cards while a row loads.
export function HomeRowSkeleton({ square = false }: { square?: boolean }) {
  return Array.from({ length: 7 }, (_, i) => (
    <HomeRowItem key={i}>
      <div aria-hidden="true" className="flex flex-col gap-2">
        <span className={"shimmer block w-full rounded-lg " + (square ? "aspect-square" : "aspect-2/3")} />
        {/* the Continue reading cards have their text on the picture */}
        {!square && <span className="shimmer block h-4 w-3/4 rounded-sm" />}
      </div>
    </HomeRowItem>
  ));
}
