import type { ReactNode } from "react";

// One card's place in a HomeRow. The width leaves the last card on a
// phone partly cut off, which is what says "swipe".
export default function HomeRowItem({ children }: { children: ReactNode }) {
  return <li className="w-[37vw] max-w-40 sm:w-40 md:w-44 md:max-w-none shrink-0 snap-start">{children}</li>;
}

// Blank cards while a row loads.
export function HomeRowSkeleton() {
  return Array.from({ length: 7 }, (_, i) => (
    <HomeRowItem key={i}>
      <div aria-hidden="true" className="flex flex-col gap-2">
        <span className="shimmer block w-full aspect-2/3 rounded-lg" />
        <span className="shimmer block h-4 w-3/4 rounded-sm" />
      </div>
    </HomeRowItem>
  ));
}
