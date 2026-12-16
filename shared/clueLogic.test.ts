import { describe, expect, it } from "vitest";
import {
  CLUE_DOORS,
  CLUE_SECRET_PASSAGES,
  CLUE_STARTS,
  clueBoardProblems,
  clueCanAccuse,
  clueCanSuggest,
  clueDestinations,
  clueDisproveAskOrder,
  cluePlayerOrder,
  clueTurnOptions,
  clueWinPoints,
  isHallway
} from "./clueLogic";

describe("clue board", () => {
  it("matches the classic room arrangement, doors, and secret passages", () => {
    expect(clueBoardProblems()).toEqual([]);
    expect(CLUE_DOORS.filter((door) => door.room === "study")).toHaveLength(1);
    expect(CLUE_DOORS.filter((door) => door.room === "hall")).toHaveLength(3);
    expect(CLUE_DOORS.filter((door) => door.room === "ballroom")).toHaveLength(4);
    expect(CLUE_SECRET_PASSAGES.study).toBe("kitchen");
    expect(CLUE_SECRET_PASSAGES.kitchen).toBe("study");
    expect(CLUE_SECRET_PASSAGES.lounge).toBe("conservatory");
    expect(CLUE_SECRET_PASSAGES.conservatory).toBe("lounge");
    expect(CLUE_SECRET_PASSAGES.hall).toBeUndefined();
  });

  it("puts every suspect on a distinct hallway start", () => {
    const squares = Object.values(CLUE_STARTS);
    expect(new Set(squares).size).toBe(6);
    for (const square of squares) {
      expect(isHallway(square)).toBe(true);
    }
  });
});

describe("clueDestinations", () => {
  const fromHall = { kind: "hall" as const, square: "5,7" };

  it("does not let you stop on the square you started on", () => {
    const destinations = clueDestinations({ from: fromHall, roll: 2, occupied: new Set() });
    expect(destinations.some((destination) => destination.kind === "hall" && destination.square === "5,7")).toBe(
      false
    );
  });

  it("stops in a room even when the roll had squares left, and does not stop short in the hall", () => {
    const one = clueDestinations({ from: fromHall, roll: 1, occupied: new Set() });
    expect(one.some((destination) => destination.kind === "room")).toBe(false);
    expect(one).toContainEqual({ kind: "hall", square: "4,7" });

    const two = clueDestinations({ from: fromHall, roll: 2, occupied: new Set() });
    expect(two).toContainEqual({ kind: "room", room: "study" });
    expect(two.some((destination) => destination.kind === "hall" && destination.square === "4,7")).toBe(false);
  });

  it("cannot land on or pass through another suspect", () => {
    const destinations = clueDestinations({ from: fromHall, roll: 2, occupied: new Set(["4,7"]) });
    expect(destinations).not.toContainEqual({ kind: "room", room: "study" });
    expect(destinations.some((destination) => destination.kind === "hall" && destination.square === "4,7")).toBe(
      false
    );
  });

  it("blocks every door out of the Study when an opponent stands in the doorway", () => {
    const destinations = clueDestinations({
      from: { kind: "room", room: "study" },
      roll: 6,
      occupied: new Set(["4,7"])
    });
    expect(destinations).toEqual([]);
  });

  it("cannot re-enter the room you started the turn in", () => {
    const destinations = clueDestinations({
      from: { kind: "room", room: "hall" },
      roll: 6,
      occupied: new Set()
    });
    expect(destinations.some((destination) => destination.kind === "room" && destination.room === "hall")).toBe(false);
    expect(destinations.some((destination) => destination.kind === "hall")).toBe(true);
  });
});

describe("suggestions and accusations", () => {
  it("allows a suggestion only for the room you may ask about", () => {
    expect(clueCanSuggest({ kind: "room", room: "library" }, true, "room")).toBe(true);
    expect(clueCanSuggest({ kind: "room", room: "library" }, true, "choose")).toBe(true);
    expect(clueCanSuggest({ kind: "room", room: "library" }, false, "room")).toBe(false);
    expect(clueCanSuggest({ kind: "hall", square: "5,7" }, true, "settled")).toBe(false);
  });

  it("allows an accusation from a hallway on your turn", () => {
    expect(clueCanAccuse("settled", false)).toBe(true);
    expect(clueCanAccuse("choose", false)).toBe(true);
    const options = clueTurnOptions({
      phase: "settled",
      location: { kind: "hall", square: "5,7" },
      occupied: new Set(),
      maySuggest: false,
      eliminated: false,
      isCurrent: true,
      dieRoll: null
    });
    expect(options.canAccuse).toBe(true);
    expect(options.canSuggest).toBe(false);
    expect(options.canEnd).toBe(true);
  });

  it("offers a secret passage from a corner room instead of requiring a roll", () => {
    const options = clueTurnOptions({
      phase: "choose",
      location: { kind: "room", room: "study" },
      occupied: new Set(),
      maySuggest: false,
      eliminated: false,
      isCurrent: true,
      dieRoll: null
    });
    expect(options.canPassage).toBe(true);
    expect(options.passageTo).toBe("kitchen");
    expect(options.canAccuse).toBe(true);
  });

  it("refuses an accusation while you are showing a card or after you are out", () => {
    expect(clueCanAccuse("disprove", false)).toBe(false);
    expect(clueCanAccuse("choose", true)).toBe(false);
  });
});

describe("turn order and scoring", () => {
  it("starts with Miss Scarlet and skips suspects nobody claimed", () => {
    expect(
      cluePlayerOrder({
        scarlet: "p1",
        mustard: null,
        white: "p2",
        green: null,
        peacock: null,
        plum: "p3"
      })
    ).toEqual(["p1", "p2", "p3"]);
  });

  it("awards one session point per detective", () => {
    expect(clueWinPoints(4)).toBe(4);
  });

  it("asks the next players in turn order after a suggestion", () => {
    expect(clueDisproveAskOrder(["a", "b", "c", "d"], "b")).toEqual(["c", "d", "a"]);
    expect(clueDisproveAskOrder(["a", "b", "c"], "a")).toEqual(["b", "c"]);
  });
});
