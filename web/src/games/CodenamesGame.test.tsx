import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CodenamesState, SessionState } from "../../../shared/contracts";
import { CodenamesGame } from "./CodenamesGame";

const players = [
  { id: "r1", displayName: "Red Master", score: 0, isHost: true, isActive: true },
  { id: "r2", displayName: "Red Guesser", score: 0, isHost: false, isActive: true },
  { id: "b1", displayName: "Blue Master", score: 0, isHost: false, isActive: true },
  { id: "b2", displayName: "Blue Guesser", score: 0, isHost: false, isActive: true }
];

const sessionWith = (state: CodenamesState): SessionState => ({
  sessionId: "s1",
  sessionName: "Test",
  joinCode: "TEST",
  participants: players,
  activeGame: "codenames",
  gameState: { type: "codenames", state }
});

const covered = (word: string, color: "red" | "blue" | "neutral" | "assassin" | null) => ({
  id: word,
  word,
  revealed: false,
  color
});

describe("CodenamesGame", () => {
  it("lets the host assign teams and code masters, then start", () => {
    const send = vi.fn();
    render(
      <CodenamesGame
        session={sessionWith({
          status: "teamSetup",
          redIds: [],
          blueIds: [],
          redCodeMasterId: null,
          blueCodeMasterId: null
        })}
        currentParticipantId="r1"
        isHost
        send={send}
      />
    );
    const rows = screen.getAllByRole("listitem");
    fireEvent.click(within(rows[0]!).getByRole("radio", { name: "Red" }));
    fireEvent.click(within(rows[1]!).getByRole("radio", { name: "Red" }));
    fireEvent.click(within(rows[2]!).getByRole("radio", { name: "Blue" }));
    fireEvent.click(within(rows[3]!).getByRole("radio", { name: "Blue" }));
    fireEvent.click(within(rows[0]!).getByRole("checkbox", { name: "Code master" }));
    fireEvent.click(within(rows[2]!).getByRole("checkbox", { name: "Code master" }));
    fireEvent.click(screen.getByRole("button", { name: "Start Codenames" }));
    expect(send).toHaveBeenNthCalledWith(1, {
      type: "codenames:setRoster",
      payload: {
        redIds: ["r1", "r2"],
        blueIds: ["b1", "b2"],
        redCodeMasterId: "r1",
        blueCodeMasterId: "b1"
      }
    });
    expect(send).toHaveBeenNthCalledWith(2, { type: "codenames:beginPlay", payload: {} });
  });

  it("shows the code master the key colors and the clue form", () => {
    const send = vi.fn();
    render(
      <CodenamesGame
        session={sessionWith({
          status: "givingClue",
          redIds: ["r1", "r2"],
          blueIds: ["b1", "b2"],
          redCodeMasterId: "r1",
          blueCodeMasterId: "b1",
          cards: [covered("apple", "red"), covered("bomb", "assassin")],
          startingTeam: "red",
          activeTeam: "red",
          currentClue: null,
          guessesRemaining: null,
          guessesMade: 0,
          selectedCardId: null,
          activityLog: []
        })}
        currentParticipantId="r1"
        isHost
        send={send}
      />
    );
    const banner = screen.getByRole("status");
    expect(banner.className).toContain("codenames-action-banner--red");
    expect(banner.textContent).toMatch(/Your turn/i);
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    expect(screen.getByRole("dialog").textContent).toMatch(/only at your color/i);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText(/You are the Red code master/)).toBeTruthy();
    expect(screen.getByLabelText("apple, red agent").className).toContain("is-red");
    expect(screen.getByLabelText("bomb, assassin").className).toContain("is-assassin");
    fireEvent.change(screen.getByLabelText("Clue"), { target: { value: "fruit" } });
    fireEvent.change(screen.getByLabelText("Number"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Give clue" }));
    expect(send).toHaveBeenCalledWith({
      type: "codenames:giveClue",
      payload: { word: "fruit", count: 2 }
    });
  });

  it("keeps the action banner off when it is not your turn", () => {
    render(
      <CodenamesGame
        session={sessionWith({
          status: "givingClue",
          redIds: ["r1", "r2"],
          blueIds: ["b1", "b2"],
          redCodeMasterId: "r1",
          blueCodeMasterId: "b1",
          cards: [covered("apple", null)],
          startingTeam: "red",
          activeTeam: "red",
          currentClue: null,
          guessesRemaining: null,
          guessesMade: 0,
          selectedCardId: null,
          activityLog: []
        })}
        currentParticipantId="b2"
        isHost={false}
        send={vi.fn()}
      />
    );
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("button", { name: "Help" })).toBeNull();
  });

  it("hides the key from a guesser and sends a card guess", () => {
    const send = vi.fn();
    render(
      <CodenamesGame
        session={sessionWith({
          status: "guessing",
          redIds: ["r1", "r2"],
          blueIds: ["b1", "b2"],
          redCodeMasterId: "r1",
          blueCodeMasterId: "b1",
          cards: [covered("apple", null), covered("beach", null)],
          startingTeam: "red",
          activeTeam: "red",
          currentClue: { word: "fruit", count: 1 },
          guessesRemaining: 2,
          guessesMade: 0,
          selectedCardId: null,
          activityLog: [
            {
              id: "c1",
              kind: "clue",
              team: "red",
              participantId: "r1",
              word: "fruit",
              count: 1,
              createdAt: 1
            }
          ]
        })}
        currentParticipantId="r2"
        isHost={false}
        send={send}
      />
    );
    const banner = screen.getByRole("status");
    expect(banner.className).toContain("codenames-action-banner--neutral");
    expect(banner.className).not.toContain("codenames-action-banner--red");
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    expect(screen.getByRole("dialog").textContent).toMatch(/one extra guess/i);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByText(/You are a Red guesser/)).toBeTruthy();
    expect(screen.queryByLabelText("Clue")).toBeNull();
    expect(screen.getByText("fruit")).toBeTruthy();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("Related card")).toBeTruthy();
    expect(screen.getByText("Guesses left")).toBeTruthy();
    const apple = screen.getByRole("button", { name: /apple, covered/i });
    expect(apple.className).not.toContain("is-red");
    expect(apple.className).not.toContain("is-assassin");
    fireEvent.click(apple);
    expect(send).toHaveBeenCalledWith({ type: "codenames:select", payload: { cardId: "apple" } });
    expect(screen.getByLabelText("Codenames activity").textContent).toContain("fruit 1");
    expect(screen.getByRole("button", { name: "End turn" })).toBeTruthy();
    const endTurn = screen.getByRole("button", { name: "End turn" }) as HTMLButtonElement;
    expect(endTurn.disabled).toBe(true);
    expect(endTurn.className).not.toContain("codenames-end-turn-pulse");
  });

  it("pulses End turn once guesses match the related-card count", () => {
    const guessing = (guessesMade: number, count: number | "unlimited", guessesRemaining: number | "unlimited") =>
      sessionWith({
        status: "guessing",
        redIds: ["r1", "r2"],
        blueIds: ["b1", "b2"],
        redCodeMasterId: "r1",
        blueCodeMasterId: "b1",
        cards: [covered("apple", null)],
        startingTeam: "red",
        activeTeam: "red",
        currentClue: { word: "fruit", count },
        guessesRemaining,
        guessesMade,
        selectedCardId: null,
        activityLog: []
      });
    const { rerender } = render(
      <CodenamesGame session={guessing(1, 2, 2)} currentParticipantId="r2" isHost={false} send={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: "End turn" }).className).not.toContain("codenames-end-turn-pulse");

    rerender(
      <CodenamesGame session={guessing(2, 2, 1)} currentParticipantId="r2" isHost={false} send={vi.fn()} />
    );
    const pulsed = screen.getByRole("button", { name: "End turn" }) as HTMLButtonElement;
    expect(pulsed.disabled).toBe(false);
    expect(pulsed.className).toContain("codenames-end-turn-pulse");

    rerender(
      <CodenamesGame session={guessing(3, "unlimited", "unlimited")} currentParticipantId="r2" isHost={false} send={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: "End turn" }).className).not.toContain("codenames-end-turn-pulse");
  });

  it("confirms a highlighted card and lets everyone see the selection", () => {
    const send = vi.fn();
    const base = {
      redIds: ["r1", "r2"],
      blueIds: ["b1", "b2"],
      redCodeMasterId: "r1",
      blueCodeMasterId: "b1",
      cards: [covered("apple", null), covered("beach", null)],
      startingTeam: "red" as const,
      activeTeam: "red" as const,
      currentClue: { word: "fruit", count: 1 as const },
      guessesRemaining: 2,
      guessesMade: 0,
      selectedCardId: "apple",
      activityLog: []
    };
    const { rerender } = render(
      <CodenamesGame
        session={sessionWith({ status: "guessing", ...base })}
        currentParticipantId="r2"
        isHost={false}
        send={send}
      />
    );
    const highlighted = screen.getByRole("button", { name: /apple, covered, selected/i });
    expect(highlighted.closest(".codenames-card")?.className).toContain("is-selected");
    fireEvent.click(screen.getByRole("button", { name: "Confirm apple" }));
    expect(send).toHaveBeenCalledWith({ type: "codenames:guess", payload: { cardId: "apple" } });
    fireEvent.click(screen.getByRole("button", { name: "Unselect apple" }));
    expect(send).toHaveBeenCalledWith({ type: "codenames:select", payload: { cardId: null } });

    rerender(
      <CodenamesGame
        session={sessionWith({
          status: "guessing",
          ...base,
          cards: [covered("apple", "red"), covered("beach", "blue")]
        })}
        currentParticipantId="r1"
        isHost
        send={vi.fn()}
      />
    );
    expect(screen.getByLabelText(/apple, red agent, selected/i).className).toContain("is-selected");
    expect(screen.queryByRole("button", { name: "Confirm apple" })).toBeNull();
  });

  it("renders guess rows in the activity feed", () => {
    render(
      <CodenamesGame
        session={sessionWith({
          status: "guessing",
          redIds: ["r1", "r2"],
          blueIds: ["b1", "b2"],
          redCodeMasterId: "r1",
          blueCodeMasterId: "b1",
          cards: [
            { id: "apple", word: "apple", revealed: true, color: "red" },
            covered("beach", null)
          ],
          startingTeam: "red",
          activeTeam: "red",
          currentClue: { word: "fruit", count: 1 },
          guessesRemaining: 1,
          guessesMade: 1,
          selectedCardId: null,
          activityLog: [
            {
              id: "c1",
              kind: "clue",
              team: "red",
              participantId: "r1",
              word: "fruit",
              count: 1,
              createdAt: 1
            },
            {
              id: "g1",
              kind: "guess",
              team: "red",
              participantId: "r2",
              word: "apple",
              color: "red",
              createdAt: 2
            }
          ]
        })}
        currentParticipantId="r2"
        isHost={false}
        send={vi.fn()}
      />
    );
    const feed = screen.getByLabelText("Codenames activity");
    expect(feed.textContent).toContain("fruit 1");
    expect(feed.textContent).toContain("guessed apple");
    expect(feed.textContent).toContain("Red agent");
  });

  it("shows a results view with the winning team's points", () => {
    const send = vi.fn();
    render(
      <CodenamesGame
        session={sessionWith({
          status: "finished",
          redIds: ["r1", "r2"],
          blueIds: ["b1", "b2"],
          redCodeMasterId: "r1",
          blueCodeMasterId: "b1",
          cards: [covered("apple", "red")],
          startingTeam: "red",
          winner: "red",
          winReason: "agents",
          winnerPoints: 4,
          activityLog: []
        })}
        currentParticipantId="r1"
        isHost
        send={send}
      />
    );
    const result = screen.getByLabelText("Game result");
    expect(result.className).toContain("codenames-result--red");
    expect(result.textContent).toMatch(/Red wins/);
    expect(result.textContent).toMatch(/4/);
    expect(result.textContent).toMatch(/Friday Fusion points for each Red player/);
    expect(result.textContent).not.toMatch(/assassin/i);
    fireEvent.click(screen.getByRole("button", { name: "New board" }));
    expect(send).toHaveBeenCalledWith({ type: "codenames:newBoard", payload: {} });
  });

  it("calls out the assassin on the results view", () => {
    render(
      <CodenamesGame
        session={sessionWith({
          status: "finished",
          redIds: ["r1", "r2"],
          blueIds: ["b1", "b2"],
          redCodeMasterId: "r1",
          blueCodeMasterId: "b1",
          cards: [covered("bomb", "assassin")],
          startingTeam: "red",
          winner: "blue",
          winReason: "assassin",
          winnerPoints: 3,
          activityLog: [
            {
              id: "g1",
              kind: "guess",
              team: "red",
              participantId: "r2",
              word: "bomb",
              color: "assassin",
              createdAt: 2
            }
          ]
        })}
        currentParticipantId="b2"
        isHost={false}
        send={vi.fn()}
      />
    );
    const result = screen.getByLabelText("Game result");
    expect(result.className).toContain("codenames-result--blue");
    expect(result.textContent).toMatch(/Blue wins/);
    expect(screen.getByRole("note").textContent).toMatch(/The assassin was opened/);
    expect(screen.getByRole("note").textContent).toMatch(/Red Guesser/);
    expect(screen.getByRole("note").textContent).toMatch(/Blue wins/);
    expect(screen.queryByRole("button", { name: "New board" })).toBeNull();
  });
});
