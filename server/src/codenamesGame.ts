import { nanoid } from "nanoid";
import type {
  CodenamesActivity,
  CodenamesCardPublic,
  CodenamesClueCount,
  CodenamesColor,
  CodenamesState,
  CodenamesTeam
} from "../../shared/contracts";
import {
  CODENAMES_ACTIVITY_LIMIT,
  CODENAMES_BOARD_SIZE,
  buildCodenamesKey,
  codenamesCanEndTurn,
  guessesAllowedForClue,
  otherCodenamesTeam,
  codenamesWinPoints,
  remainingCodenamesAgents,
  resolveCodenamesGuess,
  validateCodenamesClue,
  validateCodenamesRoster
} from "../../shared/codenamesLogic";
import { pickCodenamesWords } from "./codenamesWords";

export type CodenamesCardInternal = {
  id: string;
  word: string;
  color: CodenamesColor;
  revealed: boolean;
};

export type CodenamesGameInternal = {
  id: string;
  type: "codenames";
  status: "teamSetup" | "givingClue" | "guessing" | "finished";
  redIds: string[];
  blueIds: string[];
  redCodeMasterId: string | null;
  blueCodeMasterId: string | null;
  cards: CodenamesCardInternal[];
  startingTeam: CodenamesTeam | null;
  activeTeam: CodenamesTeam | null;
  currentClue: { word: string; count: CodenamesClueCount } | null;
  guessesRemaining: number | "unlimited" | null;
  guessesMade: number;
  selectedCardId: string | null;
  activityLog: CodenamesActivity[];
  winner: CodenamesTeam | null;
  winReason: "agents" | "assassin" | null;
  winnerPoints: number;
  scoresApplied: boolean;
};

const emptyGame = (): CodenamesGameInternal => ({
  id: nanoid(6),
  type: "codenames",
  status: "teamSetup",
  redIds: [],
  blueIds: [],
  redCodeMasterId: null,
  blueCodeMasterId: null,
  cards: [],
  startingTeam: null,
  activeTeam: null,
  currentClue: null,
  guessesRemaining: null,
  guessesMade: 0,
  selectedCardId: null,
  activityLog: [],
  winner: null,
  winReason: null,
  winnerPoints: 0,
  scoresApplied: false
});

export function createCodenamesGame(): CodenamesGameInternal {
  return emptyGame();
}

const isTeam = (value: unknown): value is CodenamesTeam => value === "red" || value === "blue";

const isColor = (value: unknown): value is CodenamesColor =>
  value === "red" || value === "blue" || value === "neutral" || value === "assassin";

const isClueCount = (value: unknown): value is CodenamesClueCount =>
  value === "unlimited" || (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 9);

const stringIds = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === "string" && id.length > 0) : [];

const hydrateActivity = (value: unknown): CodenamesActivity[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  const out: CodenamesActivity[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const row = entry as Partial<CodenamesActivity> & { kind?: string };
    const id = typeof row.id === "string" && row.id.length > 0 ? row.id : nanoid(8);
    const createdAt = typeof row.createdAt === "number" ? Math.floor(row.createdAt) : Date.now();
    if (
      row.kind === "clue" &&
      isTeam(row.team) &&
      typeof row.participantId === "string" &&
      typeof row.word === "string" &&
      isClueCount(row.count)
    ) {
      out.push({
        id,
        kind: "clue",
        team: row.team,
        participantId: row.participantId,
        word: row.word,
        count: row.count,
        createdAt
      });
    } else if (
      row.kind === "guess" &&
      isTeam(row.team) &&
      typeof row.participantId === "string" &&
      typeof row.word === "string" &&
      isColor(row.color)
    ) {
      out.push({
        id,
        kind: "guess",
        team: row.team,
        participantId: row.participantId,
        word: row.word,
        color: row.color,
        createdAt
      });
    } else if (
      row.kind === "turnEnd" &&
      isTeam(row.team) &&
      (row.reason === "pass" || row.reason === "limit" || row.reason === "miss")
    ) {
      out.push({ id, kind: "turnEnd", team: row.team, reason: row.reason, createdAt });
    } else if (
      row.kind === "gameOver" &&
      isTeam(row.winner) &&
      (row.reason === "agents" || row.reason === "assassin")
    ) {
      out.push({ id, kind: "gameOver", winner: row.winner, reason: row.reason, createdAt });
    }
  }
  return out;
};

const hydrateWinnerPoints = (
  raw: Partial<CodenamesGameInternal>,
  status: CodenamesGameInternal["status"],
  cards: CodenamesCardInternal[]
): number => {
  const stored = Math.floor(Number(raw.winnerPoints) || 0);
  if (stored > 0) {
    return stored;
  }
  if (status === "finished" && (raw.winner === "red" || raw.winner === "blue")) {
    return codenamesWinPoints(cards, raw.winner);
  }
  return 0;
};

export function hydrateCodenamesGame(
  raw: Partial<CodenamesGameInternal> & { type: "codenames" }
): CodenamesGameInternal {
  const base = emptyGame();
  const status =
    raw.status === "givingClue" || raw.status === "guessing" || raw.status === "finished" || raw.status === "teamSetup"
      ? raw.status
      : "teamSetup";
  const cards = Array.isArray(raw.cards)
    ? raw.cards
        .filter((card) => card && typeof card.word === "string" && isColor(card.color))
        .map((card) => ({
          id: typeof card.id === "string" && card.id.length > 0 ? card.id : nanoid(6),
          word: card.word,
          color: card.color,
          revealed: Boolean(card.revealed)
        }))
    : [];
  const activityLog = hydrateActivity(raw.activityLog);
  return {
    ...base,
    id: typeof raw.id === "string" && raw.id.length > 0 ? raw.id : base.id,
    type: "codenames",
    status,
    redIds: stringIds(raw.redIds),
    blueIds: stringIds(raw.blueIds),
    redCodeMasterId: typeof raw.redCodeMasterId === "string" ? raw.redCodeMasterId : null,
    blueCodeMasterId: typeof raw.blueCodeMasterId === "string" ? raw.blueCodeMasterId : null,
    cards,
    startingTeam: isTeam(raw.startingTeam) ? raw.startingTeam : null,
    activeTeam: isTeam(raw.activeTeam) ? raw.activeTeam : null,
    currentClue:
      raw.currentClue && typeof raw.currentClue.word === "string" && isClueCount(raw.currentClue.count)
        ? { word: raw.currentClue.word, count: raw.currentClue.count }
        : null,
    guessesRemaining:
      raw.guessesRemaining === "unlimited" ||
      (typeof raw.guessesRemaining === "number" && Number.isInteger(raw.guessesRemaining) && raw.guessesRemaining >= 0)
        ? raw.guessesRemaining
        : null,
    guessesMade: Math.max(0, Math.floor(Number(raw.guessesMade) || 0)),
    selectedCardId: typeof raw.selectedCardId === "string" ? raw.selectedCardId : null,
    activityLog,
    winner: isTeam(raw.winner) ? raw.winner : null,
    winReason: raw.winReason === "agents" || raw.winReason === "assassin" ? raw.winReason : null,
    winnerPoints: hydrateWinnerPoints(raw, status, cards),
    scoresApplied: raw.scoresApplied === true
  };
}

const teamOf = (game: CodenamesGameInternal, participantId: string): CodenamesTeam | null => {
  if (game.redIds.includes(participantId)) {
    return "red";
  }
  if (game.blueIds.includes(participantId)) {
    return "blue";
  }
  return null;
};

const codeMasterId = (game: CodenamesGameInternal, team: CodenamesTeam): string | null =>
  team === "red" ? game.redCodeMasterId : game.blueCodeMasterId;

const viewerIsCodeMaster = (game: CodenamesGameInternal, viewerId: string | null): boolean =>
  Boolean(viewerId && (viewerId === game.redCodeMasterId || viewerId === game.blueCodeMasterId));

type NewCodenamesActivity =
  | Omit<Extract<CodenamesActivity, { kind: "clue" }>, "id" | "createdAt">
  | Omit<Extract<CodenamesActivity, { kind: "guess" }>, "id" | "createdAt">
  | Omit<Extract<CodenamesActivity, { kind: "turnEnd" }>, "id" | "createdAt">
  | Omit<Extract<CodenamesActivity, { kind: "gameOver" }>, "id" | "createdAt">;

function pushActivity(game: CodenamesGameInternal, entry: Omit<Extract<CodenamesActivity, { kind: "clue" }>, "id" | "createdAt">): void;
function pushActivity(game: CodenamesGameInternal, entry: Omit<Extract<CodenamesActivity, { kind: "guess" }>, "id" | "createdAt">): void;
function pushActivity(game: CodenamesGameInternal, entry: Omit<Extract<CodenamesActivity, { kind: "turnEnd" }>, "id" | "createdAt">): void;
function pushActivity(game: CodenamesGameInternal, entry: Omit<Extract<CodenamesActivity, { kind: "gameOver" }>, "id" | "createdAt">): void;
function pushActivity(game: CodenamesGameInternal, entry: NewCodenamesActivity): void {
  game.activityLog.push({ ...entry, id: nanoid(8), createdAt: Date.now() } as CodenamesActivity);
  if (game.activityLog.length > CODENAMES_ACTIVITY_LIMIT) {
    game.activityLog = game.activityLog.slice(-CODENAMES_ACTIVITY_LIMIT);
  }
}

const projectCards = (game: CodenamesGameInternal, showKey: boolean): CodenamesCardPublic[] =>
  game.cards.map((card) => ({
    id: card.id,
    word: card.word,
    revealed: card.revealed,
    color: card.revealed || showKey ? card.color : null
  }));

const rosterFields = (game: CodenamesGameInternal) => ({
  redIds: [...game.redIds],
  blueIds: [...game.blueIds],
  redCodeMasterId: game.redCodeMasterId,
  blueCodeMasterId: game.blueCodeMasterId
});

export function toPublicCodenamesState(
  game: CodenamesGameInternal,
  viewerId: string | null
): CodenamesState {
  if (game.status === "teamSetup") {
    return { status: "teamSetup", ...rosterFields(game) };
  }
  const showKey = game.status === "finished" || viewerIsCodeMaster(game, viewerId);
  const cards = projectCards(game, showKey);
  const log = game.activityLog.map((entry) => ({ ...entry }));
  if (game.status === "finished") {
    return {
      status: "finished",
      ...rosterFields(game),
      cards,
      startingTeam: game.startingTeam ?? "red",
      winner: game.winner ?? "red",
      winReason: game.winReason ?? "agents",
      winnerPoints: game.winnerPoints,
      activityLog: log
    };
  }
  return {
    status: game.status,
    ...rosterFields(game),
    cards,
    startingTeam: game.startingTeam ?? "red",
    activeTeam: game.activeTeam ?? game.startingTeam ?? "red",
    currentClue: game.currentClue ? { ...game.currentClue } : null,
    guessesRemaining: game.guessesRemaining,
    guessesMade: game.guessesMade,
    selectedCardId: game.selectedCardId,
    activityLog: log
  };
}

const requireRoster = (game: CodenamesGameInternal, activeIds: readonly string[]): void => {
  if (!game.redCodeMasterId || !game.blueCodeMasterId) {
    throw new Error("Each team needs a code master from that team.");
  }
  validateCodenamesRoster({
    activeIds,
    redIds: game.redIds,
    blueIds: game.blueIds,
    redCodeMasterId: game.redCodeMasterId,
    blueCodeMasterId: game.blueCodeMasterId
  });
};

export function codenamesSetRoster(
  game: CodenamesGameInternal,
  input: {
    activeIds: readonly string[];
    redIds: readonly string[];
    blueIds: readonly string[];
    redCodeMasterId: string;
    blueCodeMasterId: string;
  }
): void {
  if (game.status !== "teamSetup") {
    throw new Error("Teams can only be set during Codenames setup.");
  }
  validateCodenamesRoster(input);
  game.redIds = [...input.redIds];
  game.blueIds = [...input.blueIds];
  game.redCodeMasterId = input.redCodeMasterId;
  game.blueCodeMasterId = input.blueCodeMasterId;
}

const dealBoard = (game: CodenamesGameInternal, rng: () => number): void => {
  const words = pickCodenamesWords(CODENAMES_BOARD_SIZE, rng);
  if (words.length !== CODENAMES_BOARD_SIZE) {
    throw new Error("Not enough Codenames words to deal a board.");
  }
  const startingTeam: CodenamesTeam = rng() < 0.5 ? "red" : "blue";
  const key = buildCodenamesKey(startingTeam, rng);
  game.cards = words.map((word, index) => ({
    id: nanoid(6),
    word,
    color: key[index]!,
    revealed: false
  }));
  game.startingTeam = startingTeam;
  game.activeTeam = startingTeam;
  game.status = "givingClue";
  game.currentClue = null;
  game.guessesRemaining = null;
  game.guessesMade = 0;
  game.selectedCardId = null;
  game.activityLog = [];
  game.winner = null;
  game.winReason = null;
  game.winnerPoints = 0;
  game.scoresApplied = false;
};

export function codenamesBeginPlay(
  game: CodenamesGameInternal,
  activeIds: readonly string[],
  rng: () => number = Math.random
): void {
  if (game.status !== "teamSetup") {
    throw new Error("Codenames has already started.");
  }
  requireRoster(game, activeIds);
  dealBoard(game, rng);
}

const passTurn = (game: CodenamesGameInternal, reason: "pass" | "limit" | "miss"): void => {
  const team = game.activeTeam;
  if (!team) {
    throw new Error("Nobody's turn is active.");
  }
  pushActivity(game, { kind: "turnEnd", team, reason });
  game.activeTeam = otherCodenamesTeam(team);
  game.status = "givingClue";
  game.currentClue = null;
  game.guessesRemaining = null;
  game.guessesMade = 0;
  game.selectedCardId = null;
};

const finishGame = (
  game: CodenamesGameInternal,
  winner: CodenamesTeam,
  reason: "agents" | "assassin"
): void => {
  game.status = "finished";
  game.winner = winner;
  game.winReason = reason;
  game.activeTeam = null;
  game.currentClue = null;
  game.guessesRemaining = null;
  game.selectedCardId = null;
  game.winnerPoints = codenamesWinPoints(game.cards, winner);
  pushActivity(game, { kind: "gameOver", winner, reason });
};

export function codenamesGiveClue(
  game: CodenamesGameInternal,
  participantId: string,
  word: string,
  count: CodenamesClueCount
): void {
  if (game.status !== "givingClue" || !game.activeTeam) {
    throw new Error("The code master cannot give a clue right now.");
  }
  if (teamOf(game, participantId) !== game.activeTeam || participantId !== codeMasterId(game, game.activeTeam)) {
    throw new Error("Only the active code master can give a clue.");
  }
  if (!isClueCount(count)) {
    throw new Error("Choose a number from 0 to 9, or unlimited.");
  }
  const validated = validateCodenamesClue(
    word,
    game.cards.map((card) => card.word)
  );
  if (!validated.ok) {
    throw new Error(validated.message);
  }
  game.currentClue = { word: validated.word, count };
  game.guessesRemaining = guessesAllowedForClue(count);
  game.guessesMade = 0;
  game.selectedCardId = null;
  game.status = "guessing";
  pushActivity(game, {
    kind: "clue",
    team: game.activeTeam,
    participantId,
    word: validated.word,
    count
  });
}

const assertGuesser = (game: CodenamesGameInternal, participantId: string): CodenamesTeam => {
  if (game.status !== "guessing" || !game.activeTeam) {
    throw new Error("Wait for a clue before choosing a card.");
  }
  const team = teamOf(game, participantId);
  if (team !== game.activeTeam) {
    throw new Error("It is not your team's turn.");
  }
  if (participantId === codeMasterId(game, team)) {
    throw new Error("The code master cannot guess.");
  }
  return team;
};

export function codenamesSelect(
  game: CodenamesGameInternal,
  participantId: string,
  cardId: string | null
): void {
  assertGuesser(game, participantId);
  if (cardId === null) {
    game.selectedCardId = null;
    return;
  }
  const card = game.cards.find((entry) => entry.id === cardId);
  if (!card) {
    throw new Error("That card is not on the board.");
  }
  if (card.revealed) {
    throw new Error("That card is already open.");
  }
  game.selectedCardId = card.id;
}

export function codenamesGuess(game: CodenamesGameInternal, participantId: string, cardId: string): void {
  const team = assertGuesser(game, participantId);
  if (game.selectedCardId !== cardId) {
    throw new Error("Highlight a card, then confirm it.");
  }
  const card = game.cards.find((entry) => entry.id === cardId);
  if (!card) {
    throw new Error("That card is not on the board.");
  }
  if (card.revealed) {
    throw new Error("That card is already open.");
  }
  card.revealed = true;
  game.selectedCardId = null;
  game.guessesMade += 1;
  if (typeof game.guessesRemaining === "number") {
    game.guessesRemaining = Math.max(0, game.guessesRemaining - 1);
  }
  const resolution = resolveCodenamesGuess(card.color, team, (side) => remainingCodenamesAgents(game.cards, side));
  pushActivity(game, {
    kind: "guess",
    team,
    participantId,
    word: card.word,
    color: card.color
  });
  if (resolution.type === "win") {
    finishGame(game, resolution.winner, resolution.reason);
    return;
  }
  if (resolution.type === "turnEnd") {
    passTurn(game, "miss");
    return;
  }
  if (game.guessesRemaining === 0) {
    passTurn(game, "limit");
  }
}

export function codenamesEndTurn(game: CodenamesGameInternal, participantId: string): void {
  if (game.status !== "guessing" || !game.activeTeam) {
    throw new Error("There is no turn to end.");
  }
  const team = teamOf(game, participantId);
  if (team !== game.activeTeam || participantId === codeMasterId(game, team)) {
    throw new Error("Only the guessing team can end the turn.");
  }
  if (!codenamesCanEndTurn(game.guessesMade)) {
    throw new Error("Guess at least one word before ending the turn.");
  }
  passTurn(game, "pass");
}

export function codenamesNewBoard(game: CodenamesGameInternal, rng: () => number = Math.random): void {
  if (game.status !== "finished") {
    throw new Error("Deal a new board after this one ends.");
  }
  dealBoard(game, rng);
}
