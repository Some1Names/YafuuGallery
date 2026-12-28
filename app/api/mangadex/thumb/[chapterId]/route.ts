import { NextRequest } from "next/server";
import { isUuid } from "@/lib/mangadex/client";
import { imageResponse, keepImage, toWebp } from "@/lib/mangadex/kept-image";
import { getChapter, getChapterPages } from "@/lib/mangadex/queries";

// GET /api/mangadex/thumb/[chapterId]
//
// A small picture of a MangaDex chapter's first page, for the chapter
// rows on its title page — the same idea as the site's own chapters,
// whose cover is the first page of the uploaded PDF.
//
// The site's own covers are made once, at upload, and stored. These are
// made when first asked for and kept for 30 days (lib/mangadex/
// kept-image), so MangaDex is asked about once a month per chapter,
// however many people open the title page.
//
// Anything that goes wrong is a 404 that is not kept: the row falls back
// to the manga's cover, and the next visit tries again.

const WIDTH = 432; // the row's picture box is 216px wide; 2x for sharp screens

const thumb = keepImage("md-thumb-1", async (chapterId) => {
  // getChapter refuses chapters of titles outside the allowed content
  // ratings. The pages are asked for at the same time, and dropped if so.
  const [, [firstPage]] = await Promise.all([getChapter(chapterId), getChapterPages(chapterId)]);
  return toWebp(firstPage, { quality: 72, width: WIDTH });
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ chapterId: string }> }) {
  const { chapterId } = await params;
  if (!isUuid(chapterId)) return new Response(null, { status: 404 });
  return imageResponse("/api/mangadex/thumb", thumb(chapterId));
}
