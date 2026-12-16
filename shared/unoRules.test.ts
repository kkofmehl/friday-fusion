import { describe, expect, it } from "vitest";
import type { UnoCard } from "./contracts";
import {
  advanceTurnAfterPlay,
  unoCanPlayCard,
  unoCanPlayCardOnTurn,
  unoCanStackDrawCard,
  unoDrawCardValue,
  peekNextParticipantId
} from "./unoRules";

describe("unoRules No Mercy helpers", () => {
  it("maps draw card values for stacking", () => {
    expect(unoDrawCardValue("drawTwo")).toBe(2);
    expect(unoDrawCardValue("drawFour")).toBe(4);
    expect(unoDrawCardValue("wildReverseDrawFour")).toBe(4);
    expect(unoDrawCardValue("wildDrawSix")).toBe(6);
    expect(unoDrawCardValue("wildDrawTen")).toBe(10);
    expect(unoDrawCardValue("skip")).toBe(0);
  });

  it("allows equal-or-higher stack replies only", () => {
    const plusFour: UnoCard = { id: "a", color: "red", rank: "drawFour" };
    const plusTwo: UnoCard = { id: "b", color: "blue", rank: "drawTwo" };
    const plusSix: UnoCard = { id: "c", color: "wild", rank: "wildDrawSix" };
    expect(unoCanStackDrawCard(plusFour, 4)).toBe(true);
    expect(unoCanStackDrawCard(plusTwo, 4)).toBe(false);
    expect(unoCanStackDrawCard(plusSix, 4)).toBe(true);
  });

  it("classic still blocks Wild Draw Four when holding the active color", () => {
    const hand: UnoCard[] = [
      { id: "w", color: "wild", rank: "wildDrawFour" },
      { id: "r", color: "red", rank: 3 }
    ];
    const top: UnoCard = { id: "t", color: "blue", rank: 5 };
    expect(unoCanPlayCard(hand[0]!, top, "red", hand, "classic")).toBe(false);
    expect(unoCanPlayCard(hand[0]!, top, "red", hand, "noMercy")).toBe(true);
  });

  it("No Mercy wilds are always playable", () => {
    const hand: UnoCard[] = [{ id: "w", color: "wild", rank: "wildDrawTen" }];
    const top: UnoCard = { id: "t", color: "green", rank: 2 };
    expect(unoCanPlayCard(hand[0]!, top, "green", hand, "noMercy")).toBe(true);
  });

  it("when a draw stack is open, only stackable draws may be played", () => {
    const top: UnoCard = { id: "t", color: "red", rank: "drawTwo" };
    const hand: UnoCard[] = [
      { id: "a", color: "red", rank: 5 },
      { id: "b", color: "blue", rank: "drawFour" }
    ];
    expect(unoCanPlayCardOnTurn(hand[0]!, top, "red", hand, "noMercy", 2, 2)).toBe(false);
    expect(unoCanPlayCardOnTurn(hand[1]!, top, "red", hand, "noMercy", 2, 2)).toBe(true);
  });

  it("after drawing, only the pending drawn card is playable even if others match", () => {
    const top: UnoCard = { id: "t", color: "red", rank: 3 };
    const hand: UnoCard[] = [
      { id: "kept", color: "red", rank: 5 },
      { id: "drawn", color: "red", rank: 7 }
    ];
    expect(unoCanPlayCardOnTurn(hand[0]!, top, "red", hand, "classic", 0, 0, "drawn")).toBe(false);
    expect(unoCanPlayCardOnTurn(hand[1]!, top, "red", hand, "classic", 0, 0, "drawn")).toBe(true);
    expect(unoCanPlayCardOnTurn(hand[0]!, top, "red", hand, "noMercy", 0, 0, "drawn")).toBe(false);
    expect(unoCanPlayCardOnTurn(hand[1]!, top, "red", hand, "noMercy", 0, 0, "drawn")).toBe(true);
  });

  it("Skip Everyone keeps the same player", () => {
    const out = advanceTurnAfterPlay(["a", "b", "c"], 0, 1, "skipEveryone", { mode: "noMercy" });
    expect(out.currentPlayerIndex).toBe(0);
  });

  it("opening a draw stack advances one seat", () => {
    const out = advanceTurnAfterPlay(["a", "b", "c"], 0, 1, "drawTwo", {
      mode: "noMercy",
      openDrawStack: true
    });
    expect(out.currentPlayerIndex).toBe(1);
  });

  it("skips eliminated players when peeking next", () => {
    expect(peekNextParticipantId(["a", "b", "c"], 0, 1, 1, ["b"])).toBe("c");
  });

  it("classic skip still jumps two seats", () => {
    const out = advanceTurnAfterPlay(["a", "b", "c", "d"], 0, 1, "skip");
    expect(out.currentPlayerIndex).toBe(2);
  });
});
