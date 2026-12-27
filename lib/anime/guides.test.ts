import { describe, expect, it } from "vitest";
import { getAnimeGuide, guideIds } from "./guides";
import file from "./guides.json";

// guides.json is generated (scripts/build-anime-guides.ts); these check
// that every entry in it is one the pages can use.
describe("guides.json", () => {
  const ids = Object.keys(file.guides);

  it("has guides", () => expect(ids.length).toBeGreaterThan(0));

  it.each(ids)("%s", (id) => {
    const guide = getAnimeGuide(id);
    expect(guide).not.toBeNull();
    expect(guide!.sourceUrl).toMatch(/^https:\/\/mangabaka\.org\//);
    for (const s of guide!.stops) {
      expect(s.chapter).toBeGreaterThan(0);
      // a season's name, not a sentence that slipped in
      expect((s.label ?? "").length).toBeLessThan(40);
    }
    const chapters = guide!.stops.map((s) => s.chapter);
    expect(chapters).toEqual([...chapters].sort((a, b) => a - b));
  });
});

describe("guideIds", () => {
  it("lists titles with a guide, none twice, at most 100", () => {
    const ids = guideIds();
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThanOrEqual(100);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => getAnimeGuide(id) !== null)).toBe(true);
  });
});

it("a title without a guide", () => {
  expect(getAnimeGuide("nope")).toBeNull();
  expect(getAnimeGuide("constructor")).toBeNull();
});
