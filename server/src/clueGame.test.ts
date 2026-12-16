import { describe, expect, it } from "vitest";
import type { ClueState } from "../../shared/contracts";
import { roomCard, suspectCard, weaponCard } from "../../shared/clueLogic";
import {
  applyClueScores,
  clueAccuse,
  clueAssignRemaining,
  clueClaim,
  clueRemovePlayer,
  clueShow,
  clueSuggest,
  createClueGame,
  hydrateClueGame,
  toPublicClueState,
  type ClueGameInternal
} from "./clueGame";

const rngFrom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

function startThree(seed = 3): { game: ClueGameInternal; a: string; b: string; c: string } {
  const a = "scarlet-player";
  const b = "mustard-player";
  const c = "white-player";
  const game = createClueGame([a, b, c], rngFrom(seed));
  const rng = rngFrom(seed + 1);
  clueClaim(game, a, "scarlet", rng);
  clueClaim(game, b, "mustard", rng);
  clueClaim(game, c, "white", rng);
  return { game, a, b, c };
}

function publicJson(game: ClueGameInternal, viewer: string): { state: ClueState; json: string } {
  const state = toPublicClueState(game, viewer);
  return { state, json: JSON.stringify(state) };
}

describe("Clue deal", () => {
  it("puts one of each category in the envelope and deals the rest without overlap", () => {
    const { game, a, b, c } = startThree(8);
    expect(game.status).toBe("playing");
    expect(game.currentParticipantId).toBe(a);
    const envelope = game.envelope;
    if (!envelope) throw new Error("missing envelope");
    const dealt = [...(game.hands[a] ?? []), ...(game.hands[b] ?? []), ...(game.hands[c] ?? [])];
    expect(dealt).toHaveLength(18);
    expect(new Set(dealt).size).toBe(18);
    expect(dealt).not.toContain(suspectCard(envelope.suspect));
    expect(dealt).not.toContain(weaponCard(envelope.weapon));
    expect(dealt).not.toContain(roomCard(envelope.room));
  });

  it("lets the host assign anyone who has not picked", () => {
    const game = createClueGame(["a", "b", "c"], rngFrom(2));
    clueClaim(game, "a", "plum", rngFrom(2));
    expect(game.status).toBe("claiming");
    clueAssignRemaining(game, rngFrom(9));
    expect(game.status).toBe("playing");
    expect(game.assignments.plum).toBe("a");
    expect(Object.values(game.assignments).filter(Boolean)).toHaveLength(3);
  });
});

describe("Clue secrecy", () => {
  it("hides the other hand and the envelope, and shows a card only to the suggester", () => {
    const { game, a, b, c } = startThree(4);
    game.hands = {
      [a]: [suspectCard("green"), roomCard("hall"), weaponCard("knife")],
      [b]: [weaponCard("rope"), weaponCard("candlestick")],
      [c]: [roomCard("study")]
    };
    game.known = {
      [a]: [...game.hands[a]!],
      [b]: [...game.hands[b]!],
      [c]: [...game.hands[c]!]
    };
    game.envelope = { suspect: "plum", weapon: "wrench", room: "kitchen" };
    game.locations.scarlet = { kind: "room", room: "lounge" };
    game.maySuggest.scarlet = true;
    game.phase = "room";
    game.currentParticipantId = a;

    clueSuggest(game, a, "mustard", "rope");
    expect(game.phase).toBe("disprove");
    expect(game.suggestion?.disproverId).toBe(b);
    const suggestLog = game.log.find((entry) => entry.text.includes("suggested"));
    expect(suggestLog?.participantId).toBe(a);
    expect(suggestLog?.suspectId).toBe("scarlet");
    expect(suggestLog?.text).toMatch(/^suggested /);

    const before = publicJson(game, c);
    expect(before.state.myHand).toEqual([roomCard("study")]);
    expect(before.state.shownCard).toBeNull();
    expect(before.state.solution).toBeNull();
    expect(before.state.matchingCards).toEqual([]);
    expect(before.json).not.toContain("envelope");
    expect(before.json).not.toContain("weapon:rope");
    expect(before.json).not.toContain("suspect:plum");
    expect(before.json).not.toContain(weaponCard("candlestick"));
    expect(toPublicClueState(game, b).matchingCards).toContain(weaponCard("rope"));

    clueShow(game, b, weaponCard("rope"));
    const suggester = toPublicClueState(game, a);
    const bystander = publicJson(game, c);
    expect(suggester.shownCard).toBe(weaponCard("rope"));
    expect(suggester.myKnown).toContain(weaponCard("rope"));
    expect(bystander.state.shownCard).toBeNull();
    expect(bystander.json).not.toContain("weapon:rope");
    expect(bystander.state.solution).toBeNull();
  });

  it("does not publish the solution after a wrong accusation", () => {
    const { game, a, b, c } = startThree(5);
    game.envelope = { suspect: "plum", weapon: "wrench", room: "kitchen" };
    game.hands = {
      [a]: [suspectCard("green")],
      [b]: [weaponCard("knife")],
      [c]: [roomCard("study")]
    };
    game.known = {
      [a]: [...game.hands[a]!],
      [b]: [...game.hands[b]!],
      [c]: [...game.hands[c]!]
    };
    game.phase = "choose";
    game.currentParticipantId = a;
    clueAccuse(game, a, "green", "knife", "study");
    expect(game.status).toBe("playing");
    expect(game.eliminated).toContain(a);
    const view = publicJson(game, c);
    expect(view.state.solution).toBeNull();
    expect(view.json).not.toContain("envelope");
    expect(view.json).not.toContain("suspect:plum");
    expect(view.json).not.toContain("weapon:wrench");
    expect(view.json).not.toContain("room:kitchen");
    expect(view.state.eliminatedParticipantIds).toContain(a);
    expect(game.currentParticipantId).toBe(b);
  });

  it("awards the winner session points once", () => {
    const { game, a, b } = startThree(6);
    game.envelope = { suspect: "plum", weapon: "wrench", room: "kitchen" };
    game.phase = "choose";
    game.currentParticipantId = a;
    clueAccuse(game, a, "plum", "wrench", "kitchen");
    expect(game.status).toBe("finished");
    expect(toPublicClueState(game, b).solution).toEqual(game.envelope);
    expect(toPublicClueState(game, b).winnerPoints).toBe(3);
    expect(toPublicClueState(game, b).abandoned).toBe(false);
    const table = [
      { id: a, score: 0 },
      { id: b, score: 0 },
      { id: "white-player", score: 0 }
    ];
    applyClueScores(table, game);
    expect(table[0]?.score).toBe(3);
    applyClueScores(table, game);
    expect(table[0]?.score).toBe(3);
    const restored = hydrateClueGame(JSON.parse(JSON.stringify(game)));
    expect(restored.envelope).toEqual(game.envelope);
    expect(JSON.stringify(toPublicClueState(restored, b))).not.toContain("envelope");
    expect(toPublicClueState(restored, b).solution).toEqual(game.envelope);
  });
});

describe("Clue leave mid-game", () => {
  function startFour(seed = 11): {
    game: ClueGameInternal;
    a: string;
    b: string;
    c: string;
    d: string;
  } {
    const a = "scarlet-player";
    const b = "mustard-player";
    const c = "white-player";
    const d = "green-player";
    const game = createClueGame([a, b, c, d], rngFrom(seed));
    const rng = rngFrom(seed + 1);
    clueClaim(game, a, "scarlet", rng);
    clueClaim(game, b, "mustard", rng);
    clueClaim(game, c, "white", rng);
    clueClaim(game, d, "green", rng);
    return { game, a, b, c, d };
  }

  it("deals the leaver's cards to remaining players at random", () => {
    const { game, a, b, c, d } = startFour(12);
    game.hands = {
      [a]: [suspectCard("plum"), weaponCard("knife")],
      [b]: [weaponCard("rope")],
      [c]: [roomCard("hall")],
      [d]: [roomCard("study"), weaponCard("wrench"), suspectCard("peacock")]
    };
    game.known = {
      [a]: [...game.hands[a]!],
      [b]: [...game.hands[b]!],
      [c]: [...game.hands[c]!],
      [d]: [...game.hands[d]!]
    };
    const before = [...game.hands[d]!];
    clueRemovePlayer(game, d, rngFrom(99));
    expect(game.playerIds).not.toContain(d);
    expect(game.assignments.green).toBeNull();
    expect(game.hands[d]).toBeUndefined();
    const remainingCards = [...(game.hands[a] ?? []), ...(game.hands[b] ?? []), ...(game.hands[c] ?? [])];
    for (const card of before) {
      expect(remainingCards).toContain(card);
    }
    expect(game.status).toBe("playing");
  });

  it("ends with no winner and reveals the solution when only two detectives remain", () => {
    const { game, a, b, c } = startThree(13);
    game.envelope = { suspect: "plum", weapon: "wrench", room: "kitchen" };
    game.hands = {
      [a]: [suspectCard("green"), weaponCard("knife")],
      [b]: [weaponCard("rope")],
      [c]: [roomCard("study")]
    };
    game.known = {
      [a]: [...game.hands[a]!],
      [b]: [...game.hands[b]!],
      [c]: [...game.hands[c]!]
    };
    clueRemovePlayer(game, c, rngFrom(7));
    expect(game.status).toBe("finished");
    expect(game.abandoned).toBe(true);
    expect(game.winnerId).toBeNull();
    expect(game.unsolved).toBe(true);
    const view = toPublicClueState(game, a);
    expect(view.solution).toEqual(game.envelope);
    expect(view.abandoned).toBe(true);
    expect(view.winnerPoints).toBe(0);
  });

  it("asks the next player to disprove when the current shower leaves", () => {
    const { game, a, b, c, d } = startFour(14);
    game.hands = {
      [a]: [suspectCard("green")],
      [b]: [weaponCard("rope")],
      [c]: [weaponCard("candlestick")],
      [d]: [weaponCard("knife"), roomCard("lounge")]
    };
    game.known = {
      [a]: [...game.hands[a]!],
      [b]: [...game.hands[b]!],
      [c]: [...game.hands[c]!],
      [d]: [...game.hands[d]!]
    };
    game.envelope = { suspect: "plum", weapon: "wrench", room: "kitchen" };
    game.locations.scarlet = { kind: "room", room: "lounge" };
    game.maySuggest.scarlet = true;
    game.phase = "room";
    game.currentParticipantId = a;
    clueSuggest(game, a, "mustard", "knife");
    expect(game.phase).toBe("disprove");
    expect(game.suggestion?.disproverId).toBe(d);
    clueRemovePlayer(game, d, rngFrom(3));
    expect(game.status).toBe("playing");
    expect(game.playerIds).toEqual([a, b, c]);
    expect(game.suggestion?.disproverId).not.toBe(d);
    expect(game.phase === "disprove" || game.phase === "afterSuggestion").toBe(true);
  });
});
