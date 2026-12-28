import { describe, expect, it } from "vitest";
import { GOLD_CHANCE, REMEMBERED, inMachine, pickCapsule, remember, type CapsuleTitle } from "./pick";

const title = (id: string, extra: Partial<CapsuleTitle> = {}): CapsuleTitle => ({
  id,
  title: id,
  coverUrl: null,
  href: "",
  readHref: "",
  genres: [],
  languages: ["en"],
  gold: false,
  ...extra,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => title(`t${i}`));

describe("inMachine", () => {
  const titles = [title("a", { genres: ["drama"] }), title("b", { languages: ["th"] }), title("c", { languages: ["th", "en"] })];
  const ids = (choice: Parameters<typeof inMachine>[1]) => inMachine(titles, choice).map((t) => t.id);

  it("keeps the titles of the chosen language and genre", () => {
    expect(ids({ language: "all", genre: null })).toEqual(["a", "b", "c"]);
    expect(ids({ language: "th", genre: null })).toEqual(["b", "c"]);
    expect(ids({ language: "en", genre: "drama" })).toEqual(["a"]);
    expect(ids({ language: "th", genre: "drama" })).toEqual([]);
  });
});

describe("pickCapsule", () => {
  it("has nothing to give when empty", () => {
    expect(pickCapsule([], ["x"])).toBeNull();
  });

  it("doesn't repeat a title until many others were drawn", () => {
    const titles = many(100);
    let recent: string[] = [];
    const drawn: string[] = [];
    for (let i = 0; i < 300; i++) {
      const id = pickCapsule(titles, recent)!.id;
      expect(drawn.slice(-REMEMBERED)).not.toContain(id);
      drawn.push(id);
      recent = remember(recent, id);
    }
  });

  it("always has something left in a small machine", () => {
    for (const size of [1, 2, 3, 4]) {
      const titles = many(size);
      let recent: string[] = [];
      for (let i = 0; i < 20; i++) {
        const pick = pickCapsule(titles, recent);
        expect(pick).not.toBeNull();
        if (size > 1) expect(pick!.id).not.toBe(recent.at(-1));
        recent = remember(recent, pick!.id);
      }
    }
  });

  it("gives gold about as often as it should, however few there are", () => {
    const titles = [...many(100), title("own", { gold: true })];
    expect(pickCapsule(titles, [], () => GOLD_CHANCE - 0.01)?.id).toBe("own");
    expect(pickCapsule(titles, [], () => GOLD_CHANCE)?.gold).toBe(false);
  });

  it("gives what there is when only one kind is left", () => {
    expect(pickCapsule([title("own", { gold: true })], [], () => 0.9)?.id).toBe("own");
    expect(pickCapsule([title("md")], [], () => 0)?.id).toBe("md");
  });
});

describe("remember", () => {
  it("keeps each title once, newest last, and forgets the oldest", () => {
    expect(remember(["a", "b"], "a")).toEqual(["b", "a"]);
    const full = Array.from({ length: REMEMBERED }, (_, i) => `t${i}`);
    expect(remember(full, "new")).toHaveLength(REMEMBERED);
    expect(remember(full, "new")).not.toContain("t0");
  });
});
