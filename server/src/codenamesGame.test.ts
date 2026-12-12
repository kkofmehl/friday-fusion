import { beforeEach, describe, expect, it, vi } from "vitest";
import { CODENAMES_BOARD_SIZE } from "../../shared/codenamesLogic";
import {
  codenamesBeginPlay,
  codenamesEndTurn,
  codenamesGiveClue,
  codenamesGuess,
  codenamesSelect,
  codenamesNewBoard,
  codenamesSetRoster,
  createCodenamesGame,
  toPublicCodenamesState,
  type CodenamesGameInternal
} from "./codenamesGame";
import { CODENAMES_WORDS, pickCodenamesWords } from "./codenamesWords";
import * as words from "./codenamesWords";

const ACTIVE = ["r1", "r2", "b1", "b2"];

const roster = (): CodenamesGameInternal => {
  const game = createCodenamesGame();
  codenamesSetRoster(game, {
    activeIds: ACTIVE,
    redIds: ["r1", "r2"],
    blueIds: ["b1", "b2"],
    redCodeMasterId: "r1",
    blueCodeMasterId: "b1"
  });
  return game;
};

const deal = (game: CodenamesGameInternal): void => {
  codenamesBeginPlay(game, ACTIVE, () => 0);
};

describe("codenames words", () => {
  it("ships a few hundred unique original words", () => {
    expect(new Set(CODENAMES_WORDS).size).toBe(CODENAMES_WORDS.length);
    expect(CODENAMES_WORDS.length).toBeGreaterThanOrEqual(300);
    expect(CODENAMES_WORDS.every((word) => /^[a-z]+$/.test(word))).toBe(true);
    expect(pickCodenamesWords(CODENAMES_BOARD_SIZE, () => 0)).toHaveLength(CODENAMES_BOARD_SIZE);
  });
});

describe("codenamesGame", () => {
  beforeEach(() => {
    vi.spyOn(words, "pickCodenamesWords").mockImplementation((count) =>
      Array.from({ length: count }, (_, index) => `word${index}`)
    );
  });

  it("hides unrevealed colors from guessers and shows them to code masters", () => {
    const game = roster();
    deal(game);
    game.cards[0]!.color = "assassin";
    game.cards[0]!.word = "bomb";
    const guesser = toPublicCodenamesState(game, "r2");
    const master = toPublicCodenamesState(game, "r1");
    expect(guesser.status).toBe("givingClue");
    expect(master.status).toBe("givingClue");
    if (guesser.status !== "givingClue" || master.status !== "givingClue") {
      return;
    }
    expect(guesser.cards.every((card) => card.color === null)).toBe(true);
    expect(master.cards.every((card) => card.color !== null)).toBe(true);
    expect(master.cards[0]!.color).toBe("assassin");
    expect(JSON.stringify(guesser.cards)).not.toContain("assassin");
  });

  it("rejects a roster that leaves a team without a guesser", () => {
    const game = createCodenamesGame();
    expect(() =>
      codenamesSetRoster(game, {
        activeIds: ["r1", "b1", "b2"],
        redIds: ["r1"],
        blueIds: ["b1", "b2"],
        redCodeMasterId: "r1",
        blueCodeMasterId: "b1"
      })
    ).toThrow(/guesser/i);
  });

  it("ends the turn after the extra guess and rejects a board word as a clue", () => {
    const game = roster();
    deal(game);
    game.cards[0]!.color = "red";
    game.cards[1]!.color = "red";
    game.activeTeam = "red";
    game.status = "givingClue";
    expect(() => codenamesGiveClue(game, "r1", "word0", 1)).toThrow(/board/i);
    codenamesGiveClue(game, "r1", "fruit", 1);
    expect(game.guessesRemaining).toBe(2);
    codenamesSelect(game, "r2", game.cards[0]!.id);
    const watching = toPublicCodenamesState(game, "b1");
    if (watching.status === "guessing") {
      expect(watching.selectedCardId).toBe(game.cards[0]!.id);
    }
    codenamesGuess(game, "r2", game.cards[0]!.id);
    expect(game.selectedCardId).toBeNull();
    expect(game.status).toBe("guessing");
    expect(game.guessesRemaining).toBe(1);
    codenamesSelect(game, "r2", game.cards[1]!.id);
    codenamesGuess(game, "r2", game.cards[1]!.id);
    expect(game.status).toBe("givingClue");
    expect(game.activeTeam).toBe("blue");
    expect(game.activityLog.some((entry) => entry.kind === "turnEnd" && entry.reason === "limit")).toBe(true);
    const pub = toPublicCodenamesState(game, "b2");
    if (pub.status !== "givingClue") {
      throw new Error("expected givingClue");
    }
    expect(pub.cards[0]!.color).toBe("red");
    expect(pub.cards[2]!.color).toBeNull();
  });

  it("requires a guess before the team can end the turn", () => {
    const game = roster();
    deal(game);
    game.activeTeam = "red";
    game.status = "givingClue";
    codenamesGiveClue(game, "r1", "fruit", 2);
    expect(() => codenamesEndTurn(game, "r2")).toThrow(/at least one/i);
    game.cards[0]!.color = "red";
    codenamesSelect(game, "r2", game.cards[0]!.id);
    codenamesGuess(game, "r2", game.cards[0]!.id);
    expect(() => codenamesGuess(game, "r1", game.cards[1]!.id)).toThrow(/code master cannot guess/i);
    codenamesEndTurn(game, "r2");
    expect(game.activeTeam).toBe("blue");
    expect(game.activityLog.some((entry) => entry.kind === "turnEnd" && entry.reason === "pass")).toBe(true);
  });

  it("loses immediately when the assassin is opened", () => {
    const game = roster();
    deal(game);
    game.activeTeam = "red";
    game.status = "givingClue";
    game.cards[4]!.color = "assassin";
    game.cards[4]!.word = "bomb";
    codenamesGiveClue(game, "r1", "danger", 1);
    codenamesSelect(game, "r2", game.cards[4]!.id);
    codenamesGuess(game, "r2", game.cards[4]!.id);
    expect(game.status).toBe("finished");
    expect(game.winner).toBe("blue");
    expect(game.winReason).toBe("assassin");
    const pub = toPublicCodenamesState(game, "r2");
    if (pub.status !== "finished") {
      throw new Error("expected finished");
    }
    expect(pub.cards.every((card) => card.color !== null)).toBe(true);
    expect(pub.activityLog.some((entry) => entry.kind === "gameOver" && entry.reason === "assassin")).toBe(true);
  });

  it("awards the win to the other team when their last agent is opened", () => {
    const game = roster();
    deal(game);
    game.cards.forEach((card, index) => {
      card.color = index === 0 ? "blue" : "red";
      card.revealed = index !== 0 && card.color === "blue";
    });
    game.activeTeam = "red";
    game.status = "givingClue";
    codenamesGiveClue(game, "r1", "trap", 1);
    codenamesSelect(game, "r2", game.cards[0]!.id);
    codenamesGuess(game, "r2", game.cards[0]!.id);
    expect(game.status).toBe("finished");
    expect(game.winner).toBe("blue");
    expect(game.winReason).toBe("agents");
  });

  it("scores each winner the number of agents the other team still has covered", () => {
    const game = roster();
    deal(game);
    game.cards.forEach((card, index) => {
      if (index === 0) {
        card.color = "red";
        card.revealed = false;
      } else if (index <= 4) {
        card.color = "blue";
        card.revealed = false;
      } else {
        card.color = "neutral";
        card.revealed = true;
      }
    });
    game.activeTeam = "red";
    game.status = "givingClue";
    codenamesGiveClue(game, "r1", "finish", 1);
    codenamesSelect(game, "r2", game.cards[0]!.id);
    codenamesGuess(game, "r2", game.cards[0]!.id);
    expect(game.winner).toBe("red");
    expect(game.winnerPoints).toBe(4);
    const pub = toPublicCodenamesState(game, "b2");
    if (pub.status === "finished") {
      expect(pub.winnerPoints).toBe(4);
    }
  });

  it("deals a new board that keeps teams and covers the key again", () => {
    const game = roster();
    deal(game);
    game.activeTeam = "red";
    game.status = "givingClue";
    game.cards[4]!.color = "assassin";
    codenamesGiveClue(game, "r1", "danger", 1);
    codenamesSelect(game, "r2", game.cards[4]!.id);
    codenamesGuess(game, "r2", game.cards[4]!.id);
    codenamesNewBoard(game, () => 0);
    expect(game.redIds).toEqual(["r1", "r2"]);
    expect(game.redCodeMasterId).toBe("r1");
    expect(game.status).toBe("givingClue");
    expect(game.scoresApplied).toBe(false);
    const guesser = toPublicCodenamesState(game, "r2");
    if (guesser.status !== "givingClue") {
      throw new Error("expected a fresh clue phase");
    }
    expect(guesser.cards.every((card) => card.color === null && card.revealed === false)).toBe(true);
  });
});
