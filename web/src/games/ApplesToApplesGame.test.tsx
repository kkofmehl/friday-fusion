import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SessionState } from "../../../shared/contracts";
import { ApplesToApplesGame } from "./ApplesToApplesGame";

const seats = {
  seatOrder: ["p1", "p2", "p3"],
  handCounts: { p1: 6, p2: 6, p3: 6 }
};

const baseSession = (): SessionState => ({
  sessionId: "s1",
  sessionName: "Test",
  joinCode: "BRIGHT-OTTER",
  participants: [
    { id: "p1", displayName: "Alice", score: 0, isHost: true, isActive: true },
    { id: "p2", displayName: "Bob", score: 0, isHost: false, isActive: true },
    { id: "p3", displayName: "Cara", score: 0, isHost: false, isActive: true }
  ],
  activeGame: "applesToApples",
  gameState: {
    type: "applesToApples",
    state: {
      status: "collecting",
      mode: "standard",
      topicText: "Absurd",
      topicId: "t1",
      judgeId: "p1",
      roundNumber: 1,
      isJudge: false,
      ...seats,
      submittedNonJudgeIds: [],
      allSubmissionsIn: false,
      myHand: [
        { id: "c1", text: "Rubber duck" },
        { id: "c2", text: "Traffic jam" }
      ]
    }
  }
});

describe("ApplesToApplesGame", () => {
  it("sends submitCard when a non-judge picks a hand card", () => {
    const send = vi.fn();
    render(
      <ApplesToApplesGame
        session={baseSession()}
        currentParticipantId="p2"
        isHost={false}
        canPlay
        send={send}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Rubber duck/i }));
    expect(send).toHaveBeenCalledWith({
      type: "applesToApples:submitCard",
      payload: { cardId: "c1" }
    });
  });

  it("shows a growing face-down pile as players submit", () => {
    const session = baseSession();
    if (session.gameState?.type !== "applesToApples" || session.gameState.state.status !== "collecting") {
      throw new Error("expected collecting");
    }
    session.gameState.state.submittedNonJudgeIds = ["p3"];
    render(
      <ApplesToApplesGame session={session} currentParticipantId="p2" isHost={false} canPlay send={vi.fn()} />
    );
    expect(screen.getByRole("group", { name: "Played cards, 1" })).toBeTruthy();
  });

  it("shows all submitted cards to non-judges while the judge decides", () => {
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "applesToApples",
        state: {
          status: "judging",
          mode: "standard",
          topicText: "Absurd",
          topicId: "t1",
          judgeId: "p1",
          roundNumber: 1,
          isJudge: false,
          ...seats,
          handCounts: { p1: 6, p2: 5, p3: 5 },
          anonymousOptions: [
            { entryId: "e1", text: "Rubber duck" },
            { entryId: "e2", text: "Elevator music" }
          ],
          setAsideEntryIds: [],
          waitingForJudge: true,
          myHand: [{ id: "c2", text: "Traffic jam" }]
        }
      }
    };
    render(
      <ApplesToApplesGame session={session} currentParticipantId="p2" isHost={false} canPlay send={vi.fn()} />
    );
    expect(screen.getByText("Rubber duck")).toBeTruthy();
    expect(screen.getByText("Elevator music")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Rubber duck/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /I like this one/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Set aside/i })).toBeNull();
  });

  it("sends judgePick when the judge likes a card still in the center", () => {
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "applesToApples",
        state: {
          status: "judging",
          mode: "standard",
          topicText: "Absurd",
          topicId: "t1",
          judgeId: "p1",
          roundNumber: 1,
          isJudge: true,
          ...seats,
          anonymousOptions: [
            { entryId: "e1", text: "Rubber duck" },
            { entryId: "e2", text: "Elevator music" }
          ],
          setAsideEntryIds: [],
          waitingForJudge: false,
          myHand: null
        }
      }
    };
    render(
      <ApplesToApplesGame
        session={session}
        currentParticipantId="p1"
        isHost
        canPlay
        send={send}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Elevator music/i }));
    fireEvent.click(screen.getByRole("button", { name: /I like this one/i }));
    expect(send).toHaveBeenCalledWith({
      type: "applesToApples:judgePick",
      payload: { entryId: "e2" }
    });
  });

  it("sends setAside when the judge moves a center card in front of their seat", () => {
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "applesToApples",
        state: {
          status: "judging",
          mode: "standard",
          topicText: "Absurd",
          topicId: "t1",
          judgeId: "p1",
          roundNumber: 1,
          isJudge: true,
          ...seats,
          anonymousOptions: [
            { entryId: "e1", text: "Rubber duck" },
            { entryId: "e2", text: "Elevator music" }
          ],
          setAsideEntryIds: [],
          waitingForJudge: false,
          myHand: null
        }
      }
    };
    render(
      <ApplesToApplesGame session={session} currentParticipantId="p1" isHost canPlay send={send} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Elevator music/i }));
    fireEvent.click(screen.getByRole("button", { name: /Set aside/i }));
    expect(send).toHaveBeenCalledWith({
      type: "applesToApples:setAside",
      payload: { entryId: "e2" }
    });
  });

  it("sends restore when the judge returns a set-aside card to the center", () => {
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "applesToApples",
        state: {
          status: "judging",
          mode: "standard",
          topicText: "Absurd",
          topicId: "t1",
          judgeId: "p1",
          roundNumber: 1,
          isJudge: true,
          ...seats,
          anonymousOptions: [
            { entryId: "e1", text: "Rubber duck" },
            { entryId: "e2", text: "Elevator music" }
          ],
          setAsideEntryIds: ["e1"],
          waitingForJudge: false,
          myHand: null
        }
      }
    };
    render(
      <ApplesToApplesGame session={session} currentParticipantId="p1" isHost canPlay send={send} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Return Rubber duck to the center/i }));
    expect(send).toHaveBeenCalledWith({
      type: "applesToApples:restore",
      payload: { entryId: "e1" }
    });
    fireEvent.click(screen.getByRole("button", { name: /Elevator music/i }));
    expect(screen.getByRole("button", { name: /Set aside/i })).toHaveProperty("disabled", true);
  });

  it("host sends beginNextRound from round result", () => {
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "applesToApples",
        state: {
          status: "roundResult",
          mode: "finite",
          topicText: "Absurd",
          judgeId: "p1",
          winningEntryId: "e1",
          winnerParticipantId: "p2",
          winningText: "Rubber duck",
          roundNumber: 2,
          seatOrder: ["p1", "p2", "p3"],
          revealedSubmissions: [
            { entryId: "e1", participantId: "p2", text: "Rubber duck" },
            { entryId: "e2", participantId: "p3", text: "Elevator music" }
          ],
          canContinue: true
        }
      }
    };
    render(
      <ApplesToApplesGame session={session} currentParticipantId="p1" isHost canPlay send={send} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Next round/i }));
    expect(send).toHaveBeenCalledWith({ type: "applesToApples:beginNextRound", payload: {} });
  });
});
