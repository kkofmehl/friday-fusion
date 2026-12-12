import { fireEvent, render, screen, within } from "@testing-library/react";
import type { CatchPhraseState, SessionState } from "../../../shared/contracts";
import { CatchPhraseGame } from "./CatchPhraseGame";
import { catchPhraseDeviceFaceDeg } from "./catchphrase/catchPhraseRole";
import { seatRing } from "./uno/seating";

const catchPhraseSession = (overrides: Partial<SessionState> = {}): SessionState => ({
  sessionId: "s1",
  sessionName: "Test",
  joinCode: "TEST",
  participants: [
    { id: "a", displayName: "Ann", score: 0, isHost: true, isActive: true },
    { id: "b", displayName: "Bob", score: 0, isHost: false, isActive: true },
    { id: "c", displayName: "Cara", score: 0, isHost: false, isActive: true },
    { id: "d", displayName: "Dan", score: 0, isHost: false, isActive: true }
  ],
  activeGame: "catchPhrase",
  gameState: {
    type: "catchPhrase",
    state: {
      status: "teamSetup",
      teamAIds: [],
      teamBIds: []
    }
  },
  ...overrides
});

describe("CatchPhraseGame", () => {
  it("sends setTeams with draft roster before beginPlay when starting from team setup", () => {
    const send = vi.fn();
    render(
      <CatchPhraseGame
        session={catchPhraseSession()}
        currentParticipantId="a"
        isHost
        send={send}
      />
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(4);
    fireEvent.click(within(rows[0]).getByRole("radio", { name: "Team A" }));
    fireEvent.click(within(rows[1]).getByRole("radio", { name: "Team A" }));
    fireEvent.click(within(rows[2]).getByRole("radio", { name: "Team B" }));
    fireEvent.click(within(rows[3]).getByRole("radio", { name: "Team B" }));
    fireEvent.click(screen.getByRole("button", { name: "Start Catch Phrase" }));
    expect(send).toHaveBeenNthCalledWith(1, {
      type: "catchPhrase:setTeams",
      payload: { teamAIds: ["a", "b"], teamBIds: ["c", "d"] }
    });
    expect(send).toHaveBeenNthCalledWith(2, { type: "catchPhrase:beginPlay", payload: {} });
  });

  it("shows a waiting message for non-hosts during team setup", () => {
    render(
      <CatchPhraseGame
        session={catchPhraseSession()}
        currentParticipantId="b"
        isHost={false}
        send={vi.fn()}
      />
    );
    expect(screen.getByText(/Only the host can assign teams/i)).toBeTruthy();
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.queryByRole("button", { name: "Start Catch Phrase" })).toBeNull();
  });

  it("persists beep sound off to localStorage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockReturnValue(null);
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const t0 = Date.now();
    const session = catchPhraseSession({
      gameState: {
        type: "catchPhrase",
        state: {
          status: "playing",
          roundPhase: "live",
          teamAIds: ["a", "b"],
          teamBIds: ["c", "d"],
          teamScores: { A: 0, B: 0 },
          holderId: "a",
          passOrder: ["a", "b", "c", "d"],
          roundStartedAt: t0 - 5_000,
          slowPhaseEndsAt: t0 + 15_000,
          mediumPhaseEndsAt: t0 + 35_000,
          roundEndsAt: t0 + 60_000,
          myPhrase: "moon",
          clueSkipsRemaining: 1
        }
      }
    });
    render(<CatchPhraseGame session={session} currentParticipantId="a" isHost send={vi.fn()} />);
    fireEvent.click(screen.getByRole("checkbox", { name: /beep sound/i }));
    expect(setItem).toHaveBeenCalledWith("fridayFusion.catchPhraseBeepSound", "0");
    vi.restoreAllMocks();
  });

  it("lets the holder request a new clue when a skip remains", () => {
    const send = vi.fn();
    const t0 = Date.now();
    render(
      <CatchPhraseGame
        session={catchPhraseSession({
          gameState: {
            type: "catchPhrase",
            state: {
              status: "playing",
              roundPhase: "live",
              teamAIds: ["a", "b"],
              teamBIds: ["c", "d"],
              teamScores: { A: 0, B: 0 },
              holderId: "a",
              passOrder: ["a", "b", "c", "d"],
              roundStartedAt: t0 - 5_000,
              slowPhaseEndsAt: t0 + 15_000,
              mediumPhaseEndsAt: t0 + 35_000,
              roundEndsAt: t0 + 60_000,
              myPhrase: "moon",
              clueSkipsRemaining: 1
            }
          }
        })}
        currentParticipantId="a"
        isHost
        send={send}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /new clue/i }));
    expect(send).toHaveBeenCalledWith({ type: "catchPhrase:skipClue", payload: {} });
  });

  it("disables new clue after the skip is used and hides it for non-holders", () => {
    const t0 = Date.now();
    const liveBase = {
      status: "playing" as const,
      roundPhase: "live" as const,
      teamAIds: ["a", "b"],
      teamBIds: ["c", "d"],
      teamScores: { A: 0, B: 0 },
      holderId: "a",
      passOrder: ["a", "b", "c", "d"],
      roundStartedAt: t0 - 5_000,
      slowPhaseEndsAt: t0 + 15_000,
      mediumPhaseEndsAt: t0 + 35_000,
      roundEndsAt: t0 + 60_000,
      myPhrase: "moon" as string | null,
      clueSkipsRemaining: 0 as const
    };
    const { rerender } = render(
      <CatchPhraseGame
        session={catchPhraseSession({
          gameState: { type: "catchPhrase", state: liveBase }
        })}
        currentParticipantId="a"
        isHost
        send={vi.fn()}
      />
    );
    expect((screen.getByRole("button", { name: /skip used this turn/i }) as HTMLButtonElement).disabled).toBe(true);

    rerender(
      <CatchPhraseGame
        session={catchPhraseSession({
          gameState: {
            type: "catchPhrase",
            state: { ...liveBase, clueSkipsRemaining: 1, myPhrase: null }
          }
        })}
        currentParticipantId="b"
        isHost={false}
        send={vi.fn()}
      />
    );
    expect(screen.queryByRole("button", { name: /new clue/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /skip used/i })).toBeNull();
  });

  it("shows the holder the clue on a device that faces them, and the circle of players", () => {
    const send = vi.fn();
    render(<CatchPhraseGame session={liveSession("moon")} currentParticipantId="a" isHost send={send} />);

    expect(screen.getByRole("status").textContent).toMatch(/Don't say the word/i);
    expect(screen.getByText("moon")).toBeTruthy();
    const device = screen.getByRole("group", { name: "Catch Phrase device with Ann" });
    expect(device.getAttribute("style")).toContain("rotate(0deg)");
    expect(screen.getByRole("list", { name: "Players around the table" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Ann, you, Team A, Device" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Bob, Team A, Guess" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Cara, Team B, Quiet" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Dan, Team B, Quiet" })).toBeTruthy();
    expect(screen.getByLabelText("Catch Phrase table — you have the device").className).toContain(
      "game-area-turn--active"
    );

    fireEvent.click(screen.getByRole("button", { name: "Got it — pass" }));
    expect(send).toHaveBeenCalledWith({ type: "catchPhrase:guessed", payload: {} });
  });

  it("tells a teammate to guess and hides the clue and the device controls", () => {
    render(<CatchPhraseGame session={liveSession("moon")} currentParticipantId="b" isHost={false} send={vi.fn()} />);

    expect(screen.getByRole("status").textContent).toMatch(/Guess/);
    expect(screen.getByRole("status").textContent).toMatch(/Shout it out/);
    expect(screen.queryByText("moon")).toBeNull();
    expect(screen.queryByRole("button", { name: /got it/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /new clue|skip used|start round/i })).toBeNull();
    expect(screen.getByRole("listitem", { name: "Bob, you, Team A, Guess" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Ann, Team A, Device" })).toBeTruthy();
    expect(screen.getByLabelText("Catch Phrase table — guess").className).toContain("game-area-turn--active");

    const holder = seatRing(["a", "b", "c", "d"], "b").find((seat) => seat.participantId === "a");
    const face = catchPhraseDeviceFaceDeg(holder?.angle ?? 0);
    const device = screen.getByRole("group", { name: "Catch Phrase device with Ann" });
    expect(device.getAttribute("style")).toContain(`rotate(${face}deg)`);
    expect(device.getAttribute("style")).not.toContain("rotate(0deg)");
  });

  it("tells the other team to stay quiet", () => {
    render(<CatchPhraseGame session={liveSession("moon")} currentParticipantId="c" isHost={false} send={vi.fn()} />);

    expect(screen.getByRole("status").textContent).toMatch(/Stay quiet/);
    expect(screen.getByRole("status").textContent).toMatch(/Not your team's turn/);
    expect(screen.queryByText("moon")).toBeNull();
    expect(screen.queryByRole("button", { name: /got it|new clue|start round/i })).toBeNull();
    expect(screen.getByRole("listitem", { name: "Cara, you, Team B, Quiet" })).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Dan, Team B, Quiet" })).toBeTruthy();
    expect(screen.getByLabelText("Catch Phrase table — stay quiet").className).not.toContain("game-area-turn--active");
  });

  it("lets only the holder start the round from the device", () => {
    const send = vi.fn();
    const waiting = catchPhraseSession({
      gameState: {
        type: "catchPhrase",
        state: {
          status: "playing",
          roundPhase: "awaitingRoundStart",
          teamAIds: ["a", "b"],
          teamBIds: ["c", "d"],
          teamScores: { A: 1, B: 2 },
          holderId: "a",
          passOrder: ["a", "b", "c", "d"]
        }
      }
    });
    const { rerender } = render(
      <CatchPhraseGame session={waiting} currentParticipantId="a" isHost send={send} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Start round" }));
    expect(send).toHaveBeenCalledWith({ type: "catchPhrase:startRound", payload: {} });

    rerender(<CatchPhraseGame session={waiting} currentParticipantId="c" isHost={false} send={send} />);
    expect(screen.queryByRole("button", { name: "Start round" })).toBeNull();
    expect(screen.getByRole("status").textContent).toMatch(/Stay quiet/);
  });
});

function liveSession(myPhrase: string | null): SessionState {
  const t0 = Date.now();
  const state: Extract<CatchPhraseState, { status: "playing" }> = {
    status: "playing",
    roundPhase: "live",
    teamAIds: ["a", "b"],
    teamBIds: ["c", "d"],
    teamScores: { A: 0, B: 0 },
    holderId: "a",
    passOrder: ["a", "b", "c", "d"],
    roundStartedAt: t0 - 5_000,
    slowPhaseEndsAt: t0 + 15_000,
    mediumPhaseEndsAt: t0 + 35_000,
    roundEndsAt: t0 + 60_000,
    myPhrase,
    clueSkipsRemaining: 1
  };
  return catchPhraseSession({
    gameState: { type: "catchPhrase", state }
  });
}
