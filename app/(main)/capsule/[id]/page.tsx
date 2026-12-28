import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { pickLanguage, toMdLanguage } from "@/lib/mangadex/browse-params";
import { getManga, getReadableFeeds } from "@/lib/mangadex/queries";
import { MangaDexError } from "@/lib/mangadex/types";

// /capsule/[id]?lang=en — the capsule machine's "Start reading" for a
// MangaDex title. Shows nothing itself: finds the first chapter and goes
// there. (The machine holds some 200 titles; knowing all their first
// chapters up front would mean asking for as many chapter lists.)

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function destination(id: string, asked: string | string[] | undefined): Promise<string | null> {
  const locale = toMdLanguage(await getLocale());
  try {
    const feeds = await getReadableFeeds(await getManga(id, locale));
    const language = pickLanguage(feeds.map((f) => f.language), asked, locale);
    const first = feeds.find((f) => f.language === language)?.chapters[0];
    return first ? `/read/${first.id}` : `/browse/${id}`;
  } catch (err) {
    if (err instanceof MangaDexError && err.kind === "not_found") return null;
    throw err; // MangaDex down: (main)/error.tsx
  }
}

export default async function CapsuleGoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, { lang }] = await Promise.all([params, searchParams]);
  const href = await destination(id, lang);
  if (!href) notFound();
  redirect(href);
}
