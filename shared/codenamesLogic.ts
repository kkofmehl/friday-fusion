/** Pure Codenames key, clue, and guess rules (no I/O). */

export type CodenamesTeam = "red" | "blue";
export type CodenamesColor = CodenamesTeam | "neutral" | "assassin";
/** 0–9, or unlimited guesses after the required first one. */
export type CodenamesClueCount = number | "unlimited";

export const CODENAMES_BOARD_SIZE = 25;
export const CODENAMES_MIN_PLAYERS = 4;
export const CODENAMES_ACTIVITY_LIMIT = 80;

export function otherCodenamesTeam(team: CodenamesTeam): CodenamesTeam {
  return team === "red" ? "blue" : "red";
}

export function shuffleCodenames<T>(items: readonly T[], rng: () => number): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const roll = rng();
    const j = Math.min(i, Math.max(0, Math.floor(roll * (i + 1))));
    const swap = next[i]!;
    next[i] = next[j]!;
    next[j] = swap;
  }
  return next;
}

/** 9 of the starting color, 8 of the other, 7 neutral, 1 assassin. */
export function buildCodenamesKey(
  startingTeam: CodenamesTeam,
  rng: () => number = Math.random
): CodenamesColor[] {
  const other = otherCodenamesTeam(startingTeam);
  const colors: CodenamesColor[] = [
    ...Array.from({ length: 9 }, () => startingTeam),
    ...Array.from({ length: 8 }, () => other),
    ...Array.from({ length: 7 }, () => "neutral" as const),
    "assassin"
  ];
  return shuffleCodenames(colors, rng);
}

export function codenamesLetters(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

export type CodenamesClueValidation = { ok: true; word: string } | { ok: false; message: string };

export function validateCodenamesClue(raw: string, boardWords: readonly string[]): CodenamesClueValidation {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: "Enter a one-word clue." };
  }
  if (/\s/.test(trimmed)) {
    return { ok: false, message: "The clue must be a single word." };
  }
  if (!/^[A-Za-z]+(?:[-'][A-Za-z]+)*$/.test(trimmed)) {
    return { ok: false, message: "Use letters only for the clue." };
  }
  const clueLetters = codenamesLetters(trimmed);
  if (!clueLetters) {
    return { ok: false, message: "Use letters only for the clue." };
  }
  for (const board of boardWords) {
    const boardLetters = codenamesLetters(board);
    if (!boardLetters) {
      continue;
    }
    if (clueLetters === boardLetters) {
      return { ok: false, message: "That clue matches a word on the board." };
    }
    if (
      clueLetters.length >= 4 &&
      boardLetters.length >= 4 &&
      (clueLetters.includes(boardLetters) || boardLetters.includes(clueLetters))
    ) {
      return { ok: false, message: "That clue overlaps a word on the board." };
    }
  }
  return { ok: true, word: trimmed };
}

/** Guessers may open up to this many cards. A clue of 0 still allows one guess. */
export function guessesAllowedForClue(count: CodenamesClueCount): number | "unlimited" {
  if (count === "unlimited") {
    return "unlimited";
  }
  return count + 1;
}

export function codenamesCanEndTurn(guessesMade: number): boolean {
  return guessesMade >= 1;
}

export type CodenamesGuessResolution =
  | { type: "continue" }
  | { type: "turnEnd" }
  | { type: "win"; winner: CodenamesTeam; reason: "agents" | "assassin" };

/** `remaining` is counted after the guessed card has been revealed. */
export function resolveCodenamesGuess(
  color: CodenamesColor,
  guessingTeam: CodenamesTeam,
  remaining: (team: CodenamesTeam) => number
): CodenamesGuessResolution {
  if (color === "assassin") {
    return { type: "win", winner: otherCodenamesTeam(guessingTeam), reason: "assassin" };
  }
  if (color === "neutral") {
    return { type: "turnEnd" };
  }
  if (color === guessingTeam) {
    if (remaining(guessingTeam) === 0) {
      return { type: "win", winner: guessingTeam, reason: "agents" };
    }
    return { type: "continue" };
  }
  if (remaining(color) === 0) {
    return { type: "win", winner: color, reason: "agents" };
  }
  return { type: "turnEnd" };
}

export function remainingCodenamesAgents(
  cards: readonly { color: CodenamesColor; revealed: boolean }[],
  team: CodenamesTeam
): number {
  return cards.filter((card) => card.color === team && !card.revealed).length;
}

/** Friday Fusion points for each winner: how many of the other team's agents are still covered. */
export function codenamesWinPoints(
  cards: readonly { color: CodenamesColor; revealed: boolean }[],
  winner: CodenamesTeam
): number {
  return remainingCodenamesAgents(cards, otherCodenamesTeam(winner));
}

export function validateCodenamesRoster(input: {
  activeIds: readonly string[];
  redIds: readonly string[];
  blueIds: readonly string[];
  redCodeMasterId: string;
  blueCodeMasterId: string;
}): void {
  const active = new Set(input.activeIds);
  const red = new Set(input.redIds);
  const blue = new Set(input.blueIds);
  if (red.size !== input.redIds.length || blue.size !== input.blueIds.length) {
    throw new Error("Each player can only be on a team once.");
  }
  for (const id of red) {
    if (blue.has(id)) {
      throw new Error("A player cannot be on both teams.");
    }
  }
  if (red.size + blue.size !== active.size) {
    throw new Error("Every active player must be on exactly one team.");
  }
  for (const id of active) {
    if (!red.has(id) && !blue.has(id)) {
      throw new Error("Every active player must be on exactly one team.");
    }
  }
  for (const id of [...red, ...blue]) {
    if (!active.has(id)) {
      throw new Error("Only active players can be on a team.");
    }
  }
  if (red.size < 2 || blue.size < 2) {
    throw new Error("Each team needs a code master and at least one guesser.");
  }
  if (!red.has(input.redCodeMasterId) || !blue.has(input.blueCodeMasterId)) {
    throw new Error("Each team needs a code master from that team.");
  }
}
