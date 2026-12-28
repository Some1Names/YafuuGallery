import { afterEach, describe, expect, it, vi } from "vitest";

const kept = vi.hoisted(() => ({ calls: [] as { text: string; keyParts: string[] }[] }));
vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: string[]) => Promise<string>, keyParts: string[]) => {
    kept.calls.push({ text: fn.toString(), keyParts });
    return fn;
  },
}));

import sharp from "sharp";
import { imageResponse, keepImage, toWebp } from "./kept-image";

const answer = (body: BodyInit | null, type: string, status = 200) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status, headers: { "content-type": type } })));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("keepImage", () => {
  it("keys the cache by name only, never by the bundled source", () => {
    keepImage("some-name", async () => "x");
    expect(kept.calls.at(-1)).toEqual({ text: "some-name", keyParts: ["some-name"] });
  });
});

describe("toWebp and imageResponse", () => {
  it("sends a smaller WebP that browsers may keep", async () => {
    const png = await sharp({ create: { width: 900, height: 600, channels: 3, background: "red" } }).png().toBuffer();
    answer(new Uint8Array(png), "image/png");
    const res = await imageResponse("/x", toWebp("https://example.test/a.png", { quality: 72, width: 432 }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("cache-control")).toContain("immutable");
    const meta = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["webp", 432, 288]);
  });

  it("answers an unkept 404 when there is no picture", async () => {
    for (const [type, status] of [["text/html", 200], ["image/jpeg", 503]] as const) {
      answer("nope", type, status);
      const res = await imageResponse("/x", toWebp("https://example.test/a.jpg", { quality: 74 }));
      expect(res.status).toBe(404);
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("sends the original when it can't be re-encoded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answer("not really a picture", "image/jpeg");
    const res = await imageResponse("/x", toWebp("https://example.test/a.jpg", { quality: 74 }));
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(await res.text()).toBe("not really a picture");
  });
});
