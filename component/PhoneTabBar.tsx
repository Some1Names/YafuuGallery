"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { NewDot, isActiveItem, navHref, navItems } from "@/component/nav-items";

// The main pages along the bottom of a phone's screen, one tap away and in
// reach of a thumb. Only in the (main) layout, so never over the reader.
// The layout leaves room for it below the footer.
export default function PhoneTabBar({ newChapterCount = 0 }: { newChapterCount?: number }) {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const hasNew = newChapterCount > 0;

  return (
    <nav
      aria-label={t("mainPages")}
      className="md:hidden fixed inset-x-0 bottom-0 z-30 flex bg-nav/90 backdrop-blur border-t-2 border-border"
    >
      {navItems.map((item) => {
        const isActive = isActiveItem(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={navHref(item.href, hasNew)}
            aria-current={isActive ? "page" : undefined}
            className={
              "relative flex-1 min-w-0 h-14 flex flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none transition-colors duration-200 " +
              (isActive ? "text-fg font-medium" : "text-fg-secondary")
            }
          >
            {/* the top bar's ink bar, on this bar's own edge */}
            {isActive && <span aria-hidden="true" className="absolute inset-x-5 -top-0.5 h-0.5 bg-fg" />}
            <span className="relative">
              <Icon className="w-5 h-5" aria-hidden="true" />
              {item.href === "/favorites" && hasNew && (
                <NewDot count={newChapterCount} className="absolute -top-0.5 -right-1.5" />
              )}
            </span>
            <span className="max-w-full truncate pb-px">{t(item.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
