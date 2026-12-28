import { Compass, Heart, Home, Tv } from "lucide-react";
import { useTranslations } from "next-intl";

// The main pages, shared by the top bar and the phones' bottom bar.
export const navItems = [
  { href: "/", labelKey: "home", icon: Home },
  // /search with no query is the browse-all listing (genre/status/sort);
  // the search icon on the right goes to the same page, ready to type.
  { href: "/search", labelKey: "browse", icon: Compass },
  { href: "/after-anime", labelKey: "afterAnime", icon: Tv },
  { href: "/favorites", labelKey: "favorites", icon: Heart },
] as const;

// Browse (/search) lists MangaDex titles too, so it stays lit on their
// title pages (/browse/[id]); the other items are single pages.
export function isActiveItem(pathname: string, href: string) {
  return href === "/search" ? pathname === href || pathname.startsWith("/browse/") : pathname === href;
}

// With something new, Favorites opens straight on the Updates tab.
export const navHref = (href: string, hasNew: boolean) =>
  href === "/favorites" && hasNew ? "/favorites?tab=updates" : href;

// Red "something new" dot beside the Favorites link. The count itself is
// spelled out for screen readers only.
export function NewDot({ count, className = "" }: { count: number; className?: string }) {
  const t = useTranslations("Nav");
  return (
    <>
      <span aria-hidden="true" className={"w-2 h-2 rounded-full bg-red-600 " + className} />
      <span className="sr-only">
        {" "}
        {t("newChapters", { count })}
      </span>
    </>
  );
}
