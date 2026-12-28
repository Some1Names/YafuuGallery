import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import MangaBackground from "@/component/titles/MangaBackground";
import TitleLayout from "@/component/titles/TitleLayout";

// What a page looks like while it loads, for the loading.tsx files. Shown
// the moment a link is pressed, so each keeps the measurements of the
// page it stands for: nothing should jump when the real one arrives.

function Loading({ children }: { children: ReactNode }) {
  const t = useTranslations("Skeleton");
  return (
    <div role="status">
      <span className="sr-only">{t("page")}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

const Block = ({ className }: { className: string }) => <span className={`shimmer block rounded-md ${className}`} />;

// A page with a heading (its real words) over the sketch backdrop.
export function HeadedPageSkeleton({
  title,
  subtitle,
  className = "py-12",
  children,
}: {
  title: string;
  subtitle: ReactNode;
  // the page's own vertical padding
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative min-h-screen bg-bg px-6 sm:px-8 ${className}`}>
      <div className="hidden sm:block">
        <MangaBackground imageUrl="/mangabg.webp" />
      </div>
      <div className="relative z-10 max-w-350 mx-auto">
        <h1 className="text-3xl text-fg font-(family-name:--font-display) mb-2">{title}</h1>
        {subtitle}
        <Loading>{children}</Loading>
      </div>
    </div>
  );
}

// The five-across grid of covers.
export function CoverGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 md:gap-6">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Block className="w-full aspect-2/3 rounded-lg" />
          <Block className="h-5 w-3/4" />
        </div>
      ))}
    </div>
  );
}

// One manga's page: the site's own and MangaDex's.
export function TitlePageSkeleton() {
  return (
    <Loading>
      <TitleLayout
        backdrop={null}
        cover={<span className="shimmer absolute inset-0" />}
        heading={
          <>
            <Block className="h-8 sm:h-12 w-full max-w-lg" />
            <Block className="mt-3 h-5 w-32" />
          </>
        }
        actions={
          <div className="flex sm:flex-col gap-2">
            <Block className="h-11 flex-1 sm:flex-none" />
            <Block className="h-11 w-11 sm:w-full" />
          </div>
        }
        details={
          <>
            <Block className="h-6 w-56 max-w-full" />
            <Block className="mt-5 h-4 w-full" />
            <Block className="mt-2 h-4 w-full" />
            <Block className="mt-2 h-4 w-2/3" />
            <Block className="mt-7 mb-6 sm:mb-10 h-4 w-36" />
          </>
        }
        chapters={
          <>
            <Block className="mb-5 h-10 w-40" />
            <div className="flex flex-col gap-3 sm:gap-4">
              {Array.from({ length: 5 }, (_, i) => (
                <Block key={i} className="h-24 sm:h-30" />
              ))}
            </div>
          </>
        }
      />
    </Loading>
  );
}

// The front page: the featured banner, then rows of covers.
export function HomePageSkeleton() {
  return (
    <Loading>
      <div className="bg-bg min-h-screen">
        <div className="sm:px-6 md:px-8 pt-0 sm:pt-6 md:pt-8">
          <Block className="h-76 sm:h-auto sm:aspect-32/9 sm:min-h-95 max-w-350 mx-auto rounded-none sm:rounded-lg" />
        </div>
        {[0, 1].map((row) => (
          <div key={row} className="px-6 md:px-8 pt-8 sm:pt-10">
            <div className="max-w-350 mx-auto">
              <Block className="mb-4 h-7 sm:h-8 w-44" />
              <div className="flex gap-3 sm:gap-4 md:gap-5 overflow-hidden">
                {Array.from({ length: 7 }, (_, i) => (
                  <Block key={i} className="w-[37vw] max-w-40 sm:w-40 md:w-44 md:max-w-none shrink-0 aspect-2/3 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function Rows({ count, className }: { count: number; className: string }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: count }, (_, i) => (
        <Block key={i} className={className} />
      ))}
    </div>
  );
}

export { Block };
