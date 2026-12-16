import { describe, expect, it } from "vitest";
import { UNO_HAND_ROW_SIZE, chunkUnoHandRows } from "./handLayout";

describe("chunkUnoHandRows", () => {
  it("returns empty for an empty hand", () => {
    expect(chunkUnoHandRows([])).toEqual([]);
  });

  it("keeps a short hand in one row", () => {
    expect(chunkUnoHandRows(["a", "b", "c"])).toEqual([["a", "b", "c"]]);
  });

  it("splits into rows of 10 by default", () => {
    const cards = Array.from({ length: 23 }, (_, i) => `c${i}`);
    const rows = chunkUnoHandRows(cards);
    expect(UNO_HAND_ROW_SIZE).toBe(10);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveLength(10);
    expect(rows[1]).toHaveLength(10);
    expect(rows[2]).toEqual(["c20", "c21", "c22"]);
  });

  it("honors a custom row size", () => {
    expect(chunkUnoHandRows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
