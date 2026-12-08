import { describe, expect, it } from "vitest";
import { ratingsBatch } from "./batch";

const cards = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("ratingsBatch", () => {
  it("pairs every rating with the card in the same position", () => {
    expect(ratingsBatch(cards, ["knew", "missed", "knew"])).toEqual([
      { cardId: "a", knew: true },
      { cardId: "b", knew: false },
      { cardId: "c", knew: true },
    ]);
  });

  it("stops at the last card that was answered", () => {
    expect(ratingsBatch(cards, ["missed"])).toEqual([
      { cardId: "a", knew: false },
    ]);
  });

  it("ignores a rating with no card left to belong to", () => {
    expect(ratingsBatch([{ id: "a" }], ["knew", "knew"])).toEqual([
      { cardId: "a", knew: true },
    ]);
  });

  it("has nothing to send for a round with no answers", () => {
    expect(ratingsBatch(cards, [])).toEqual([]);
    expect(ratingsBatch([], ["knew"])).toEqual([]);
  });
});
