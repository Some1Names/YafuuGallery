import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/mangadex/client";
import { mdErrorResponse } from "@/lib/mangadex/error-response";
import { getChapter } from "@/lib/mangadex/queries";

// The MangaDex counterpart of /api/chapters/[id]/progress, with the same
// rules: signed-in readers only, and only their own rows.

const MAX_PAGE = 10_000;

type Context = { params: Promise<{ chapterId: string }> };

// POST { page, completed } — where the reader has got to in this chapter.
export async function POST(request: NextRequest, { params }: Context) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const userId = session.user.id;
  const chapterId = (await params).chapterId.toLowerCase();
  if (!isUuid(chapterId)) return NextResponse.json({ error: "Chapter not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const page = body?.page;
  const completed = body?.completed === true;
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    return NextResponse.json({ error: "page must be a whole number, 1 or higher" }, { status: 400 });
  }

  // `completed` only ever turns on: scrolling back up doesn't un-finish it
  const update = { last_page_read: page, ...(completed && { completed: true }) };
  try {
    const { count } = await prisma.mdReadingProgress.updateMany({
      where: { user_id: userId, md_chapter_id: chapterId },
      data: update,
    });
    if (count === 0) {
      // First save: MangaDex says which title the chapter belongs to, and
      // whether it is one this site shows. Never the browser.
      const { mangaId } = await getChapter(chapterId);
      await prisma.mdReadingProgress.upsert({
        where: { user_id_md_chapter_id: { user_id: userId, md_chapter_id: chapterId } },
        create: { user_id: userId, md_manga_id: mangaId, md_chapter_id: chapterId, last_page_read: page, completed },
        update,
      });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return mdErrorResponse("POST /api/mangadex/chapter/[chapterId]/progress", err);
  }
}

// DELETE — "remove from history" on /history.
export async function DELETE(_request: NextRequest, { params }: Context) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const chapterId = (await params).chapterId.toLowerCase();
  await prisma.mdReadingProgress.deleteMany({ where: { user_id: session.user.id, md_chapter_id: chapterId } });
  return NextResponse.json({ success: true });
}
