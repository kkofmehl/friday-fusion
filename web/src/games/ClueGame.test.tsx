import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ClueState, SessionState } from "../../../shared/contracts";
import { CLUE_ROOMS, CLUE_STARTS, CLUE_SUSPECTS, CLUE_WEAPONS } from "../../../shared/clueLogic";
import { ClueGame } from "./ClueGame";

const players = [
  { id: "p1", displayName: "Ada", score: 0, isHost: true, isActive: true },
  { id: "p2", displayName: "Bea", score: 0, isHost: false, isActive: true },
  { id: "p3", displayName: "Cal", score: 0, isHost: false, isActive: true }
];

function playingState(overrides: Partial<ClueState> = {}): ClueState {
  return {
    status: "playing",
    phase: "choose",
    suspects: CLUE_SUSPECTS.map((suspect) => ({
      id: suspect.id,
      participantId: suspect.id === "scarlet" ? "p1" : suspect.id === "mustard" ? "p2" : suspect.id === "white" ? "p3" : null,
      location: { kind: "hall" as const, square: CLUE_STARTS[suspect.id] },
      maySuggest: false
    })),
    weapons: CLUE_WEAPONS.map((weapon, index) => ({
      id: weapon.id,
      room: CLUE_ROOMS[index]?.id ?? "hall"
    })),
    mySuspectId: "scarlet",
    myHand: ["weapon:knife"],
    myKnown: ["weapon:knife"],
    myNotes: [],
    handCounts: { p1: 6, p2: 6, p3: 6 },
    log: [],
    currentParticipantId: "p2",
    dieRoll: null,
    legalMoves: [],
    suggestion: null,
    disproverId: null,
    matchingCards: [],
    shownCard: null,
    eliminatedParticipantIds: [],
    solution: null,
    winnerId: null,
    unsolved: false,
    abandoned: false,
    winnerPoints: 0,
    playerOrder: ["p1", "p2", "p3"],
    ...overrides
  };
}

function sessionWith(state: ClueState): SessionState {
  return {
    sessionId: "s1",
    sessionName: "Test",
    joinCode: "TEST",
    participants: players,
    activeGame: "clue",
    gameState: { type: "clue", state }
  };
}

describe("ClueGame", () => {
  it("opens the rules while it is someone else's turn", () => {
    render(
      <ClueGame
        session={sessionWith(playingState())}
        currentParticipantId="p1"
        isHost
        send={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Rules" }));
    expect(screen.getByRole("dialog", { name: "How to play Clue" }).textContent).toMatch(/accusation/i);
    expect(screen.queryByRole("button", { name: "Roll" })).toBeNull();
  });

  it("sends a roll on your turn and does not list another player's cards", () => {
    const send = vi.fn();
    render(
      <ClueGame
        session={sessionWith(playingState({ currentParticipantId: "p1", mySuspectId: "scarlet" }))}
        currentParticipantId="p1"
        isHost
        send={send}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Roll" }));
    expect(send).toHaveBeenCalledWith({ type: "clue:roll", payload: {} });
    const hand = screen.getByTestId("clue-hand");
    expect(within(hand).getByText("Knife")).toBeTruthy();
    expect(within(hand).queryByText("Lead Pipe")).toBeNull();
  });

  it("sends the room you click after a roll", () => {
    const send = vi.fn();
    render(
      <ClueGame
        session={sessionWith(
          playingState({
            currentParticipantId: "p1",
            phase: "moving",
            dieRoll: 4,
            legalMoves: [{ kind: "room", room: "study" }]
          })
        )}
        currentParticipantId="p1"
        isHost
        send={send}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Enter the Study" }));
    expect(send).toHaveBeenCalledWith({
      type: "clue:move",
      payload: { location: { kind: "room", room: "study" } }
    });
  });

  it("opens an accusation modal instead of accusing inline", () => {
    const send = vi.fn();
    render(
      <ClueGame
        session={sessionWith(playingState({ currentParticipantId: "p1", mySuspectId: "scarlet" }))}
        currentParticipantId="p1"
        isHost
        send={send}
      />
    );
    expect(screen.queryByRole("button", { name: "Accuse" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Make An Accusation" }));
    expect(screen.getByRole("dialog", { name: "Make an accusation" }).textContent).toMatch(
      /cannot win this game/i
    );
    fireEvent.click(screen.getByRole("button", { name: "Accuse" }));
    expect(send).toHaveBeenCalledWith({
      type: "clue:accuse",
      payload: { suspectId: "scarlet", weaponId: "knife", roomId: "study" }
    });
  });

  it("names who must show a card in turn order after a suggestion", () => {
    render(
      <ClueGame
        session={sessionWith(
          playingState({
            currentParticipantId: "p1",
            phase: "disprove",
            suggestion: {
              suspect: "mustard",
              weapon: "rope",
              room: "lounge",
              suggesterId: "p1"
            },
            disproverId: "p2"
          })
        )}
        currentParticipantId="p1"
        isHost
        send={vi.fn()}
      />
    );
    expect(screen.getByTestId("clue-disprove-order").textContent).toMatch(/Bea/);
    expect(screen.getByTestId("clue-disprove-order").textContent).toMatch(/showing now/i);
    expect(screen.getByText(/Bea must show a card/i)).toBeTruthy();
  });

  it("shows a finished screen with the winner and Friday Fusion points", () => {
    render(
      <ClueGame
        session={sessionWith(
          playingState({
            status: "finished",
            phase: null,
            winnerId: "p1",
            winnerPoints: 3,
            solution: { suspect: "plum", weapon: "wrench", room: "kitchen" },
            unsolved: false,
            abandoned: false
          })
        )}
        currentParticipantId="p2"
        isHost
        send={vi.fn()}
      />
    );
    const end = screen.getByTestId("clue-end-screen");
    expect(end.textContent).toMatch(/Case solved/i);
    expect(end.textContent).toMatch(/Ada/);
    expect(end.textContent).toMatch(/\+3 Friday Fusion points/);
    expect(end.textContent).toMatch(/Professor Plum/);
  });

  it("shows suspect and player name with the avatar in the case log", () => {
    render(
      <ClueGame
        session={sessionWith(
          playingState({
            currentParticipantId: "p2",
            log: [
              {
                id: "l1",
                text: "suggested Colonel Mustard with the Rope in the Lounge.",
                participantId: "p1",
                suspectId: "scarlet"
              }
            ]
          })
        )}
        currentParticipantId="p1"
        isHost
        send={vi.fn()}
      />
    );
    const log = screen.getByLabelText("Case log");
    expect(log.textContent).toMatch(/Miss Scarlet \(Ada\)/);
    expect(log.textContent).toMatch(/suggested Colonel Mustard with the Rope in the Lounge/);
  });

  it("shows the solution with no winner when the case is abandoned", () => {
    render(
      <ClueGame
        session={sessionWith(
          playingState({
            status: "finished",
            phase: null,
            winnerId: null,
            winnerPoints: 0,
            solution: { suspect: "green", weapon: "rope", room: "hall" },
            unsolved: true,
            abandoned: true,
            playerOrder: ["p1", "p2"]
          })
        )}
        currentParticipantId="p1"
        isHost
        send={vi.fn()}
      />
    );
    const end = screen.getByTestId("clue-end-screen");
    expect(end.textContent).toMatch(/Case closed early/i);
    expect(end.textContent).toMatch(/No winner/);
    expect(end.textContent).toMatch(/Mr\. Green/);
    expect(end.textContent).toMatch(/Hall/);
  });
});
