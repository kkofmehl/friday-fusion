import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { Participant, SessionState, TriviaState } from "../../../shared/contracts";
import { TriviaGame } from "./TriviaGame";

const noPowerUps = {
  powerUpsEnabled: false,
  myPowerUps: null,
  blocks: [],
  poison: null,
  scoreEffects: {}
};

const question = {
  id: "q1",
  category: "science",
  difficulty: "easy" as const,
  question: "What planet is known as the Red Planet?",
  options: ["Earth", "Mars", "Jupiter", "Venus"],
  correctAnswer: "Mars"
};

const session: SessionState = {
  sessionId: "s1",
  sessionName: "Test",
  joinCode: "BRIGHT-OTTER",
  participants: [
    { id: "p1", displayName: "Alice", score: 0, isHost: true, isActive: true },
    { id: "p2", displayName: "Bob", score: 0, isHost: false, isActive: true }
  ],
  activeGame: "trivia",
  gameState: {
    type: "trivia",
    state: {
      questionIndex: 0,
      totalQuestions: 3,
      activeQuestion: question,
      answers: {},
      loading: null,
      status: "questionOpen",
      ...noPowerUps
    }
  }
};

const requireTriviaState = (state: SessionState): TriviaState => {
  if (state.gameState?.type !== "trivia") {
    throw new Error("Expected trivia game state");
  }
  return state.gameState.state;
};

describe("TriviaGame", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => []
    } as Response));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends an answer when an option is clicked", () => {
    const send = vi.fn();
    render(
      <TriviaGame session={session} currentParticipantId="p2" isHost={false} send={send} apiBase="http://localhost:3000" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Mars" }));
    expect(send).toHaveBeenCalledWith({ type: "trivia:answer", payload: { answer: "Mars" } });
  });

  it("highlights the correct answer after close", () => {
    const baseTriviaState = requireTriviaState(session);
    const closedSession: SessionState = {
      ...session,
      gameState: {
        type: "trivia",
        state: {
          ...baseTriviaState,
          answers: { p2: "Mars" },
          loading: null,
          status: "questionClosed"
        }
      }
    };
    render(
      <TriviaGame
        session={closedSession}
        currentParticipantId="p2"
        isHost={false}
        send={vi.fn()}
        apiBase="http://localhost:3000"
      />
    );
    expect(screen.getByText(/Correct answer:/)).toBeDefined();
  });

  it("only shows the host check button after everyone answers", () => {
    const hostView = (stateOverrides: Partial<TriviaState>): SessionState => ({
      ...session,
      gameState: {
        type: "trivia",
        state: {
          questionIndex: 0,
          totalQuestions: 3,
          activeQuestion: question,
          answers: {},
          loading: null,
          status: "questionOpen",
          ...noPowerUps,
          ...stateOverrides
        }
      }
    });

    const { rerender } = render(
      <TriviaGame
        session={hostView({ answers: { p2: "Mars" } })}
        currentParticipantId="p1"
        isHost={true}
        send={vi.fn()}
        apiBase="http://localhost:3000"
      />
    );
    expect(screen.queryByRole("button", { name: "Check answers" })).toBeNull();
    expect(screen.getByText("1/2 answered")).toBeDefined();

    rerender(
      <TriviaGame
        session={hostView({ answers: { p1: "Earth", p2: "Mars" } })}
        currentParticipantId="p1"
        isHost={true}
        send={vi.fn()}
        apiBase="http://localhost:3000"
      />
    );
    expect(screen.getByRole("button", { name: "Check answers" })).toBeDefined();
    expect(screen.getByText("Everyone has answered. You can check answers now.")).toBeDefined();
  });

  it("treats only active players as needing to answer for host check button", () => {
    const hostView = (parts: Participant[], answers: Record<string, string>): SessionState => ({
      sessionId: "s1",
      sessionName: "Test",
      joinCode: "BRIGHT-OTTER",
      participants: parts,
      activeGame: "trivia",
      gameState: {
        type: "trivia",
        state: {
          questionIndex: 0,
          totalQuestions: 3,
          activeQuestion: question,
          answers,
          loading: null,
          status: "questionOpen",
          ...noPowerUps
        }
      }
    });

    const parts: Participant[] = [
      { id: "p1", displayName: "Alice", score: 0, isHost: true, isActive: true },
      { id: "p2", displayName: "Bob", score: 0, isHost: false, isActive: true },
      { id: "p3", displayName: "Carol", score: 0, isHost: false, isActive: false }
    ];

    const { rerender } = render(
      <TriviaGame
        session={hostView(parts, { p2: "Mars" })}
        currentParticipantId="p1"
        isHost={true}
        send={vi.fn()}
        apiBase="http://localhost:3000"
      />
    );
    expect(screen.queryByRole("button", { name: "Check answers" })).toBeNull();
    expect(screen.getByText("1/2 answered")).toBeDefined();

    rerender(
      <TriviaGame
        session={hostView(parts, { p1: "Earth", p2: "Mars" })}
        currentParticipantId="p1"
        isHost={true}
        send={vi.fn()}
        apiBase="http://localhost:3000"
      />
    );
    expect(screen.getByRole("button", { name: "Check answers" })).toBeDefined();
  });

  it("sends selected setup options when host starts a round", () => {
    const send = vi.fn();
    const idleSession: SessionState = {
      ...session,
      gameState: {
        type: "trivia",
        state: {
          questionIndex: 0,
          totalQuestions: 5,
          activeQuestion: null,
          answers: {},
          loading: null,
          status: "idle",
          ...noPowerUps
        }
      }
    };
    render(
      <TriviaGame
        session={idleSession}
        currentParticipantId="p1"
        isHost={true}
        send={send}
        apiBase="http://localhost:3000"
      />
    );
    fireEvent.change(screen.getByLabelText("How many questions?"), { target: { value: "10" } });
    fireEvent.click(screen.getByLabelText("medium"));
    fireEvent.click(screen.getByLabelText("hard"));
    fireEvent.click(screen.getByRole("button", { name: "Start round" }));
    expect(send).toHaveBeenCalledWith({
      type: "trivia:start",
      payload: {
        totalQuestions: 10,
        categoryMode: "all",
        categoryId: undefined,
        difficulties: ["easy"],
        powerUpsEnabled: false
      }
    });
  });

  it("shows progress while the round is loading", () => {
    const loadingSession: SessionState = {
      ...session,
      gameState: {
        type: "trivia",
        state: {
          questionIndex: 0,
          totalQuestions: 10,
          activeQuestion: null,
          answers: {},
          loading: {
            totalCalls: 3,
            completedCalls: 1,
            message: "Loaded batch 1 of 3."
          },
          status: "loading",
          ...noPowerUps
        }
      }
    };
    render(
      <TriviaGame
        session={loadingSession}
        currentParticipantId="p1"
        isHost={true}
        send={vi.fn()}
        apiBase="http://localhost:3000"
      />
    );
    expect(screen.getByText("Loaded batch 1 of 3.")).toBeDefined();
    expect(screen.getByText("1/3 API calls complete (33%)")).toBeDefined();
    expect(screen.getByRole("progressbar")).toBeDefined();
  });

  it("sends power-ups when the host includes them", async () => {
    const send = vi.fn();
    const poweredSession: SessionState = {
      ...session,
      gameState: {
        type: "trivia",
        state: {
          ...requireTriviaState(session),
          powerUpsEnabled: true,
          myPowerUps: {
            usesRemaining: 3,
            usedKinds: [],
            usedOnThisQuestion: false,
            hiddenOptions: ["Earth", "Jupiter"],
            googleCard: {
              kind: "result",
              title: "Red Planet",
              link: "https://example.com/mars",
              snippet: "Mars is red."
            },
            plusOneActive: true
          }
        }
      }
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => [{ id: 21, name: "Sports" }]
      } as Response)
    );
    render(
      <TriviaGame
        session={poweredSession}
        currentParticipantId="p2"
        isHost={false}
        send={send}
        apiBase="http://localhost:3000"
      />
    );

    expect(screen.queryByRole("button", { name: "Earth" })).toBeNull();
    expect(screen.getByRole("button", { name: "Mars" })).toBeDefined();
    expect(screen.getByText("A correct answer is worth one extra point.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Red Planet" })).toBeDefined();
    expect(screen.getByText("Mars is red.")).toBeDefined();

    expect(screen.queryByLabelText("Swap category")).toBeNull();
    expect(screen.queryByLabelText("Player")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Google" }));
    fireEvent.click(screen.getByRole("button", { name: "Fifty-fifty" }));
    fireEvent.click(screen.getByRole("button", { name: "Poison" }));
    fireEvent.click(screen.getByRole("button", { name: "+1" }));
    fireEvent.click(screen.getByRole("button", { name: "Question swap" }));
    expect(await screen.findByRole("option", { name: "Sports" })).toBeDefined();
    expect(screen.queryByLabelText("Player")).toBeNull();
    fireEvent.change(screen.getByLabelText("Swap category"), { target: { value: "21" } });
    fireEvent.click(screen.getByRole("button", { name: "Swap question" }));
    fireEvent.click(screen.getByRole("button", { name: "Block" }));
    expect(screen.queryByLabelText("Swap category")).toBeNull();
    fireEvent.change(screen.getByLabelText("Player"), { target: { value: "p1" } });
    fireEvent.click(screen.getByRole("button", { name: "Block player" }));

    expect(send).toHaveBeenCalledWith({ type: "trivia:usePowerUp", payload: { kind: "google" } });
    expect(send).toHaveBeenCalledWith({ type: "trivia:usePowerUp", payload: { kind: "fiftyFifty" } });
    expect(send).toHaveBeenCalledWith({ type: "trivia:usePowerUp", payload: { kind: "poison" } });
    expect(send).toHaveBeenCalledWith({ type: "trivia:usePowerUp", payload: { kind: "plusOne" } });
    expect(send).toHaveBeenCalledWith({
      type: "trivia:usePowerUp",
      payload: { kind: "swap", categoryId: 21 }
    });
    expect(send).toHaveBeenCalledWith({
      type: "trivia:usePowerUp",
      payload: { kind: "block", targetParticipantId: "p1" }
    });
  });

  it("shows the browser fallback and a poisoned review", () => {
    const closedSession: SessionState = {
      ...session,
      gameState: {
        type: "trivia",
        state: {
          ...requireTriviaState(session),
          powerUpsEnabled: true,
          status: "questionClosed",
          answers: { p1: "Earth", p2: "Mars" },
          myPowerUps: {
            usesRemaining: 2,
            usedKinds: ["google"],
            usedOnThisQuestion: true,
            hiddenOptions: [],
            googleCard: {
              kind: "browser",
              message: "Google search isn't set up on this server. You can look this question up in your browser.",
              searchUrl: "https://www.google.com/search?q=mars"
            },
            plusOneActive: false
          },
          blocks: [{ blockerId: "p2", targetId: "p1" }],
          poison: { poisonerId: "p2" },
          scoreEffects: {
            p1: { kind: "minus", points: 1 },
            p2: { kind: "lostTriviaPoints", points: 4 }
          }
        }
      }
    };
    render(
      <TriviaGame
        session={closedSession}
        currentParticipantId="p2"
        isHost={false}
        send={vi.fn()}
        apiBase="http://localhost:3000"
      />
    );
    expect(screen.getByText(/look this question up in your browser/)).toBeDefined();
    expect(screen.getByRole("link", { name: "Search Google" }).getAttribute("href")).toBe(
      "https://www.google.com/search?q=mars"
    );
    expect(screen.getByText(/This question was poisoned by/)).toBeDefined();
    expect(screen.getByText("-1")).toBeDefined();
    expect(screen.getByText("Lost 4 trivia points")).toBeDefined();
  });

  it("includes power-ups when the host checks the option", () => {
    const send = vi.fn();
    const idleSession: SessionState = {
      ...session,
      gameState: {
        type: "trivia",
        state: {
          ...requireTriviaState(session),
          activeQuestion: null,
          status: "idle"
        }
      }
    };
    render(
      <TriviaGame session={idleSession} currentParticipantId="p1" isHost={true} send={send} apiBase="http://localhost:3000" />
    );
    fireEvent.click(screen.getByLabelText("Include power-ups"));
    fireEvent.click(screen.getByRole("button", { name: "Start round" }));
    expect(send).toHaveBeenCalledWith({
      type: "trivia:start",
      payload: {
        totalQuestions: 5,
        categoryMode: "all",
        categoryId: undefined,
        difficulties: ["easy", "medium", "hard"],
        powerUpsEnabled: true
      }
    });
  });
});
