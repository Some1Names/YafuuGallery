import { describe, expect, it } from "vitest";
import { mergeNewest } from "./newest-first";

const on = (day: number) => ({ day, at: new Date(2026, 0, day) });
const days = (a: number[], b: number[], limit: number) =>
  mergeNewest(a.map(on), b.map(on), limit, (x) => x.at).map((x) => x.day);

describe("mergeNewest", () => {
  it("interleaves two newest-first lists", () => {
    expect(days([9, 4, 1], [7, 5], 10)).toEqual([9, 7, 5, 4, 1]);
  });
  it("stops at the limit", () => {
    expect(days([9, 4, 1], [7, 5], 3)).toEqual([9, 7, 5]);
  });
  it("works when either list is empty", () => {
    expect(days([], [2, 1], 5)).toEqual([2, 1]);
    expect(days([2, 1], [], 5)).toEqual([2, 1]);
  });
  it("puts the first list first on a tie, so paging is stable", () => {
    const at = new Date(0);
    expect(mergeNewest([{ n: "own", at }], [{ n: "md", at }], 2, (x) => x.at).map((x) => x.n)).toEqual(["own", "md"]);
  });
});
