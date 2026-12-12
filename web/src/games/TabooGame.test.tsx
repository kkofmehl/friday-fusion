import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SessionState } from "../../../shared/contracts";
import { TabooGame } from "./TabooGame";

const tabooSession = (overrides: Partial<SessionState> = {}): SessionState => ({
  sessionId: "s1",
  sessionName: "Test",
  joinCode: "TEST",
  participants: [
    { id: "a", displayName: "Ann", score: 0, isHost: true, isActive: true },
    { id: "b", displayName: "Bob", score: 0, isHost: false, isActive: true },
    { id: "c", displayName: "Cara", score: 0, isHost: false, isActive: true },
    { id: "d", displayName: "Dan", score: 0, isHost: false, isActive: true }
  ],
  activeGame: "taboo",
  gameState: {
    type: "taboo",
    state: {
      status: "teamSetup",
      turnDurationMs: 60_000,
      targetScore: 10,
      teamAIds: [],
      teamBIds: []
    }
  },
  ...overrides
});

const liveState = {
  status: "playing" as const,
  roundPhase: "live" as const,
  turnDurationMs: 60_000,
  targetScore: 10,
  teamAIds: ["a", "c"],
  teamBIds: ["b", "d"],
  teamScores: { A: 2, B: 1 },
  clueGiverId: "a",
  buzzerId: "b",
  turnStartedAt: Date.now(),
  turnEndsAt: Date.now() + 60_000,
  lastResult: null
};

describe("TabooGame", () => {
  it("sends team picks before play starts", () => {
    const send = vi.fn();
    render(<TabooGame session={tabooSession()} currentParticipantId="a" isHost send={send} />);
    const rows = screen.getAllByRole("listitem");
    fireEvent.click(within(rows[0]!).getByRole("radio", { name: "Team A" }));
    fireEvent.click(within(rows[1]!).getByRole("radio", { name: "Team B" }));
    fireEvent.click(within(rows[2]!).getByRole("radio", { name: "Team A" }));
    fireEvent.click(within(rows[3]!).getByRole("radio", { name: "Team B" }));
    fireEvent.click(screen.getByRole("button", { name: "Start Taboo" }));
    expect(send).toHaveBeenNthCalledWith(1, {
      type: "taboo:setTeams",
      payload: { teamAIds: ["a", "c"], teamBIds: ["b", "d"] }
    });
    expect(send).toHaveBeenNthCalledWith(2, { type: "taboo:beginPlay", payload: {} });
  });

  it("shows the clue giver the card and two large actions", () => {
    const send = vi.fn();
    render(
      <TabooGame
        session={tabooSession({
          gameState: {
            type: "taboo",
            state: {
              ...liveState,
              myRole: "clueGiver",
              myCard: { target: "Pizza", forbidden: ["Cheese", "Pepperoni", "Slice", "Delivery", "Crust"] }
            }
          }
        })}
        currentParticipantId="a"
        isHost
        send={send}
      />
    );
    expect(screen.getByRole("heading", { name: "Clue giver" })).toBeTruthy();
    expect(screen.getByText("Pizza")).toBeTruthy();
    expect(screen.getByText("Pepperoni")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(send).toHaveBeenNthCalledWith(1, { type: "taboo:guessed", payload: {} });
    expect(send).toHaveBeenNthCalledWith(2, { type: "taboo:skip", payload: {} });
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("tells a guesser to speak and hides the card", () => {
    render(
      <TabooGame
        session={tabooSession({
          gameState: {
            type: "taboo",
            state: { ...liveState, myRole: "guesser", myCard: null }
          }
        })}
        currentParticipantId="c"
        isHost={false}
        send={vi.fn()}
      />
    );
    expect(screen.getByRole("heading", { name: "Guesser" })).toBeTruthy();
    expect(screen.getByText("Say your guesses out loud.")).toBeTruthy();
    expect(screen.queryByText("Pizza")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Got it" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Buzz" })).toBeNull();
  });

  it("gives the buzzer the card and a buzz button", () => {
    const send = vi.fn();
    render(
      <TabooGame
        session={tabooSession({
          gameState: {
            type: "taboo",
            state: {
              ...liveState,
              myRole: "buzzer",
              myCard: { target: "Pizza", forbidden: ["Cheese", "Pepperoni", "Slice", "Delivery", "Crust"] }
            }
          }
        })}
        currentParticipantId="b"
        isHost={false}
        send={send}
      />
    );
    expect(screen.getByRole("heading", { name: "Buzzer" })).toBeTruthy();
    expect(screen.getByText("Pizza")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Buzz" }));
    expect(send).toHaveBeenCalledWith({ type: "taboo:buzz", payload: {} });
    expect(screen.queryByRole("button", { name: "Got it" })).toBeNull();
  });

  it("tells the other opponent to stay quiet", () => {
    render(
      <TabooGame
        session={tabooSession({
          gameState: {
            type: "taboo",
            state: { ...liveState, myRole: "sideline", myCard: null }
          }
        })}
        currentParticipantId="d"
        isHost={false}
        send={vi.fn()}
      />
    );
    expect(screen.getByRole("heading", { name: "Not the buzzer" })).toBeTruthy();
    expect(screen.getByText("Stay quiet. Bob has the buzzer.")).toBeTruthy();
    expect(screen.queryByText("Pizza")).toBeNull();
    expect(screen.queryByRole("button", { name: "Buzz" })).toBeNull();
  });
});