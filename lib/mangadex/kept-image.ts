import { unstable_cache } from "next/cache";
import { MD_USER_AGENT } from "./client";

// Small pictures made from MangaDex's (covers, chapter thumbnails), kept
// for 30 days in Next's data cache.
//
// The CDN in front of the image routes keeps them too, but it starts
// empty after every deploy, and then each cover on a page was fetched
// from MangaDex and re-encoded again: up to 2.5 seconds for a grid of
// them. The data cache outlives deploys.

const KEEP_SECONDS = 30 * 24 * 60 * 60;

// For the browser and the CDN. The pictures never change: a new cover has
// a new file name.
const KEPT = { "Cache-Control": `public, max-age=${KEEP_SECONDS}, s-maxage=${KEEP_SECONDS}, immutable` } as const;
const MISSING = { status: 404, headers: { "Cache-Control": "no-store" } } as const;

// The picture arrived but couldn't be re-encoded. Thrown, because the
// cache keeps what is returned and never what is thrown.
class NotEncoded extends Error {
  constructor(
    readonly original: ArrayBuffer,
    readonly type: string,
    cause: unknown,
  ) {
    super("Could not re-encode the picture", { cause });
  }
}

async function download(url: string): Promise<{ original: ArrayBuffer; type: string }> {
  const res = await fetch(url, {
    headers: { "User-Agent": MD_USER_AGENT },
    cache: "no-store", // only the finished picture is kept
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/")) throw new Error(`No picture there (${res.status})`);
  return { original: await res.arrayBuffer(), type };
}

export async function toWebp(url: string, opts: { quality: number; width?: number }): Promise<string> {
  const { original, type } = await download(url);
  try {
    // Loaded here rather than at the top: if the encoder can't load on
    // some platform, the routes still work, just with MangaDex's file.
    const { default: sharp } = await import("sharp");
    const image = sharp(Buffer.from(original));
    if (opts.width) image.resize({ width: opts.width, withoutEnlargement: true });
    // base64: the data cache stores JSON
    return (await image.webp({ quality: opts.quality }).toBuffer()).toString("base64");
  } catch (err) {
    throw new NotEncoded(original, type, err);
  }
}

// `make`, with what it returns kept under `name` and its arguments.
// Change the name when the pictures should be made afresh.
export function keepImage(name: string, make: (...args: string[]) => Promise<string>) {
  const run = (...args: string[]) => make(...args);
  // Next puts the function's source text in the cache key. Bundled code
  // can read differently after each build, which would empty the cache on
  // every deploy after all, so the text is fixed.
  run.toString = () => name;
  return unstable_cache(run, [name], { revalidate: KEEP_SECONDS });
}

// Anything that goes wrong is a 404 that isn't kept: the next visit tries
// again.
export async function imageResponse(route: string, image: Promise<string>): Promise<Response> {
  try {
    return new Response(new Uint8Array(Buffer.from(await image, "base64")), {
      headers: { ...KEPT, "Content-Type": "image/webp" },
    });
  } catch (err) {
    if (!(err instanceof NotEncoded)) return new Response(null, MISSING);
    console.error(`[GET ${route}] WebP encode failed, sending the picture as it is:`, err.cause);
    return new Response(err.original, { headers: { ...KEPT, "Content-Type": err.type } });
  }
}
