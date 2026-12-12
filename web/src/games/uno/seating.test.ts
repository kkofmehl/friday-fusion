import { describe, expect, it } from "vitest";
import { flowArrow, previewAction, seatRing } from "./seating";

describe("seatRing", () => {
  it("pins the viewer to the bottom and walks playerOrder clockwise", () => {
    const seats = seatRing(["a", "b", "c", "d"], "b");
    expect(seats.map((seat) => seat.participantId)).toEqual(["b", "c", "d", "a"]);
    expect(seats[0]?.left).toBeCloseTo(50, 5);
    expect(seats[0]!.top).toBeGreaterThan(70);
    expect(seats[1]!.left).toBeLessThan(seats[0]!.left);
  });

  it("gives every seat a distinct spot for two through eight players", () => {
    for (const count of [2, 3, 4, 5, 6, 7, 8]) {
      const order = Array.from({ length: count }, (_, index) => `p${index}`);
      const seats = seatRing(order, "p0");
      const spots = new Set(seats.map((seat) => `${seat.left.toFixed(2)},${seat.top.toFixed(2)}`));
      expect(spots.size).toBe(count);
      expect(seats[0]?.participantId).toBe("p0");
      expect(seats[0]!.top).toBeGreaterThan(seats[1]!.top);
    }
  });

  it("leaves the ring in playerOrder when the viewer is not seated", () => {
    const seats = seatRing(["a", "b", "c"], "benched");
    expect(seats.map((seat) => seat.participantId)).toEqual(["a", "b", "c"]);
  });
});

describe("previewAction", () => {
  const order = ["a", "b", "c", "d"];

  it("sends skip, +2, and +4 two seats ahead", () => {
    const expected = { kind: "skip", skippedId: "b", nextId: "c" };
    expect(previewAction(order, "a", 1, "skip")).toEqual(expected);
    expect(previewAction(order, "a", 1, "drawTwo")).toEqual(expected);
    expect(previewAction(order, "a", 1, "wildDrawFour")).toEqual(expected);
  });

  it("flips direction on reverse and lands on the player behind you", () => {
    expect(previewAction(order, "a", 1, "reverse")).toEqual({
      kind: "reverse",
      nextId: "d",
      direction: -1,
      youAgain: false
    });
  });

  it("keeps a two-player reverse on the player who played it", () => {
    expect(previewAction(["a", "b"], "a", 1, "reverse")).toEqual({
      kind: "reverse",
      nextId: "a",
      direction: -1,
      youAgain: true
    });
  });

  it("ignores number cards", () => {
    expect(previewAction(order, "a", 1, 5)).toBeNull();
  });
});

describe("flowArrow", () => {
  it("points clockwise travel to the left along the bottom of the oval", () => {
    const arrow = flowArrow(Math.PI / 2, 1, 1);
    expect(arrow.y).toBeGreaterThan(50);
    expect(arrow.rotate).toBeCloseTo(180, 0);
  });
});
