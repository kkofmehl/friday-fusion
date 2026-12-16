import { access, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  SCATTERGORIES_COUNTDOWN_MS,
  TYPE_RACE_COUNTDOWN_MS,
  WORDLE_COUNTDOWN_MS,
  type SessionState
} from "../../shared/contracts";
import { SessionService } from "./sessionService";
import { FileStore } from "./storage/fileStore";

const createService = async (): Promise<{ service: SessionService; tempDir: string }> => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "fusion-test-"));
  const store = new FileStore<{ sessions: any[] }>(path.join(tempDir, "sessions.json"));
  const service = new SessionService(store, undefined, tempDir);
  await service.load();
  return { service, tempDir };
};

const powerUpQuestions = {
  water: {
    id: "q-water",
    category: "Science & Nature",
    difficulty: "easy" as const,
    question: "What is H2O?",
    options: ["Water", "Rock", "Air", "Fire"],
    correctAnswer: "Water"
  },
  sports: {
    id: "q-sports",
    category: "Sports",
    difficulty: "easy" as const,
    question: "How many players start a soccer match for one team?",
    options: ["11", "9", "7", "5"],
    correctAnswer: "11"
  },
  geo: {
    id: "q-geo",
    category: "Geography",
    difficulty: "easy" as const,
    question: "What is the capital of France?",
    options: ["Paris", "Lyon", "Nice", "Lille"],
    correctAnswer: "Paris"
  },
  history: {
    id: "q-history",
    category: "History",
    difficulty: "easy" as const,
    question: "Who was the first US president?",
    options: ["Washington", "Lincoln", "Adams", "Jefferson"],
    correctAnswer: "Washington"
  },
  math: {
    id: "q-math",
    category: "Math",
    difficulty: "easy" as const,
    question: "What is 2 + 2?",
    options: ["4", "3", "5", "6"],
    correctAnswer: "4"
  }
};

const createPowerUpTrivia = async (
  search: (questionText: string) => Promise<
    | { kind: "result"; title: string; link: string; snippet: string }
    | { kind: "browser"; message: string; searchUrl: string }
  > = async () => ({
    kind: "result",
    title: "Top result",
    link: "https://example.com/water",
    snippet: "Water is H2O."
  })
) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "fusion-test-"));
  const store = new FileStore<{ sessions: any[] }>(path.join(directory, "sessions.json"));
  const service = new SessionService(
    store,
    async (config) => {
      if (config.categoryMode === "single") {
        return config.categoryId === 21 ? [powerUpQuestions.sports] : [];
      }
      return [
        powerUpQuestions.water,
        powerUpQuestions.sports,
        powerUpQuestions.geo,
        powerUpQuestions.history,
        powerUpQuestions.math
      ];
    },
    directory,
    search
  );
  await service.load();
  const host = await service.createSession("Host");
  const player = await service.joinSession(host.joinCode, "Player");
  await service.startGame(host.sessionId, "trivia");
  await service.startTrivia(host.sessionId, host.participantId, {
    totalQuestions: 5,
    categoryMode: "all",
    difficulties: ["easy"],
    powerUpsEnabled: true
  });
  return { service, tempDir: directory, host, player };
};

const triviaState = (service: SessionService, sessionId: string, viewerId?: string) => {
  const state = service.getState(sessionId, viewerId);
  if (state.gameState?.type !== "trivia") {
    throw new Error("Expected trivia");
  }
  return state.gameState.state;
};

const participantScore = (service: SessionService, sessionId: string, participantId: string): number => {
  const score = service.getState(sessionId).participants.find((participant) => participant.id === participantId)?.score;
  if (typeof score !== "number") {
    throw new Error("Missing participant");
  }
  return score;
};

const answerTrivia = async (
  service: SessionService,
  sessionId: string,
  hostId: string,
  playerId: string,
  hostAnswer: string,
  playerAnswer: string
): Promise<void> => {
  await service.submitTriviaAnswer(sessionId, hostId, hostAnswer);
  await service.submitTriviaAnswer(sessionId, playerId, playerAnswer);
};

describe("SessionService", () => {
  let tempDir = "";

  beforeEach(async () => {
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true });
      tempDir = "";
    }
  });

  it("creates and joins session", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const created = await setup.service.createSession("Host");
    expect(created.joinCode).toMatch(/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/);

    const joined = await setup.service.joinSession(created.joinCode, "Guest");
    expect(joined.sessionId).toBe(created.sessionId);
    const state = setup.service.getState(created.sessionId);
    expect(state.participants).toHaveLength(2);
  });

  it("creates session with requested session name", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const created = await setup.service.createSession("Host", "Friday Fusion Crew");
    expect(created.joinCode).toBe("FRIDAY-FUSION-CREW");
    expect(created.sessionName).toBe("Friday Fusion Crew");
  });

  it("lists active sessions for dropdown", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    await setup.service.createSession("Host", "Alpha Team");
    await setup.service.createSession("Host", "Bravo Team");
    const activeSessions = setup.service.listActiveSessions();
    expect(activeSessions.length).toBe(2);
    expect(activeSessions[0]?.sessionName).toBeTruthy();
    expect(activeSessions[0]?.joinCode).toMatch(/^[A-Z0-9-]+$/);
  });

  it("rejects invalid join codes", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    await expect(setup.service.joinSession("ZZZZZZ", "Guest")).rejects.toThrow("Invalid join code.");
  });

  it("keeps duplicate display names deterministic", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const created = await setup.service.createSession("Host");
    const first = await setup.service.joinSession(created.joinCode, "Sam");
    const second = await setup.service.joinSession(created.joinCode, "Sam");
    expect(second.participantId).toBe(first.participantId);
  });

  it("marks participants with linked profiles in public state", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const created = await setup.service.createSession("Host");
    setup.service.setProfileService({
      normalizeUsername: (username) => username.trim().toLowerCase(),
      getAvatarViewByUsername: () => ({ type: "stock", id: "avatar-astronaut", avatarUrl: "/avatars/avatar-astronaut.png" })
    });
    await setup.service.linkParticipantProfile(created.sessionId, created.participantId, "host_user");
    const state = setup.service.getState(created.sessionId);
    const host = state.participants.find((participant) => participant.id === created.participantId);
    expect(host?.hasProfile).toBe(true);
    expect(host?.avatar).toEqual({ type: "stock", id: "avatar-astronaut", avatarUrl: "/avatars/avatar-astronaut.png" });
    expect(setup.service.getParticipantProfileUsername(created.sessionId, created.participantId)).toBe("host_user");
  });

  it("rebroadcasts only sessions that include the updated profile", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const first = await setup.service.createSession("Host");
    const second = await setup.service.createSession("Other");
    await setup.service.linkParticipantProfile(first.sessionId, first.participantId, "winner");
    await setup.service.linkParticipantProfile(second.sessionId, second.participantId, "someone_else");
    const seen: string[] = [];
    setup.service.setProfileService({
      normalizeUsername: (username) => username.trim().toLowerCase(),
      getAvatarViewByUsername: () => null
    });
    setup.service.setStateUpdateListener((sessionId) => {
      seen.push(sessionId);
    });
    setup.service.rebroadcastSessionsForProfile("Winner");
    expect(seen).toEqual([first.sessionId]);
  });

  it("unlinks profile with participant removal", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const created = await setup.service.createSession("Host");
    const joined = await setup.service.joinSession(created.joinCode, "Guest");
    await setup.service.linkParticipantProfile(created.sessionId, joined.participantId, "guest_user");
    await setup.service.removeParticipant(created.sessionId, joined.participantId);
    const state = setup.service.getState(created.sessionId);
    expect(state.participants.find((participant) => participant.id === joined.participantId)).toBeUndefined();
  });

  it("rejects linking a profile already linked to another player in-session", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const created = await setup.service.createSession("Host");
    const joined = await setup.service.joinSession(created.joinCode, "Guest");
    await setup.service.linkParticipantProfile(created.sessionId, created.participantId, "shared_user");
    await expect(
      setup.service.linkParticipantProfile(created.sessionId, joined.participantId, "shared_user")
    ).rejects.toThrow("This profile is already linked to another player in this session.");
  });

  it("progresses hangman wrong guesses", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const created = await setup.service.createSession("Host");
    const joined = await setup.service.joinSession(created.joinCode, "Guest");
    await setup.service.startGame(created.sessionId, "hangman");
    await setup.service.setHangmanWord(created.sessionId, created.participantId, "CAT");
    await setup.service.guessHangmanLetter(created.sessionId, joined.participantId, "Z");
    const state = setup.service.getState(created.sessionId);
    if (!state.gameState || state.gameState.type !== "hangman") {
      throw new Error("Expected hangman state");
    }
    expect(state.gameState.state.wrongGuessCount).toBe(1);
  });

  it("uses host-selected hangman creator when provided", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "hangman", {
      hangmanMode: "team",
      hangmanCreatorId: guest.participantId
    });
    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.puzzleCreatorId).toBe(guest.participantId);
  });

  it("rejects hangman creator ids that are not in the session", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await expect(
      setup.service.startGame(host.sessionId, "hangman", {
        hangmanCreatorId: "missing-player"
      })
    ).rejects.toThrow("Puzzle creator must be an active player in this session.");
  });

  it("scores two truths and a lie", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const player = await setup.service.joinSession(host.joinCode, "Player");
    await setup.service.startGame(host.sessionId, "twoTruthsLie");
    await setup.service.submitTwoTruths(host.sessionId, host.participantId, ["A", "B", "C"], 2);
    await setup.service.beginVoting(host.sessionId, host.participantId);
    await setup.service.voteLie(host.sessionId, player.participantId, 1);
    await setup.service.revealTwoTruths(host.sessionId);
    const state = setup.service.getState(host.sessionId);
    const presenter = state.participants.find((participant) => participant.id === host.participantId);
    expect(presenter?.score).toBeGreaterThan(0);
  });

  it("awards trivia points for correct answers", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const player = await setup.service.joinSession(host.joinCode, "Player");
    await setup.service.startGame(host.sessionId, "trivia");
    await setup.service.startTrivia(host.sessionId, host.participantId, 1);
    const state = setup.service.getState(host.sessionId);
    if (!state.gameState || state.gameState.type !== "trivia" || !state.gameState.state.activeQuestion) {
      throw new Error("Expected trivia state");
    }
    await setup.service.submitTriviaAnswer(
      host.sessionId,
      player.participantId,
      state.gameState.state.activeQuestion.correctAnswer
    );
    await setup.service.submitTriviaAnswer(
      host.sessionId,
      host.participantId,
      state.gameState.state.activeQuestion.options[0]!
    );
    await setup.service.closeTriviaQuestion(host.sessionId, host.participantId);
    const scored = setup.service.getState(host.sessionId);
    const participant = scored.participants.find((item) => item.id === player.participantId);
    expect(participant?.score).toBe(1);
  });

  it("requires all participants to answer before checking trivia answers", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const player = await setup.service.joinSession(host.joinCode, "Player");
    await setup.service.startGame(host.sessionId, "trivia");
    await setup.service.startTrivia(host.sessionId, host.participantId, 1);
    const state = setup.service.getState(host.sessionId);
    if (!state.gameState || state.gameState.type !== "trivia" || !state.gameState.state.activeQuestion) {
      throw new Error("Expected trivia state");
    }
    await setup.service.submitTriviaAnswer(
      host.sessionId,
      player.participantId,
      state.gameState.state.activeQuestion.correctAnswer
    );
    await expect(setup.service.closeTriviaQuestion(host.sessionId, host.participantId)).rejects.toThrow(
      "Not all participants have answered."
    );
  });

  it("starts would-you-rather with configured options", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Player");
    await setup.service.startGame(host.sessionId, "wouldYouRather", {
      wouldYouRatherTotalQuestions: 4,
      wouldYouRatherAllowParticipantSubmissions: true
    });
    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "wouldYouRather") {
      throw new Error("Expected wouldYouRather state");
    }
    expect(state.gameState.state.totalQuestions).toBe(4);
    expect(state.gameState.state.allowParticipantSubmissions).toBe(true);
    expect(state.gameState.state.status).toBe("questionOpen");
    expect(state.gameState.state.activePrompt).not.toBeNull();
  });

  it("reveals would-you-rather results when all active players answer or pass", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const player = await setup.service.joinSession(host.joinCode, "Player");
    await setup.service.startGame(host.sessionId, "wouldYouRather", {
      wouldYouRatherTotalQuestions: 1
    });
    await setup.service.submitWouldYouRatherAnswer(host.sessionId, player.participantId, "optionA");
    let interim = setup.service.getState(host.sessionId);
    if (interim.gameState?.type !== "wouldYouRather") {
      throw new Error("Expected wouldYouRather state");
    }
    expect(interim.gameState.state.status).toBe("questionOpen");
    await setup.service.submitWouldYouRatherAnswer(host.sessionId, host.participantId, "pass");
    interim = setup.service.getState(host.sessionId);
    if (interim.gameState?.type !== "wouldYouRather" || !interim.gameState.state.results) {
      throw new Error("Expected wouldYouRather results");
    }
    expect(interim.gameState.state.status).toBe("results");
    expect(interim.gameState.state.results.optionACount).toBe(1);
    expect(interim.gameState.state.results.passCount).toBe(1);
    const hostRow = interim.participants.find((participant) => participant.id === host.participantId);
    const playerRow = interim.participants.find((participant) => participant.id === player.participantId);
    expect(hostRow?.score).toBe(0);
    expect(playerRow?.score).toBe(0);
  });

  it("runs approved submitted would-you-rather prompts after base prompts", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const player = await setup.service.joinSession(host.joinCode, "Player");
    await setup.service.startGame(host.sessionId, "wouldYouRather", {
      wouldYouRatherTotalQuestions: 1,
      wouldYouRatherAllowParticipantSubmissions: true
    });
    await setup.service.submitWouldYouRatherPrompt(host.sessionId, player.participantId, "camp in the woods", "stay in a city hotel");
    let hostView = setup.service.getState(host.sessionId, host.participantId);
    if (hostView.gameState?.type !== "wouldYouRather") {
      throw new Error("Expected wouldYouRather state");
    }
    const pending = hostView.gameState.state.hostPendingSubmissions[0];
    if (!pending) {
      throw new Error("Expected pending submission");
    }
    await setup.service.reviewWouldYouRatherSubmission(host.sessionId, host.participantId, pending.id, "approve");
    await setup.service.submitWouldYouRatherAnswer(host.sessionId, host.participantId, "optionA");
    await setup.service.submitWouldYouRatherAnswer(host.sessionId, player.participantId, "optionB");
    await setup.service.nextWouldYouRatherPrompt(host.sessionId, host.participantId);
    hostView = setup.service.getState(host.sessionId, host.participantId);
    if (hostView.gameState?.type !== "wouldYouRather") {
      throw new Error("Expected wouldYouRather state");
    }
    expect(hostView.gameState.state.status).toBe("finished");
    await setup.service.startWouldYouRatherSubmittedRound(host.sessionId, host.participantId);
    hostView = setup.service.getState(host.sessionId, host.participantId);
    if (hostView.gameState?.type !== "wouldYouRather") {
      throw new Error("Expected wouldYouRather state");
    }
    expect(hostView.gameState.state.inSubmittedRound).toBe(true);
    expect(hostView.gameState.state.status).toBe("questionOpen");
    expect(hostView.gameState.state.totalQuestions).toBe(1);
    expect(hostView.gameState.state.activePrompt?.source).toBe("submitted");
  });

  it("loads trivia with filter options and exposes loading progress updates", async () => {
    const localTempDir = await mkdtemp(path.join(os.tmpdir(), "fusion-test-"));
    tempDir = localTempDir;
    const store = new FileStore<{ sessions: any[] }>(path.join(localTempDir, "sessions.json"));
    let seenConfig: unknown;
    const snapshots: SessionState[] = [];
    const service = new SessionService(
      store,
      async (config, _excludedQuestionIds, onProgress) => {
        seenConfig = config;
        await onProgress?.({
          totalCalls: 3,
          completedCalls: 1,
          message: "Loaded batch 1 of 3."
        });
        return [
          {
            id: "q-test",
            category: "Science & Nature",
            difficulty: "easy",
            question: "What is H2O?",
            options: ["Water", "Rock", "Air", "Fire"],
            correctAnswer: "Water"
          }
        ];
      },
      localTempDir
    );
    await service.load();
    service.setStateUpdateListener((sessionId) => {
      snapshots.push(service.getState(sessionId));
    });

    const host = await service.createSession("Host");
    await service.startGame(host.sessionId, "trivia");
    await service.startTrivia(host.sessionId, host.participantId, {
      totalQuestions: 10,
      categoryMode: "single",
      categoryId: 17,
      difficulties: ["easy", "hard"]
    });

    expect(seenConfig).toEqual({
      totalQuestions: 10,
      categoryMode: "single",
      categoryId: 17,
      difficulties: ["easy", "hard"]
    });
    const loadingSnapshot = snapshots.find(
      (state) =>
        state.gameState?.type === "trivia"
        && state.gameState.state.status === "loading"
        && state.gameState.state.loading?.completedCalls === 1
    );
    expect(loadingSnapshot?.gameState?.type).toBe("trivia");
    if (loadingSnapshot?.gameState?.type !== "trivia") {
      throw new Error("expected trivia loading snapshot");
    }
    expect(loadingSnapshot.gameState.state.loading?.completedCalls).toBe(1);

    const finalState = service.getState(host.sessionId);
    if (finalState.gameState?.type !== "trivia") throw new Error("expected trivia");
    expect(finalState.gameState.state.status).toBe("questionOpen");
    expect(finalState.gameState.state.totalQuestions).toBe(10);
    expect(finalState.gameState.state.loading).toBeNull();
    expect(finalState.gameState.state.powerUpsEnabled).toBe(false);
  });

  it("limits trivia power-ups to three uses, one type, and one per question", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    const view = () => triviaState(service, host.sessionId, player.participantId);

    await service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "google" });
    await expect(
      service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "fiftyFifty" })
    ).rejects.toThrow("You already used a power-up on this question.");
    expect(view().myPowerUps?.usesRemaining).toBe(2);

    await service.nextTriviaQuestion(host.sessionId, host.participantId);
    await expect(
      service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "google" })
    ).rejects.toThrow("You already used that power-up.");

    await service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "fiftyFifty" });
    await service.nextTriviaQuestion(host.sessionId, host.participantId);
    await service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "poison" });
    await service.nextTriviaQuestion(host.sessionId, host.participantId);
    await expect(
      service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "plusOne" })
    ).rejects.toThrow("You have no power-ups left.");
  });

  it("shows a Google result only to the player who used it", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    await service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "google" });
    const playerView = triviaState(service, host.sessionId, player.participantId);
    const hostView = triviaState(service, host.sessionId, host.participantId);
    expect(playerView.myPowerUps?.googleCard).toEqual({
      kind: "result",
      title: "Top result",
      link: "https://example.com/water",
      snippet: "Water is H2O."
    });
    expect(hostView.myPowerUps?.googleCard).toBeNull();
    expect(hostView.poison).toBeNull();
  });

  it("spends Google when search is not configured and keeps the use when search fails", async () => {
    const unconfigured = await createPowerUpTrivia(async (questionText) => ({
      kind: "browser",
      message: "Google search isn't set up on this server. You can look this question up in your browser.",
      searchUrl: `https://www.google.com/search?q=${encodeURIComponent(questionText)}`
    }));
    tempDir = unconfigured.tempDir;
    await unconfigured.service.useTriviaPowerUp(unconfigured.host.sessionId, unconfigured.player.participantId, {
      kind: "google"
    });
    const browserView = triviaState(
      unconfigured.service,
      unconfigured.host.sessionId,
      unconfigured.player.participantId
    );
    expect(browserView.myPowerUps?.usesRemaining).toBe(2);
    expect(browserView.myPowerUps?.googleCard?.kind).toBe("browser");

    const failed = await createPowerUpTrivia(async () => {
      throw new Error("Google search failed.");
    });
    tempDir = failed.tempDir;
    await rm(unconfigured.tempDir, { recursive: true, force: true });
    await expect(
      failed.service.useTriviaPowerUp(failed.host.sessionId, failed.player.participantId, { kind: "google" })
    ).rejects.toThrow("Google search failed.");
    const failedView = triviaState(failed.service, failed.host.sessionId, failed.player.participantId);
    expect(failedView.myPowerUps?.usesRemaining).toBe(3);
    expect(failedView.myPowerUps?.googleCard).toBeNull();
  });

  it("hides two wrong trivia answers only for the player who uses fifty-fifty", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    await service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "fiftyFifty" });
    const playerView = triviaState(service, host.sessionId, player.participantId);
    const hostView = triviaState(service, host.sessionId, host.participantId);
    const hidden = playerView.myPowerUps?.hiddenOptions ?? [];
    expect(hidden).toHaveLength(2);
    expect(hidden).not.toContain("Water");
    expect(hostView.activeQuestion?.options).toEqual(expect.arrayContaining(hidden));
    expect(hostView.myPowerUps?.hiddenOptions).toEqual([]);
  });

  it("gives a blocked player no points, including when they used +1", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    await service.useTriviaPowerUp(host.sessionId, player.participantId, {
      kind: "block",
      targetParticipantId: host.participantId
    });
    await service.useTriviaPowerUp(host.sessionId, host.participantId, { kind: "plusOne" });
    const open = triviaState(service, host.sessionId, host.participantId);
    expect(open.blocks).toEqual([{ blockerId: player.participantId, targetId: host.participantId }]);
    expect(open.myPowerUps?.plusOneActive).toBe(true);
    await answerTrivia(service, host.sessionId, host.participantId, player.participantId, "Water", "Water");
    await service.closeTriviaQuestion(host.sessionId, host.participantId);
    expect(participantScore(service, host.sessionId, host.participantId)).toBe(0);
    expect(participantScore(service, host.sessionId, player.participantId)).toBe(1);
    const closed = triviaState(service, host.sessionId);
    expect(closed.scoreEffects[host.participantId]).toEqual({ kind: "blocked", points: 0 });
  });

  it("scores poison, +1, and a wrong poison against only this trivia game", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    await service.setParticipantScore(host.sessionId, host.participantId, host.participantId, 10);

    for (let index = 0; index < 4; index += 1) {
      const current = triviaState(service, host.sessionId);
      const correct = current.activeQuestion?.correctAnswer;
      if (!correct) throw new Error("Expected a question");
      await answerTrivia(service, host.sessionId, host.participantId, player.participantId, correct, "wrong");
      await service.closeTriviaQuestion(host.sessionId, host.participantId);
      await service.nextTriviaQuestion(host.sessionId, host.participantId);
    }
    expect(participantScore(service, host.sessionId, host.participantId)).toBe(14);

    await service.useTriviaPowerUp(host.sessionId, host.participantId, { kind: "poison" });
    const hidden = triviaState(service, host.sessionId, player.participantId);
    expect(hidden.poison).toBeNull();
    const poisoned = triviaState(service, host.sessionId);
    const wrong = poisoned.activeQuestion?.options.find((option) => option !== poisoned.activeQuestion?.correctAnswer);
    if (!wrong || !poisoned.activeQuestion) throw new Error("Expected a wrong option");
    await answerTrivia(
      service,
      host.sessionId,
      host.participantId,
      player.participantId,
      wrong,
      poisoned.activeQuestion.correctAnswer
    );
    await service.closeTriviaQuestion(host.sessionId, host.participantId);
    expect(participantScore(service, host.sessionId, host.participantId)).toBe(10);
    expect(participantScore(service, host.sessionId, player.participantId)).toBe(-1);
    const revealed = triviaState(service, host.sessionId);
    expect(revealed.poison).toEqual({ poisonerId: host.participantId });
    expect(revealed.scoreEffects[host.participantId]).toEqual({ kind: "lostTriviaPoints", points: 4 });
    expect(revealed.scoreEffects[player.participantId]).toEqual({ kind: "minus", points: 1 });
  });

  it("adds one extra point for a correct +1 and nothing for a miss", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    await service.useTriviaPowerUp(host.sessionId, host.participantId, { kind: "plusOne" });
    await answerTrivia(service, host.sessionId, host.participantId, player.participantId, "Water", "Rock");
    await service.closeTriviaQuestion(host.sessionId, host.participantId);
    expect(participantScore(service, host.sessionId, host.participantId)).toBe(2);
    expect(participantScore(service, host.sessionId, player.participantId)).toBe(0);
    expect(triviaState(service, host.sessionId).scoreEffects[host.participantId]).toEqual({ kind: "plus", points: 2 });
  });

  it("lets +1 cancel a poison penalty without awarding a point", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    await service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "poison" });
    await service.useTriviaPowerUp(host.sessionId, host.participantId, { kind: "plusOne" });
    await answerTrivia(service, host.sessionId, host.participantId, player.participantId, "Water", "Rock");
    await service.closeTriviaQuestion(host.sessionId, host.participantId);
    expect(participantScore(service, host.sessionId, host.participantId)).toBe(0);
    expect(participantScore(service, host.sessionId, player.participantId)).toBe(0);
    expect(triviaState(service, host.sessionId).scoreEffects[host.participantId]).toEqual({ kind: "none", points: 0 });
    expect(triviaState(service, host.sessionId).scoreEffects[player.participantId]).toEqual({
      kind: "lostTriviaPoints",
      points: 0
    });
  });

  it("replaces the question on swap and refunds power-ups spent on it", async () => {
    const setup = await createPowerUpTrivia();
    tempDir = setup.tempDir;
    const { service, host, player } = setup;
    await service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "fiftyFifty" });
    await service.submitTriviaAnswer(host.sessionId, host.participantId, "Water");
    await service.useTriviaPowerUp(host.sessionId, host.participantId, { kind: "swap", categoryId: 21 });
    const swapped = triviaState(service, host.sessionId, player.participantId);
    expect(swapped.activeQuestion?.id).toBe("q-sports");
    expect(swapped.questionIndex).toBe(0);
    expect(swapped.answers).toEqual({});
    expect(swapped.myPowerUps?.usesRemaining).toBe(3);
    expect(swapped.myPowerUps?.usedKinds).toEqual([]);
    expect(swapped.myPowerUps?.hiddenOptions).toEqual([]);
    const hostView = triviaState(service, host.sessionId, host.participantId);
    expect(hostView.myPowerUps?.usesRemaining).toBe(2);
    expect(hostView.myPowerUps?.usedKinds).toEqual(["swap"]);

    await expect(
      service.useTriviaPowerUp(host.sessionId, host.participantId, { kind: "swap", categoryId: 99 })
    ).rejects.toThrow("You already used a power-up on this question.");
    await service.nextTriviaQuestion(host.sessionId, host.participantId);
    await expect(
      service.useTriviaPowerUp(host.sessionId, player.participantId, { kind: "swap", categoryId: 99 })
    ).rejects.toThrow("No question is available in that category.");
    expect(triviaState(service, host.sessionId, player.participantId).myPowerUps?.usesRemaining).toBe(3);
    expect(triviaState(service, host.sessionId, host.participantId).myPowerUps?.usesRemaining).toBe(2);
  });

  it("removes participant and deletes session when last participant leaves", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");

    const firstResult = await setup.service.removeParticipant(host.sessionId, guest.participantId);
    expect(firstResult.sessionDeleted).toBe(false);
    expect(setup.service.getState(host.sessionId).participants).toHaveLength(1);

    const secondResult = await setup.service.removeParticipant(host.sessionId, host.participantId);
    expect(secondResult.sessionDeleted).toBe(true);
    expect(() => setup.service.getState(host.sessionId)).toThrow("Session not found.");
  });

  it("lets non-hosts set lobby game preferences and exposes them in getState", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia");
    const state = setup.service.getState(host.sessionId);
    expect(state.lobbyGamePreferences?.[guest.participantId]).toEqual(["trivia"]);
    expect(Object.keys(state.lobbyGamePreferences ?? {})).toHaveLength(1);
  });

  it("adds another lobby preference when a guest picks a different game", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "hangman");
    const state = setup.service.getState(host.sessionId);
    expect(state.lobbyGamePreferences?.[guest.participantId]).toEqual(["trivia", "hangman"]);
  });

  it("toggles off a lobby preference when the same game is selected again", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "hangman");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia");
    const state = setup.service.getState(host.sessionId);
    expect(state.lobbyGamePreferences?.[guest.participantId]).toEqual(["hangman"]);
  });

  it("rejects a fourth lobby game preference", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "hangman");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "icebreaker");
    await expect(
      setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "wordle")
    ).rejects.toThrow("You can select up to 3 games.");
    const state = setup.service.getState(host.sessionId);
    expect(state.lobbyGamePreferences?.[guest.participantId]).toEqual(["trivia", "hangman", "icebreaker"]);
  });

  it("rejects lobby preference from host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await expect(
      setup.service.setLobbyGamePreference(host.sessionId, host.participantId, "trivia")
    ).rejects.toThrow("Host cannot set a game preference.");
  });

  it("clears lobby preferences when a game starts", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia");
    await setup.service.startGame(host.sessionId, "hangman");
    const state = setup.service.getState(host.sessionId);
    expect(state.lobbyGamePreferences ?? {}).toEqual({});
  });

  it("drops lobby preference when participant leaves", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "icebreaker");
    await setup.service.removeParticipant(host.sessionId, guest.participantId);
    const state = setup.service.getState(host.sessionId);
    expect(Object.keys(state.lobbyGamePreferences ?? {})).toHaveLength(0);
  });

  it("clears lobby preference when a guest is promoted to host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.joinSession(host.joinCode, "Other");
    await setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia");
    await setup.service.removeParticipant(host.sessionId, host.participantId);
    const state = setup.service.getState(host.sessionId);
    expect(state.participants.some((p) => p.id === guest.participantId && p.isHost)).toBe(true);
    expect(state.lobbyGamePreferences ?? {}).toEqual({});
  });

  it("lets the host add, remove, start, and advance the session game queue", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");

    await setup.service.addToGameQueue(host.sessionId, host.participantId, "trivia");
    await setup.service.addToGameQueue(host.sessionId, host.participantId, "hangman", { hangmanMode: "team" });
    let state = setup.service.getState(host.sessionId);
    expect(state.sessionGameQueue).toHaveLength(2);
    expect(state.sessionGameQueue?.[0]?.game).toBe("trivia");
    expect(state.sessionGameQueue?.[1]?.options).toEqual({ hangmanMode: "team" });

    const hangmanItemId = state.sessionGameQueue?.[1]?.id;
    expect(hangmanItemId).toBeTruthy();
    await setup.service.removeFromGameQueue(host.sessionId, host.participantId, hangmanItemId!);
    state = setup.service.getState(host.sessionId);
    expect(state.sessionGameQueue).toHaveLength(1);

    await setup.service.addToGameQueue(host.sessionId, host.participantId, "icebreaker");
    await setup.service.startGameQueue(host.sessionId, host.participantId);
    state = setup.service.getState(host.sessionId);
    expect(state.activeGame).toBe("trivia");
    expect(state.sessionGameQueue).toHaveLength(1);
    expect(state.sessionGameQueue?.[0]?.game).toBe("icebreaker");

    await setup.service.advanceGameQueue(host.sessionId, host.participantId);
    state = setup.service.getState(host.sessionId);
    expect(state.activeGame).toBe("icebreaker");
    expect(state.sessionGameQueue ?? []).toHaveLength(0);
  });

  it("preserves the session game queue when the host ends the active game", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.addToGameQueue(host.sessionId, host.participantId, "trivia");
    await setup.service.addToGameQueue(host.sessionId, host.participantId, "hangman");
    await setup.service.startGameQueue(host.sessionId, host.participantId);
    await setup.service.endActiveGame(host.sessionId, host.participantId);
    const state = setup.service.getState(host.sessionId);
    expect(state.activeGame).toBeNull();
    expect(state.sessionGameQueue).toHaveLength(1);
    expect(state.sessionGameQueue?.[0]?.game).toBe("hangman");
  });

  it("rejects session queue edits from non-hosts and while a game is active", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await expect(
      setup.service.addToGameQueue(host.sessionId, guest.participantId, "trivia")
    ).rejects.toThrow("Only the host can perform this action.");

    await setup.service.addToGameQueue(host.sessionId, host.participantId, "trivia");
    await setup.service.startGame(host.sessionId, "hangman");
    await expect(
      setup.service.addToGameQueue(host.sessionId, host.participantId, "trivia")
    ).rejects.toThrow("The queue can only be edited in the lobby.");
    const queueItemId = setup.service.getState(host.sessionId).sessionGameQueue?.[0]?.id;
    expect(queueItemId).toBeTruthy();
    await expect(
      setup.service.removeFromGameQueue(host.sessionId, host.participantId, queueItemId!)
    ).rejects.toThrow("The queue can only be edited in the lobby.");
  });

  it("lets the host close the session for everyone", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");

    await expect(setup.service.closeSession(host.sessionId, guest.participantId)).rejects.toThrow(
      "Only the host can close the session."
    );
    await setup.service.closeSession(host.sessionId, host.participantId);
    expect(() => setup.service.getState(host.sessionId)).toThrow("Session not found.");
  });

  it("purges chat files when a host closes a session", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    const chatDir = path.join(tempDir, "uploads", "chat", host.sessionId);
    const chatFile = path.join(chatDir, "messages.json");
    await mkdir(chatDir, { recursive: true });
    await writeFile(chatFile, "[]", "utf8");

    await setup.service.closeSession(host.sessionId, host.participantId);
    await expect(access(chatFile)).rejects.toBeDefined();
  });

  it("purges chat files during stale-session cleanup", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const chatDir = path.join(tempDir, "uploads", "chat", host.sessionId);
    const chatFile = path.join(chatDir, "messages.json");
    await mkdir(chatDir, { recursive: true });
    await writeFile(chatFile, "[]", "utf8");

    await setup.service.cleanupStaleSessions(-1);
    await expect(access(chatFile)).rejects.toBeDefined();
  });

  it("ends the active game and returns the session to the lobby", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "hangman");
    expect(setup.service.getState(host.sessionId).activeGame).toBe("hangman");

    await setup.service.endActiveGame(host.sessionId, host.participantId);
    const state = setup.service.getState(host.sessionId);
    expect(state.activeGame).toBeNull();
    expect(state.gameState).toBeNull();
  });

  it("rejects ending the active game by a non-host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "hangman");
    await expect(setup.service.endActiveGame(host.sessionId, guest.participantId)).rejects.toThrow(
      "Only the host can end the game."
    );
  });

  it("awards the creator one point in team-mode hangman when guessers lose", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "team" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "AB");
    for (const letter of ["Z", "Y", "X", "W", "V", "U"]) {
      await setup.service.guessHangmanLetter(host.sessionId, guest.participantId, letter);
    }
    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.status).toBe("lost");
    const creator = state.participants.find((p) => p.id === host.participantId);
    expect(creator?.score).toBe(1);
  });

  it("rotates turns and scores per-letter in turn-based hangman", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "AB");

    const startState = setup.service.getState(host.sessionId);
    if (startState.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(startState.gameState.state.mode).toBe("turns");
    expect(startState.gameState.state.currentTurnId).toBe(guestOne.participantId);

    await expect(
      setup.service.guessHangmanLetter(host.sessionId, guestTwo.participantId, "A")
    ).rejects.toThrow("Not your turn.");

    await setup.service.guessHangmanLetter(host.sessionId, guestOne.participantId, "A");
    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.currentTurnId).toBe(guestTwo.participantId);
    expect(state.participants.find((p) => p.id === guestOne.participantId)?.score).toBe(1);

    await setup.service.guessHangmanLetter(host.sessionId, guestTwo.participantId, "B");
    state = setup.service.getState(host.sessionId);
    if (!state.gameState || state.gameState.type !== "hangman") {
      throw new Error("expected hangman");
    }
    expect(state.gameState.state.status).toBe("won");
    const guestTwoFinal = state.participants.find((p) => p.id === guestTwo.participantId);
    expect(guestTwoFinal?.score).toBe(1 + 3);
  });

  it("assigns the first turn to a guesser who joins after a turn-mode round has started", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "HELLO");

    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.currentTurnId).toBeNull();

    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.currentTurnId).toBe(guest.participantId);

    await setup.service.guessHangmanLetter(host.sessionId, guest.participantId, "H");
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.guessedLetters).toContain("H");
  });

  it("lets the host override the current guesser in turns mode", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "HI");

    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.currentTurnId).toBe(guestOne.participantId);

    await setup.service.setHangmanTurn(host.sessionId, host.participantId, guestTwo.participantId);
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.currentTurnId).toBe(guestTwo.participantId);
  });

  it("rejects host turn overrides to the puzzle creator or non-hosts", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "HI");

    await expect(
      setup.service.setHangmanTurn(host.sessionId, host.participantId, host.participantId)
    ).rejects.toThrow("Puzzle creator cannot take a turn.");
    await expect(
      setup.service.setHangmanTurn(host.sessionId, guestOne.participantId, guestOne.participantId)
    ).rejects.toThrow("Only the host can override the current guesser.");
  });

  it("lets the host reorder participants (turn order)", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");

    await setup.service.reorderParticipants(host.sessionId, host.participantId, [
      host.participantId,
      guestTwo.participantId,
      guestOne.participantId
    ]);
    const state = setup.service.getState(host.sessionId);
    expect(state.participants.map((p) => p.id)).toEqual([
      host.participantId,
      guestTwo.participantId,
      guestOne.participantId
    ]);

    await expect(
      setup.service.reorderParticipants(host.sessionId, guestOne.participantId, [
        guestOne.participantId,
        host.participantId,
        guestTwo.participantId
      ])
    ).rejects.toThrow("Only the host can reorder participants.");

    await expect(
      setup.service.reorderParticipants(host.sessionId, host.participantId, [
        host.participantId,
        guestOne.participantId
      ])
    ).rejects.toThrow(/does not match/i);
  });

  it("penalizes the guesser whose wrong guess completes the hangman in turns mode", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "Z");

    const wrongLetters = ["A", "B", "C", "D", "E", "F"];
    const guesserOrder = [guestOne, guestTwo, guestOne, guestTwo, guestOne, guestTwo];
    for (let i = 0; i < wrongLetters.length; i += 1) {
      await setup.service.guessHangmanLetter(
        host.sessionId,
        guesserOrder[i]!.participantId,
        wrongLetters[i]!
      );
    }

    const state = setup.service.getState(host.sessionId);
    if (!state.gameState || state.gameState.type !== "hangman") {
      throw new Error("expected hangman");
    }
    expect(state.gameState.state.status).toBe("lost");
    const lastWrong = state.participants.find((p) => p.id === guestTwo.participantId);
    expect(lastWrong?.score).toBe(-5);
    const otherGuesser = state.participants.find((p) => p.id === guestOne.participantId);
    expect(otherGuesser?.score).toBe(0);
    const creator = state.participants.find((p) => p.id === host.participantId);
    expect(creator?.score).toBe(5);
  });

  it("awards +3 on a correct solve in turns mode and ignores spaces/punctuation", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "GEORGE WASHINGTON");

    await setup.service.solveHangman(host.sessionId, guest.participantId, "georgewashington");

    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.status).toBe("won");
    expect(state.gameState.state.revealedWord).toBe("GEORGE WASHINGTON");
    const solver = state.participants.find((p) => p.id === guest.participantId);
    expect(solver?.score).toBe(3);
  });

  it("treats an incorrect solve in turns mode as a wrong guess and rotates the turn", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "HELLO");

    await setup.service.solveHangman(host.sessionId, guestOne.participantId, "WORLD");

    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.status).toBe("inProgress");
    expect(state.gameState.state.wrongGuessCount).toBe(1);
    expect(state.gameState.state.guessedLetters).toEqual([]);
    expect(state.gameState.state.maskedWord).toBe("_____");
    expect(state.gameState.state.currentTurnId).toBe(guestTwo.participantId);
    const solver = state.participants.find((p) => p.id === guestOne.participantId);
    expect(solver?.score).toBe(0);
  });

  it("penalizes the solver whose incorrect solve completes the hangman in turns mode", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "Z");

    const wrongLetters = ["A", "B", "C", "D", "E"];
    const guesserOrder = [guestOne, guestTwo, guestOne, guestTwo, guestOne];
    for (let i = 0; i < wrongLetters.length; i += 1) {
      await setup.service.guessHangmanLetter(
        host.sessionId,
        guesserOrder[i]!.participantId,
        wrongLetters[i]!
      );
    }

    await setup.service.solveHangman(host.sessionId, guestTwo.participantId, "NOPE");

    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.status).toBe("lost");
    expect(state.gameState.state.wrongGuessCount).toBe(6);
    const loser = state.participants.find((p) => p.id === guestTwo.participantId);
    expect(loser?.score).toBe(-5);
    const other = state.participants.find((p) => p.id === guestOne.participantId);
    expect(other?.score).toBe(0);
    const creator = state.participants.find((p) => p.id === host.participantId);
    expect(creator?.score).toBe(5);
  });

  it("tracks team-mode solve lock lifecycle and activity feed", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "team" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "AB");

    await setup.service.openHangmanSolve(host.sessionId, guestOne.participantId);
    await expect(
      setup.service.guessHangmanLetter(host.sessionId, guestTwo.participantId, "Z")
    ).rejects.toThrow("Another player is attempting to solve.");

    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.activeSolverId).toBe(guestOne.participantId);
    expect(state.gameState.state.activityLog.at(-1)?.kind).toBe("solveAttempt");

    await setup.service.cancelHangmanSolve(host.sessionId, guestOne.participantId);
    await setup.service.guessHangmanLetter(host.sessionId, guestTwo.participantId, "Z");
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.activeSolverId).toBeNull();
    expect(state.gameState.state.activityLog.at(-2)?.kind).toBe("solveCancelled");
    expect(state.gameState.state.activityLog.at(-1)?.kind).toBe("letterWrong");
  });

  it("reopens team-mode board after a wrong solve submit", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "team" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "AB");

    await setup.service.openHangmanSolve(host.sessionId, guestOne.participantId);
    await setup.service.solveHangman(host.sessionId, guestOne.participantId, "NOPE");
    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.status).toBe("inProgress");
    expect(state.gameState.state.activeSolverId).toBeNull();

    await setup.service.guessHangmanLetter(host.sessionId, guestTwo.participantId, "A");
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.maskedWord).toBe("A_");
    expect(state.gameState.state.activityLog.at(-1)?.kind).toBe("letterCorrect");
  });

  it("requires the current turn player to open solve in turns mode and logs the attempt", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "turns" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "AB");

    await expect(
      setup.service.openHangmanSolve(host.sessionId, guestTwo.participantId)
    ).rejects.toThrow("Not your turn.");

    await setup.service.openHangmanSolve(host.sessionId, guestOne.participantId);
    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.activeSolverId).toBe(guestOne.participantId);
    expect(state.gameState.state.activityLog.at(-1)?.kind).toBe("solveAttempt");
  });

  it("awards +1 to every guesser on a correct solve in team mode", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guestOne = await setup.service.joinSession(host.joinCode, "Guest1");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "team" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "HELLO");

    await setup.service.solveHangman(host.sessionId, guestOne.participantId, "hello");

    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "hangman") throw new Error("expected hangman");
    expect(state.gameState.state.status).toBe("won");
    expect(state.participants.find((p) => p.id === guestOne.participantId)?.score).toBe(1);
    expect(state.participants.find((p) => p.id === guestTwo.participantId)?.score).toBe(1);
    expect(state.participants.find((p) => p.id === host.participantId)?.score).toBe(0);
  });

  it("rejects solve attempts from the puzzle creator", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "hangman", { hangmanMode: "team" });
    await setup.service.setHangmanWord(host.sessionId, host.participantId, "HI");

    await expect(
      setup.service.solveHangman(host.sessionId, host.participantId, "HI")
    ).rejects.toThrow("Puzzle creator cannot guess.");
  });

  it("avoids repeated trivia questions in a round", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.startGame(host.sessionId, "trivia");
    await setup.service.startTrivia(host.sessionId, host.participantId, 5);
    const seen = new Set<string>();
    for (let i = 0; i < 5; i += 1) {
      const state = setup.service.getState(host.sessionId);
      if (!state.gameState || state.gameState.type !== "trivia" || !state.gameState.state.activeQuestion) {
        break;
      }
      expect(seen.has(state.gameState.state.activeQuestion.id)).toBe(false);
      seen.add(state.gameState.state.activeQuestion.id);
      await setup.service.submitTriviaAnswer(
        host.sessionId,
        host.participantId,
        state.gameState.state.activeQuestion.options[0]!
      );
      await setup.service.closeTriviaQuestion(host.sessionId, host.participantId);
      await setup.service.nextTriviaQuestion(host.sessionId, host.participantId);
    }
  });

  it("tracks used trivia questions across trivia rounds in a session", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.startGame(host.sessionId, "trivia");
    await setup.service.startTrivia(host.sessionId, host.participantId, 4);
    const seen = new Set<string>();
    for (let i = 0; i < 4; i += 1) {
      const state = setup.service.getState(host.sessionId);
      if (!state.gameState || state.gameState.type !== "trivia" || !state.gameState.state.activeQuestion) {
        break;
      }
      const question = state.gameState.state.activeQuestion;
      seen.add(question.id);
      const hostAnswer = state.gameState.state.activeQuestion.options[0]!;
      await setup.service.submitTriviaAnswer(host.sessionId, host.participantId, hostAnswer);
      await setup.service.closeTriviaQuestion(host.sessionId, host.participantId);
      await setup.service.nextTriviaQuestion(host.sessionId, host.participantId);
    }

    await setup.service.startGame(host.sessionId, "trivia");
    await setup.service.startTrivia(host.sessionId, host.participantId, 4);
    const nextState = setup.service.getState(host.sessionId);
    if (!nextState.gameState || nextState.gameState.type !== "trivia" || !nextState.gameState.state.activeQuestion) {
      throw new Error("Expected trivia state");
    }
    expect(seen.has(nextState.gameState.state.activeQuestion.id)).toBe(false);
  });

  it("runs icebreaker collect → reveal → next question without exposing answers before reveal", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await setup.service.startIcebreakerRound(host.sessionId, host.participantId, 2);

    let state = setup.service.getState(host.sessionId);
    expect(state.gameState?.type).toBe("icebreaker");
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.status).toBe("collecting");
    expect(state.gameState.state.submittedParticipantIds).toEqual([]);

    await setup.service.submitIcebreakerAnswer(host.sessionId, host.participantId, {
      text: "Host secret",
      imageFileId: null
    });
    await setup.service.submitIcebreakerAnswer(host.sessionId, guest.participantId, {
      text: "Guest secret",
      imageFileId: null
    });

    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.submittedParticipantIds.sort()).toEqual(
      [host.participantId, guest.participantId].sort()
    );
    expect(state.gameState.state.revealed).toEqual([]);

    await setup.service.beginIcebreakerReveals(host.sessionId, host.participantId);
    await setup.service.revealIcebreakerParticipant(host.sessionId, host.participantId, guest.participantId);

    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.revealed).toHaveLength(1);
    expect(state.gameState.state.revealed[0]?.text).toBe("Guest secret");

    await expect(
      setup.service.revealIcebreakerParticipant(host.sessionId, host.participantId, guest.participantId)
    ).rejects.toThrow("already revealed");

    await setup.service.nextIcebreakerQuestion(host.sessionId, host.participantId);
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.status).toBe("collecting");
    expect(state.gameState.state.questionIndex).toBe(1);
    expect(state.gameState.state.submittedParticipantIds).toEqual([]);
  });

  it("rejects icebreaker beginReveals from a non-host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await setup.service.startIcebreakerRound(host.sessionId, host.participantId, 1);
    await setup.service.submitIcebreakerAnswer(host.sessionId, host.participantId, { text: "A", imageFileId: null });
    await setup.service.submitIcebreakerAnswer(host.sessionId, guest.participantId, { text: "B", imageFileId: null });

    await expect(setup.service.beginIcebreakerReveals(host.sessionId, guest.participantId)).rejects.toThrow(
      "Only host can begin reveals."
    );
  });

  it("rejects icebreaker startRound from a non-host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await expect(setup.service.startIcebreakerRound(host.sessionId, guest.participantId, 3)).rejects.toThrow(
      "Only host can start the icebreaker round."
    );
  });

  it("runs icebreaker custom prompt gathering then startCustomRound", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await setup.service.beginIcebreakerPromptGathering(host.sessionId, host.participantId, 2);

    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.status).toBe("gatheringPrompts");
    if (state.gameState.state.status !== "gatheringPrompts") throw new Error("expected gatheringPrompts");
    expect(state.gameState.state.promptsPerParticipant).toBe(2);
    expect(state.gameState.state.submittedPromptParticipantIds).toEqual([]);

    await setup.service.submitIcebreakerPrompts(host.sessionId, host.participantId, ["H1?", "H2?"]);
    await setup.service.submitIcebreakerPrompts(host.sessionId, guest.participantId, ["G1?", "G2?"]);

    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker" || state.gameState.state.status !== "gatheringPrompts") {
      throw new Error("expected gatheringPrompts");
    }
    expect(state.gameState.state.submittedPromptParticipantIds.sort()).toEqual(
      [host.participantId, guest.participantId].sort()
    );

    await setup.service.startIcebreakerCustomRound(host.sessionId, host.participantId);

    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.status).toBe("collecting");
    expect(state.gameState.state.totalQuestions).toBe(4);
    const active = state.gameState.state.activeQuestion?.text;
    expect(["H1?", "H2?", "G1?", "G2?"]).toContain(active);

    await expect(setup.service.startIcebreakerCustomRound(host.sessionId, host.participantId)).rejects.toThrow();
    await expect(setup.service.startIcebreakerRound(host.sessionId, host.participantId, 3)).rejects.toThrow("lobby");
  });

  it("rejects startIcebreakerCustomRound until every participant submitted prompts", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await setup.service.beginIcebreakerPromptGathering(host.sessionId, host.participantId, 1);
    await setup.service.submitIcebreakerPrompts(host.sessionId, host.participantId, ["Only host"]);
    await expect(setup.service.startIcebreakerCustomRound(host.sessionId, host.participantId)).rejects.toThrow(
      "Not all participants have submitted"
    );
    await setup.service.submitIcebreakerPrompts(host.sessionId, guest.participantId, ["Guest q"]);
    await setup.service.startIcebreakerCustomRound(host.sessionId, host.participantId);
    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.status).toBe("collecting");
    expect(state.gameState.state.totalQuestions).toBe(2);
  });

  it("rejects submitIcebreakerPrompts with wrong count or empty line", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await setup.service.beginIcebreakerPromptGathering(host.sessionId, host.participantId, 2);
    await expect(setup.service.submitIcebreakerPrompts(host.sessionId, host.participantId, ["a"])).rejects.toThrow(
      "Submit exactly 2"
    );
    await expect(
      setup.service.submitIcebreakerPrompts(host.sessionId, host.participantId, ["a", "  "])
    ).rejects.toThrow("non-empty");
  });

  it("returns icebreaker to idle from finished for host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await setup.service.startIcebreakerRound(host.sessionId, host.participantId, 1);
    await setup.service.submitIcebreakerAnswer(host.sessionId, host.participantId, { text: "a", imageFileId: null });
    await setup.service.submitIcebreakerAnswer(host.sessionId, guest.participantId, { text: "b", imageFileId: null });
    await setup.service.beginIcebreakerReveals(host.sessionId, host.participantId);
    await setup.service.revealIcebreakerParticipant(host.sessionId, host.participantId, host.participantId);
    await setup.service.revealIcebreakerParticipant(host.sessionId, host.participantId, guest.participantId);
    await setup.service.nextIcebreakerQuestion(host.sessionId, host.participantId);
    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.status).toBe("finished");

    await setup.service.resetIcebreakerToIdle(host.sessionId, host.participantId);
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "icebreaker") throw new Error("expected icebreaker");
    expect(state.gameState.state.status).toBe("idle");
  });

  it("rejects resetIcebreakerToIdle when round is not finished", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "icebreaker");
    await setup.service.startIcebreakerRound(host.sessionId, host.participantId, 1);
    await expect(setup.service.resetIcebreakerToIdle(host.sessionId, host.participantId)).rejects.toThrow(
      "only return to setup after the round has finished"
    );
  });

  it("shuffles guess-the-image options and scores fastest correct 3 / other correct 1", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const fast = await setup.service.joinSession(host.joinCode, "Fast");
    const slow = await setup.service.joinSession(host.joinCode, "Slow");
    let t = 1_000_000;
    const spy = vi.spyOn(Date, "now").mockImplementation(() => t);
    await setup.service.startGame(host.sessionId, "guessTheImage");
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "x.png",
      descriptions: ["Right", "W1", "W2", "W3"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);

    const playing = setup.service.getState(host.sessionId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing guessTheImage");
    }
    const sorted = [...playing.gameState.state.options].sort();
    expect(sorted).toEqual(["Right", "W1", "W2", "W3"].sort());
    const correctSlot = playing.gameState.state.options.indexOf("Right");

    t = 1_000_050;
    await setup.service.lockGuessTheImageAnswer(host.sessionId, fast.participantId, correctSlot);
    t = 1_000_200;
    await setup.service.lockGuessTheImageAnswer(host.sessionId, slow.participantId, correctSlot);
    spy.mockRestore();

    const final = setup.service.getState(host.sessionId);
    if (final.gameState?.type !== "guessTheImage" || final.gameState.state.status !== "finished") {
      throw new Error("expected finished guessTheImage");
    }
    expect(final.gameState.state.imageUrl).toMatch(/guess-the-image\/file\//);
    expect(final.gameState.state.correctDisplayIndex).toBe(correctSlot);
    expect(final.participants.find((p) => p.id === fast.participantId)?.score).toBe(3);
    expect(final.participants.find((p) => p.id === slow.participantId)?.score).toBe(1);
    expect(final.participants.find((p) => p.id === host.participantId)?.score).toBe(0);
  });

  it("rejects setup player lock for guess the image", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage");
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "a.png",
      descriptions: ["A", "B", "C", "D"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    await expect(setup.service.lockGuessTheImageAnswer(host.sessionId, host.participantId, 0)).rejects.toThrow(
      "The setup player does not submit guesses."
    );
  });

  it("allows host to guess when the guest ran setup", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage", {
      guessImageSetupParticipantId: guest.participantId
    });
    await setup.service.configureGuessTheImage(host.sessionId, guest.participantId, {
      imageFileId: "a.png",
      descriptions: ["A", "B", "C", "D"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.startGuessTheImageRound(host.sessionId, guest.participantId);
    const playing = setup.service.getState(host.sessionId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    const idx = playing.gameState.state.options.indexOf("A");
    await setup.service.lockGuessTheImageAnswer(host.sessionId, host.participantId, idx);
    const after = setup.service.getState(host.sessionId);
    if (after.gameState?.type !== "guessTheImage") throw new Error("expected guessTheImage");
    expect(after.gameState.state.status).toBe("finished");
  });

  it("host can reassign setup player before configure", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage");
    await setup.service.setGuessTheImageSetupParticipant(host.sessionId, host.participantId, guest.participantId);
    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "guessTheImage") throw new Error("expected guessTheImage");
    expect(state.gameState.state.status).toBe("setup");
    expect(state.gameState.state.setupParticipantId).toBe(guest.participantId);
    await setup.service.configureGuessTheImage(host.sessionId, guest.participantId, {
      imageFileId: "a.png",
      descriptions: ["A", "B", "C", "D"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await expect(
      setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
        imageFileId: "b.png",
        descriptions: ["X", "Y", "Z", "W"],
        correctIndex: 0,
        revealDurationMs: 60_000
      })
    ).rejects.toThrow("Only the designated setup player");
    await setup.service.startGuessTheImageRound(host.sessionId, guest.participantId);
    state = setup.service.getState(host.sessionId);
    expect(state.gameState?.type).toBe("guessTheImage");
    if (state.gameState?.type === "guessTheImage") {
      expect(state.gameState.state.status).toBe("playing");
    }
  });

  it("rejects start round from non-setup player", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage", {
      guessImageSetupParticipantId: guest.participantId
    });
    await setup.service.configureGuessTheImage(host.sessionId, guest.participantId, {
      imageFileId: "a.png",
      descriptions: ["A", "B", "C", "D"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await expect(setup.service.startGuessTheImageRound(host.sessionId, host.participantId)).rejects.toThrow(
      "Only the designated setup player can start this round."
    );
    await setup.service.startGuessTheImageRound(host.sessionId, guest.participantId);
    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "guessTheImage") throw new Error("expected guessTheImage");
    expect(state.gameState.state.status).toBe("playing");
  });

  it("rejects setGuessTheImageSetupParticipant from a non-host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage");
    await expect(
      setup.service.setGuessTheImageSetupParticipant(host.sessionId, guest.participantId, guest.participantId)
    ).rejects.toThrow("Only the host can choose who sets up the round.");
  });

  it("returns guess the image to setup after finished and clears configured state", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "G");
    let t = 1_000_000;
    const spy = vi.spyOn(Date, "now").mockImplementation(() => t);
    await setup.service.startGame(host.sessionId, "guessTheImage");
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "a.png",
      descriptions: ["Right", "W1", "W2", "W3"],
      correctIndex: 0,
      revealDurationMs: 30_000
    });
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    const playing = setup.service.getState(host.sessionId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    const idx = playing.gameState.state.options.indexOf("Right");
    await setup.service.lockGuessTheImageAnswer(host.sessionId, guest.participantId, idx);
    spy.mockRestore();

    let state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "guessTheImage") throw new Error("expected guessTheImage");
    expect(state.gameState.state.status).toBe("finished");

    await setup.service.returnGuessTheImageToSetup(host.sessionId, host.participantId);
    state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "guessTheImage") throw new Error("expected guessTheImage");
    if (state.gameState.state.status !== "setup") throw new Error("expected setup");
    expect(state.gameState.state.setupParticipantId).toBe(host.participantId);
    expect(state.gameState.state.configured).toBe(false);
    expect(state.gameState.state.imageUrl).toBeNull();
    expect(state.gameState.state.revealDurationMs).toBe(30_000);
  });

  it("rejects return guess the image to setup while a round is playing", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "G");
    await setup.service.startGame(host.sessionId, "guessTheImage");
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "a.png",
      descriptions: ["A", "B", "C", "D"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    await expect(setup.service.returnGuessTheImageToSetup(host.sessionId, host.participantId)).rejects.toThrow(
      "Return to setup is only available after a round ends."
    );
  });

  it("everyone mode: host cannot pick presenter until all have saved", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage", { guessImageSetupMode: "everyone" });
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "h.png",
      descriptions: ["H1", "H2", "H3", "H4"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await expect(
      setup.service.setGuessTheImageRoundPresenter(host.sessionId, host.participantId, guest.participantId)
    ).rejects.toThrow("Wait until every participant has saved their setup.");
  });

  it("everyone mode: each saves, host picks presenter, host starts round", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage", { guessImageSetupMode: "everyone" });
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "h.png",
      descriptions: ["H1", "H2", "H3", "H4"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.configureGuessTheImage(host.sessionId, guest.participantId, {
      imageFileId: "g.png",
      descriptions: ["G1", "G2", "G3", "G4"],
      correctIndex: 1,
      revealDurationMs: 50_000
    });
    await setup.service.setGuessTheImageRoundPresenter(host.sessionId, host.participantId, guest.participantId);
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    const playing = setup.service.getState(host.sessionId, host.participantId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    expect(playing.gameState.state.setupParticipantId).toBe(guest.participantId);
    const opts = playing.gameState.state.options;
    expect(opts.sort()).toEqual(["G1", "G2", "G3", "G4"].sort());
  });

  it("everyone mode: after a round, begin-next keeps other setups; host can start another without full re-save", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    let t = 1_000_000;
    const spy = vi.spyOn(Date, "now").mockImplementation(() => t);
    await setup.service.startGame(host.sessionId, "guessTheImage", { guessImageSetupMode: "everyone" });
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "h.png",
      descriptions: ["H1", "H2", "H3", "H4"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.configureGuessTheImage(host.sessionId, guest.participantId, {
      imageFileId: "g.png",
      descriptions: ["G1", "G2", "G3", "G4"],
      correctIndex: 0,
      revealDurationMs: 50_000
    });
    await setup.service.setGuessTheImageRoundPresenter(host.sessionId, host.participantId, guest.participantId);
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    const playing = setup.service.getState(host.sessionId, host.participantId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    const correctIdx = playing.gameState.state.options.indexOf("G1");
    t += 1000;
    await setup.service.lockGuessTheImageAnswer(host.sessionId, host.participantId, correctIdx);
    spy.mockRestore();

    const fin = setup.service.getState(host.sessionId, host.participantId);
    if (fin.gameState?.type !== "guessTheImage" || fin.gameState.state.status !== "finished") {
      throw new Error("expected finished");
    }
    expect(fin.gameState.state.setupMode).toBe("everyone");

    await setup.service.beginGuessTheImageNextRoundSelection(host.sessionId, host.participantId);
    const hostAfter = setup.service.getState(host.sessionId, host.participantId);
    if (hostAfter.gameState?.type !== "guessTheImage" || hostAfter.gameState.state.status !== "setup") {
      throw new Error("expected setup");
    }
    expect(hostAfter.gameState.state.everyoneBetweenRounds).toBe(true);
    expect(hostAfter.gameState.state.everyoneAllConfigured).toBe(false);
    expect(hostAfter.gameState.state.everyoneMySetup?.configured).toBe(true);

    const guestAfter = setup.service.getState(host.sessionId, guest.participantId);
    if (guestAfter.gameState?.type !== "guessTheImage" || guestAfter.gameState.state.status !== "setup") {
      throw new Error("guest expected setup");
    }
    expect(guestAfter.gameState.state.everyoneMySetup?.configured).toBe(false);

    await setup.service.setGuessTheImageRoundPresenter(host.sessionId, host.participantId, host.participantId);
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    const play2 = setup.service.getState(host.sessionId, host.participantId);
    if (play2.gameState?.type !== "guessTheImage" || play2.gameState.state.status !== "playing") {
      throw new Error("expected playing round 2");
    }
    expect(play2.gameState.state.setupParticipantId).toBe(host.participantId);
  });

  it("everyone mode: host can reconfigure their slot while the round is finished (summary image unchanged)", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    let t = 1_000_000;
    const spy = vi.spyOn(Date, "now").mockImplementation(() => t);
    await setup.service.startGame(host.sessionId, "guessTheImage", { guessImageSetupMode: "everyone" });
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "h.png",
      descriptions: ["H1", "H2", "H3", "H4"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.configureGuessTheImage(host.sessionId, guest.participantId, {
      imageFileId: "g.png",
      descriptions: ["G1", "G2", "G3", "G4"],
      correctIndex: 0,
      revealDurationMs: 50_000
    });
    await setup.service.setGuessTheImageRoundPresenter(host.sessionId, host.participantId, guest.participantId);
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    const playing = setup.service.getState(host.sessionId, host.participantId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    const correctIdx = playing.gameState.state.options.indexOf("G1");
    t += 1000;
    await setup.service.lockGuessTheImageAnswer(host.sessionId, host.participantId, correctIdx);
    spy.mockRestore();

    const fin = setup.service.getState(host.sessionId, host.participantId);
    if (fin.gameState?.type !== "guessTheImage" || fin.gameState.state.status !== "finished") {
      throw new Error("expected finished");
    }
    const roundImageUrl = fin.gameState.state.imageUrl;
    expect(roundImageUrl).toMatch(/g\.png/);

    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "h2.png",
      descriptions: ["N1", "N2", "N3", "N4"],
      correctIndex: 1,
      revealDurationMs: 55_000
    });

    const after = setup.service.getState(host.sessionId, host.participantId);
    if (after.gameState?.type !== "guessTheImage" || after.gameState.state.status !== "finished") {
      throw new Error("expected still finished");
    }
    expect(after.gameState.state.imageUrl).toBe(roundImageUrl);
    expect(after.gameState.state.everyoneMySetup?.imageUrl).toMatch(/h2\.png/);
    expect(after.gameState.state.everyoneMySetup?.descriptions).toEqual(["N1", "N2", "N3", "N4"]);
    expect(after.gameState.state.everyoneMySetup?.correctIndex).toBe(1);
  });

  it("rejects configure during finished for single-preparer mode", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    let t = 1_000_000;
    const spy = vi.spyOn(Date, "now").mockImplementation(() => t);
    await setup.service.startGame(host.sessionId, "guessTheImage");
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "a.png",
      descriptions: ["A", "B", "C", "D"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    const playing = setup.service.getState(host.sessionId, guest.participantId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    const idx = playing.gameState.state.options.indexOf("A");
    t += 500;
    await setup.service.lockGuessTheImageAnswer(host.sessionId, guest.participantId, idx);
    spy.mockRestore();

    await expect(
      setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
        imageFileId: "b.png",
        descriptions: ["A", "B", "C", "D"],
        correctIndex: 0,
        revealDurationMs: 60_000
      })
    ).rejects.toThrow("Configure is only available during setup.");
  });

  it("rejects begin next round selection before a round has finished", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage", { guessImageSetupMode: "everyone" });
    await expect(
      setup.service.beginGuessTheImageNextRoundSelection(host.sessionId, host.participantId)
    ).rejects.toThrow("Choose the next image only after a round has finished.");
  });

  it("rejects begin next round selection from a non-host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    let t = 1_000_000;
    const spy = vi.spyOn(Date, "now").mockImplementation(() => t);
    await setup.service.startGame(host.sessionId, "guessTheImage", { guessImageSetupMode: "everyone" });
    await setup.service.configureGuessTheImage(host.sessionId, host.participantId, {
      imageFileId: "h.png",
      descriptions: ["H1", "H2", "H3", "H4"],
      correctIndex: 0,
      revealDurationMs: 60_000
    });
    await setup.service.configureGuessTheImage(host.sessionId, guest.participantId, {
      imageFileId: "g.png",
      descriptions: ["G1", "G2", "G3", "G4"],
      correctIndex: 0,
      revealDurationMs: 50_000
    });
    await setup.service.setGuessTheImageRoundPresenter(host.sessionId, host.participantId, guest.participantId);
    await setup.service.startGuessTheImageRound(host.sessionId, host.participantId);
    const playing = setup.service.getState(host.sessionId, guest.participantId);
    if (playing.gameState?.type !== "guessTheImage" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    const idx = playing.gameState.state.options.indexOf("G1");
    t += 500;
    await setup.service.lockGuessTheImageAnswer(host.sessionId, host.participantId, idx);
    spy.mockRestore();

    await expect(
      setup.service.beginGuessTheImageNextRoundSelection(host.sessionId, guest.participantId)
    ).rejects.toThrow("Only the host can continue to the next image.");
  });

  it("rejects setGuessTheImageSetupParticipant in everyone mode", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "guessTheImage", { guessImageSetupMode: "everyone" });
    await expect(
      setup.service.setGuessTheImageSetupParticipant(host.sessionId, host.participantId, guest.participantId)
    ).rejects.toThrow("single-preparer mode");
  });

  it("starts 20 Questions with host-selected item selector and max questions", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "twentyQuestions", {
      twentyQuestionsItemSelectorId: guest.participantId,
      twentyQuestionsMaxQuestions: 12
    });
    const state = setup.service.getState(host.sessionId);
    if (state.gameState?.type !== "twentyQuestions") throw new Error("expected twentyQuestions");
    expect(state.gameState.state.status).toBe("waitingForItem");
    expect(state.gameState.state.itemSelectorId).toBe(guest.participantId);
    expect(state.gameState.state.maxQuestions).toBe(12);
  });

  it("20 Questions: one question cycle and team solved scoring", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Alice");
    const g2 = await setup.service.joinSession(host.joinCode, "Bob");
    await setup.service.startGame(host.sessionId, "twentyQuestions", {
      twentyQuestionsItemSelectorId: host.participantId,
      twentyQuestionsMaxQuestions: 20
    });
    await setup.service.setTwentyQuestionsItem(host.sessionId, host.participantId, "Moon");
    const playing = setup.service.getState(host.sessionId);
    if (playing.gameState?.type !== "twentyQuestions" || playing.gameState.state.status !== "playing") {
      throw new Error("expected playing");
    }
    const askerId = playing.gameState.state.currentAskerId;
    await setup.service.submitTwentyQuestionsQuestion(host.sessionId, askerId, "Is it in outer space?");
    const mid = setup.service.getState(host.sessionId);
    if (mid.gameState?.type !== "twentyQuestions" || mid.gameState.state.status !== "playing") {
      throw new Error("expected twentyQuestions playing");
    }
    const qid = mid.gameState.state.questionLog[0]?.id;
    if (!qid) throw new Error("expected question id");
    await setup.service.answerTwentyQuestions(host.sessionId, host.participantId, qid, "yes");
    await setup.service.twentyQuestionsTeamSolved(host.sessionId, host.participantId);
    const fin = setup.service.getState(host.sessionId);
    if (fin.gameState?.type !== "twentyQuestions" || fin.gameState.state.status !== "finished") {
      throw new Error("expected finished");
    }
    expect(fin.gameState.state.outcome).toBe("team");
    expect(fin.gameState.state.revealedItem).toBe("Moon");
    const scores = Object.fromEntries(fin.participants.map((p) => [p.displayName, p.score]));
    expect(scores.Alice).toBe(1);
    expect(scores.Bob).toBe(1);
    expect(scores.Host).toBe(0);
  });

  it("20 Questions: selector wins when question budget is exhausted", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "A");
    const g2 = await setup.service.joinSession(host.joinCode, "B");
    const g3 = await setup.service.joinSession(host.joinCode, "C");
    await setup.service.startGame(host.sessionId, "twentyQuestions", {
      twentyQuestionsItemSelectorId: host.participantId,
      twentyQuestionsMaxQuestions: 3
    });
    await setup.service.setTwentyQuestionsItem(host.sessionId, host.participantId, "Secret");
    for (let i = 0; i < 3; i += 1) {
      const s = setup.service.getState(host.sessionId);
      if (s.gameState?.type !== "twentyQuestions" || s.gameState.state.status !== "playing") {
        throw new Error("expected playing");
      }
      const asker = s.gameState.state.currentAskerId;
      await setup.service.submitTwentyQuestionsQuestion(host.sessionId, asker, `Q${i + 1}?`);
      const afterQ = setup.service.getState(host.sessionId);
      if (afterQ.gameState?.type !== "twentyQuestions" || afterQ.gameState.state.status !== "playing") {
        throw new Error("expected twentyQuestions playing");
      }
      const pending = afterQ.gameState.state.questionLog.find((e: { answer: string | null }) => e.answer === null);
      if (!pending) throw new Error("expected pending");
      await setup.service.answerTwentyQuestions(host.sessionId, host.participantId, pending.id, "no");
    }
    const fin = setup.service.getState(host.sessionId);
    if (fin.gameState?.type !== "twentyQuestions" || fin.gameState.state.status !== "finished") {
      throw new Error("expected finished");
    }
    expect(fin.gameState.state.outcome).toBe("selector");
    const hostP = fin.participants.find((p) => p.displayName === "Host");
    expect(hostP?.score).toBe(3);
  });

  it("clears 20 Questions when the item selector leaves", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "twentyQuestions", {
      twentyQuestionsItemSelectorId: guest.participantId
    });
    await setup.service.removeParticipant(host.sessionId, guest.participantId);
    const state = setup.service.getState(host.sessionId);
    expect(state.gameState).toBeNull();
    expect(state.activeGame).toBeNull();
  });

  it("rejects Caption This with fewer than two players", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await expect(setup.service.startGame(host.sessionId, "captionThis")).rejects.toThrow(
      "Caption This needs at least two active players."
    );
  });

  it("runs Caption This through voting and results", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "captionThis", {
      captionThisImageProviderId: host.participantId
    });
    let s = setup.service.getState(host.sessionId);
    if (s.gameState?.type !== "captionThis" || s.gameState.state.status !== "waitingForImage") {
      throw new Error("expected waitingForImage");
    }
    await setup.service.captionThisSubmitImage(host.sessionId, host.participantId, "img1.jpg");
    await setup.service.captionThisSubmitCaption(host.sessionId, host.participantId, "Host line");
    await setup.service.captionThisSubmitCaption(host.sessionId, guest.participantId, "Guest line");
    await setup.service.captionThisBeginVoting(host.sessionId, host.participantId);
    const hostV = setup.service.getState(host.sessionId, host.participantId);
    const guestV = setup.service.getState(host.sessionId, guest.participantId);
    if (hostV.gameState?.type !== "captionThis" || hostV.gameState.state.status !== "voting") {
      throw new Error("expected voting");
    }
    const hid = hostV.gameState.state.myEntryId;
    if (guestV.gameState?.type !== "captionThis" || guestV.gameState.state.status !== "voting") {
      throw new Error("expected guest voting");
    }
    const gid = guestV.gameState.state.myEntryId;
    if (!hid || !gid) {
      throw new Error("expected myEntryId");
    }
    await expect(
      setup.service.captionThisVote(host.sessionId, host.participantId, hid)
    ).rejects.toThrow("You cannot vote for your own caption.");
    await setup.service.captionThisVote(host.sessionId, host.participantId, gid);
    await setup.service.captionThisVote(host.sessionId, guest.participantId, hid);
    const done = setup.service.getState(host.sessionId);
    if (done.gameState?.type !== "captionThis" || done.gameState.state.status !== "results") {
      throw new Error("expected results");
    }
    expect(done.gameState.state.winnerEntryIds.length).toBeGreaterThan(0);
    expect(done.gameState.state.tallies.every((t) => t.voteCount === 1)).toBe(true);
  });

  it("clears Caption This when the image provider leaves", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "captionThis", {
      captionThisImageProviderId: guest.participantId
    });
    await setup.service.removeParticipant(host.sessionId, guest.participantId);
    const state = setup.service.getState(host.sessionId);
    expect(state.gameState).toBeNull();
  });

  it("Apples to Apples: rejects start with fewer than three players", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await expect(setup.service.startGame(host.sessionId, "applesToApples")).rejects.toThrow(
      "Apples to Apples needs at least three active players."
    );
  });

  it("Apples to Apples: awards one point to the player whose card the judge picks", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    const p3 = await setup.service.joinSession(host.joinCode, "Three");
    await setup.service.startGame(host.sessionId, "applesToApples", { applesToApplesMode: "standard" });

    const p2View = setup.service.getState(host.sessionId, p2.participantId);
    if (p2View.gameState?.type !== "applesToApples" || p2View.gameState.state.status !== "collecting") {
      throw new Error("expected collecting");
    }
    const p3View = setup.service.getState(host.sessionId, p3.participantId);
    if (p3View.gameState?.type !== "applesToApples" || p3View.gameState.state.status !== "collecting") {
      throw new Error("expected collecting for p3");
    }

    await setup.service.applesToApplesSubmitCard(host.sessionId, p2.participantId, p2View.gameState.state.myHand![0]!.id);
    await setup.service.applesToApplesSubmitCard(host.sessionId, p3.participantId, p3View.gameState.state.myHand![0]!.id);

    const judgeView = setup.service.getState(host.sessionId, host.participantId);
    if (judgeView.gameState?.type !== "applesToApples" || judgeView.gameState.state.status !== "judging") {
      throw new Error("expected judging");
    }
    const opts = judgeView.gameState.state.anonymousOptions;
    if (!opts[0]) {
      throw new Error("expected options");
    }

    const before = new Map(
      setup.service.getState(host.sessionId).participants.map((p) => [p.id, p.score])
    );
    await setup.service.applesToApplesJudgePick(host.sessionId, host.participantId, opts[0].entryId);

    const after = setup.service.getState(host.sessionId);
    const winnerId = after.gameState?.type === "applesToApples" && after.gameState.state.status === "roundResult"
      ? after.gameState.state.winnerParticipantId
      : null;
    if (!winnerId) {
      throw new Error("expected roundResult with winner");
    }
    expect(after.participants.find((p) => p.id === winnerId)?.score).toBe((before.get(winnerId) ?? 0) + 1);
    for (const p of after.participants) {
      if (p.id !== winnerId) {
        expect(p.score).toBe(before.get(p.id) ?? 0);
      }
    }
  });

  it("Apples to Apples: judge sets cards aside, and a pick must stay in the center", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    const p3 = await setup.service.joinSession(host.joinCode, "Three");
    await setup.service.startGame(host.sessionId, "applesToApples", { applesToApplesMode: "standard" });

    const p2View = setup.service.getState(host.sessionId, p2.participantId);
    if (p2View.gameState?.type !== "applesToApples" || p2View.gameState.state.status !== "collecting") {
      throw new Error("expected collecting");
    }
    const playedId = p2View.gameState.state.myHand![0]!.id;
    await setup.service.applesToApplesSubmitCard(host.sessionId, p2.participantId, playedId);

    const afterOne = setup.service.getState(host.sessionId, p2.participantId);
    if (afterOne.gameState?.type !== "applesToApples" || afterOne.gameState.state.status !== "collecting") {
      throw new Error("expected still collecting");
    }
    expect(afterOne.gameState.state.myHand?.some((card) => card.id === playedId)).toBe(false);
    expect(afterOne.gameState.state.myHand?.length).toBe(5);
    expect(afterOne.gameState.state.handCounts[p2.participantId]).toBe(5);
    expect(afterOne.gameState.state.handCounts[host.participantId]).toBe(6);
    expect(afterOne.gameState.state.submittedNonJudgeIds).toContain(p2.participantId);
    expect(afterOne.gameState.state.seatOrder).toEqual([
      host.participantId,
      p2.participantId,
      p3.participantId
    ]);

    const p3View = setup.service.getState(host.sessionId, p3.participantId);
    if (p3View.gameState?.type !== "applesToApples" || p3View.gameState.state.status !== "collecting") {
      throw new Error("expected collecting for p3");
    }
    await setup.service.applesToApplesSubmitCard(host.sessionId, p3.participantId, p3View.gameState.state.myHand![0]!.id);

    const judgeView = setup.service.getState(host.sessionId, host.participantId);
    const guestView = setup.service.getState(host.sessionId, p2.participantId);
    if (judgeView.gameState?.type !== "applesToApples" || judgeView.gameState.state.status !== "judging") {
      throw new Error("expected judging");
    }
    if (guestView.gameState?.type !== "applesToApples" || guestView.gameState.state.status !== "judging") {
      throw new Error("expected guest judging");
    }
    expect(judgeView.gameState.state.setAsideEntryIds).toEqual([]);
    expect(guestView.gameState.state.myHand?.length).toBe(5);
    expect(judgeView.gameState.state.myHand).toBeNull();

    const [first, second] = judgeView.gameState.state.anonymousOptions;
    if (!first || !second) {
      throw new Error("expected two options");
    }

    await expect(
      setup.service.applesToApplesSetAside(host.sessionId, p2.participantId, first.entryId)
    ).rejects.toThrow("Only the judge can set a card aside.");

    await setup.service.applesToApplesSetAside(host.sessionId, host.participantId, first.entryId);
    const asideForGuest = setup.service.getState(host.sessionId, p3.participantId);
    const asideForJudge = setup.service.getState(host.sessionId, host.participantId);
    if (asideForGuest.gameState?.type !== "applesToApples" || asideForGuest.gameState.state.status !== "judging") {
      throw new Error("expected guest still judging");
    }
    if (asideForJudge.gameState?.type !== "applesToApples" || asideForJudge.gameState.state.status !== "judging") {
      throw new Error("expected judge still judging");
    }
    expect(asideForGuest.gameState.state.setAsideEntryIds).toEqual([first.entryId]);
    expect(asideForJudge.gameState.state.setAsideEntryIds).toEqual([first.entryId]);

    await expect(
      setup.service.applesToApplesJudgePick(host.sessionId, host.participantId, first.entryId)
    ).rejects.toThrow("That card has been set aside.");
    await expect(
      setup.service.applesToApplesSetAside(host.sessionId, host.participantId, second.entryId)
    ).rejects.toThrow("Leave at least one card in the center.");
    await expect(
      setup.service.applesToApplesRestore(host.sessionId, p2.participantId, first.entryId)
    ).rejects.toThrow("Only the judge can return a card to the center.");

    await setup.service.applesToApplesRestore(host.sessionId, host.participantId, first.entryId);
    const restored = setup.service.getState(host.sessionId, p3.participantId);
    if (restored.gameState?.type !== "applesToApples" || restored.gameState.state.status !== "judging") {
      throw new Error("expected restored judging");
    }
    expect(restored.gameState.state.setAsideEntryIds).toEqual([]);

    await setup.service.applesToApplesSetAside(host.sessionId, host.participantId, first.entryId);
    const before = new Map(setup.service.getState(host.sessionId).participants.map((p) => [p.id, p.score]));
    await setup.service.applesToApplesJudgePick(host.sessionId, host.participantId, second.entryId);
    const after = setup.service.getState(host.sessionId);
    if (after.gameState?.type !== "applesToApples" || after.gameState.state.status !== "roundResult") {
      throw new Error("expected roundResult");
    }
    const winnerId = after.gameState.state.winnerParticipantId;
    expect(after.participants.find((p) => p.id === winnerId)?.score).toBe((before.get(winnerId) ?? 0) + 1);
    expect(after.gameState.state.seatOrder).toEqual([
      host.participantId,
      p2.participantId,
      p3.participantId
    ]);
  });

  it("Apples to Apples: standard mode refills hands to six after a round", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    const p3 = await setup.service.joinSession(host.joinCode, "Three");
    await setup.service.startGame(host.sessionId, "applesToApples", { applesToApplesMode: "standard" });
    const p2View = setup.service.getState(host.sessionId, p2.participantId);
    if (p2View.gameState?.type !== "applesToApples" || p2View.gameState.state.status !== "collecting") {
      throw new Error("expected collecting");
    }
    const hand2 = p2View.gameState.state.myHand;
    expect(hand2?.length).toBe(6);
    const p3View = setup.service.getState(host.sessionId, p3.participantId);
    if (p3View.gameState?.type !== "applesToApples" || p3View.gameState.state.status !== "collecting") {
      throw new Error("expected apples collecting for p3");
    }
    const stP3 = p3View.gameState.state;
    const card2 = hand2![0]!.id;
    const card3 = stP3.myHand![0]!.id;
    await setup.service.applesToApplesSubmitCard(host.sessionId, p2.participantId, card2);
    await setup.service.applesToApplesSubmitCard(host.sessionId, p3.participantId, card3);
    const p2Judging = setup.service.getState(host.sessionId, p2.participantId);
    if (p2Judging.gameState?.type !== "applesToApples" || p2Judging.gameState.state.status !== "judging") {
      throw new Error("expected p2 judging view");
    }
    expect(p2Judging.gameState.state.anonymousOptions.length).toBeGreaterThanOrEqual(1);
    const judgeView = setup.service.getState(host.sessionId, host.participantId);
    if (judgeView.gameState?.type !== "applesToApples" || judgeView.gameState.state.status !== "judging") {
      throw new Error("expected judging");
    }
    const opts = judgeView.gameState.state.anonymousOptions;
    if (!opts[0]) {
      throw new Error("expected options");
    }
    await setup.service.applesToApplesJudgePick(host.sessionId, host.participantId, opts[0].entryId);
    const winnerId = setup.service.getState(host.sessionId, host.participantId);
    if (winnerId.gameState?.type !== "applesToApples" || winnerId.gameState.state.status !== "roundResult") {
      throw new Error("expected roundResult");
    }
    expect([p2.participantId, p3.participantId]).toContain(winnerId.gameState.state.winnerParticipantId);
    expect(winnerId.gameState.state.revealedSubmissions.length).toBe(2);
    await setup.service.applesToApplesBeginNextRound(host.sessionId, host.participantId);
    const p3Next = setup.service.getState(host.sessionId, p3.participantId);
    if (p3Next.gameState?.type !== "applesToApples" || p3Next.gameState.state.status !== "collecting") {
      throw new Error("expected next collecting");
    }
    const st3 = p3Next.gameState.state;
    expect(st3.myHand?.length).toBe(6);
  });

  it("Apples to Apples: finite mode ends after six rounds", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    const p3 = await setup.service.joinSession(host.joinCode, "Three");
    await setup.service.startGame(host.sessionId, "applesToApples", { applesToApplesMode: "finite" });
    for (let round = 1; round <= 6; round += 1) {
      const snap = setup.service.getState(host.sessionId, host.participantId);
      if (snap.gameState?.type !== "applesToApples") {
        throw new Error("expected apples");
      }
      const st = snap.gameState.state;
      if (st.status !== "collecting") {
        throw new Error(`round ${round}: expected collecting`);
      }
      const judgeId = st.judgeId;
      const submitters = [host.participantId, p2.participantId, p3.participantId].filter((id) => id !== judgeId);
      expect(submitters).toHaveLength(2);
      for (const pid of submitters) {
        const v = setup.service.getState(host.sessionId, pid);
        if (v.gameState?.type !== "applesToApples" || v.gameState.state.status !== "collecting") {
          throw new Error("submitters collecting");
        }
        const hand = v.gameState.state.myHand;
        if (!hand?.[0]) {
          throw new Error("need a card");
        }
        await setup.service.applesToApplesSubmitCard(host.sessionId, pid, hand[0].id);
      }
      const judgeSnap = setup.service.getState(host.sessionId, judgeId);
      if (judgeSnap.gameState?.type !== "applesToApples" || judgeSnap.gameState.state.status !== "judging") {
        throw new Error("expected judging");
      }
      const opts = judgeSnap.gameState.state.anonymousOptions;
      if (!opts[0]) {
        throw new Error("options");
      }
      await setup.service.applesToApplesJudgePick(host.sessionId, judgeId, opts[0].entryId);
      const rr = setup.service.getState(host.sessionId, host.participantId);
      if (rr.gameState?.type !== "applesToApples" || rr.gameState.state.status !== "roundResult") {
        throw new Error("roundResult");
      }
      const { canContinue } = rr.gameState.state;
      if (round < 6) {
        expect(canContinue).toBe(true);
        await setup.service.applesToApplesBeginNextRound(host.sessionId, host.participantId);
      } else {
        expect(canContinue).toBe(false);
        await setup.service.applesToApplesBeginNextRound(host.sessionId, host.participantId);
        const fin = setup.service.getState(host.sessionId, host.participantId);
        if (fin.gameState?.type !== "applesToApples" || fin.gameState.state.status !== "finished") {
          throw new Error("finished");
        }
      }
    }
  });

  it("Pictionary: rejects start with fewer than two players", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await expect(setup.service.startGame(host.sessionId, "pictionary")).rejects.toThrow(
      "Pictionary needs at least two active players."
    );
  });

  it("Pictionary: clamps round duration to configured min and max", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "pictionary", { pictionaryRoundDurationMs: 5_000 });
    let s = setup.service.getState(host.sessionId);
    if (s.gameState?.type !== "pictionary") {
      throw new Error("expected pictionary");
    }
    expect(s.gameState.state.roundDurationMs).toBe(30_000);
    await setup.service.startGame(host.sessionId, "pictionary", { pictionaryRoundDurationMs: 999_000 });
    s = setup.service.getState(host.sessionId);
    if (s.gameState?.type !== "pictionary") {
      throw new Error("expected pictionary");
    }
    expect(s.gameState.state.roundDurationMs).toBe(300_000);
  });

  it("Pictionary: only drawer sees prompt; HTTP snapshot hides prompt", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "pictionary", { pictionaryRoundDurationMs: 60_000 });
    await setup.service.pictionarySetTeams(host.sessionId, host.participantId, [host.participantId], [guest.participantId]);
    await setup.service.pictionaryBeginPlay(host.sessionId, host.participantId);
    const base = setup.service.getState(host.sessionId);
    if (base.gameState?.type !== "pictionary" || base.gameState.state.status !== "drawing") {
      throw new Error("expected drawing");
    }
    const drawerId = base.gameState.state.drawerId;
    const otherId = drawerId === host.participantId ? guest.participantId : host.participantId;
    const drawerState = setup.service.getState(host.sessionId, drawerId);
    const otherState = setup.service.getState(host.sessionId, otherId);
    if (drawerState.gameState?.type !== "pictionary" || drawerState.gameState.state.status !== "drawing") {
      throw new Error("expected drawing");
    }
    if (otherState.gameState?.type !== "pictionary" || otherState.gameState.state.status !== "drawing") {
      throw new Error("expected drawing");
    }
    expect(drawerState.gameState.state.myPrompt).toBeTruthy();
    expect(otherState.gameState.state.myPrompt).toBeNull();
    const httpSnap = setup.service.getState(host.sessionId);
    if (httpSnap.gameState?.type !== "pictionary" || httpSnap.gameState.state.status !== "drawing") {
      throw new Error("expected drawing");
    }
    expect(httpSnap.gameState.state.myPrompt).toBeNull();
  });

  it("Pictionary: team guessed gives +1 to every member of the drawing team", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    const carol = await setup.service.joinSession(host.joinCode, "Carol");
    await setup.service.startGame(host.sessionId, "pictionary", { pictionaryRoundDurationMs: 60_000 });
    await setup.service.pictionarySetTeams(host.sessionId, host.participantId, [host.participantId, carol.participantId], [
      guest.participantId
    ]);
    await setup.service.pictionaryBeginPlay(host.sessionId, host.participantId);
    const mid = setup.service.getState(host.sessionId);
    if (mid.gameState?.type !== "pictionary" || mid.gameState.state.status !== "drawing") {
      throw new Error("expected drawing");
    }
    const drawerId = mid.gameState.state.drawerId;
    const activeTeam = mid.gameState.state.activeTeam;
    const scoringTeamIds =
      activeTeam === "A" ? [...mid.gameState.state.teamAIds] : [...mid.gameState.state.teamBIds];
    const before = new Map(mid.participants.map((p) => [p.id, p.score]));
    await setup.service.pictionaryTeamGuessed(host.sessionId, drawerId);
    const fin = setup.service.getState(host.sessionId);
    if (fin.gameState?.type !== "pictionary" || fin.gameState.state.status !== "roundBreak") {
      throw new Error("expected roundBreak");
    }
    const after = new Map(fin.participants.map((p) => [p.id, p.score]));
    for (const id of scoringTeamIds) {
      expect(after.get(id)).toBe((before.get(id) ?? 0) + 1);
    }
    for (const p of fin.participants) {
      if (!scoringTeamIds.includes(p.id)) {
        expect(after.get(p.id)).toBe(before.get(p.id));
      }
    }
  });

  it("Pictionary: rejects appendStroke from non-drawer", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "pictionary", { pictionaryRoundDurationMs: 60_000 });
    await setup.service.pictionarySetTeams(host.sessionId, host.participantId, [host.participantId], [guest.participantId]);
    await setup.service.pictionaryBeginPlay(host.sessionId, host.participantId);
    const mid = setup.service.getState(host.sessionId);
    if (mid.gameState?.type !== "pictionary" || mid.gameState.state.status !== "drawing") {
      throw new Error("expected drawing");
    }
    const drawerId = mid.gameState.state.drawerId;
    const notDrawer = drawerId === host.participantId ? guest.participantId : host.participantId;
    await expect(
      setup.service.pictionaryAppendStroke(host.sessionId, notDrawer, {
        tool: "pen",
        width: 4,
        points: [
          { x: 0.1, y: 0.1 },
          { x: 0.2, y: 0.2 }
        ]
      })
    ).rejects.toThrow("Only the drawer");
  });

  it("Pictionary: host skip round ends draw like a timeout without points", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "pictionary", { pictionaryRoundDurationMs: 60_000 });
    await setup.service.pictionarySetTeams(host.sessionId, host.participantId, [host.participantId], [guest.participantId]);
    await setup.service.pictionaryBeginPlay(host.sessionId, host.participantId);
    await setup.service.pictionaryHostSkipRound(host.sessionId, host.participantId);
    const fin = setup.service.getState(host.sessionId);
    if (fin.gameState?.type !== "pictionary" || fin.gameState.state.status !== "roundBreak") {
      throw new Error("expected roundBreak");
    }
    expect(fin.gameState.state.lastResult).toBe("timeout");
    expect(fin.participants.every((p) => p.score === 0)).toBe(true);
  });

  it("Codenames: requires four active players to start", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest 1");
    await setup.service.joinSession(host.joinCode, "Guest 2");
    await expect(setup.service.startGame(host.sessionId, "codenames")).rejects.toThrow(
      "Codenames needs at least four active players."
    );
  });

  it("Catch Phrase: requires four active players to start", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest 1");
    await setup.service.joinSession(host.joinCode, "Guest 2");
    await expect(setup.service.startGame(host.sessionId, "catchPhrase")).rejects.toThrow(
      "Catch Phrase needs at least four active players."
    );
  });

  it("Taboo: hides the card from guessers, lets only the buzzer buzz, and rotates on timeout", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    await setup.service.joinSession(host.joinCode, "Guest 2");
    await expect(setup.service.startGame(host.sessionId, "taboo")).rejects.toThrow(
      "Taboo needs at least four active players."
    );
    const g3 = await setup.service.joinSession(host.joinCode, "Guest 3");
    await setup.service.startGame(host.sessionId, "taboo", { tabooTargetScore: 10, tabooTurnDurationMs: 60_000 });
    await expect(
      setup.service.tabooSetTeams(host.sessionId, host.participantId, [host.participantId], [
        g1.participantId,
        g3.participantId
      ])
    ).rejects.toThrow("Taboo needs at least two players on each team.");

    const ids = setup.service.getState(host.sessionId).participants.map((p) => p.id);
    const teamA = [ids[0]!, ids[2]!];
    const teamB = [ids[1]!, ids[3]!];
    await setup.service.tabooSetTeams(host.sessionId, host.participantId, teamA, teamB);
    await setup.service.tabooBeginPlay(host.sessionId, host.participantId);

    const waiting = setup.service.getState(host.sessionId, teamA[0]);
    if (waiting.gameState?.type !== "taboo" || waiting.gameState.state.status !== "playing") {
      throw new Error("expected taboo playing");
    }
    if (waiting.gameState.state.roundPhase !== "awaitingTurnStart") {
      throw new Error("expected awaiting turn");
    }
    const giverId = waiting.gameState.state.clueGiverId;
    const buzzerId = waiting.gameState.state.buzzerId;
    const guesserId = teamA.find((id) => id !== giverId);
    const sidelineId = teamB.find((id) => id !== buzzerId);
    if (!guesserId || !sidelineId) {
      throw new Error("expected guesser and sideline");
    }
    expect(giverId).toBe(teamA[0]);
    expect(buzzerId).toBe(teamB[0]);
    await expect(setup.service.tabooStartTurn(host.sessionId, guesserId)).rejects.toThrow(
      "Only the clue giver can start this turn."
    );
    await setup.service.tabooStartTurn(host.sessionId, giverId);

    const giverView = setup.service.getState(host.sessionId, giverId);
    const guesserView = setup.service.getState(host.sessionId, guesserId);
    const buzzerView = setup.service.getState(host.sessionId, buzzerId);
    const sidelineView = setup.service.getState(host.sessionId, sidelineId);
    const hiddenView = setup.service.getState(host.sessionId);
    for (const view of [giverView, guesserView, buzzerView, sidelineView, hiddenView]) {
      if (view.gameState?.type !== "taboo" || view.gameState.state.status !== "playing") {
        throw new Error("expected live taboo");
      }
      if (view.gameState.state.roundPhase !== "live") {
        throw new Error("expected live phase");
      }
    }
    if (giverView.gameState?.type !== "taboo" || giverView.gameState.state.status !== "playing" || giverView.gameState.state.roundPhase !== "live") {
      throw new Error("giver");
    }
    if (guesserView.gameState?.type !== "taboo" || guesserView.gameState.state.status !== "playing" || guesserView.gameState.state.roundPhase !== "live") {
      throw new Error("guesser");
    }
    if (buzzerView.gameState?.type !== "taboo" || buzzerView.gameState.state.status !== "playing" || buzzerView.gameState.state.roundPhase !== "live") {
      throw new Error("buzzer");
    }
    if (sidelineView.gameState?.type !== "taboo" || sidelineView.gameState.state.status !== "playing" || sidelineView.gameState.state.roundPhase !== "live") {
      throw new Error("sideline");
    }
    if (hiddenView.gameState?.type !== "taboo" || hiddenView.gameState.state.status !== "playing" || hiddenView.gameState.state.roundPhase !== "live") {
      throw new Error("hidden");
    }
    expect(giverView.gameState.state.myRole).toBe("clueGiver");
    expect(giverView.gameState.state.myCard?.target).toBeTruthy();
    expect(giverView.gameState.state.myCard?.forbidden).toHaveLength(5);
    expect(guesserView.gameState.state.myRole).toBe("guesser");
    expect(guesserView.gameState.state.myCard).toBeNull();
    expect(buzzerView.gameState.state.myRole).toBe("buzzer");
    expect(buzzerView.gameState.state.myCard?.target).toBe(giverView.gameState.state.myCard?.target);
    expect(sidelineView.gameState.state.myRole).toBe("sideline");
    expect(sidelineView.gameState.state.myCard).toBeNull();
    expect(hiddenView.gameState.state.myCard).toBeNull();

    const firstTarget = giverView.gameState.state.myCard?.target;
    await expect(setup.service.tabooGuessed(host.sessionId, guesserId)).rejects.toThrow(
      "Only the clue giver can do that."
    );
    await expect(setup.service.tabooBuzz(host.sessionId, sidelineId)).rejects.toThrow("Only the buzzer can buzz.");
    await setup.service.tabooBuzz(host.sessionId, buzzerId);
    const afterBuzz = setup.service.getState(host.sessionId, giverId);
    if (afterBuzz.gameState?.type !== "taboo" || afterBuzz.gameState.state.status !== "playing" || afterBuzz.gameState.state.roundPhase !== "live") {
      throw new Error("expected still live after buzz");
    }
    expect(afterBuzz.gameState.state.teamScores.B).toBe(1);
    expect(afterBuzz.gameState.state.teamScores.A).toBe(0);
    expect(afterBuzz.gameState.state.lastResult).toEqual({
      target: firstTarget,
      reason: "buzz",
      scoringTeam: "B"
    });
    expect(afterBuzz.gameState.state.myCard?.target).not.toBe(firstTarget);
    const scores = setup.service.getState(host.sessionId).participants;
    expect(scores.find((p) => p.id === teamB[0])?.score).toBe(1);
    expect(scores.find((p) => p.id === teamB[1])?.score).toBe(1);
    expect(scores.find((p) => p.id === teamA[0])?.score).toBe(0);

    const skipped = afterBuzz.gameState.state.myCard?.target;
    await setup.service.tabooSkip(host.sessionId, giverId);
    const afterSkip = setup.service.getState(host.sessionId, giverId);
    if (afterSkip.gameState?.type !== "taboo" || afterSkip.gameState.state.status !== "playing" || afterSkip.gameState.state.roundPhase !== "live") {
      throw new Error("expected live after skip");
    }
    expect(afterSkip.gameState.state.teamScores).toEqual({ A: 0, B: 1 });
    expect(afterSkip.gameState.state.myCard?.target).not.toBe(skipped);

    await setup.service.tabooGuessed(host.sessionId, giverId);
    const afterGuess = setup.service.getState(host.sessionId, giverId);
    if (afterGuess.gameState?.type !== "taboo" || afterGuess.gameState.state.status !== "playing" || afterGuess.gameState.state.roundPhase !== "live") {
      throw new Error("expected live after guess");
    }
    expect(afterGuess.gameState.state.teamScores.A).toBe(1);

    const internal = (
      setup.service as unknown as {
        sessions: Map<string, { games: Array<{ type: string; turnEndsAt: number | null; teamScores: { A: number; B: number } }> }>;
        tabooTimedOut: (sessionId: string) => Promise<void>;
      }
    );
    const game = internal.sessions.get(host.sessionId)!.games[0]!;
    const scoresBeforeTimeout = { ...game.teamScores };
    game.turnEndsAt = Date.now() - 1;
    await internal.tabooTimedOut(host.sessionId);
    const afterTime = setup.service.getState(host.sessionId, teamB[0]);
    if (afterTime.gameState?.type !== "taboo" || afterTime.gameState.state.status !== "playing") {
      throw new Error("expected playing after timeout");
    }
    expect(afterTime.gameState.state.roundPhase).toBe("awaitingTurnStart");
    expect(afterTime.gameState.state.teamScores).toEqual(scoresBeforeTimeout);
    expect(afterTime.gameState.state.clueGiverId).toBe(teamB[0]);
    expect(afterTime.gameState.state.buzzerId).toBe(teamA[0]);
    expect(afterTime.gameState.state.myRole).toBe("clueGiver");
  });

  it("Taboo: reaching the target finishes the match", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    const g2 = await setup.service.joinSession(host.joinCode, "Guest 2");
    const g3 = await setup.service.joinSession(host.joinCode, "Guest 3");
    await setup.service.startGame(host.sessionId, "taboo", { tabooTargetScore: 1, tabooTurnDurationMs: 45_000 });
    const clamped = setup.service.getState(host.sessionId);
    if (clamped.gameState?.type !== "taboo" || clamped.gameState.state.status !== "teamSetup") {
      throw new Error("expected taboo setup");
    }
    expect(clamped.gameState.state.targetScore).toBe(5);
    await setup.service.tabooSetTeams(
      host.sessionId,
      host.participantId,
      [host.participantId, g2.participantId],
      [g1.participantId, g3.participantId]
    );
    await setup.service.tabooBeginPlay(host.sessionId, host.participantId);
    const internal = (
      setup.service as unknown as {
        sessions: Map<string, { games: Array<{ targetScore: number }> }>;
      }
    ).sessions.get(host.sessionId)!.games[0]!;
    internal.targetScore = 1;
    const waiting = setup.service.getState(host.sessionId);
    if (waiting.gameState?.type !== "taboo" || waiting.gameState.state.status !== "playing") {
      throw new Error("expected taboo");
    }
    await setup.service.tabooStartTurn(host.sessionId, waiting.gameState.state.clueGiverId);
    await setup.service.tabooGuessed(host.sessionId, waiting.gameState.state.clueGiverId);
    const done = setup.service.getState(host.sessionId);
    if (done.gameState?.type !== "taboo" || done.gameState.state.status !== "finished") {
      throw new Error("expected finished");
    }
    expect(done.gameState.state.winnerTeam).toBe("A");
    expect(done.gameState.state.teamScores.A).toBe(1);
  });

  it("Friendly Feud: requires six players and hides unrevealed answers", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "G1");
    await setup.service.joinSession(host.joinCode, "G2");
    await expect(setup.service.startGame(host.sessionId, "friendlyFeud")).rejects.toThrow(
      "Friendly Feud needs at least six active players."
    );

    await setup.service.joinSession(host.joinCode, "G3");
    await setup.service.joinSession(host.joinCode, "G4");
    await setup.service.joinSession(host.joinCode, "G5");
    const stateBefore = setup.service.getState(host.sessionId);
    expect(stateBefore.participants).toHaveLength(6);

    await setup.service.startGame(host.sessionId, "friendlyFeud");
    const ids = stateBefore.participants.map((p) => p.id);
    await setup.service.friendlyFeudSetTeams(
      host.sessionId,
      host.participantId,
      ids.slice(0, 3),
      ids.slice(3, 6)
    );
    await setup.service.friendlyFeudBeginPlay(host.sessionId, host.participantId);

    const publicState = setup.service.getState(host.sessionId, host.participantId);
    if (publicState.gameState?.type !== "friendlyFeud" || publicState.gameState.state.status !== "faceOff") {
      throw new Error("expected faceOff");
    }
    expect(publicState.gameState.state.board.every((slot) => slot.revealed === false)).toBe(true);
    expect(publicState.gameState.state.board.some((slot) => "ans" in slot)).toBe(false);
    expect(publicState.gameState.state.buzzOpensAt).toBeGreaterThan(Date.now() - 50);

    const faceA = publicState.gameState.state.faceOffPlayerAId;
    const internal = (
      setup.service as unknown as {
        sessions: Map<string, { games: Array<{ type: string; buzzOpensAt: number | null }> }>;
      }
    ).sessions.get(host.sessionId)!.games[0]!;
    internal.buzzOpensAt = Date.now() - 1;
    await setup.service.friendlyFeudBuzz(host.sessionId, faceA);
    await setup.service.friendlyFeudSubmitGuess(host.sessionId, faceA, "zzzz-not-an-answer");
    const afterMiss = setup.service.getState(host.sessionId);
    if (afterMiss.gameState?.type !== "friendlyFeud" || afterMiss.gameState.state.status !== "faceOff") {
      throw new Error("expected still faceOff after miss");
    }
    expect(afterMiss.gameState.state.awaitingSecondAnswer).toBe(true);
    expect(afterMiss.gameState.state.answerEndsAt).toBeTypeOf("number");
  });

  it("Friendly Feud: awards FF points separately and advances only on host continue", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guests = [];
    for (let i = 1; i <= 5; i++) {
      guests.push(await setup.service.joinSession(host.joinCode, `G${i}`));
    }
    await setup.service.startGame(host.sessionId, "friendlyFeud");
    const ids = [host.participantId, ...guests.map((g) => g.participantId)];
    await setup.service.friendlyFeudSetTeams(
      host.sessionId,
      host.participantId,
      ids.slice(0, 3),
      ids.slice(3, 6)
    );
    await setup.service.friendlyFeudBeginPlay(host.sessionId, host.participantId);

    type FeudInternal = {
      type: "friendlyFeud";
      status: string;
      currentGuesserId: string | null;
      faceOffPlayerAId: string | null;
      revealed: boolean[];
      rounds: Array<{ answers: Array<{ ans: string }> }>;
      roundIndex: number;
      buzzOpensAt: number | null;
    };
    const getGame = (): FeudInternal => {
      const session = (
        setup.service as unknown as {
          sessions: Map<string, { games: FeudInternal[] }>;
        }
      ).sessions.get(host.sessionId);
      const game = session?.games[0];
      if (!game || game.type !== "friendlyFeud") {
        throw new Error("missing friendlyFeud game");
      }
      return game;
    };

    const game = getGame();
    const faceA = game.faceOffPlayerAId!;
    const answers = game.rounds[0]!.answers.map((a) => a.ans);
    game.buzzOpensAt = Date.now() - 1;

    await setup.service.friendlyFeudBuzz(host.sessionId, faceA);
    await setup.service.friendlyFeudSubmitGuess(host.sessionId, faceA, answers[0]!);

    while (getGame().status === "playBoard") {
      const live = getGame();
      const guesser = live.currentGuesserId!;
      const nextIdx = live.revealed.findIndex((v) => !v);
      await setup.service.friendlyFeudSubmitGuess(host.sessionId, guesser, answers[nextIdx]!);
    }

    const afterRound = setup.service.getState(host.sessionId);
    if (afterRound.gameState?.type !== "friendlyFeud" || afterRound.gameState.state.status !== "roundReveal") {
      throw new Error("expected roundReveal");
    }
    expect(afterRound.gameState.state.status).toBe("roundReveal");

    const winningTeamIds =
      afterRound.gameState.state.awardedTeam === "A"
        ? afterRound.gameState.state.teamAIds
        : afterRound.gameState.state.teamBIds;
    for (const pid of winningTeamIds) {
      expect(afterRound.participants.find((x) => x.id === pid)?.score).toBe(1);
    }
    const losingTeamIds =
      afterRound.gameState.state.awardedTeam === "A"
        ? afterRound.gameState.state.teamBIds
        : afterRound.gameState.state.teamAIds;
    for (const pid of losingTeamIds) {
      expect(afterRound.participants.find((x) => x.id === pid)?.score).toBe(0);
    }
    expect(afterRound.gameState.state.teamScores.A + afterRound.gameState.state.teamScores.B).toBeGreaterThan(1);

    await expect(
      setup.service.friendlyFeudContinue(host.sessionId, guests[0]!.participantId)
    ).rejects.toThrow(/host/i);

    await setup.service.friendlyFeudContinue(host.sessionId, host.participantId);
    const afterContinue = setup.service.getState(host.sessionId);
    if (afterContinue.gameState?.type !== "friendlyFeud") {
      throw new Error("expected friendlyFeud");
    }
    expect(afterContinue.gameState.state.status).toBe("faceOff");
  });

  it("Catch Phrase: only holder can start/pass and only holder sees phrase", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    const g2 = await setup.service.joinSession(host.joinCode, "Guest 2");
    const g3 = await setup.service.joinSession(host.joinCode, "Guest 3");

    await setup.service.startGame(host.sessionId, "catchPhrase");
    await expect(
      setup.service.catchPhraseSetTeams(host.sessionId, host.participantId, [host.participantId], [
        g1.participantId,
        g2.participantId,
        g3.participantId
      ])
    ).rejects.toThrow("Catch Phrase needs at least two players on each team.");

    await setup.service.catchPhraseSetTeams(
      host.sessionId,
      host.participantId,
      [host.participantId, g2.participantId],
      [g1.participantId, g3.participantId]
    );
    await setup.service.catchPhraseBeginPlay(host.sessionId, host.participantId);
    const waiting = setup.service.getState(host.sessionId);
    if (waiting.gameState?.type !== "catchPhrase" || waiting.gameState.state.status !== "playing") {
      throw new Error("expected catchPhrase playing");
    }
    if (waiting.gameState.state.roundPhase !== "awaitingRoundStart") {
      throw new Error("expected awaiting round start");
    }
    const holderId = waiting.gameState.state.holderId;
    const nonHolderId = [host.participantId, g1.participantId, g2.participantId, g3.participantId].find(
      (id) => id !== holderId
    );
    if (!nonHolderId) {
      throw new Error("expected non-holder id");
    }
    await expect(setup.service.catchPhraseStartRound(host.sessionId, nonHolderId)).rejects.toThrow(
      "Only the current holder can start this round."
    );
    await setup.service.catchPhraseStartRound(host.sessionId, holderId);

    const holderView = setup.service.getState(host.sessionId, holderId);
    const otherView = setup.service.getState(host.sessionId, nonHolderId);
    if (holderView.gameState?.type !== "catchPhrase" || holderView.gameState.state.status !== "playing") {
      throw new Error("expected catchPhrase holder view");
    }
    if (otherView.gameState?.type !== "catchPhrase" || otherView.gameState.state.status !== "playing") {
      throw new Error("expected catchPhrase other view");
    }
    if (holderView.gameState.state.roundPhase !== "live" || otherView.gameState.state.roundPhase !== "live") {
      throw new Error("expected live round");
    }
    expect(holderView.gameState.state.myPhrase).toBeTruthy();
    expect(otherView.gameState.state.myPhrase).toBeNull();

    const liveHolder = holderView.gameState.state;
    if (liveHolder.roundPhase !== "live") {
      throw new Error("expected live for phase check");
    }
    const phase1Ms = liveHolder.slowPhaseEndsAt - liveHolder.roundStartedAt;
    const phase2Ms = liveHolder.mediumPhaseEndsAt - liveHolder.slowPhaseEndsAt;
    const phase3Ms = liveHolder.roundEndsAt - liveHolder.mediumPhaseEndsAt;
    expect(phase1Ms).toBeGreaterThanOrEqual(20_000);
    expect(phase1Ms).toBeLessThanOrEqual(45_000);
    expect(phase2Ms).toBeGreaterThanOrEqual(20_000);
    expect(phase2Ms).toBeLessThanOrEqual(45_000);
    expect(phase3Ms).toBeGreaterThanOrEqual(8_000);
    expect(phase3Ms).toBeLessThanOrEqual(20_000);

    await expect(setup.service.catchPhraseGuessed(host.sessionId, nonHolderId)).rejects.toThrow(
      "Only the current holder can pass."
    );
    const firstRoundEndsAt = holderView.gameState.state.roundEndsAt;
    const firstRoundStartedAt = holderView.gameState.state.roundStartedAt;
    const firstSlowEndsAt = holderView.gameState.state.slowPhaseEndsAt;
    const firstMediumEndsAt = holderView.gameState.state.mediumPhaseEndsAt;
    await setup.service.catchPhraseGuessed(host.sessionId, holderId);
    const afterPass = setup.service.getState(host.sessionId);
    if (afterPass.gameState?.type !== "catchPhrase" || afterPass.gameState.state.status !== "playing") {
      throw new Error("expected catchPhrase after pass");
    }
    if (afterPass.gameState.state.roundPhase !== "live") {
      throw new Error("expected live after pass");
    }
    expect(afterPass.gameState.state.holderId).not.toBe(holderId);
    expect(afterPass.gameState.state.roundEndsAt).toBe(firstRoundEndsAt);
    expect(afterPass.gameState.state.roundStartedAt).toBe(firstRoundStartedAt);
    expect(afterPass.gameState.state.slowPhaseEndsAt).toBe(firstSlowEndsAt);
    expect(afterPass.gameState.state.mediumPhaseEndsAt).toBe(firstMediumEndsAt);
  });

  it("Catch Phrase: holder can skip one clue per hold without passing", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    const g2 = await setup.service.joinSession(host.joinCode, "Guest 2");
    const g3 = await setup.service.joinSession(host.joinCode, "Guest 3");

    await setup.service.startGame(host.sessionId, "catchPhrase");
    await setup.service.catchPhraseSetTeams(
      host.sessionId,
      host.participantId,
      [host.participantId, g2.participantId],
      [g1.participantId, g3.participantId]
    );
    await setup.service.catchPhraseBeginPlay(host.sessionId, host.participantId);
    const waiting = setup.service.getState(host.sessionId);
    if (waiting.gameState?.type !== "catchPhrase" || waiting.gameState.state.status !== "playing") {
      throw new Error("expected catchPhrase playing");
    }
    if (waiting.gameState.state.roundPhase !== "awaitingRoundStart") {
      throw new Error("expected awaiting round start");
    }
    const holderId = waiting.gameState.state.holderId;
    const nonHolderId = [host.participantId, g1.participantId, g2.participantId, g3.participantId].find(
      (id) => id !== holderId
    );
    if (!nonHolderId) {
      throw new Error("expected non-holder");
    }

    await setup.service.catchPhraseStartRound(host.sessionId, holderId);
    const live = setup.service.getState(host.sessionId, holderId);
    if (live.gameState?.type !== "catchPhrase" || live.gameState.state.status !== "playing") {
      throw new Error("expected live catchPhrase");
    }
    if (live.gameState.state.roundPhase !== "live") {
      throw new Error("expected live round");
    }
    expect(live.gameState.state.clueSkipsRemaining).toBe(1);
    const firstPhrase = live.gameState.state.myPhrase;
    expect(firstPhrase).toBeTruthy();
    const endsAt = live.gameState.state.roundEndsAt;
    const holderBefore = live.gameState.state.holderId;

    await expect(setup.service.catchPhraseSkipClue(host.sessionId, nonHolderId)).rejects.toThrow(
      "Only the current holder can skip a clue."
    );

    await setup.service.catchPhraseSkipClue(host.sessionId, holderId);
    const afterSkip = setup.service.getState(host.sessionId, holderId);
    if (afterSkip.gameState?.type !== "catchPhrase" || afterSkip.gameState.state.status !== "playing") {
      throw new Error("expected catchPhrase after skip");
    }
    if (afterSkip.gameState.state.roundPhase !== "live") {
      throw new Error("expected still live after skip");
    }
    expect(afterSkip.gameState.state.holderId).toBe(holderBefore);
    expect(afterSkip.gameState.state.roundEndsAt).toBe(endsAt);
    expect(afterSkip.gameState.state.clueSkipsRemaining).toBe(0);
    expect(afterSkip.gameState.state.myPhrase).toBeTruthy();
    expect(afterSkip.gameState.state.myPhrase).not.toBe(firstPhrase);

    await expect(setup.service.catchPhraseSkipClue(host.sessionId, holderId)).rejects.toThrow(
      "You already used your clue skip this turn."
    );

    await setup.service.catchPhraseGuessed(host.sessionId, holderId);
    const afterPass = setup.service.getState(host.sessionId);
    if (afterPass.gameState?.type !== "catchPhrase" || afterPass.gameState.state.status !== "playing") {
      throw new Error("expected catchPhrase after pass");
    }
    if (afterPass.gameState.state.roundPhase !== "live") {
      throw new Error("expected live after pass");
    }
    expect(afterPass.gameState.state.holderId).not.toBe(holderId);
    expect(afterPass.gameState.state.clueSkipsRemaining).toBe(1);
  });

  it("Catch Phrase: buzzer scores non-holding team and waits for next holder tap", async () => {
    vi.useFakeTimers();
    try {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
      const g2 = await setup.service.joinSession(host.joinCode, "Guest 2");
      const g3 = await setup.service.joinSession(host.joinCode, "Guest 3");

      await setup.service.startGame(host.sessionId, "catchPhrase");
      await setup.service.catchPhraseSetTeams(
        host.sessionId,
        host.participantId,
        [host.participantId, g2.participantId],
        [g1.participantId, g3.participantId]
      );
      await setup.service.catchPhraseBeginPlay(host.sessionId, host.participantId);
      const beforeStart = setup.service.getState(host.sessionId);
      if (beforeStart.gameState?.type !== "catchPhrase" || beforeStart.gameState.state.status !== "playing") {
        throw new Error("expected catchPhrase before start");
      }
      const initialHolderId = beforeStart.gameState.state.holderId;
      await setup.service.catchPhraseStartRound(host.sessionId, initialHolderId);
      const liveState = setup.service.getState(host.sessionId);
      if (liveState.gameState?.type !== "catchPhrase" || liveState.gameState.state.status !== "playing") {
        throw new Error("expected catchPhrase live");
      }
      if (liveState.gameState.state.roundPhase !== "live") {
        throw new Error("expected live phase");
      }
      const scoringTeamIds =
        liveState.gameState.state.teamAIds.includes(initialHolderId)
          ? liveState.gameState.state.teamBIds
          : liveState.gameState.state.teamAIds;
      const holderTeamIds = liveState.gameState.state.teamAIds.includes(initialHolderId)
        ? liveState.gameState.state.teamAIds
        : liveState.gameState.state.teamBIds;
      const scoringTeam: "A" | "B" = liveState.gameState.state.teamAIds.includes(initialHolderId) ? "B" : "A";
      const holderTeam: "A" | "B" = liveState.gameState.state.teamAIds.includes(initialHolderId) ? "A" : "B";
      const beforeScores = new Map(liveState.participants.map((p) => [p.id, p.score]));
      const delay = Math.max(0, liveState.gameState.state.roundEndsAt - Date.now()) + 10;
      await vi.advanceTimersByTimeAsync(delay);
      await vi.runOnlyPendingTimersAsync();

      const timedOut = setup.service.getState(host.sessionId);
      if (timedOut.gameState?.type !== "catchPhrase" || timedOut.gameState.state.status !== "playing") {
        throw new Error("expected catchPhrase after timeout");
      }
      if (timedOut.gameState.state.roundPhase !== "awaitingRoundStart") {
        throw new Error("expected awaiting phase after timeout");
      }
      for (const id of scoringTeamIds) {
        const after = timedOut.participants.find((p) => p.id === id)?.score ?? 0;
        expect(after).toBe((beforeScores.get(id) ?? 0) + 1);
      }
      for (const id of holderTeamIds) {
        const after = timedOut.participants.find((p) => p.id === id)?.score ?? 0;
        expect(after).toBe(beforeScores.get(id) ?? 0);
      }
      expect(timedOut.gameState.state.teamScores[scoringTeam]).toBe(1);
      expect(timedOut.gameState.state.teamScores[holderTeam]).toBe(0);

      const nextHolder = timedOut.gameState.state.holderId;
      const someoneElse = [host.participantId, g1.participantId, g2.participantId, g3.participantId].find(
        (id) => id !== nextHolder
      );
      if (!someoneElse) {
        throw new Error("expected someoneElse");
      }
      await expect(setup.service.catchPhraseStartRound(host.sessionId, someoneElse)).rejects.toThrow(
        "Only the current holder can start this round."
      );
      await setup.service.catchPhraseStartRound(host.sessionId, nextHolder);
      const restarted = setup.service.getState(host.sessionId);
      if (restarted.gameState?.type !== "catchPhrase" || restarted.gameState.state.status !== "playing") {
        throw new Error("expected restarted catchPhrase");
      }
      expect(restarted.gameState.state.roundPhase).toBe("live");
    } finally {
      vi.useRealTimers();
    }
  });

  it("host can bench a guest and inactive guests cannot submit trivia answers", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setParticipantActive(host.sessionId, host.participantId, guest.participantId, false);
    const s = setup.service.getState(host.sessionId);
    expect(s.participants.find((p) => p.id === guest.participantId)?.isActive).toBe(false);
    await setup.service.startGame(host.sessionId, "trivia");
    await setup.service.startTrivia(host.sessionId, host.participantId, 1);
    const st = setup.service.getState(host.sessionId);
    if (!st.gameState || st.gameState.type !== "trivia" || !st.gameState.state.activeQuestion) {
      throw new Error("expected trivia question");
    }
    await expect(
      setup.service.submitTriviaAnswer(
        host.sessionId,
        guest.participantId,
        st.gameState.state.activeQuestion.options[0]!
      )
    ).rejects.toThrow("Inactive players cannot take this action.");
  });

  it("rejects activating a player while a game is in progress", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setParticipantActive(host.sessionId, host.participantId, guest.participantId, false);
    await setup.service.startGame(host.sessionId, "hangman");
    await expect(
      setup.service.setParticipantActive(host.sessionId, host.participantId, guest.participantId, true)
    ).rejects.toThrow("Cannot activate a player while a game is in progress.");
  });

  it("rejects benching a player while a game is in progress", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.startGame(host.sessionId, "hangman");
    await expect(
      setup.service.setParticipantActive(host.sessionId, host.participantId, guest.participantId, false)
    ).rejects.toThrow("Cannot bench a player while a game is in progress.");
  });

  it("rejects deactivating the host", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await expect(
      setup.service.setParticipantActive(host.sessionId, host.participantId, host.participantId, false)
    ).rejects.toThrow("Cannot deactivate the host.");
  });

  it("rejects lobby game preference for inactive players", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    await setup.service.setParticipantActive(host.sessionId, host.participantId, guest.participantId, false);
    await expect(
      setup.service.setLobbyGamePreference(host.sessionId, guest.participantId, "trivia")
    ).rejects.toThrow("Inactive players cannot set a game preference.");
  });

  it("host can manually set a participant score and broadcasts editing state", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");

    await setup.service.beginScoreEdit(host.sessionId, host.participantId, guest.participantId);
    expect(setup.service.getState(host.sessionId).scoreEditingParticipantId).toBe(guest.participantId);

    await setup.service.setParticipantScore(host.sessionId, host.participantId, guest.participantId, 42);
    const state = setup.service.getState(host.sessionId);
    expect(state.participants.find((p) => p.id === guest.participantId)?.score).toBe(42);
    expect(state.scoreEditingParticipantId).toBeUndefined();
  });

  it("cancelScoreEdit clears the broadcast editing state", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");

    await setup.service.beginScoreEdit(host.sessionId, host.participantId, guest.participantId);
    await setup.service.cancelScoreEdit(host.sessionId, host.participantId);
    expect(setup.service.getState(host.sessionId).scoreEditingParticipantId).toBeUndefined();
  });

  it("rejects score edits from non-host participants", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");

    await expect(
      setup.service.beginScoreEdit(host.sessionId, guest.participantId, host.participantId)
    ).rejects.toThrow("Only the host can edit scores.");
    await expect(
      setup.service.setParticipantScore(host.sessionId, guest.participantId, host.participantId, 10)
    ).rejects.toThrow("Only the host can edit scores.");
  });

  it("clears score editing when the edited participant leaves", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");

    await setup.service.beginScoreEdit(host.sessionId, host.participantId, guest.participantId);
    await setup.service.removeParticipant(host.sessionId, guest.participantId);
    expect(setup.service.getState(host.sessionId).scoreEditingParticipantId).toBeUndefined();
  });

  it("UNO: requires two players to start", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await expect(setup.service.startGame(host.sessionId, "uno")).rejects.toThrow(
      "UNO needs at least two active players."
    );
  });

  it("UNO: deals seven cards and playing state", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    await setup.service.startGame(host.sessionId, "uno");
    const a = setup.service.getState(host.sessionId, host.participantId);
    const b = setup.service.getState(host.sessionId, p2.participantId);
    expect(a.gameState?.type).toBe("uno");
    expect(b.gameState?.type).toBe("uno");
    if (a.gameState?.type !== "uno" || a.gameState.state.status !== "playing") {
      throw new Error("expected uno playing for host view");
    }
    if (b.gameState?.type !== "uno" || b.gameState.state.status !== "playing") {
      throw new Error("expected uno playing for guest view");
    }
    expect(a.gameState.state.myHand.length).toBe(7);
    expect(b.gameState.state.myHand.length).toBe(7);
    expect(a.gameState.state.drawPileCount).toBe(108 - 7 * 2 - 1);
    expect(a.gameState.state.topDiscard.id).toBeTruthy();
    expect(a.gameState.state.playerOrder).toEqual([host.participantId, p2.participantId]);
  });

  it("UNO: rejects play out of turn", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    await setup.service.startGame(host.sessionId, "uno");
    const hostView = setup.service.getState(host.sessionId, host.participantId);
    if (hostView.gameState?.type !== "uno" || hostView.gameState.state.status !== "playing") {
      throw new Error("expected uno");
    }
    const { currentPlayerId } = hostView.gameState.state;
    const otherId = currentPlayerId === host.participantId ? p2.participantId : host.participantId;
    const otherView = setup.service.getState(host.sessionId, otherId);
    if (otherView.gameState?.type !== "uno" || otherView.gameState.state.status !== "playing") {
      throw new Error("expected uno other");
    }
    const card = otherView.gameState.state.myHand[0]!;
    await expect(setup.service.unoPlayCard(host.sessionId, otherId, card.id)).rejects.toThrow("Not your turn.");
  });

  it("UNO No Mercy: deals from the 168-card deck and exposes mode", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    await setup.service.startGame(host.sessionId, "uno", { unoMode: "noMercy" });
    const view = setup.service.getState(host.sessionId, host.participantId);
    if (view.gameState?.type !== "uno" || view.gameState.state.status !== "playing") {
      throw new Error("expected uno playing");
    }
    expect(view.gameState.state.mode).toBe("noMercy");
    expect(view.gameState.state.myHand.length).toBe(7);
    expect(view.gameState.state.drawPileCount).toBe(168 - 7 * 2 - 1);
    expect(view.gameState.state.pendingDrawAmount).toBe(0);
    expect(view.gameState.state.eliminatedParticipantIds).toEqual([]);
  });

  it("UNO No Mercy: draw two opens a stack the next player can accept", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    await setup.service.startGame(host.sessionId, "uno", { unoMode: "noMercy" });

    const game = (
      setup.service as unknown as { sessions: Map<string, { games: any[] }> }
    ).sessions.get(host.sessionId)!.games[0]!;
    expect(game.type).toBe("uno");
    const currentId = game.playerOrder[game.currentPlayerIndex] as string;
    const nextId = currentId === host.participantId ? p2.participantId : host.participantId;
    game.activeColor = "red";
    game.discardPile = [{ id: "top", color: "red", rank: 1 }];
    game.hands[currentId] = [
      { id: "plus2", color: "red", rank: "drawTwo" },
      { id: "keep", color: "green", rank: 9 }
    ];
    game.pendingDrawnCardId = null;
    game.pendingDrawAmount = 0;
    game.pendingDrawMinValue = 0;

    await setup.service.unoPlayCard(host.sessionId, currentId, "plus2");
    const after = setup.service.getState(host.sessionId, nextId);
    if (after.gameState?.type !== "uno" || after.gameState.state.status !== "playing") {
      throw new Error(
        `expected uno playing after +2, got ${after.gameState?.type} ${
          after.gameState && "status" in after.gameState.state ? after.gameState.state.status : "?"
        }`
      );
    }
    expect(after.gameState.state.currentPlayerId).toBe(nextId);
    expect(after.gameState.state.pendingDrawAmount).toBe(2);
    expect(after.gameState.state.pendingDrawMinValue).toBe(2);

    const beforeCount = after.gameState.state.myHand.length;
    await setup.service.unoAcceptDrawStack(host.sessionId, nextId);
    const accepted = setup.service.getState(host.sessionId, nextId);
    if (accepted.gameState?.type !== "uno" || accepted.gameState.state.status !== "playing") {
      throw new Error("expected uno playing after accept");
    }
    expect(accepted.gameState.state.pendingDrawAmount).toBe(0);
    expect(accepted.gameState.state.myHand.length).toBe(beforeCount + 2);
    expect(accepted.gameState.state.currentPlayerId).toBe(currentId);
  });

  it("UNO No Mercy: Mercy eliminates at 25 cards and awards the last player", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const p2 = await setup.service.joinSession(host.joinCode, "Two");
    await setup.service.startGame(host.sessionId, "uno", { unoMode: "noMercy" });

    const game = (
      setup.service as unknown as { sessions: Map<string, { games: any[] }> }
    ).sessions.get(host.sessionId)!.games[0]!;
    const victim = host.participantId;
    const survivor = p2.participantId;
    game.currentPlayerIndex = game.playerOrder.indexOf(victim);
    game.pendingDrawAmount = 25;
    game.pendingDrawMinValue = 2;
    game.hands[victim] = [];
    game.drawPile = Array.from({ length: 40 }, (_, i) => ({
      id: `pad-${i}`,
      color: "blue",
      rank: (i % 9) + 1
    }));

    await setup.service.unoAcceptDrawStack(host.sessionId, victim);
    const view = setup.service.getState(host.sessionId, survivor);
    expect(view.gameState?.type).toBe("uno");
    if (view.gameState?.type !== "uno") {
      throw new Error("expected uno");
    }
    expect(view.gameState.state.status).toBe("finished");
    if (view.gameState.state.status !== "finished") {
      throw new Error("expected finished");
    }
    expect(view.gameState.state.winnerParticipantId).toBe(survivor);
    expect(view.gameState.state.mode).toBe("noMercy");
  });

  it("BS: starts with dealt hands and advances when everyone believes", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const guest = await setup.service.joinSession(host.joinCode, "Guest");
    const guestTwo = await setup.service.joinSession(host.joinCode, "Guest 2");
    await setup.service.startGame(host.sessionId, "bs");

    const hostStart = setup.service.getState(host.sessionId, host.participantId);
    if (hostStart.gameState?.type !== "bs" || hostStart.gameState.state.status !== "playing") {
      throw new Error("expected bs playing");
    }
    expect(hostStart.gameState.state.currentRank).toBe("A");
    const totalCards = Object.values(hostStart.gameState.state.handCounts).reduce((sum, count) => sum + count, 0);
    expect(totalCards).toBe(52);
    const firstCardId = hostStart.gameState.state.myHand[0]!.id;

    await setup.service.bsPlayCards(host.sessionId, host.participantId, [firstCardId]);
    let mid = setup.service.getState(host.sessionId, guest.participantId);
    if (mid.gameState?.type !== "bs" || mid.gameState.state.status !== "challenging") {
      throw new Error("expected bs challenging");
    }
    expect(mid.gameState.state.playedCount).toBe(1);

    await setup.service.bsBelieve(host.sessionId, guest.participantId);
    await setup.service.bsBelieve(host.sessionId, guestTwo.participantId);
    mid = setup.service.getState(host.sessionId, host.participantId);
    if (mid.gameState?.type !== "bs" || mid.gameState.state.status !== "playing") {
      throw new Error("expected bs playing after belief");
    }
    expect(mid.gameState.state.currentRank).toBe("2");
    expect(mid.gameState.state.currentPlayerId).toBe(guest.participantId);
  });

  it("BS: requires at least three players to start", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await setup.service.joinSession(host.joinCode, "Guest");
    await expect(setup.service.startGame(host.sessionId, "bs")).rejects.toThrow(
      "BS needs at least three active players."
    );
  });

  it("BS: reveals challenged cards and host resolution assigns discard pile", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest1");
    await setup.service.joinSession(host.joinCode, "Guest2");
    await setup.service.startGame(host.sessionId, "bs");

    const before = setup.service.getState(host.sessionId, host.participantId);
    if (before.gameState?.type !== "bs" || before.gameState.state.status !== "playing") {
      throw new Error("expected bs playing");
    }
    const playIds = before.gameState.state.myHand.slice(0, 2).map((card) => card.id);
    const hostHandBefore = before.gameState.state.myHand.length;

    await setup.service.bsPlayCards(host.sessionId, host.participantId, playIds);
    await setup.service.bsCallBS(host.sessionId, g1.participantId);

    const challenged = setup.service.getState(host.sessionId, g1.participantId);
    if (challenged.gameState?.type !== "bs" || challenged.gameState.state.status !== "challenged") {
      throw new Error("expected challenged state");
    }
    expect(challenged.gameState.state.revealedCards).toHaveLength(2);
    expect(challenged.gameState.state.calledBsParticipantId).toBe(g1.participantId);

    await setup.service.bsResolveChallenge(host.sessionId, host.participantId, false);
    const after = setup.service.getState(host.sessionId, host.participantId);
    if (after.gameState?.type !== "bs" || after.gameState.state.status !== "playing") {
      throw new Error("expected playing state after resolve");
    }
    expect(after.gameState.state.myHand.length).toBe(hostHandBefore);
    expect(after.gameState.state.currentRank).toBe("2");
  });

  it("Madlibs: requires at least two players to start", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await expect(setup.service.startGame(host.sessionId, "madlibs")).rejects.toThrow(
      "Madlibs needs at least two active players."
    );
  });

  it("Madlibs: rotates fillers, reveals story, supports pass and next round", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    const g2 = await setup.service.joinSession(host.joinCode, "Guest 2");
    await setup.service.startGame(host.sessionId, "madlibs");

    let state = setup.service.getState(host.sessionId, host.participantId);
    if (state.gameState?.type !== "madlibs" || state.gameState.state.status !== "filling") {
      throw new Error("expected madlibs filling");
    }

    let submissionIndex = 0;
    while (state.gameState.state.status === "filling") {
      const currentFillerId = state.gameState.state.currentFillerId;
      await setup.service.madlibsSubmitWord(host.sessionId, currentFillerId, `word-${submissionIndex}`);
      submissionIndex += 1;
      state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "madlibs") {
        throw new Error("expected madlibs game state");
      }
    }

    if (state.gameState.state.status !== "reading") {
      throw new Error("expected madlibs reading");
    }

    const participants = new Set([host.participantId, g1.participantId, g2.participantId]);
    const initialReader = state.gameState.state.readerParticipantId;
    expect(participants.has(initialReader)).toBe(true);
    const readerView = setup.service.getState(host.sessionId, initialReader);
    if (readerView.gameState?.type !== "madlibs" || readerView.gameState.state.status !== "reading") {
      throw new Error("expected madlibs reading for initial reader");
    }
    expect(readerView.gameState.state.filledStory).toContain("word-0");
    expect(readerView.gameState.state.submissions.length).toBeGreaterThan(0);

    const nonReader = [host.participantId, g1.participantId, g2.participantId].find((id) => id !== initialReader)!;
    const hiddenView = setup.service.getState(host.sessionId, nonReader);
    if (hiddenView.gameState?.type !== "madlibs" || hiddenView.gameState.state.status !== "reading") {
      throw new Error("expected madlibs reading for non-reader");
    }
    expect(hiddenView.gameState.state.filledStory).toBeNull();
    expect(hiddenView.gameState.state.submissions).toEqual([]);

    await setup.service.madlibsPassRead(host.sessionId, initialReader);
    state = setup.service.getState(host.sessionId, host.participantId);
    if (state.gameState?.type !== "madlibs" || state.gameState.state.status !== "reading") {
      throw new Error("expected madlibs reading after pass");
    }
    expect(state.gameState.state.readerParticipantId).not.toBe(initialReader);

    const oldReaderView = setup.service.getState(host.sessionId, initialReader);
    if (oldReaderView.gameState?.type !== "madlibs" || oldReaderView.gameState.state.status !== "reading") {
      throw new Error("expected madlibs reading for old reader");
    }
    expect(oldReaderView.gameState.state.filledStory).toBeNull();

    const newReaderView = setup.service.getState(host.sessionId, state.gameState.state.readerParticipantId);
    if (newReaderView.gameState?.type !== "madlibs" || newReaderView.gameState.state.status !== "reading") {
      throw new Error("expected madlibs reading for new reader");
    }
    expect(newReaderView.gameState.state.filledStory).toContain("word-0");

    const beforeTemplateId = state.gameState.state.templateId;
    await setup.service.madlibsNextRound(host.sessionId, host.participantId);
    state = setup.service.getState(host.sessionId, host.participantId);
    if (state.gameState?.type !== "madlibs" || state.gameState.state.status !== "filling") {
      throw new Error("expected madlibs filling after next round");
    }
    expect(state.gameState.state.templateId).not.toBe(beforeTemplateId);
    expect(state.gameState.state.currentBlankIndex).toBe(0);
    expect(state.gameState.state.filledCount).toBe(0);
  });

  it("Madlibs: rejects submit/pass/next-round from wrong participant", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    const g2 = await setup.service.joinSession(host.joinCode, "Guest 2");
    await setup.service.startGame(host.sessionId, "madlibs");

    let state = setup.service.getState(host.sessionId, host.participantId);
    if (state.gameState?.type !== "madlibs" || state.gameState.state.status !== "filling") {
      throw new Error("expected madlibs filling");
    }
    const currentFillerId = state.gameState.state.currentFillerId;
    const wrongSubmitter = [host.participantId, g1.participantId, g2.participantId].find((id) => id !== currentFillerId)!;
    await expect(setup.service.madlibsSubmitWord(host.sessionId, wrongSubmitter, "bad")).rejects.toThrow(
      "It is not your turn to submit a word."
    );

    while (state.gameState.state.status === "filling") {
      await setup.service.madlibsSubmitWord(
        host.sessionId,
        state.gameState.state.currentFillerId,
        `ok-${state.gameState.state.currentBlankIndex}`
      );
      state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "madlibs") {
        throw new Error("expected madlibs");
      }
    }

    if (state.gameState.state.status !== "reading") {
      throw new Error("expected reading");
    }
    const readingState = state.gameState.state;
    const nonReader = [host.participantId, g1.participantId, g2.participantId].find(
      (id) => id !== readingState.readerParticipantId
    )!;
    await expect(setup.service.madlibsPassRead(host.sessionId, nonReader)).rejects.toThrow(
      "Only the current reader can pass."
    );
    await expect(setup.service.madlibsNextRound(host.sessionId, g1.participantId)).rejects.toThrow(
      "Only the host can start the next Madlibs round."
    );
  });

  it("Story Builder: requires at least two players to start", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    await expect(setup.service.startGame(host.sessionId, "storyBuilder")).rejects.toThrow(
      "Story Builder needs at least two active players."
    );
  });

  it("Story Builder: stock starter, first-turn option, masking, complete, and new story", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    await setup.service.joinSession(host.joinCode, "Guest 2");
    await setup.service.startGame(host.sessionId, "storyBuilder", {
      storyBuilderMode: "stock",
      storyBuilderFirstTurnParticipantId: g1.participantId
    });

    let hostView = setup.service.getState(host.sessionId, host.participantId);
    if (hostView.gameState?.type !== "storyBuilder" || hostView.gameState.state.status !== "building") {
      throw new Error("expected story builder building");
    }
    expect(hostView.gameState.state.sentenceCount).toBe(1);
    expect(hostView.gameState.state.currentTurnParticipantId).toBe(g1.participantId);
    expect(hostView.gameState.state.lastSentence).toBeNull();

    const g1View = setup.service.getState(host.sessionId, g1.participantId);
    if (g1View.gameState?.type !== "storyBuilder" || g1View.gameState.state.status !== "building") {
      throw new Error("expected story builder building");
    }
    expect(g1View.gameState.state.lastSentence).toBeTruthy();

    await expect(setup.service.storyBuilderSubmitSentence(host.sessionId, host.participantId, "Nope.")).rejects.toThrow(
      "It is not your turn to add a sentence."
    );

    await setup.service.storyBuilderSubmitSentence(host.sessionId, g1.participantId, "Guest one adds a twist.");
    const afterSubmit = setup.service.getState(host.sessionId, host.participantId);
    if (afterSubmit.gameState?.type !== "storyBuilder" || afterSubmit.gameState.state.status !== "building") {
      throw new Error("expected building after submit");
    }
    expect(afterSubmit.gameState.state.currentTurnParticipantId).not.toBe(g1.participantId);

    await setup.service.storyBuilderComplete(host.sessionId, host.participantId);
    const revealed = setup.service.getState(host.sessionId, g1.participantId);
    if (revealed.gameState?.type !== "storyBuilder" || revealed.gameState.state.status !== "complete") {
      throw new Error("expected complete");
    }
    expect(revealed.gameState.state.fullStory.length).toBeGreaterThan(10);
    expect(revealed.gameState.state.sentences.length).toBeGreaterThanOrEqual(2);

    await setup.service.storyBuilderNewStory(host.sessionId, host.participantId);
    const afterNew = setup.service.getState(host.sessionId, host.participantId);
    if (afterNew.gameState?.type !== "storyBuilder" || afterNew.gameState.state.status !== "building") {
      throw new Error("expected building after new story");
    }
    expect(afterNew.gameState.state.sentenceCount).toBe(1);
  });

  it("Story Builder: scratch opening and host-only complete or new story", async () => {
    const setup = await createService();
    tempDir = setup.tempDir;
    const host = await setup.service.createSession("Host");
    const g1 = await setup.service.joinSession(host.joinCode, "Guest 1");
    await setup.service.startGame(host.sessionId, "storyBuilder", {
      storyBuilderMode: "scratch",
      storyBuilderFirstTurnParticipantId: host.participantId
    });

    await expect(setup.service.storyBuilderComplete(host.sessionId, host.participantId)).rejects.toThrow(
      "Add at least one sentence before completing the story."
    );

    const opener = setup.service.getState(host.sessionId, host.participantId);
    if (opener.gameState?.type !== "storyBuilder" || opener.gameState.state.status !== "building") {
      throw new Error("expected building");
    }
    expect(opener.gameState.state.isFirstSentence).toBe(true);
    expect(opener.gameState.state.lastSentence).toBeNull();

    await setup.service.storyBuilderSubmitSentence(host.sessionId, host.participantId, "Once upon a reset.");
    const guestAfter = setup.service.getState(host.sessionId, g1.participantId);
    if (guestAfter.gameState?.type !== "storyBuilder" || guestAfter.gameState.state.status !== "building") {
      throw new Error("expected building");
    }
    expect(guestAfter.gameState.state.lastSentence).toBe("Once upon a reset.");

    await expect(setup.service.storyBuilderComplete(host.sessionId, g1.participantId)).rejects.toThrow(
      "Only the host can complete the story."
    );

    await setup.service.storyBuilderComplete(host.sessionId, host.participantId);
    await expect(setup.service.storyBuilderNewStory(host.sessionId, g1.participantId)).rejects.toThrow(
      "Only the host can start a new story."
    );
  });

  describe("yahtzee", () => {
    it("starts with first roll and rejects non-current roller", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const g1 = await setup.service.joinSession(host.joinCode, "A");
      await setup.service.joinSession(host.joinCode, "B");
      await setup.service.startGame(host.sessionId, "yahtzee");
      const s = setup.service.getState(host.sessionId, host.participantId);
      expect(s.gameState?.type).toBe("yahtzee");
      if (s.gameState?.type !== "yahtzee" || s.gameState.state.status !== "playing") {
        throw new Error("expected yahtzee playing");
      }
      expect(s.gameState.state.rollsUsed).toBe(1);
      if (s.gameState.state.mode === "turns") {
        expect(s.gameState.state.currentPlayerId).toBe(host.participantId);
      }
      await expect(setup.service.yahtzeeRoll(host.sessionId, g1.participantId)).rejects.toThrow("Not your turn.");
    });

    it("supports simultaneous mode with independent progression", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const g1 = await setup.service.joinSession(host.joinCode, "A");
      await setup.service.startGame(host.sessionId, "yahtzee", { yahtzeeMode: "simultaneous" });

      await expect(setup.service.yahtzeeToggleHold(host.sessionId, g1.participantId, 0)).resolves.toBeUndefined();
      await expect(setup.service.yahtzeeRoll(host.sessionId, g1.participantId)).resolves.toBeUndefined();
      await setup.service.yahtzeeSetPendingCategory(host.sessionId, host.participantId, "chance");
      await setup.service.yahtzeePassTurn(host.sessionId, host.participantId);
      await setup.service.yahtzeeSetPendingCategory(host.sessionId, g1.participantId, "ones");
      await setup.service.yahtzeePassTurn(host.sessionId, g1.participantId);

      const state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "yahtzee" || state.gameState.state.status !== "playing") {
        throw new Error("expected yahtzee playing");
      }
      expect(state.gameState.state.mode).toBe("simultaneous");
      expect(state.gameState.state.sheetsByParticipant[host.participantId]).toHaveLength(1);
      expect(state.gameState.state.sheetsByParticipant[g1.participantId]).toHaveLength(1);
    });

    it("finishes simultaneous mode after all players fill all rows", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const g1 = await setup.service.joinSession(host.joinCode, "A");
      await setup.service.startGame(host.sessionId, "yahtzee", { yahtzeeMode: "simultaneous" });
      const cats = [
        "ones",
        "twos",
        "threes",
        "fours",
        "fives",
        "sixes",
        "threeOfAKind",
        "fourOfAKind",
        "fullHouse",
        "smallStraight",
        "largeStraight",
        "yahtzee",
        "chance"
      ] as const;

      for (const pid of [host.participantId, g1.participantId]) {
        for (const cat of cats) {
          await setup.service.yahtzeeSetPendingCategory(host.sessionId, pid, cat);
          await setup.service.yahtzeePassTurn(host.sessionId, pid);
        }
      }

      const end = setup.service.getState(host.sessionId, host.participantId);
      expect(end.gameState?.type).toBe("yahtzee");
      if (end.gameState?.type !== "yahtzee" || end.gameState.state.status !== "finished") {
        throw new Error("expected finished yahtzee");
      }
      expect(end.gameState.state.mode).toBe("simultaneous");
      expect(end.gameState.state.playerOrder).toEqual([host.participantId, g1.participantId]);
    });

    it("allows pending category swap then commits on passTurn", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.startGame(host.sessionId, "yahtzee");
      await setup.service.yahtzeeSetPendingCategory(host.sessionId, host.participantId, "sixes");
      await setup.service.yahtzeeSetPendingCategory(host.sessionId, host.participantId, "chance");
      let s = setup.service.getState(host.sessionId, host.participantId);
      if (s.gameState?.type !== "yahtzee" || s.gameState.state.status !== "playing") {
        throw new Error("expected yahtzee");
      }
      expect(s.gameState.state.pendingCategory).toBe("chance");
      await setup.service.yahtzeePassTurn(host.sessionId, host.participantId);
      s = setup.service.getState(host.sessionId, host.participantId);
      if (s.gameState?.type !== "yahtzee" || s.gameState.state.status !== "playing") {
        throw new Error("expected yahtzee after pass");
      }
      expect(s.gameState.state.pendingCategory).toBeNull();
      const sheet = s.gameState.state.sheetsByParticipant[host.participantId] ?? [];
      expect(sheet.some((r) => r.category === "chance")).toBe(true);
      expect(sheet.some((r) => r.category === "sixes")).toBe(false);
    });

    it("rejects passTurn without pending category", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.startGame(host.sessionId, "yahtzee");
      await expect(setup.service.yahtzeePassTurn(host.sessionId, host.participantId)).rejects.toThrow(
        "Choose a scoring row before passing."
      );
    });

    it("caps at three rolls", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.startGame(host.sessionId, "yahtzee");
      await setup.service.yahtzeeRoll(host.sessionId, host.participantId);
      await setup.service.yahtzeeRoll(host.sessionId, host.participantId);
      await expect(setup.service.yahtzeeRoll(host.sessionId, host.participantId)).rejects.toThrow(
        "No rolls remaining."
      );
    });

    it("rerolls only non-held dice and preserves held values", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.startGame(host.sessionId, "yahtzee");
      const randomSpy = vi
        .spyOn(Math, "random")
        .mockReturnValueOnce(0.99)
        .mockReturnValueOnce(0.49)
        .mockReturnValueOnce(0.0);
      const before = setup.service.getState(host.sessionId, host.participantId);
      if (before.gameState?.type !== "yahtzee" || before.gameState.state.status !== "playing") {
        throw new Error("expected yahtzee");
      }
      const beforeDice = [...before.gameState.state.dice];
      await setup.service.yahtzeeToggleHold(host.sessionId, host.participantId, 1);
      await setup.service.yahtzeeToggleHold(host.sessionId, host.participantId, 3);
      await setup.service.yahtzeeRoll(host.sessionId, host.participantId);
      const after = setup.service.getState(host.sessionId, host.participantId);
      if (after.gameState?.type !== "yahtzee" || after.gameState.state.status !== "playing") {
        throw new Error("expected yahtzee after reroll");
      }
      const afterDice = after.gameState.state.dice;
      randomSpy.mockRestore();
      expect(afterDice[1]).toBe(beforeDice[1]);
      expect(afterDice[3]).toBe(beforeDice[3]);
      expect(afterDice[0]).toBe(6);
      expect(afterDice[2]).toBe(3);
      expect(afterDice[4]).toBe(1);
    });

    it("finishes with reverse placement on participant scores", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const g1 = await setup.service.joinSession(host.joinCode, "B");
      await setup.service.startGame(host.sessionId, "yahtzee");
      const cats = [
        "ones",
        "twos",
        "threes",
        "fours",
        "fives",
        "sixes",
        "threeOfAKind",
        "fourOfAKind",
        "fullHouse",
        "smallStraight",
        "largeStraight",
        "yahtzee",
        "chance"
      ] as const;
      for (let step = 0; step < 26; step += 1) {
        const st = setup.service.getState(host.sessionId, host.participantId);
        if (st.gameState?.type !== "yahtzee") {
          throw new Error("expected yahtzee");
        }
        if (st.gameState.state.status === "finished") {
          break;
        }
        if (st.gameState.state.status !== "playing" || st.gameState.state.mode !== "turns") {
          throw new Error("expected yahtzee turns playing");
        }
        const cur = st.gameState.state.currentPlayerId;
        const n = st.gameState.state.sheetsByParticipant[cur]?.length ?? 0;
        const cat = cats[n];
        if (!cat) {
          throw new Error("category index");
        }
        await setup.service.yahtzeeSetPendingCategory(host.sessionId, cur, cat);
        await setup.service.yahtzeePassTurn(host.sessionId, cur);
      }
      const end = setup.service.getState(host.sessionId, host.participantId);
      expect(end.gameState?.type).toBe("yahtzee");
      if (end.gameState?.type !== "yahtzee" || end.gameState.state.status !== "finished") {
        throw new Error("expected finished");
      }
      const hostP = end.participants.find((p) => p.id === host.participantId);
      const g1P = end.participants.find((p) => p.id === g1.participantId);
      const totals = end.gameState.state.yahtzeeGrandTotals;
      const hostTotal = totals[host.participantId] ?? 0;
      const gTotal = totals[g1.participantId] ?? 0;
      if (hostTotal > gTotal) {
        expect(hostP?.score).toBe(2);
        expect(g1P?.score).toBe(1);
      } else if (gTotal > hostTotal) {
        expect(g1P?.score).toBe(2);
        expect(hostP?.score).toBe(1);
      } else {
        expect(hostP?.score).toBe(2);
        expect(g1P?.score).toBe(1);
      }
    });
  });

  describe("scattergories", () => {
    it("transitions from countdown to answering after 3 seconds", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "scattergories");
      await setup.service.scattergoriesDrawLetter(host.sessionId, host.participantId);
      await setup.service.scattergoriesStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(SCATTERGORIES_COUNTDOWN_MS + 100);
      const state = setup.service.getState(host.sessionId);
      expect(state.gameState?.type).toBe("scattergories");
      if (state.gameState?.type !== "scattergories") {
        throw new Error("expected scattergories");
      }
      expect(state.gameState.state.status).toBe("answering");
      vi.useRealTimers();
    });

    it("masks other players answers during answering", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "scattergories");
      await setup.service.scattergoriesDrawLetter(host.sessionId, host.participantId);
      await setup.service.scattergoriesStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(SCATTERGORIES_COUNTDOWN_MS + 100);
      const game = setup.service.getState(host.sessionId).gameState;
      if (game?.type !== "scattergories" || game.state.status !== "answering") {
        throw new Error("expected answering");
      }
      const blank = game.state.prompts.map(() => "");
      await setup.service.scattergoriesUpdateAnswers(host.sessionId, host.participantId, [
        "Alpha",
        ...blank.slice(1)
      ]);
      await setup.service.scattergoriesUpdateAnswers(host.sessionId, guest.participantId, [
        "Beta",
        ...blank.slice(1)
      ]);
      const hostView = setup.service.getState(host.sessionId, host.participantId);
      const guestView = setup.service.getState(host.sessionId, guest.participantId);
      if (hostView.gameState?.type !== "scattergories" || hostView.gameState.state.status !== "answering") {
        throw new Error("host view");
      }
      expect(hostView.gameState.state.answers[host.participantId]?.[0]).toBe("Alpha");
      expect(hostView.gameState.state.answers[guest.participantId]).toBeUndefined();
      expect(guestView.gameState?.type).toBe("scattergories");
      if (guestView.gameState?.type !== "scattergories" || guestView.gameState.state.status !== "answering") {
        throw new Error("guest view");
      }
      expect(guestView.gameState.state.answers[guest.participantId]?.[0]).toBe("Beta");
      vi.useRealTimers();
    });

    it("awards multi-word points and reverts on toggle", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "scattergories");
      await setup.service.scattergoriesSetDuration(host.sessionId, host.participantId, 60_000);
      await setup.service.scattergoriesDrawLetter(host.sessionId, host.participantId);
      const drawn = setup.service.getState(host.sessionId).gameState;
      if (drawn?.type !== "scattergories" || !drawn.state.letter) {
        throw new Error("letter expected");
      }
      const letter = drawn.state.letter;
      await setup.service.scattergoriesStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(SCATTERGORIES_COUNTDOWN_MS + 100);
      const idleGame = setup.service.getState(host.sessionId).gameState;
      if (idleGame?.type !== "scattergories" || idleGame.state.status !== "answering") {
        throw new Error("answering expected");
      }
      const blanks = idleGame.state.prompts.map(() => "");
      const first = `${letter}illy ${letter}ilo`;
      await setup.service.scattergoriesUpdateAnswers(host.sessionId, guest.participantId, [first, ...blanks.slice(1)]);
      await vi.advanceTimersByTimeAsync(60_100);
      const reviewing = setup.service.getState(host.sessionId).gameState;
      expect(reviewing?.type).toBe("scattergories");
      if (reviewing?.type !== "scattergories" || reviewing.state.status !== "reviewing") {
        throw new Error("reviewing expected");
      }
      await setup.service.scattergoriesMarkAnswer(
        host.sessionId,
        host.participantId,
        0,
        guest.participantId,
        true
      );
      let guestScore = setup.service.getState(host.sessionId).participants.find((p) => p.id === guest.participantId)
        ?.score;
      expect(guestScore).toBe(2);
      const afterAccept = setup.service.getState(host.sessionId).gameState;
      if (afterAccept?.type !== "scattergories" || afterAccept.state.status !== "reviewing") {
        throw new Error("reviewing expected after accept");
      }
      expect(afterAccept.state.awardedPoints[guest.participantId]).toBe(2);
      await setup.service.scattergoriesMarkAnswer(
        host.sessionId,
        host.participantId,
        0,
        guest.participantId,
        false
      );
      guestScore = setup.service.getState(host.sessionId).participants.find((p) => p.id === guest.participantId)?.score;
      expect(guestScore).toBe(0);
      vi.useRealTimers();
    });

    it("allows the host to award fewer than the detected multi-word points", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "scattergories");
      await setup.service.scattergoriesSetDuration(host.sessionId, host.participantId, 60_000);
      await setup.service.scattergoriesDrawLetter(host.sessionId, host.participantId);
      const drawn = setup.service.getState(host.sessionId).gameState;
      if (drawn?.type !== "scattergories" || !drawn.state.letter) {
        throw new Error("letter expected");
      }
      const letter = drawn.state.letter;
      await setup.service.scattergoriesStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(SCATTERGORIES_COUNTDOWN_MS + 100);
      const answering = setup.service.getState(host.sessionId).gameState;
      if (answering?.type !== "scattergories" || answering.state.status !== "answering") {
        throw new Error("answering expected");
      }
      const blanks = answering.state.prompts.map(() => "");
      const first = `${letter}illy ${letter}ilo`;
      await setup.service.scattergoriesUpdateAnswers(host.sessionId, guest.participantId, [
        first,
        ...blanks.slice(1)
      ]);
      await vi.advanceTimersByTimeAsync(60_100);
      await setup.service.scattergoriesMarkAnswer(
        host.sessionId,
        host.participantId,
        0,
        guest.participantId,
        true,
        1
      );
      let guestScore = setup.service
        .getState(host.sessionId)
        .participants.find((p) => p.id === guest.participantId)?.score;
      expect(guestScore).toBe(1);
      const reviewing = setup.service.getState(host.sessionId).gameState;
      if (reviewing?.type !== "scattergories" || reviewing.state.status !== "reviewing") {
        throw new Error("reviewing expected");
      }
      expect(reviewing.state.awardedPoints[guest.participantId]).toBe(1);
      await setup.service.scattergoriesMarkAnswer(
        host.sessionId,
        host.participantId,
        0,
        guest.participantId,
        true,
        2
      );
      guestScore = setup.service
        .getState(host.sessionId)
        .participants.find((p) => p.id === guest.participantId)?.score;
      expect(guestScore).toBe(2);
      await expect(
        setup.service.scattergoriesMarkAnswer(
          host.sessionId,
          host.participantId,
          0,
          guest.participantId,
          true,
          3
        )
      ).rejects.toThrow(/1 to 2/i);
      await expect(
        setup.service.scattergoriesMarkAnswer(
          host.sessionId,
          host.participantId,
          0,
          guest.participantId,
          true,
          0
        )
      ).rejects.toThrow(/1 to 2/i);
      await setup.service.scattergoriesMarkAnswer(
        host.sessionId,
        host.participantId,
        0,
        guest.participantId,
        false
      );
      guestScore = setup.service
        .getState(host.sessionId)
        .participants.find((p) => p.id === guest.participantId)?.score;
      expect(guestScore).toBe(0);
      vi.useRealTimers();
    });

    it("auto-marks blank answers invalid and rejects accepting duplicates", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "scattergories");
      await setup.service.scattergoriesDrawLetter(host.sessionId, host.participantId);
      await setup.service.scattergoriesStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(SCATTERGORIES_COUNTDOWN_MS + 100);
      const game = setup.service.getState(host.sessionId).gameState;
      if (game?.type !== "scattergories" || game.state.status !== "answering") {
        throw new Error("expected answering");
      }
      const letter = game.state.letter;
      const blanks = game.state.prompts.map(() => "");
      await setup.service.scattergoriesUpdateAnswers(host.sessionId, guest.participantId, [
        `${letter}poon`,
        `${letter}poon`,
        ...blanks.slice(2)
      ]);
      await setup.service.scattergoriesUpdateAnswers(host.sessionId, host.participantId, blanks);
      await vi.advanceTimersByTimeAsync(game.state.answerDurationMs + 100);
      const reviewing = setup.service.getState(host.sessionId).gameState;
      if (reviewing?.type !== "scattergories" || reviewing.state.status !== "reviewing") {
        throw new Error("expected reviewing");
      }
      expect(reviewing.state.verdicts[host.participantId]).toBe("invalid");
      const guestRow = reviewing.state.revealedAnswers.find((r) => r.participantId === guest.participantId);
      expect(guestRow?.isDuplicate).toBe(true);
      await expect(
        setup.service.scattergoriesMarkAnswer(
          host.sessionId,
          host.participantId,
          0,
          guest.participantId,
          true
        )
      ).rejects.toThrow(/duplicate/i);
      await setup.service.scattergoriesMarkAnswer(
        host.sessionId,
        host.participantId,
        0,
        guest.participantId,
        false
      );
      await setup.service.scattergoriesNextPrompt(host.sessionId, host.participantId);
      vi.useRealTimers();
    });
  });

  describe("wordle", () => {
    it("transitions from countdown to racing after 3 seconds", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "wordle");
      await setup.service.wordleStartRound(host.sessionId, host.participantId);
      let state = setup.service.getState(host.sessionId, host.participantId);
      expect(state.gameState?.type).toBe("wordle");
      if (state.gameState?.type !== "wordle") {
        throw new Error("expected wordle");
      }
      expect(state.gameState.state.status).toBe("countdown");
      expect("answer" in state.gameState.state).toBe(false);
      await vi.advanceTimersByTimeAsync(WORDLE_COUNTDOWN_MS + 100);
      state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "wordle") {
        throw new Error("expected wordle");
      }
      expect(state.gameState.state.status).toBe("racing");
      vi.useRealTimers();
    });

    it("rejects invalid guesses and hides answer until round complete", async () => {
      vi.useFakeTimers();
      const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0);
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "wordle");
      await setup.service.wordleStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(WORDLE_COUNTDOWN_MS + 50);

      await expect(
        setup.service.wordleSubmitGuess(host.sessionId, host.participantId, "zzzzz")
      ).rejects.toThrow(/word list/i);

      await setup.service.wordleSubmitGuess(host.sessionId, host.participantId, "aback");
      const hostView = setup.service.getState(host.sessionId, host.participantId);
      const guestView = setup.service.getState(host.sessionId, guest.participantId);
      if (hostView.gameState?.type !== "wordle" || hostView.gameState.state.status !== "racing") {
        throw new Error("host racing");
      }
      expect(hostView.gameState.state.myGuesses).toEqual(["aback"]);
      expect(hostView.gameState.state.players[host.participantId]?.evaluations[0]).toEqual([
        "correct",
        "correct",
        "correct",
        "correct",
        "correct"
      ]);
      expect(hostView.gameState.state.players[host.participantId]?.status).toBe("solved");
      if (guestView.gameState?.type !== "wordle" || guestView.gameState.state.status !== "racing") {
        throw new Error("guest racing");
      }
      expect(guestView.gameState.state.myGuesses ?? []).toEqual([]);
      expect(guestView.gameState.state.players[host.participantId]?.evaluations[0]).toEqual([
        "correct",
        "correct",
        "correct",
        "correct",
        "correct"
      ]);
      expect("answer" in guestView.gameState.state).toBe(false);

      // Guest fails with 6 wrong guesses
      const misses = ["crane", "trace", "slate", "adieu", "audio", "raise"];
      for (const guess of misses) {
        await setup.service.wordleSubmitGuess(host.sessionId, guest.participantId, guess);
      }
      const done = setup.service.getState(host.sessionId, host.participantId);
      if (done.gameState?.type !== "wordle" || done.gameState.state.status !== "roundComplete") {
        throw new Error("expected roundComplete");
      }
      expect(done.gameState.state.answer).toBe("aback");
      expect(done.gameState.state.standings[0]?.participantId).toBe(host.participantId);
      expect(done.gameState.state.standings[0]?.ffPoints).toBe(2);
      expect(done.participants.find((p) => p.id === host.participantId)?.score).toBe(2);
      expect(done.participants.find((p) => p.id === guest.participantId)?.score).toBe(1);

      // Points applied once
      await setup.service.wordleStartRound(host.sessionId, host.participantId);
      const afterNext = setup.service.getState(host.sessionId);
      expect(afterNext.participants.find((p) => p.id === host.participantId)?.score).toBe(2);

      randomSpy.mockRestore();
      vi.useRealTimers();
    });

    it("requires at least two players to start", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await expect(setup.service.startGame(host.sessionId, "wordle")).rejects.toThrow(/two/i);
    });
  });

  describe("typeRace", () => {
    it("transitions from countdown to racing after 3 seconds", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "typeRace");
      await setup.service.typeRaceStartRound(host.sessionId, host.participantId);
      let state = setup.service.getState(host.sessionId, host.participantId);
      expect(state.gameState?.type).toBe("typeRace");
      if (state.gameState?.type !== "typeRace") {
        throw new Error("expected typeRace");
      }
      expect(state.gameState.state.status).toBe("countdown");
      if (state.gameState.state.status !== "countdown") {
        throw new Error("expected countdown");
      }
      expect(state.gameState.state.prompt.text.length).toBeGreaterThan(0);
      await vi.advanceTimersByTimeAsync(TYPE_RACE_COUNTDOWN_MS + 100);
      state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "typeRace") {
        throw new Error("expected typeRace");
      }
      expect(state.gameState.state.status).toBe("racing");
      vi.useRealTimers();
    });

    it("hides submissions while racing and awards only the winner", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "typeRace");
      await setup.service.typeRaceStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(TYPE_RACE_COUNTDOWN_MS + 50);

      let racing = setup.service.getState(host.sessionId, host.participantId);
      if (racing.gameState?.type !== "typeRace" || racing.gameState.state.status !== "racing") {
        throw new Error("expected racing");
      }
      const promptText = racing.gameState.state.prompt.text;

      await setup.service.typeRaceFinish(host.sessionId, host.participantId, promptText);
      const mid = setup.service.getState(host.sessionId, guest.participantId);
      if (mid.gameState?.type !== "typeRace" || mid.gameState.state.status !== "racing") {
        throw new Error("expected still racing");
      }
      expect(mid.gameState.state.players[host.participantId]?.status).toBe("finished");
      expect("standings" in mid.gameState.state).toBe(false);
      expect(JSON.stringify(mid.gameState.state)).not.toContain("submittedText");
      expect(JSON.stringify(mid.gameState.state.players)).not.toMatch(/"text"/);

      await vi.advanceTimersByTimeAsync(2_000);
      await setup.service.typeRaceFinish(host.sessionId, guest.participantId, promptText);
      const done = setup.service.getState(host.sessionId, host.participantId);
      if (done.gameState?.type !== "typeRace" || done.gameState.state.status !== "results") {
        throw new Error("expected results");
      }
      expect(done.gameState.state.winnerIds).toEqual([host.participantId]);
      expect(done.gameState.state.standings[0]?.participantId).toBe(host.participantId);
      expect(done.gameState.state.standings[0]?.ffPoints).toBe(1);
      expect(done.gameState.state.standings[1]?.ffPoints).toBe(0);
      expect(done.participants.find((p) => p.id === host.participantId)?.score).toBe(1);
      expect(done.participants.find((p) => p.id === guest.participantId)?.score).toBe(0);
      vi.useRealTimers();
    });

    it("lets penalties change the winner", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "typeRace");
      await setup.service.typeRaceStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(TYPE_RACE_COUNTDOWN_MS + 50);

      const racing = setup.service.getState(host.sessionId, host.participantId);
      if (racing.gameState?.type !== "typeRace" || racing.gameState.state.status !== "racing") {
        throw new Error("expected racing");
      }
      const promptText = racing.gameState.state.prompt.text;
      const messy = `${promptText.slice(0, 10)}XXXXXXXXXX${promptText.slice(20)}`;

      await setup.service.typeRaceFinish(host.sessionId, host.participantId, messy);
      await vi.advanceTimersByTimeAsync(1_500);
      await setup.service.typeRaceFinish(host.sessionId, guest.participantId, promptText);

      const done = setup.service.getState(host.sessionId, host.participantId);
      if (done.gameState?.type !== "typeRace" || done.gameState.state.status !== "results") {
        throw new Error("expected results");
      }
      expect(done.gameState.state.winnerIds).toEqual([guest.participantId]);
      expect(done.participants.find((p) => p.id === guest.participantId)?.score).toBe(1);
      expect(done.participants.find((p) => p.id === host.participantId)?.score).toBe(0);
      vi.useRealTimers();
    });

    it("marks unfinished players DNF when the host ends the race", async () => {
      vi.useFakeTimers();
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "typeRace");
      await setup.service.typeRaceStartRound(host.sessionId, host.participantId);
      await vi.advanceTimersByTimeAsync(TYPE_RACE_COUNTDOWN_MS + 50);

      const racing = setup.service.getState(host.sessionId, host.participantId);
      if (racing.gameState?.type !== "typeRace" || racing.gameState.state.status !== "racing") {
        throw new Error("expected racing");
      }
      await setup.service.typeRaceFinish(
        host.sessionId,
        host.participantId,
        racing.gameState.state.prompt.text
      );
      await setup.service.typeRaceEndRace(host.sessionId, host.participantId);

      const done = setup.service.getState(host.sessionId, host.participantId);
      if (done.gameState?.type !== "typeRace" || done.gameState.state.status !== "results") {
        throw new Error("expected results");
      }
      expect(done.gameState.state.standings.find((s) => s.participantId === guest.participantId)?.finished).toBe(
        false
      );
      expect(done.gameState.state.winnerIds).toEqual([host.participantId]);
      expect(done.participants.find((p) => p.id === host.participantId)?.score).toBe(1);
      expect(done.participants.find((p) => p.id === guest.participantId)?.score).toBe(0);
      vi.useRealTimers();
    });

    it("requires at least two players to start", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await expect(setup.service.startGame(host.sessionId, "typeRace")).rejects.toThrow(/two/i);
    });
  });

  describe("Monopoly Deal", () => {
    it("wagering phase then deals five cards per player", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "monopolyDeal");

      let state = setup.service.getState(host.sessionId, host.participantId);
      expect(state.gameState?.type).toBe("monopolyDeal");
      if (state.gameState?.type !== "monopolyDeal") {
        throw new Error("expected monopolyDeal");
      }
      expect(state.gameState.state.status).toBe("wagering");

      await setup.service.monopolyDealSetWager(host.sessionId, host.participantId, 1);
      await setup.service.monopolyDealSetWager(host.sessionId, guest.participantId, 1);
      await setup.service.monopolyDealStartAfterWagers(host.sessionId, host.participantId);

      state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "monopolyDeal") {
        throw new Error("expected monopolyDeal");
      }
      expect(state.gameState.state.status).toBe("playing");
      if (state.gameState.state.status === "playing") {
        expect(state.gameState.state.myHand).toHaveLength(7);
        expect(state.gameState.state.pot).toBe(2);
        expect(state.gameState.state.playsRemaining).toBe(3);
      }
    });

    it("rejects wagers above the player's FF score", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "monopolyDeal");

      await expect(setup.service.monopolyDealSetWager(host.sessionId, host.participantId, 2)).rejects.toThrow(
        /between 1 and 1/i
      );
      await setup.service.monopolyDealSetWager(host.sessionId, host.participantId, 1);
      await setup.service.monopolyDealSetWager(host.sessionId, guest.participantId, 1);
    });

    it("requires at least two players to start", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await expect(setup.service.startGame(host.sessionId, "monopolyDeal")).rejects.toThrow(/two/i);
    });

    it("returns a departing player's cards to the draw pile and drops them from the turn order", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      const third = await setup.service.joinSession(host.joinCode, "Third");
      await setup.service.startGame(host.sessionId, "monopolyDeal");
      await setup.service.monopolyDealSetWager(host.sessionId, host.participantId, 1);
      await setup.service.monopolyDealSetWager(host.sessionId, guest.participantId, 1);
      await setup.service.monopolyDealSetWager(host.sessionId, third.participantId, 1);
      await setup.service.monopolyDealStartAfterWagers(host.sessionId, host.participantId);

      const before = setup.service.getState(host.sessionId, host.participantId);
      if (before.gameState?.type !== "monopolyDeal" || before.gameState.state.status !== "playing") {
        throw new Error("expected playing");
      }
      const drawBefore = before.gameState.state.drawPileCount;

      await setup.service.removeParticipant(host.sessionId, third.participantId);

      const state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "monopolyDeal" || state.gameState.state.status !== "playing") {
        throw new Error("expected playing");
      }
      expect(state.gameState.state.boards.map((board) => board.participantId)).toEqual([
        host.participantId,
        guest.participantId
      ]);
      expect(state.gameState.state.currentPlayerId).toBe(host.participantId);
      expect(state.gameState.state.myHand).toHaveLength(7);
      expect(state.gameState.state.drawPileCount).toBe(drawBefore + 5);
      expect(state.participants.map((participant) => participant.id)).not.toContain(third.participantId);
    });

    it("lets only the host end the current turn", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "monopolyDeal");
      await setup.service.monopolyDealSetWager(host.sessionId, host.participantId, 1);
      await setup.service.monopolyDealSetWager(host.sessionId, guest.participantId, 1);
      await setup.service.monopolyDealStartAfterWagers(host.sessionId, host.participantId);

      await expect(setup.service.monopolyDealForceEndTurn(host.sessionId, guest.participantId)).rejects.toThrow(
        /only the host/i
      );

      await setup.service.monopolyDealForceEndTurn(host.sessionId, host.participantId);
      const state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "monopolyDeal" || state.gameState.state.status !== "playing") {
        throw new Error("expected playing");
      }
      expect(state.gameState.state.currentPlayerId).toBe(guest.participantId);
      expect(state.gameState.state.boards.find((board) => board.participantId === guest.participantId)?.handCount).toBe(
        7
      );
    });
  });

  describe("Bad Advice", () => {
    it("rejects start with fewer than two players", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await expect(setup.service.startGame(host.sessionId, "badAdvice")).rejects.toThrow(
        "Bad Advice needs at least two active players."
      );
    });

    it("runs a round through voting, awards FF to the winner, and finishes after N rounds", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      const third = await setup.service.joinSession(host.joinCode, "Third");
      await setup.service.startGame(host.sessionId, "badAdvice", { badAdviceTotalRounds: 1 });

      let state = setup.service.getState(host.sessionId, host.participantId);
      if (state.gameState?.type !== "badAdvice" || state.gameState.state.status !== "collecting") {
        throw new Error("expected collecting");
      }
      expect(state.gameState.state.totalRounds).toBe(1);
      expect(state.gameState.state.prompt.text.length).toBeGreaterThan(0);

      await setup.service.badAdviceSubmitAdvice(host.sessionId, host.participantId, "Never look at the price.");
      await setup.service.badAdviceSubmitAdvice(
        host.sessionId,
        guest.participantId,
        "Buy the first car you see with cash from a stranger."
      );
      await setup.service.badAdviceSubmitAdvice(host.sessionId, third.participantId, "Lease seventeen cars.");

      const votingHost = setup.service.getState(host.sessionId, host.participantId);
      if (votingHost.gameState?.type !== "badAdvice" || votingHost.gameState.state.status !== "voting") {
        throw new Error("expected auto voting after all submit");
      }
      const hostEntry = votingHost.gameState.state.myEntryId;
      const votingGuest = setup.service.getState(host.sessionId, guest.participantId);
      if (votingGuest.gameState?.type !== "badAdvice" || votingGuest.gameState.state.status !== "voting") {
        throw new Error("expected guest voting");
      }
      const guestEntry = votingGuest.gameState.state.myEntryId;
      if (!hostEntry || !guestEntry) {
        throw new Error("expected entry ids");
      }

      await expect(
        setup.service.badAdviceVote(host.sessionId, host.participantId, hostEntry)
      ).rejects.toThrow("You cannot vote for your own advice.");

      // Host + third vote for guest → sole winner
      await setup.service.badAdviceVote(host.sessionId, host.participantId, guestEntry);
      await setup.service.badAdviceVote(host.sessionId, guest.participantId, hostEntry);
      await setup.service.badAdviceVote(host.sessionId, third.participantId, guestEntry);

      const results = setup.service.getState(host.sessionId);
      if (results.gameState?.type !== "badAdvice" || results.gameState.state.status !== "results") {
        throw new Error("expected results");
      }
      expect(results.gameState.state.winnerEntryIds).toEqual([guestEntry]);
      const guestScore = results.participants.find((p) => p.id === guest.participantId)?.score ?? 0;
      const hostScore = results.participants.find((p) => p.id === host.participantId)?.score ?? 0;
      expect(guestScore).toBe(1);
      expect(hostScore).toBe(0);

      await setup.service.badAdviceBeginNextRound(host.sessionId, host.participantId);
      const finished = setup.service.getState(host.sessionId);
      if (finished.gameState?.type !== "badAdvice" || finished.gameState.state.status !== "finished") {
        throw new Error("expected finished");
      }
      expect(finished.participants.find((p) => p.id === guest.participantId)?.score).toBe(1);
    });

    it("awards both winners on a tie and avoids previously used prompts on restart", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "badAdvice", { badAdviceTotalRounds: 2 });

      const first = setup.service.getState(host.sessionId);
      if (first.gameState?.type !== "badAdvice" || first.gameState.state.status !== "collecting") {
        throw new Error("expected collecting");
      }
      const firstPromptId = first.gameState.state.prompt.id;

      await setup.service.badAdviceSubmitAdvice(host.sessionId, host.participantId, "Advice A");
      await setup.service.badAdviceSubmitAdvice(host.sessionId, guest.participantId, "Advice B");
      const voting = setup.service.getState(host.sessionId, host.participantId);
      if (voting.gameState?.type !== "badAdvice" || voting.gameState.state.status !== "voting") {
        throw new Error("expected voting");
      }
      const hostEntry = voting.gameState.state.myEntryId!;
      const guestView = setup.service.getState(host.sessionId, guest.participantId);
      if (guestView.gameState?.type !== "badAdvice" || guestView.gameState.state.status !== "voting") {
        throw new Error("expected guest voting");
      }
      const guestEntry = guestView.gameState.state.myEntryId!;
      await setup.service.badAdviceVote(host.sessionId, host.participantId, guestEntry);
      await setup.service.badAdviceVote(host.sessionId, guest.participantId, hostEntry);

      const tied = setup.service.getState(host.sessionId);
      if (tied.gameState?.type !== "badAdvice" || tied.gameState.state.status !== "results") {
        throw new Error("expected results");
      }
      expect(tied.gameState.state.winnerEntryIds.sort()).toEqual([hostEntry, guestEntry].sort());
      expect(tied.participants.find((p) => p.id === host.participantId)?.score).toBe(1);
      expect(tied.participants.find((p) => p.id === guest.participantId)?.score).toBe(1);

      await setup.service.badAdviceBeginNextRound(host.sessionId, host.participantId);
      const round2 = setup.service.getState(host.sessionId);
      if (round2.gameState?.type !== "badAdvice" || round2.gameState.state.status !== "collecting") {
        throw new Error("expected round 2 collecting");
      }
      expect(round2.gameState.state.prompt.id).not.toBe(firstPromptId);
      expect(round2.gameState.state.roundNumber).toBe(2);

      // Restart without ending — carry used prompt ids from the active game.
      await setup.service.startGame(host.sessionId, "badAdvice", { badAdviceTotalRounds: 1 });
      const restarted = setup.service.getState(host.sessionId);
      if (restarted.gameState?.type !== "badAdvice" || restarted.gameState.state.status !== "collecting") {
        throw new Error("expected restarted collecting");
      }
      expect(restarted.gameState.state.prompt.id).not.toBe(firstPromptId);
      expect(restarted.gameState.state.prompt.id).not.toBe(round2.gameState.state.prompt.id);
    });
  });

  describe("Wheel of Fortune", () => {
    it("starts from bank, spins with sync fields, and drops leavers from turn order", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      const guest = await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "wheelOfFortune", {
        wheelOfFortunePuzzleSource: "bank"
      });

      const playing = setup.service.getState(host.sessionId, host.participantId);
      expect(playing.gameState?.type).toBe("wheelOfFortune");
      if (playing.gameState?.type !== "wheelOfFortune" || playing.gameState.state.status !== "playing") {
        throw new Error("expected playing");
      }
      expect(playing.gameState.state.maskedBoard.length).toBeGreaterThan(0);
      expect(playing.gameState.state.currentTurnId).toBe(host.participantId);

      await setup.service.wheelOfFortuneSpin(host.sessionId, host.participantId);
      const spinning = setup.service.getState(host.sessionId);
      if (spinning.gameState?.type !== "wheelOfFortune" || spinning.gameState.state.status !== "spinning") {
        throw new Error("expected spinning");
      }
      expect(spinning.gameState.state.spinStartedAt).toBeTypeOf("number");
      expect(spinning.gameState.state.finalRotationDeg).toBeGreaterThan(0);

      await setup.service.removeParticipant(host.sessionId, guest.participantId);
      const afterLeave = setup.service.getState(host.sessionId);
      if (afterLeave.gameState?.type !== "wheelOfFortune") {
        throw new Error("expected wheel still active");
      }
      expect(afterLeave.gameState.state.status).toBe("finished");
    });

    it("starts custom mode in setup until host sets puzzles", async () => {
      const setup = await createService();
      tempDir = setup.tempDir;
      const host = await setup.service.createSession("Host");
      await setup.service.joinSession(host.joinCode, "Guest");
      await setup.service.startGame(host.sessionId, "wheelOfFortune", {
        wheelOfFortunePuzzleSource: "custom"
      });
      const setupState = setup.service.getState(host.sessionId);
      expect(setupState.gameState?.type).toBe("wheelOfFortune");
      if (setupState.gameState?.type !== "wheelOfFortune") {
        throw new Error("expected wheel");
      }
      expect(setupState.gameState.state.status).toBe("setup");

      await setup.service.wheelOfFortuneSetPuzzles(host.sessionId, host.participantId, [
        { category: "Phrase", answer: "HELLO WORLD" },
        { category: "Thing", answer: "COFFEE MUG" },
        { category: "Place", answer: "NEW YORK" },
        { category: "Person", answer: "ADA LOVELACE" },
        { category: "Phrase", answer: "BEST OF LUCK" }
      ]);
      const playing = setup.service.getState(host.sessionId);
      if (playing.gameState?.type !== "wheelOfFortune" || playing.gameState.state.status !== "playing") {
        throw new Error("expected playing after custom puzzles");
      }
      expect(playing.gameState.state.category).toBe("Phrase");
    });
  });

  describe("Trivial Pursuit", () => {
    const mockTriviaApiFetch = (): typeof fetch =>
      vi.fn(async (url: string) => {
        const u = String(url);
        const tag = u.includes("geography")
          ? "geo"
          : u.includes("history")
            ? "hist"
            : u.includes("arts_and_literature")
              ? "arts"
              : u.includes("film_and_tv")
                ? "ent"
                : u.includes("sport_and_leisure")
                  ? "sport"
                  : "sci";
        const questions = Array.from({ length: 10 }, (_, i) => ({
          id: `${tag}-${i}`,
          type: "text_choice",
          question: { text: `${tag} question ${i}?` },
          correctAnswer: `Answer ${i}`,
          incorrectAnswers: ["X", "Y", "Z"]
        }));
        return { ok: true, json: async () => questions };
      }) as unknown as typeof fetch;

    it("starts for 2 players, rolls, and hides question text from the answerer", async () => {
      const prevFetch = globalThis.fetch;
      globalThis.fetch = mockTriviaApiFetch();
      try {
        const setup = await createService();
        tempDir = setup.tempDir;
        const host = await setup.service.createSession("Host");
        const guest = await setup.service.joinSession(host.joinCode, "Guest");
        await setup.service.startGame(host.sessionId, "trivialPursuit");

        const state = setup.service.getState(host.sessionId, host.participantId);
        expect(state.gameState?.type).toBe("trivialPursuit");
        if (state.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(state.gameState.state.status).toBe("playing");
        expect(state.gameState.state.phase).toBe("rolling");
        expect(state.gameState.state.playerOrder).toHaveLength(2);

        const turnId = state.gameState.state.currentTurnId!;
        await setup.service.trivialPursuitRoll(host.sessionId, turnId);
        const afterRoll = setup.service.getState(host.sessionId, turnId);
        if (afterRoll.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(afterRoll.gameState.state.phase).toBe("choosingMove");
        const dest = afterRoll.gameState.state.legalMoveSpaceIds[0];
        expect(dest).toBeTruthy();
        await setup.service.trivialPursuitMove(host.sessionId, turnId, dest!);

        const forAnswerer = setup.service.getState(host.sessionId, turnId);
        if (forAnswerer.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(forAnswerer.gameState.state.phase).toBe("reading");
        expect(forAnswerer.gameState.state.readerId).not.toBe(turnId);
        expect(forAnswerer.gameState.state.activeQuestion?.text).toBeNull();

        const readerId = forAnswerer.gameState.state.readerId!;
        const forReader = setup.service.getState(host.sessionId, readerId);
        if (forReader.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(forReader.gameState.state.activeQuestion?.text).toBeTruthy();
        expect(forReader.gameState.state.activeQuestion?.correctAnswer).toBeNull();

        await setup.service.trivialPursuitReveal(host.sessionId, readerId);
        await setup.service.trivialPursuitJudge(host.sessionId, readerId, false);
        const afterJudge = setup.service.getState(host.sessionId, host.participantId);
        if (afterJudge.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(afterJudge.gameState.state.phase).toBe("rolling");
        expect(afterJudge.gameState.state.currentTurnId).not.toBe(turnId);
        expect(afterJudge.gameState.state.wedgeMode).toMatch(/^(classic|fast)$/);

        const nextTurnId = afterJudge.gameState.state.currentTurnId!;
        await setup.service.trivialPursuitRoll(host.sessionId, nextTurnId);
        const afterNextRoll = setup.service.getState(host.sessionId, nextTurnId);
        if (afterNextRoll.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(afterNextRoll.gameState.state.phase).toBe("choosingMove");
        expect(afterNextRoll.gameState.state.currentTurnId).toBe(nextTurnId);
        expect(afterNextRoll.gameState.state.legalMoveSpaceIds.length).toBeGreaterThan(0);

        // unused guest reference keeps join real
        expect(guest.participantId).toBeTruthy();
        expect(state.gameState.state.requireExactCenterRoll).toBe(true);
      } finally {
        globalThis.fetch = prevFetch;
      }
    });

    it("lets only the host turn off exact center rolls, and keeps it off", async () => {
      const prevFetch = globalThis.fetch;
      globalThis.fetch = mockTriviaApiFetch();
      try {
        const setup = await createService();
        tempDir = setup.tempDir;
        const host = await setup.service.createSession("Host");
        const guest = await setup.service.joinSession(host.joinCode, "Guest");
        await setup.service.startGame(host.sessionId, "trivialPursuit", {
          trivialPursuitWedgeMode: "classic"
        });

        await expect(
          setup.service.trivialPursuitRelaxExactCenterRoll(host.sessionId, guest.participantId)
        ).rejects.toThrow("Only the host can change the center roll rule.");

        await setup.service.trivialPursuitRelaxExactCenterRoll(host.sessionId, host.participantId);
        const relaxed = setup.service.getState(host.sessionId, guest.participantId);
        if (relaxed.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(relaxed.gameState.state.requireExactCenterRoll).toBe(false);
        expect(relaxed.gameState.state.wedgeMode).toBe("classic");

        await setup.service.trivialPursuitRelaxExactCenterRoll(host.sessionId, host.participantId);
        const still = setup.service.getState(host.sessionId, host.participantId);
        if (still.gameState?.type !== "trivialPursuit") throw new Error("expected tp");
        expect(still.gameState.state.requireExactCenterRoll).toBe(false);
      } finally {
        globalThis.fetch = prevFetch;
      }
    });
  });
});
