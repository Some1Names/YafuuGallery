import { NextRequest } from "next/server";
import { coverUpstreamUrl } from "@/lib/mangadex/cover";
import { imageResponse, keepImage, toWebp } from "@/lib/mangadex/kept-image";

// GET /api/mangadex/cover/[mangaId]/[fileName]?size=256|512
//
// Passes a MangaDex cover thumbnail through our server. A browser can't
// load covers from MangaDex itself: anything with a browser User-Agent
// is redirected to a bot challenge, which an <img> can't pass.
//
// MangaDex's thumbnails are JPEGs of 50–70 KB each, and Browse shows 24
// at a time, so they are re-encoded as WebP on the way through (about a
// third of the size, same dimensions) and kept (lib/mangadex/kept-image).
const cover = keepImage("md-cover-1", (url) => toWebp(url, { quality: 74 }));

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ mangaId: string; fileName: string }> },
) {
  const { mangaId, fileName } = await params;
  const upstreamUrl = coverUpstreamUrl(mangaId, fileName, request.nextUrl.searchParams.get("size"));
  if (!upstreamUrl) return new Response(null, { status: 404 });
  return imageResponse("/api/mangadex/cover", cover(upstreamUrl));
}
