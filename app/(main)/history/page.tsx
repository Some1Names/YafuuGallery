import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import MangaBackground from "@/component/titles/MangaBackground";
import ShowMoreLink from "@/component/ShowMoreLink";
import HistoryRow from "@/component/history/HistoryRow";
import ClearHistoryButton from "@/component/history/ClearHistoryButton";
import { getReadingHistory } from "@/lib/reading-history";
import { loginHref } from "@/lib/login-redirect";
import { parsePageCount, splitExtraRow } from "@/lib/pagination";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("HistoryPage");
  return { title: t("title") };
}

const HISTORY_PAGE_SIZE = 20;

// Every chapter this reader has opened, newest first — the full list that
// the home page and profile's Continue Reading (a few cards, one per
// manga) only sample from. Entries can be removed one by one or all at once.
export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const session = await auth();
  const t = await getTranslations("HistoryPage");
  if (!session?.user?.id) redirect(loginHref("/history"));
  const userId = session.user.id;

  const pageCount = parsePageCount((await searchParams).page);
  const limit = pageCount * HISTORY_PAGE_SIZE;
  const [rows, ownTotal, mdTotal] = await Promise.all([
    getReadingHistory(userId, limit),
    prisma.readingProgress.count({ where: { user_id: userId } }),
    prisma.mdReadingProgress.count({ where: { user_id: userId } }),
  ]);
  const { items, hasMore } = splitExtraRow(rows, limit);

  return (
    <div className="relative min-h-screen bg-bg px-6 sm:px-8 py-12">
      <div className="hidden sm:block">
        <MangaBackground imageUrl="/mangabg.webp" />
      </div>

      <div className="relative z-10 max-w-350 mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl text-fg font-(family-name:--font-display) mb-2">{t("title")}</h1>
          <p className="text-sm banner-soft">{t("subtitle")}</p>
        </div>

        {items.length === 0 ? (
          <div className="border border-border rounded-md bg-surface/60 py-16 px-6 text-center">
            <p className="text-fg-secondary text-sm">
              {t.rich("empty", {
                link: (chunks) => (
                  <Link href="/search" className="text-fg underline underline-offset-2 hover:no-underline">
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </div>
        ) : (
          <div className="max-w-3xl">
            <div className="flex items-center justify-between gap-4 mb-4">
              <p className="text-sm text-fg-secondary">
                {t("count", { count: ownTotal + mdTotal })}
              </p>
              <ClearHistoryButton />
            </div>
            <div className="flex flex-col gap-2">
              {items.map((item) => (
                <HistoryRow key={item.chapterId} item={item} />
              ))}
            </div>
            {hasMore && <ShowMoreLink href={`/history?page=${pageCount + 1}`} />}
          </div>
        )}
      </div>
    </div>
  );
}
