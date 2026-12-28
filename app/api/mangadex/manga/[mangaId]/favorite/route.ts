import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/mangadex/client";
import { mdErrorResponse } from "@/lib/mangadex/error-response";
import { getManga } from "@/lib/mangadex/queries";

// POST /api/mangadex/manga/[mangaId]/favorite — the MangaDex counterpart of
// /api/manga/[id]/favorite: toggles whether the signed-in reader saved this
// title.
export async function POST(_request: NextRequest, { params }: { params: Promise<{ mangaId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const userId = session.user.id;
  const mangaId = (await params).mangaId.toLowerCase();
  if (!isUuid(mangaId)) return NextResponse.json({ error: "Manga not found" }, { status: 404 });

  try {
    // Removing never asks MangaDex, so it works while MangaDex is down and
    // for titles that are gone.
    const { count } = await prisma.mdBookmark.deleteMany({ where: { user_id: userId, md_manga_id: mangaId } });
    if (count > 0) return NextResponse.json({ favorited: false });

    // Only titles this site shows can be saved.
    await getManga(mangaId, "en");
    await prisma.mdBookmark.upsert({
      where: { user_id_md_manga_id: { user_id: userId, md_manga_id: mangaId } },
      create: { user_id: userId, md_manga_id: mangaId },
      update: {},
    });
    return NextResponse.json({ favorited: true });
  } catch (err) {
    return mdErrorResponse("POST /api/mangadex/manga/[mangaId]/favorite", err);
  }
}
