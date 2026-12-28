import { describe, expect, it } from "vitest";
import { homeSlots } from "./home-slots";

describe("homeSlots", () => {
  it("fills the grid up to 20 cards after the site's own manga", () => {
    expect(homeSlots(4, 1)).toEqual({ slots: 16, mdPages: 1 });
    expect(homeSlots(0, 1)).toEqual({ slots: 20, mdPages: 1 });
  });

  it("adds 20 more per step, asking MangaDex for enough pages", () => {
    expect(homeSlots(4, 2)).toEqual({ slots: 36, mdPages: 2 });
    expect(homeSlots(20, 2)).toEqual({ slots: 20, mdPages: 1 });
  });

  it("never asks for pages past the end of the catalogue", () => {
    expect(homeSlots(4, 50)).toEqual({ slots: 996, mdPages: 5 });
  });
});
