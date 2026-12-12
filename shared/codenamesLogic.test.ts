import { describe, expect, it } from "vitest";
import {
  buildCodenamesKey,
  codenamesCanEndTurn,
  codenamesWinPoints,
  guessesAllowedForClue,
  resolveCodenamesGuess,
  validateCodenamesClue,
  validateCodenamesRoster
} from "./codenamesLogic";

const rngFrom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

describe("buildCodenamesKey", () => {
  it("gives the starting team 9 cards, the other team 8, 7 neutral, and 1 assassin", () => {
    const key = buildCodenamesKey("red", rngFrom(4));
    expect(key).toHaveLength(25);
    expect(key.filter((color) => color === "red")).toHaveLength(9);
    expect(key.filter((color) => color === "blue")).toHaveLength(8);
    expect(key.filter((color) => color === "neutral")).toHaveLength(7);
    expect(key.filter((color) => color === "assassin")).toHaveLength(1);
  });

  it("swaps the 9 and 8 when blue starts", () => {
    const key = buildCodenamesKey("blue", rngFrom(9));
    expect(key.filter((color) => color === "blue")).toHaveLength(9);
    expect(key.filter((color) => color === "red")).toHaveLength(8);
  });
});

describe("validateCodenamesClue", () => {
  const board = ["beach", "hotel", "breakfast", "airport", "cat"];

  it("accepts a single word that does not overlap the board", () => {
    expect(validateCodenamesClue("  Ocean ", board)).toEqual({ ok: true, word: "Ocean" });
  });

  it("rejects an exact board word regardless of case", () => {
    expect(validateCodenamesClue("BEACH", board).ok).toBe(false);
    expect(validateCodenamesClue("hotel", board).ok).toBe(false);
  });

  it("rejects a clue that contains or is contained in a board word when both are at least 4 letters", () => {
    expect(validateCodenamesClue("break", board).ok).toBe(false);
    expect(validateCodenamesClue("port", board).ok).toBe(false);
    expect(validateCodenamesClue("airports", board).ok).toBe(false);
  });

  it("allows a short clue that is only a fragment of a longer board word", () => {
    expect(validateCodenamesClue("catalog", board)).toEqual({ ok: true, word: "catalog" });
  });

  it("rejects spaces and punctuation", () => {
    expect(validateCodenamesClue("two words", board).ok).toBe(false);
    expect(validateCodenamesClue("ocean!", board).ok).toBe(false);
    expect(validateCodenamesClue("", board).ok).toBe(false);
  });
});

describe("guessesAllowedForClue", () => {
  it("allows one extra guess, including after a zero clue", () => {
    expect(guessesAllowedForClue(0)).toBe(1);
    expect(guessesAllowedForClue(2)).toBe(3);
    expect(guessesAllowedForClue("unlimited")).toBe("unlimited");
  });

  it("requires at least one guess before the turn can end", () => {
    expect(codenamesCanEndTurn(0)).toBe(false);
    expect(codenamesCanEndTurn(1)).toBe(true);
  });
});

describe("resolveCodenamesGuess", () => {
  const noneLeft = (): number => 0;
  const someLeft = (): number => 2;

  it("continues on your own card while agents remain", () => {
    expect(resolveCodenamesGuess("red", "red", someLeft)).toEqual({ type: "continue" });
  });

  it("wins when the guessing team opens its last agent", () => {
    expect(resolveCodenamesGuess("red", "red", noneLeft)).toEqual({
      type: "win",
      winner: "red",
      reason: "agents"
    });
  });

  it("ends the turn on a neutral card", () => {
    expect(resolveCodenamesGuess("neutral", "red", someLeft)).toEqual({ type: "turnEnd" });
  });

  it("ends the turn on an opponent card that is not their last", () => {
    expect(resolveCodenamesGuess("blue", "red", someLeft)).toEqual({ type: "turnEnd" });
  });

  it("gives the win to the opponent when their last agent is opened", () => {
    expect(resolveCodenamesGuess("blue", "red", noneLeft)).toEqual({
      type: "win",
      winner: "blue",
      reason: "agents"
    });
  });

  it("gives the win to the other team when the assassin is opened", () => {
    expect(resolveCodenamesGuess("assassin", "red", someLeft)).toEqual({
      type: "win",
      winner: "blue",
      reason: "assassin"
    });
  });
});

describe("codenamesWinPoints", () => {
  it("awards each winner the number of agents the other team still has covered", () => {
    const cards = [
      ...Array.from({ length: 4 }, () => ({ color: "blue" as const, revealed: false })),
      { color: "blue" as const, revealed: true },
      { color: "red" as const, revealed: true },
      { color: "assassin" as const, revealed: false }
    ];
    expect(codenamesWinPoints(cards, "red")).toBe(4);
  });
});

describe("validateCodenamesRoster", () => {
  const activeIds = ["a", "b", "c", "d"];

  it("accepts two teams with a code master and a guesser each", () => {
    expect(() =>
      validateCodenamesRoster({
        activeIds,
        redIds: ["a", "b"],
        blueIds: ["c", "d"],
        redCodeMasterId: "a",
        blueCodeMasterId: "c"
      })
    ).not.toThrow();
  });

  it("rejects a team with no guesser", () => {
    expect(() =>
      validateCodenamesRoster({
        activeIds: ["a", "b", "c"],
        redIds: ["a"],
        blueIds: ["b", "c"],
        redCodeMasterId: "a",
        blueCodeMasterId: "b"
      })
    ).toThrow(/code master and at least one guesser/i);
  });

  it("rejects a code master who is not on that team", () => {
    expect(() =>
      validateCodenamesRoster({
        activeIds,
        redIds: ["a", "b"],
        blueIds: ["c", "d"],
        redCodeMasterId: "c",
        blueCodeMasterId: "d"
      })
    ).toThrow(/code master from that team/i);
  });
});
