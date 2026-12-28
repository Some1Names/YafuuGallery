import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  countGenres,
  PAGES_CACHE_MS,
  forgetChapterPages,
  getCatalogue,
  getChapter,
  getChapterFeed,
  getChapterPages,
  getChaptersByIds,
  getManga,
  getMangaByIds,
  listManga,
} from "./queries";
import { MangaDexError } from "./types";

const MANGA_ID = "a1c7c817-4e59-43b7-9365-09675a149a6f";
const CHAPTER_ID = "1be064fa-87cf-4b4e-98eb-f301bdbef107";

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  forgetChapterPages();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const urls = () => fetchMock.mock.calls.map(([url]) => String(url));
const kindOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e instanceof MangaDexError ? e.kind : `not a MangaDexError: ${String(e)}`;
  }
  return "resolved";
};

const manga = (contentRating = "safe") => ({
  result: "ok",
  data: { id: MANGA_ID, type: "manga", attributes: { title: { en: "T" }, contentRating }, relationships: [] },
});
const chapter = (id: string, number: string) => ({
  id,
  type: "chapter",
  attributes: { chapter: number, title: null, translatedLanguage: "en", externalUrl: null, pages: 5, readableAt: "2026-01-01T00:00:00+00:00" },
  relationships: [{ id: MANGA_ID, type: "manga" }],
});
const collection = (data: unknown[], total: number) => ({ result: "ok", data, total, limit: 500, offset: 0 });

describe("getChapterFeed", () => {
  it("pages until the total is reached", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      const offset = Number(new URL(url).searchParams.get("offset"));
      return json(collection([chapter(`c${offset}`, String(offset + 1))], 1200));
    });
    const feed = await getChapterFeed(MANGA_ID, "en");
    expect(urls().map((u) => new URL(u).searchParams.get("offset"))).toEqual(["0", "500", "1000"]);
    expect(feed.map((c) => c.id)).toEqual(["c0", "c500", "c1000"]);
  });

  it("stops after 10 requests", async () => {
    fetchMock.mockImplementation(async () => json(collection([], 99999)));
    await getChapterFeed(MANGA_ID, "en");
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it("lists a chapter once even if MangaDex repeats it across pages", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      const offset = Number(new URL(url).searchParams.get("offset"));
      return json(collection([chapter("same", "1"), chapter(`c${offset}`, "2")], 600));
    });
    expect((await getChapterFeed(MANGA_ID, "en")).map((c) => c.id).sort()).toEqual(["c0", "c500", "same"]);
  });

  it("returns chapters in reading order", async () => {
    fetchMock.mockResolvedValue(json(collection([chapter("b", "10"), chapter("a", "9")], 2)));
    expect((await getChapterFeed(MANGA_ID, "en")).map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("rejects a non-uuid as not_found without fetching", async () => {
    expect(await kindOf(getChapterFeed("x", "en"))).toBe("not_found");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("getManga", () => {
  it("rejects a non-uuid as not_found without fetching", async () => {
    expect(await kindOf(getManga("../etc", "en"))).toBe("not_found");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an erotica title as not_found", async () => {
    fetchMock.mockResolvedValue(json(manga("erotica")));
    expect(await kindOf(getManga(MANGA_ID, "en"))).toBe("not_found");
  });

  it("returns a safe title", async () => {
    fetchMock.mockResolvedValue(json(manga("safe")));
    expect((await getManga(MANGA_ID, "en")).title).toBe("T");
  });
});

describe("getChapter", () => {
  it("returns the chapter and its manga id", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes("/chapter/") ? json({ result: "ok", data: chapter(CHAPTER_ID, "3") }) : json(manga("suggestive")),
    );
    const result = await getChapter(CHAPTER_ID);
    expect(result.mangaId).toBe(MANGA_ID);
    expect(result.chapter.number).toBe("3");
  });

  it("rejects when its manga is pornographic", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes("/chapter/") ? json({ result: "ok", data: chapter(CHAPTER_ID, "3") }) : json(manga("pornographic")),
    );
    expect(await kindOf(getChapter(CHAPTER_ID))).toBe("not_found");
  });

  it("rejects a chapter in another language", async () => {
    const french = chapter(CHAPTER_ID, "3");
    french.attributes.translatedLanguage = "fr";
    fetchMock.mockResolvedValue(json({ result: "ok", data: french }));
    expect(await kindOf(getChapter(CHAPTER_ID))).toBe("not_found");
  });

  it("rejects a non-uuid without fetching", async () => {
    expect(await kindOf(getChapter("nope"))).toBe("not_found");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("getChapterPages", () => {
  const atHome = (dataSaver: string[]) => ({
    result: "ok",
    baseUrl: "https://x.mangadex.network",
    chapter: { hash: "h", data: [], dataSaver },
  });

  it("builds data-saver URLs in order", async () => {
    fetchMock.mockResolvedValue(json(atHome(["1.jpg", "2.jpg"])));
    expect(await getChapterPages(CHAPTER_ID)).toEqual([
      "https://x.mangadex.network/data-saver/h/1.jpg",
      "https://x.mangadex.network/data-saver/h/2.jpg",
    ]);
  });

  it("never caches the at-home answer", async () => {
    fetchMock.mockResolvedValue(json(atHome(["1.jpg"])));
    await getChapterPages(CHAPTER_ID);
    expect(fetchMock.mock.calls[0][1].cache).toBe("no-store");
  });

  it("asks MangaDex once for repeat requests inside a minute", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(async () => json(atHome(["1.jpg"])));
    const first = await getChapterPages(CHAPTER_ID);
    vi.advanceTimersByTime(PAGES_CACHE_MS - 1);
    expect(await getChapterPages(CHAPTER_ID)).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("asks again once that minute has passed", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(async () => json(atHome(["1.jpg"])));
    await getChapterPages(CHAPTER_ID);
    vi.advanceTimersByTime(PAGES_CACHE_MS);
    await getChapterPages(CHAPTER_ID);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(PAGES_CACHE_MS).toBe(60_000);
  });

  it("keeps each chapter's pages apart", async () => {
    const other = "0f8f4527-a542-40fa-8e62-ed343a4f36b0";
    fetchMock.mockImplementationOnce(async () => json(atHome(["a.jpg"])));
    fetchMock.mockImplementationOnce(async () => json(atHome(["b.jpg"])));
    expect((await getChapterPages(CHAPTER_ID))[0]).toMatch(/a\.jpg$/);
    expect((await getChapterPages(other))[0]).toMatch(/b\.jpg$/);
  });

  it("does not remember a failure", async () => {
    fetchMock.mockImplementationOnce(async () => json(atHome([])));
    fetchMock.mockImplementationOnce(async () => json(atHome(["1.jpg"])));
    expect(await kindOf(getChapterPages(CHAPTER_ID))).toBe("unavailable");
    expect(await getChapterPages(CHAPTER_ID)).toHaveLength(1);
  });

  it("rejects an empty page list as unavailable", async () => {
    fetchMock.mockResolvedValue(json(atHome([])));
    expect(await kindOf(getChapterPages(CHAPTER_ID))).toBe("unavailable");
  });

  it("rejects a malformed answer as unavailable", async () => {
    fetchMock.mockResolvedValue(json({ result: "ok" }));
    expect(await kindOf(getChapterPages(CHAPTER_ID))).toBe("unavailable");
  });

  it("rejects a base URL that is not https", async () => {
    fetchMock.mockResolvedValue(json({ ...atHome(["1.jpg"]), baseUrl: "javascript:alert(1)" }));
    expect(await kindOf(getChapterPages(CHAPTER_ID))).toBe("unavailable");
  });
});

describe("countGenres", () => {
  const ACTION = "391b0423-d847-456f-aff0-8b0cfc03066b";
  const COMEDY = "4d32cc48-9f00-4cca-9b5a-a839f0764984";
  const tagged = (...ids: string[]) => ({ ...manga().data, attributes: { title: {}, tags: ids.map((id) => ({ id })) } });

  it("counts the titles carrying each genre, ignoring tags the site doesn't have", async () => {
    fetchMock.mockImplementation(async () => json(collection([tagged(ACTION, COMEDY), tagged(ACTION, "other"), tagged()], 3)));
    expect(await countGenres("en", [MANGA_ID])).toEqual({ action: 2, comedy: 1 });
  });

  it("asks once, under the same rules as the list", async () => {
    fetchMock.mockImplementation(async () => json(collection([], 0)));
    await countGenres("th", [MANGA_ID]);
    await listManga({ q: "", genre: null, status: null, sort: "updated", lang: "th", page: 1, locale: "th", ids: [MANGA_ID] });
    const [counted, listed] = urls().map((u) => new URL(u).searchParams);
    expect(counted.get("limit")).toBe("100");
    for (const key of ["ids[]", "contentRating[]", "availableTranslatedLanguage[]", "hasAvailableChapters"]) {
      expect(counted.getAll(key)).toEqual(listed.getAll(key));
      expect(counted.has(key)).toBe(true);
    }
  });

  it("asks nothing when the catalogue is empty", async () => {
    expect(await countGenres("en", [])).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("listManga", () => {
  const IDS = ["a1c7c817-4e59-43b7-9365-09675a149a6f", "28c77530-dfa1-4b05-8ec3-998960ba24d4"];
  const base = { q: "", genre: null, status: null, sort: "updated", lang: "en", page: 1, locale: "en", ids: IDS } as const;
  const paramsOf = (index = 0) => new URL(urls()[index]).searchParams;
  const empty = () => fetchMock.mockImplementation(async () => json(collection([], 0)));

  it("browsing: no title, newest chapters first", async () => {
    empty();
    await listManga(base);
    expect(paramsOf().has("title")).toBe(false);
    expect(paramsOf().get("order[latestUploadedChapter]")).toBe("desc");
    expect(paramsOf().get("limit")).toBe("24");
  });

  it("asks only for the titles in the catalogue", async () => {
    empty();
    await listManga(base);
    expect(paramsOf().getAll("ids[]")).toEqual(IDS);
  });

  it("returns nothing, without asking MangaDex, when the catalogue is empty", async () => {
    expect(await listManga({ ...base, ids: [] })).toEqual({ items: [], total: 0, hasMore: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never sends more ids than MangaDex accepts", async () => {
    empty();
    const many = Array.from({ length: 150 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    await listManga({ ...base, ids: many });
    expect(paramsOf().getAll("ids[]")).toHaveLength(100);
  });

  it("maps each sort to MangaDex's order", async () => {
    empty();
    await listManga({ ...base, sort: "new" });
    await listManga({ ...base, sort: "views" });
    await listManga({ ...base, sort: "title" });
    expect(paramsOf(0).get("order[createdAt]")).toBe("desc");
    expect(paramsOf(1).get("order[followedCount]")).toBe("desc");
    expect(paramsOf(2).get("order[title]")).toBe("asc");
  });

  it("searching with the default sort orders by relevance", async () => {
    empty();
    await listManga({ ...base, q: "one piece" });
    expect(paramsOf().get("title")).toBe("one piece");
    expect(paramsOf().get("order[relevance]")).toBe("desc");
  });

  it("searching with a chosen sort keeps that sort", async () => {
    empty();
    await listManga({ ...base, q: "one piece", sort: "views" });
    expect(paramsOf().get("order[followedCount]")).toBe("desc");
    expect(paramsOf().has("order[relevance]")).toBe(false);
  });

  it("sends the genre as MangaDex's tag id", async () => {
    empty();
    await listManga({ ...base, genre: "action" });
    await listManga({ ...base, genre: "school-life" });
    expect(paramsOf(0).getAll("includedTags[]")).toEqual(["391b0423-d847-456f-aff0-8b0cfc03066b"]);
    expect(paramsOf(1).getAll("includedTags[]")).toEqual(["caaa44eb-cd40-4177-b930-79d3ef2afe87"]);
  });

  it("sends no tag without a genre", async () => {
    empty();
    await listManga(base);
    expect(paramsOf().has("includedTags[]")).toBe(false);
  });

  it("sends the status filter", async () => {
    empty();
    await listManga({ ...base, status: "completed" });
    await listManga(base);
    expect(paramsOf(0).getAll("status[]")).toEqual(["completed"]);
    expect(paramsOf(1).has("status[]")).toBe(false);
  });

  it("sends the chapter language, both for 'all'", async () => {
    empty();
    await listManga({ ...base, lang: "th" });
    await listManga({ ...base, lang: "all" });
    expect(paramsOf(0).getAll("availableTranslatedLanguage[]")).toEqual(["th"]);
    expect(paramsOf(1).getAll("availableTranslatedLanguage[]")).toEqual(["th", "en"]);
  });

  it("returns the items, the total and whether more remain", async () => {
    // a Response body reads once, so build a new one per call
    fetchMock.mockImplementation(async () => json(collection([manga().data], 25)));
    const first = await listManga(base);
    expect(first.items).toHaveLength(1);
    expect(first.total).toBe(25);
    expect(first.hasMore).toBe(true);
    expect((await listManga({ ...base, page: 2 })).hasMore).toBe(false);
  });

  it("clamps the page to 400", async () => {
    empty();
    await listManga({ ...base, page: 9999 });
    expect(paramsOf().get("offset")).toBe("9576");
  });
});

describe("content rating", () => {
  it("is exactly safe + suggestive on every list and feed request", async () => {
    fetchMock.mockImplementation(async () => json(collection([], 0)));
    await listManga({ q: "x", genre: null, status: null, sort: "updated", lang: "en", page: 1, locale: "en", ids: [MANGA_ID] });
    await getChapterFeed(MANGA_ID, "th");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const url of urls()) {
      expect(new URL(url).searchParams.getAll("contentRating[]")).toEqual(["safe", "suggestive"]);
    }
  });
});

describe("looking up saved ids", () => {
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const rawManga = (n: number) => ({
    id: id(n),
    type: "manga",
    attributes: { title: { en: `Title ${n}` }, status: "ongoing", availableTranslatedLanguages: ["en"] },
    relationships: [],
  });

  it("asks nothing when there is nothing valid to look up", async () => {
    expect((await getMangaByIds([], "en")).size).toBe(0);
    expect((await getChaptersByIds(["not-an-id"])).size).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks for at most 100 at a time, once each, in the allowed ratings", async () => {
    fetchMock.mockImplementation(async () => json({ result: "ok", data: [], total: 0 }));
    await getMangaByIds([...Array.from({ length: 150 }, (_, n) => id(n)), id(0)], "en");
    const asked = urls().map((u) => u.match(/ids%5B%5D=/g)?.length);
    expect(asked).toEqual([100, 50]);
    expect(urls()[0]).toContain("contentRating%5B%5D=safe");
    expect(urls()[0]).not.toContain("erotica");
  });

  it("leaves out titles MangaDex no longer has", async () => {
    fetchMock.mockResolvedValue(json({ result: "ok", data: [rawManga(1)], total: 1 }));
    const found = await getMangaByIds([id(1), id(2)], "en");
    expect(found.get(id(1))?.title).toBe("Title 1");
    expect(found.has(id(2))).toBe(false);
  });
});

describe("getCatalogue", () => {
  it("lists each title once, with the languages whose list it is on and its genres", async () => {
    const raw = (id: string) => ({
      id,
      type: "manga",
      attributes: {
        title: { en: id },
        availableTranslatedLanguages: ["th", "en"],
        tags: [{ id: "b9af3a63-f058-46de-a9a0-e0c13906197a", attributes: { name: { en: "Drama" }, group: "genre" } }],
      },
      relationships: [],
    });
    const lists = { th: ["a", "b"], en: ["b"] };
    fetchMock.mockImplementation(async (url: string) =>
      json({ result: "ok", data: (url.includes("Language%5B%5D=th") ? lists.th : lists.en).map(raw) }),
    );
    const found = await getCatalogue("en", (lang) => lists[lang]);
    expect(found.map((f) => [f.manga.id, f.manga.languages, f.genres])).toEqual([
      ["a", ["th"], ["drama"]],
      ["b", ["th", "en"], ["drama"]],
    ]);
  });
});
