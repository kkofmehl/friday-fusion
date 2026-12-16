import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { UnoGame } from "./UnoGame";
import type { SessionState } from "../../../shared/contracts";

const baseSession = (over: Partial<SessionState> = {}): SessionState => ({
  sessionId: "s1",
  sessionName: "Test",
  joinCode: "TEST",
  participants: [
    { id: "a", displayName: "Ann", score: 0, isHost: true, isActive: true },
    { id: "b", displayName: "Bob", score: 0, isHost: false, isActive: true }
  ],
  activeGame: "uno",
  gameState: {
    type: "uno",
    state: {
      status: "playing",
      mode: "classic",
      currentPlayerId: "a",
      playerOrder: ["a", "b"],
      direction: 1,
      activeColor: "red",
      topDiscard: { id: "d0", color: "red", rank: 3 },
      handCounts: { a: 3, b: 4 },
      myHand: [
        { id: "c1", color: "red", rank: 5 },
        { id: "c2", color: "blue", rank: 3 }
      ],
      drawPileCount: 90,
      unoCatchOpenFor: null,
      unoCatchAllowedAfterMs: null,
      unoAnnouncedParticipantId: null,
      currentHasDrawn: false,
      pendingDrawnCardId: null,
      pendingDrawAmount: 0,
      pendingDrawMinValue: 0,
      eliminatedParticipantIds: [],
      pendingAction: null
    }
  },
  ...over
});

describe("UnoGame", () => {
  it("renders draw and shows your turn", () => {
    const send = vi.fn();
    render(
      <UnoGame
        session={baseSession()}
        currentParticipantId="a"
        isHost
        canPlay
        send={send}
      />
    );
    expect(screen.getByText("Your turn")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Draw a card/i })).toBeTruthy();
  });

  it("highlights the main table when it is your turn", () => {
    const { container } = render(
      <UnoGame session={baseSession()} currentParticipantId="a" isHost canPlay send={vi.fn()} />
    );
    expect(container.querySelector(".game-area-turn--active")).toBeTruthy();
  });

  it("shows UNO announcement banner", () => {
    const send = vi.fn();
    const session = baseSession({
      gameState: {
        type: "uno",
        state: {
          status: "playing",
          mode: "classic",
          currentPlayerId: "a",
          playerOrder: ["a", "b"],
          direction: 1,
          activeColor: "red",
          topDiscard: { id: "d0", color: "red", rank: 3 },
          handCounts: { a: 1, b: 4 },
          myHand: [{ id: "c1", color: "red", rank: 5 }],
          drawPileCount: 90,
          unoCatchOpenFor: null,
          unoCatchAllowedAfterMs: null,
          unoAnnouncedParticipantId: "b",
          currentHasDrawn: false,
          pendingDrawnCardId: null,
          pendingDrawAmount: 0,
          pendingDrawMinValue: 0,
          eliminatedParticipantIds: [],
          pendingAction: null
        }
      }
    });
    render(
      <UnoGame session={session} currentParticipantId="a" isHost canPlay send={send} />
    );
    expect(screen.getByRole("status").textContent).toMatch(/Bob called UNO/i);
  });

  it("hides catch action until delay elapses", () => {
    const send = vi.fn();
    const future = Date.now() + 8000;
    const session = baseSession({
      gameState: {
        type: "uno",
        state: {
          status: "playing",
          mode: "classic",
          currentPlayerId: "a",
          playerOrder: ["a", "b"],
          direction: 1,
          activeColor: "red",
          topDiscard: { id: "d0", color: "red", rank: 3 },
          handCounts: { a: 3, b: 1 },
          myHand: [
            { id: "c1", color: "red", rank: 5 },
            { id: "c2", color: "blue", rank: 3 }
          ],
          drawPileCount: 90,
          unoCatchOpenFor: "b",
          unoCatchAllowedAfterMs: future,
          unoAnnouncedParticipantId: null,
          currentHasDrawn: false,
          pendingDrawnCardId: null,
          pendingDrawAmount: 0,
          pendingDrawMinValue: 0,
          eliminatedParticipantIds: [],
          pendingAction: null
        }
      }
    });
    render(
      <UnoGame session={session} currentParticipantId="a" isHost canPlay send={send} />
    );
    expect(screen.queryByRole("button", { name: /Catch missed UNO/i })).toBeNull();
    expect(screen.getByText(/Missed UNO can be called in/i)).toBeTruthy();
  });

  it("shows winner banner and host deal button on finished state (hooks stable)", () => {
    const send = vi.fn();
    const session = baseSession({
      participants: [
        { id: "a", displayName: "Ann", score: 0, isHost: true, isActive: true },
        { id: "b", displayName: "Bob", score: 5, isHost: false, isActive: true }
      ],
      gameState: {
        type: "uno",
        state: { status: "finished", mode: "classic", winnerParticipantId: "b" }
      }
    });
    render(
      <UnoGame session={session} currentParticipantId="a" isHost canPlay send={send} />
    );
    expect(screen.getByRole("status").textContent).toMatch(/Winner/i);
    expect(screen.getByRole("status").textContent).toMatch(/Bob/);
    expect(screen.getByText(/score is now/i).textContent).toMatch(/5/);
    const deal = screen.getByRole("button", { name: /Deal new hand/i });
    deal.click();
    expect(send).toHaveBeenCalledWith({
      type: "game:start",
      payload: { game: "uno", options: { unoMode: "classic" } }
    });
  });

  it("No Mercy shows stack accept and mode pill", () => {
    const send = vi.fn();
    const session = baseSession({
      gameState: {
        type: "uno",
        state: {
          status: "playing",
          mode: "noMercy",
          currentPlayerId: "a",
          playerOrder: ["a", "b"],
          direction: 1,
          activeColor: "red",
          topDiscard: { id: "d0", color: "red", rank: "drawTwo" },
          handCounts: { a: 2, b: 4 },
          myHand: [
            { id: "c1", color: "blue", rank: "drawFour" },
            { id: "c2", color: "yellow", rank: 3 }
          ],
          drawPileCount: 90,
          unoCatchOpenFor: null,
          unoCatchAllowedAfterMs: null,
          unoAnnouncedParticipantId: null,
          currentHasDrawn: false,
          pendingDrawnCardId: null,
          pendingDrawAmount: 2,
          pendingDrawMinValue: 2,
          eliminatedParticipantIds: [],
          pendingAction: null
        }
      }
    });
    render(
      <UnoGame session={session} currentParticipantId="a" isHost canPlay send={send} />
    );
    expect(screen.getByText("No Mercy")).toBeTruthy();
    expect(screen.getByText(/Draw stack/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Accept \+2/i }));
    expect(send).toHaveBeenCalledWith({ type: "uno:acceptDrawStack", payload: {} });
  });

  it("No Mercy deal new hand preserves mode", () => {
    const send = vi.fn();
    const session = baseSession({
      gameState: {
        type: "uno",
        state: { status: "finished", mode: "noMercy", winnerParticipantId: "a" }
      }
    });
    render(
      <UnoGame session={session} currentParticipantId="a" isHost canPlay send={send} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Deal new hand/i }));
    expect(send).toHaveBeenCalledWith({
      type: "game:start",
      payload: { game: "uno", options: { unoMode: "noMercy" } }
    });
  });

  it("finished state as guest shows no deal button", () => {
    const send = vi.fn();
    const session = baseSession({
      gameState: {
        type: "uno",
        state: { status: "finished", mode: "classic", winnerParticipantId: "a" }
      }
    });
    render(
      <UnoGame session={session} currentParticipantId="b" isHost={false} canPlay send={send} />
    );
    expect(screen.queryByRole("button", { name: /Deal new hand/i })).toBeNull();
  });

  it("seats players around the table and previews skip and reverse", () => {
    const session = baseSession({
      participants: [
        { id: "a", displayName: "Ann", score: 0, isHost: true, isActive: true },
        { id: "b", displayName: "Bob", score: 0, isHost: false, isActive: true },
        { id: "c", displayName: "Cara", score: 0, isHost: false, isActive: true },
        { id: "d", displayName: "Dan", score: 0, isHost: false, isActive: true }
      ],
      gameState: {
        type: "uno",
        state: {
          status: "playing",
          mode: "classic",
          currentPlayerId: "a",
          playerOrder: ["a", "b", "c", "d"],
          direction: 1,
          activeColor: "red",
          topDiscard: { id: "d0", color: "red", rank: 3 },
          handCounts: { a: 3, b: 4, c: 6, d: 2 },
          myHand: [
            { id: "s", color: "red", rank: "skip" },
            { id: "r", color: "yellow", rank: "reverse" },
            { id: "w", color: "wild", rank: "wild" }
          ],
          drawPileCount: 80,
          unoCatchOpenFor: null,
          unoCatchAllowedAfterMs: null,
          unoAnnouncedParticipantId: null,
          currentHasDrawn: false,
          pendingDrawnCardId: null,
          pendingDrawAmount: 0,
          pendingDrawMinValue: 0,
          eliminatedParticipantIds: [],
          pendingAction: null
        }
      }
    });
    const send = vi.fn();
    render(<UnoGame session={session} currentParticipantId="a" isHost canPlay send={send} />);

    expect(screen.getByRole("listitem", { name: "Ann, 3 cards, you, current turn" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Bob, 4 cards, next" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Cara, 6 cards" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Dan, 2 cards" })).toBeTruthy();
    expect(screen.getByText("Clockwise")).toBeTruthy();
    expect(screen.getByText("Next: Bob")).toBeTruthy();

    fireEvent.mouseEnter(screen.getByRole("button", { name: "Red Skip" }));
    expect(screen.getByText("Skips Bob. Cara would play next.")).toBeTruthy();
    expect(screen.getByText("Skipped")).toBeTruthy();
    expect(screen.getByText("Plays next")).toBeTruthy();

    fireEvent.mouseEnter(screen.getByRole("button", { name: "Yellow Reverse" }));
    expect(screen.getByText("Reverses to Dan.")).toBeTruthy();
    expect(screen.getByText("Counterclockwise")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Wild" }));
    expect(screen.getByRole("group", { name: "Choose wild color" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Choose red" }));
    expect(send).toHaveBeenCalledWith({
      type: "uno:playCard",
      payload: { cardId: "w", chosenColor: "red" }
    });
  });

  it("draws from the pile in the middle", () => {
    const send = vi.fn();
    render(<UnoGame session={baseSession()} currentParticipantId="a" isHost canPlay send={send} />);
    fireEvent.click(screen.getByRole("button", { name: "Draw pile, 90 cards" }));
    expect(send).toHaveBeenCalledWith({ type: "uno:draw", payload: {} });
  });

  it("shows Draw until color buttons for Color Roulette", () => {
    const send = vi.fn();
    const session = baseSession({
      gameState: {
        type: "uno",
        state: {
          status: "playing",
          mode: "noMercy",
          currentPlayerId: "a",
          playerOrder: ["a", "b"],
          direction: 1,
          activeColor: "red",
          topDiscard: { id: "d0", color: "wild", rank: "wildColorRoulette" },
          handCounts: { a: 2, b: 4 },
          myHand: [
            { id: "c1", color: "red", rank: 5 },
            { id: "c2", color: "blue", rank: 3 }
          ],
          drawPileCount: 90,
          unoCatchOpenFor: null,
          unoCatchAllowedAfterMs: null,
          unoAnnouncedParticipantId: null,
          currentHasDrawn: false,
          pendingDrawnCardId: null,
          pendingDrawAmount: 0,
          pendingDrawMinValue: 0,
          eliminatedParticipantIds: [],
          pendingAction: { kind: "colorRoulette", victimId: "a" }
        }
      }
    });
    render(<UnoGame session={session} currentParticipantId="a" isHost canPlay send={send} />);
    fireEvent.click(screen.getByRole("button", { name: "Draw until Blue" }));
    expect(send).toHaveBeenCalledWith({
      type: "uno:colorRouletteChoose",
      payload: { color: "blue" }
    });
  });

  it("opens a Card Key modal for the current mode", () => {
    render(<UnoGame session={baseSession()} currentParticipantId="a" isHost canPlay send={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Card Key/i }));
    expect(screen.getByRole("dialog", { name: /Classic UNO card key/i })).toBeTruthy();
    expect(screen.getByText("Wild Draw Four")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Close$/i }));
    expect(screen.queryByRole("dialog", { name: /Classic UNO card key/i })).toBeNull();
  });

  it("after drawing, only the drawn card stays highlighted as playable", () => {
    const session = baseSession({
      gameState: {
        type: "uno",
        state: {
          status: "playing",
          mode: "classic",
          currentPlayerId: "a",
          playerOrder: ["a", "b"],
          direction: 1,
          activeColor: "red",
          topDiscard: { id: "d0", color: "red", rank: 3 },
          handCounts: { a: 2, b: 4 },
          myHand: [
            { id: "kept", color: "red", rank: 5 },
            { id: "drawn", color: "red", rank: 7 }
          ],
          drawPileCount: 90,
          unoCatchOpenFor: null,
          unoCatchAllowedAfterMs: null,
          unoAnnouncedParticipantId: null,
          currentHasDrawn: true,
          pendingDrawnCardId: "drawn",
          pendingDrawAmount: 0,
          pendingDrawMinValue: 0,
          eliminatedParticipantIds: [],
          pendingAction: null
        }
      }
    });
    const { container } = render(
      <UnoGame session={session} currentParticipantId="a" isHost canPlay send={vi.fn()} />
    );
    const kept = screen.getByRole("button", { name: "Red 5" });
    const drawn = screen.getByRole("button", { name: "Red 7" });
    expect(kept.className).toMatch(/uno-hand-card--dim/);
    expect(drawn.className).toMatch(/uno-hand-card--legal/);
    expect(container.querySelectorAll(".uno-hand-card--legal")).toHaveLength(1);
  });

  it("lays out a large hand in rows of 10", () => {
    const myHand = Array.from({ length: 23 }, (_, i) => ({
      id: `h${i}`,
      color: (["red", "yellow", "green", "blue"] as const)[i % 4]!,
      rank: (i % 9) + 1
    }));
    const session = baseSession({
      gameState: {
        type: "uno",
        state: {
          status: "playing",
          mode: "noMercy",
          currentPlayerId: "a",
          playerOrder: ["a", "b"],
          direction: 1,
          activeColor: "red",
          topDiscard: { id: "d0", color: "red", rank: 3 },
          handCounts: { a: 23, b: 4 },
          myHand,
          drawPileCount: 40,
          unoCatchOpenFor: null,
          unoCatchAllowedAfterMs: null,
          unoAnnouncedParticipantId: null,
          currentHasDrawn: false,
          pendingDrawnCardId: null,
          pendingDrawAmount: 0,
          pendingDrawMinValue: 0,
          eliminatedParticipantIds: [],
          pendingAction: null
        }
      }
    });
    render(<UnoGame session={session} currentParticipantId="a" isHost canPlay send={vi.fn()} />);
    expect(screen.getByLabelText("Your hand")).toBeTruthy();
    expect(screen.getByLabelText("Hand row 1 of 3")).toBeTruthy();
    expect(screen.getByLabelText("Hand row 2 of 3")).toBeTruthy();
    expect(screen.getByLabelText("Hand row 3 of 3")).toBeTruthy();
  });
});
