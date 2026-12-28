import { describe, expect, it } from "vitest";
import { changesStory, chaptersPast, findResume, parseGuide, pickStop, readSeason, resumeNumber } from "./guide";

// The texts below are real entries from MangaBaka.
describe("parseGuide", () => {
  it("one season per part of the text", () => {
    expect(
      parseGuide("Vol 1, Chap 1 (S1) / Vol 6, Chap 44 (S2)", "Vol 5, Chap 43 (S1) / Vol 11, Chap 94 (S2)"),
    ).toEqual({
      stops: [
        { label: "S1", chapter: 43, partway: false },
        { label: "S2", chapter: 94, partway: false },
      ],
      notes: [],
    });
  });

  it("no season name, no volume", () => {
    expect(parseGuide("Chap 1", "Chap 24").stops).toEqual([{ label: null, chapter: 24, partway: false }]);
  });

  it("keeps notes, whether loose or in brackets", () => {
    expect(parseGuide("Vol 1, Chap 1", "Vol 7, Chap 29 (As of EP 9) Abridged")).toEqual({
      stops: [{ label: null, chapter: 29, partway: false }],
      notes: ["As of EP 9", "Abridged"],
    });
    expect(parseGuide(null, "Vol 5, Chap 38 (S1) Skips most of Chap 2 / Vol 6, Chap 52 (Reze Movie)")).toEqual({
      stops: [
        { label: "S1", chapter: 38, partway: false },
        { label: "Reze Movie", chapter: 52, partway: false },
      ],
      notes: ["Skips most of Chap 2"],
    });
    expect(parseGuide(null, "Vol 9, Chap 79 (S2) - Skip Chap 28, 47-48").notes).toEqual(["Skip Chap 28, 47-48"]);
  });

  it("a season that stops inside a chapter", () => {
    // the next season starts at the chapter this one ended on
    const { stops } = parseGuide(
      "Vol 1, Chap 1 (S1) / Vol 14, Chap 55 (S3) /Vol 21, Chap 84 (S4)",
      "Vol 5, Chap 19 (S1) / Vol 21, Chap 84 (S3) / TBA",
    );
    expect(stops).toEqual([
      { label: "S1", chapter: 19, partway: false },
      { label: "S3", chapter: 84, partway: true },
    ]);
    // a page number is given
    expect(parseGuide("Vol 1, Chap 1", "Vol 7, Chap 33 Page 30 (As of 3rd Stage)").stops).toEqual([
      { label: null, chapter: 33, partway: true },
    ]);
  });

  it("nothing usable: no end yet, or no chapter number", () => {
    expect(parseGuide("Vol 1, Chap 1", null).stops).toEqual([]);
    expect(parseGuide("Vol 1, Chap 1", "Vol 8 Abridged").stops).toEqual([]);
    expect(parseGuide(null, "TBA").stops).toEqual([]);
  });
});

const stop = (chapter: number, partway = false) => ({ label: null, chapter, partway });

describe("resumeNumber", () => {
  it.each([
    [stop(43), 44],
    [stop(69.5), 70],
    [stop(84, true), 84],
  ])("%j -> %d", (s, expected) => expect(resumeNumber(s)).toBe(expected));
});

describe("findResume", () => {
  const list = (...numbers: (string | null)[]) => numbers.map((number) => ({ number }));

  it("the chapter after the season", () => {
    expect(findResume(list("42", "43", "43.5", "44", "45"), stop(43))).toEqual({
      status: "ready",
      chapter: { number: "44" },
    });
  });

  it("the chapter the season stopped inside", () => {
    expect(findResume(list("83", "84", "85"), stop(84, true))).toEqual({ status: "ready", chapter: { number: "84" } });
  });

  it("a chapter split in parts counts as that chapter", () => {
    expect(findResume(list("43", "44.1", "44.2"), stop(43))).toEqual({ status: "ready", chapter: { number: "44.1" } });
  });

  it("offers the next one when the chapter is missing", () => {
    expect(findResume(list("43", "47", "48"), stop(43))).toEqual({ status: "later", chapter: { number: "47" } });
  });

  it("goes by number, not by place in the list", () => {
    // groups fill in volumes inconsistently, which can shuffle the order
    expect(findResume(list("43", "52", "44", "45"), stop(43))).toEqual({ status: "ready", chapter: { number: "44" } });
  });

  it("nothing after the season; unnumbered chapters don't count", () => {
    expect(findResume(list("42", "43", "Extra", null), stop(43))).toEqual({ status: "none" });
    expect(findResume([], stop(43))).toEqual({ status: "none" });
  });
});

describe("pickStop", () => {
  it("the season asked for", () => expect(pickStop("0", 3)).toBe(0));
  it.each([undefined, "", "x", "-1", "3", "1.5", ["9", "0"]])("%j falls back to the latest", (raw) =>
    expect(pickStop(raw, 3)).toBe(2),
  );
});

describe("readSeason", () => {
  it.each([
    ["S1", { season: 1, part: null, rest: "" }],
    ["S2P1", { season: 2, part: 1, rest: "" }],
    ["S1P2 + OVA", { season: 1, part: 2, rest: "+ OVA" }],
    ["S", { season: 1, part: null, rest: "" }],
    ["SNS+Seifuku", null],
    ["Reze Movie", null],
    ["PV+S3", null],
  ])("%s", (label, expected) => expect(readSeason(label)).toEqual(expected));
});

describe("chaptersPast", () => {
  const list = (...numbers: (string | null)[]) => numbers.map((number) => ({ number }));
  const stop = { label: "S1", chapter: 10, partway: false };

  it("counts each numbered chapter once, from the one to continue with", () => {
    expect(chaptersPast(list("9", "10", "11", "11", "12", "12.5", null, "Extra", "15"), stop)).toEqual({ count: 3, latest: 15 });
  });
  it("includes the chapter the anime stopped inside", () => {
    expect(chaptersPast(list("10", "11"), { ...stop, partway: true })).toEqual({ count: 2, latest: 11 });
  });
  it("is null when the list ends before that", () => {
    expect(chaptersPast(list("1", "10"), stop)).toBeNull();
  });
});

describe("changesStory", () => {
  it.each([
    [["Skips most of Chap 2"], true],
    [["As of EP 9. Abridged"], true],
    [["S2 abridged & different"], true],
    [["Out of order, Skips: Chap 14-15"], true],
    [["Manga skips the human stories"], true],
    [["Also adapted Chap 35&36"], false],
    [["As of 3rd Stage"], false],
    [[], false],
  ])("%j", (notes, expected) => expect(changesStory(notes)).toBe(expected));
});
