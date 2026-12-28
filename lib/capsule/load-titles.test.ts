import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn());
const getCatalogue = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: { manga: { findMany } } }));
vi.mock("@/lib/mangadex/queries", () => ({ getCatalogue }));

import { loadCapsuleTitles } from "./load-titles";

beforeEach(() => {
  findMany.mockResolvedValue([
    {
      id: "001",
      manga_title: "Own",
      cover_image_url: null,
      genres: ["drama", "gone"],
      chapters: [
        { id: "c1", translations: [{ language: "en" }] },
        { id: "c2", translations: [{ language: "th" }] },
      ],
    },
  ]);
});

describe("loadCapsuleTitles", () => {
  it("puts the site's own manga in gold, opening on their first chapter", async () => {
    getCatalogue.mockResolvedValue([
      { manga: { id: "md", title: "MD", coverUrl: null, languages: ["en"] }, genres: ["action"] },
    ]);
    const [own, md] = await loadCapsuleTitles("en");
    expect(own).toMatchObject({ readHref: "/viewer/c1", genres: ["drama"], gold: true });
    expect([...own.languages].sort()).toEqual(["en", "th"]);
    expect(md).toMatchObject({ id: "md", readHref: "/capsule/md", gold: false });
  });

  it("still holds the site's own manga when MangaDex is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getCatalogue.mockRejectedValue(new Error("down"));
    expect((await loadCapsuleTitles("en")).map((t) => t.id)).toEqual(["001"]);
  });
});
