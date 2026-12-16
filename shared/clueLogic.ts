/** Pure Clue board and turn rules. The envelope never lives here. */

export const CLUE_MIN_PLAYERS = 3;
export const CLUE_MAX_PLAYERS = 6;

export const CLUE_SUSPECTS = [
  { id: "scarlet", name: "Miss Scarlet", color: "#c62828" },
  { id: "mustard", name: "Colonel Mustard", color: "#f9a825" },
  { id: "white", name: "Mrs. White", color: "#eceff1" },
  { id: "green", name: "Mr. Green", color: "#2e7d32" },
  { id: "peacock", name: "Mrs. Peacock", color: "#1565c0" },
  { id: "plum", name: "Professor Plum", color: "#6a1b9a" }
] as const;

export const CLUE_WEAPONS = [
  { id: "knife", name: "Knife" },
  { id: "candlestick", name: "Candlestick" },
  { id: "revolver", name: "Revolver" },
  { id: "rope", name: "Rope" },
  { id: "pipe", name: "Lead Pipe" },
  { id: "wrench", name: "Wrench" }
] as const;

export const CLUE_ROOMS = [
  { id: "study", name: "Study" },
  { id: "hall", name: "Hall" },
  { id: "lounge", name: "Lounge" },
  { id: "library", name: "Library" },
  { id: "billiard", name: "Billiard Room" },
  { id: "dining", name: "Dining Room" },
  { id: "conservatory", name: "Conservatory" },
  { id: "ballroom", name: "Ballroom" },
  { id: "kitchen", name: "Kitchen" }
] as const;

export type ClueSuspectId = (typeof CLUE_SUSPECTS)[number]["id"];
export type ClueWeaponId = (typeof CLUE_WEAPONS)[number]["id"];
export type ClueRoomId = (typeof CLUE_ROOMS)[number]["id"];
export type ClueCardId = `suspect:${ClueSuspectId}` | `weapon:${ClueWeaponId}` | `room:${ClueRoomId}`;

export const CLUE_SUSPECT_IDS = CLUE_SUSPECTS.map((suspect) => suspect.id) as [
  ClueSuspectId,
  ...ClueSuspectId[]
];
export const CLUE_WEAPON_IDS = CLUE_WEAPONS.map((weapon) => weapon.id) as [ClueWeaponId, ...ClueWeaponId[]];
export const CLUE_ROOM_IDS = CLUE_ROOMS.map((room) => room.id) as [ClueRoomId, ...ClueRoomId[]];

/** Miss Scarlet, then clockwise around the table. */
export const CLUE_TURN_ORDER: readonly ClueSuspectId[] = CLUE_SUSPECT_IDS;

export const CLUE_SECRET_PASSAGES: Partial<Record<ClueRoomId, ClueRoomId>> = {
  study: "kitchen",
  kitchen: "study",
  lounge: "conservatory",
  conservatory: "lounge"
};

export const CLUE_ROOM_FILLS: Record<ClueRoomId, string> = {
  study: "#6d4c41",
  hall: "#5c6bc0",
  lounge: "#8e24aa",
  library: "#2e7d32",
  billiard: "#1b5e20",
  dining: "#ef6c00",
  conservatory: "#00897b",
  ballroom: "#ad1457",
  kitchen: "#b45309"
};

const SUSPECT_NAMES = new Map(CLUE_SUSPECTS.map((suspect) => [suspect.id, suspect.name]));
const WEAPON_NAMES = new Map(CLUE_WEAPONS.map((weapon) => [weapon.id, weapon.name]));
const ROOM_NAMES = new Map(CLUE_ROOMS.map((room) => [room.id, room.name]));

const CARD_LABELS = new Map<string, string>();
for (const suspect of CLUE_SUSPECTS) CARD_LABELS.set(`suspect:${suspect.id}`, suspect.name);
for (const weapon of CLUE_WEAPONS) CARD_LABELS.set(`weapon:${weapon.id}`, weapon.name);
for (const room of CLUE_ROOMS) CARD_LABELS.set(`room:${room.id}`, room.name);

export function clueSuspectName(id: ClueSuspectId): string {
  return SUSPECT_NAMES.get(id) ?? id;
}

export function clueWeaponName(id: ClueWeaponId): string {
  return WEAPON_NAMES.get(id) ?? id;
}

export function clueRoomName(id: ClueRoomId): string {
  return ROOM_NAMES.get(id) ?? id;
}

export function clueCardLabel(card: string): string {
  return CARD_LABELS.get(card) ?? card;
}

export function isClueCardId(card: string): card is ClueCardId {
  return CARD_LABELS.has(card);
}

export function suspectCard(id: ClueSuspectId): ClueCardId {
  return `suspect:${id}`;
}

export function weaponCard(id: ClueWeaponId): ClueCardId {
  return `weapon:${id}`;
}

export function roomCard(id: ClueRoomId): ClueCardId {
  return `room:${id}`;
}

export type ClueLocation = { kind: "hall"; square: string } | { kind: "room"; room: ClueRoomId };

export type CluePlayPhase = "choose" | "moving" | "room" | "disprove" | "settled" | "afterSuggestion";

export type ClueCell = { kind: "hall" } | { kind: "room"; room: ClueRoomId } | { kind: "block" };

export type ClueDoor = { room: ClueRoomId; square: string };

export const CLUE_BOARD_WIDTH = 24;
export const CLUE_BOARD_HEIGHT = 25;

/**
 * Original mansion grid. `.` hallway, `#` case-file block, letters are rooms.
 * Corner passages: Study–Kitchen and Lounge–Conservatory.
 */
const CLUE_BOARD_ROWS = [
  "........................",
  ".SSSSSS.HHHHHHHH.LLLLLL.",
  ".SSSSSS.HHHHHHHH.LLLLLL.",
  ".SSSSSS.HHHHHHHH.LLLLLL.",
  ".SSSSSS.HHHHHHHH.LLLLLL.",
  ".SSSSSS.HHHHHHHH.LLLLLL.",
  ".SSSSSS.HHHHHHHH.LLLLLL.",
  "........................",
  ".RRRRRR..........DDDDDD.",
  ".RRRRRR..BBBBBB..DDDDDD.",
  ".RRRRRR..BBBBBB..DDDDDD.",
  ".RRRRRR..BBBBBB..DDDDDD.",
  ".RRRRRR..BBBBBB..DDDDDD.",
  ".RRRRRR....##....DDDDDD.",
  "...........##...........",
  ".CCCCCC.AAAAAAAA.KKKKKK.",
  ".CCCCCC.AAAAAAAA.KKKKKK.",
  ".CCCCCC.AAAAAAAA.KKKKKK.",
  ".CCCCCC.AAAAAAAA.KKKKKK.",
  ".CCCCCC.AAAAAAAA.KKKKKK.",
  ".CCCCCC.AAAAAAAA.KKKKKK.",
  ".CCCCCC.AAAAAAAA.KKKKKK.",
  "........................",
  "........................",
  "........................"
];

const ROOM_CHAR: Record<string, ClueRoomId> = {
  S: "study",
  H: "hall",
  L: "lounge",
  R: "library",
  B: "billiard",
  D: "dining",
  C: "conservatory",
  A: "ballroom",
  K: "kitchen"
};

export const CLUE_DOORS: readonly ClueDoor[] = [
  { room: "study", square: "4,7" },
  { room: "hall", square: "9,7" },
  { room: "hall", square: "12,7" },
  { room: "hall", square: "14,7" },
  { room: "lounge", square: "19,7" },
  { room: "library", square: "2,7" },
  { room: "library", square: "7,11" },
  { room: "billiard", square: "8,10" },
  { room: "billiard", square: "10,13" },
  { room: "dining", square: "16,10" },
  { room: "dining", square: "19,14" },
  { room: "conservatory", square: "3,14" },
  { room: "ballroom", square: "9,14" },
  { room: "ballroom", square: "14,14" },
  { room: "ballroom", square: "7,18" },
  { room: "ballroom", square: "16,18" },
  { room: "kitchen", square: "20,14" }
];

export const CLUE_STARTS: Record<ClueSuspectId, string> = {
  plum: "0,7",
  peacock: "0,14",
  green: "4,24",
  scarlet: "12,24",
  white: "23,16",
  mustard: "23,7"
};

const CELLS: ClueCell[][] = CLUE_BOARD_ROWS.map((row) =>
  [...row].map((ch) => {
    if (ch === ".") return { kind: "hall" as const };
    if (ch === "#") return { kind: "block" as const };
    const room = ROOM_CHAR[ch];
    if (!room) {
      throw new Error(`Unknown board cell ${ch}`);
    }
    return { kind: "room" as const, room };
  })
);

const DOORS_BY_ROOM = new Map<ClueRoomId, ClueDoor[]>();
for (const room of CLUE_ROOM_IDS) DOORS_BY_ROOM.set(room, []);
for (const door of CLUE_DOORS) DOORS_BY_ROOM.get(door.room)?.push(door);

const DOOR_ROOMS_BY_SQUARE = new Map<string, ClueRoomId[]>();
for (const door of CLUE_DOORS) {
  const list = DOOR_ROOMS_BY_SQUARE.get(door.square) ?? [];
  list.push(door.room);
  DOOR_ROOMS_BY_SQUARE.set(door.square, list);
}

export function squareId(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseSquare(id: string): { x: number; y: number } {
  const [xs, ys] = id.split(",");
  return { x: Number(xs), y: Number(ys) };
}

export function clueCell(x: number, y: number): ClueCell | null {
  return CELLS[y]?.[x] ?? null;
}

export function isHallway(square: string): boolean {
  const { x, y } = parseSquare(square);
  return clueCell(x, y)?.kind === "hall";
}

export function clueBoardProblems(): string[] {
  const problems: string[] = [];
  if (CLUE_BOARD_ROWS.length !== CLUE_BOARD_HEIGHT) {
    problems.push(`expected ${CLUE_BOARD_HEIGHT} rows`);
  }
  CLUE_BOARD_ROWS.forEach((row, y) => {
    if (row.length !== CLUE_BOARD_WIDTH) {
      problems.push(`row ${y} has length ${row.length}`);
    }
  });
  const expectedDoors: Record<ClueRoomId, number> = {
    study: 1,
    hall: 3,
    lounge: 1,
    library: 2,
    billiard: 2,
    dining: 2,
    conservatory: 1,
    ballroom: 4,
    kitchen: 1
  };
  for (const room of CLUE_ROOM_IDS) {
    const count = CLUE_DOORS.filter((door) => door.room === room).length;
    if (count !== expectedDoors[room]) {
      problems.push(`${room} has ${count} doors`);
    }
  }
  for (const door of CLUE_DOORS) {
    if (!isHallway(door.square)) {
      problems.push(`${door.room} door ${door.square} is not a hallway`);
    }
    const { x, y } = parseSquare(door.square);
    const touches = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ].some(([dx, dy]) => {
      const next = clueCell(x + dx, y + dy);
      return next?.kind === "room" && next.room === door.room;
    });
    if (!touches) {
      problems.push(`${door.room} door ${door.square} does not touch the room`);
    }
  }
  const starts = Object.values(CLUE_STARTS);
  if (new Set(starts).size !== starts.length) {
    problems.push("start squares overlap");
  }
  for (const square of starts) {
    if (!isHallway(square)) {
      problems.push(`start ${square} is not a hallway`);
    }
    if (DOOR_ROOMS_BY_SQUARE.has(square)) {
      problems.push(`start ${square} is a door`);
    }
  }
  if (CLUE_SECRET_PASSAGES.study !== "kitchen" || CLUE_SECRET_PASSAGES.kitchen !== "study") {
    problems.push("study and kitchen should connect");
  }
  if (CLUE_SECRET_PASSAGES.lounge !== "conservatory" || CLUE_SECRET_PASSAGES.conservatory !== "lounge") {
    problems.push("lounge and conservatory should connect");
  }
  return problems;
}

export function sameClueLocation(a: ClueLocation, b: ClueLocation): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "hall" && b.kind === "hall") return a.square === b.square;
  if (a.kind === "room" && b.kind === "room") return a.room === b.room;
  return false;
}

export function occupiedHallSquares(
  locations: Partial<Record<ClueSuspectId, ClueLocation>>,
  except?: ClueSuspectId
): Set<string> {
  const occupied = new Set<string>();
  for (const id of CLUE_SUSPECT_IDS) {
    if (id === except) continue;
    const location = locations[id];
    if (location?.kind === "hall") occupied.add(location.square);
  }
  return occupied;
}

function neighbors(location: ClueLocation, blocked: ReadonlySet<string>, forbiddenRoom: ClueRoomId | null): ClueLocation[] {
  if (location.kind === "room") {
    return (DOORS_BY_ROOM.get(location.room) ?? [])
      .filter((door) => !blocked.has(door.square))
      .map((door) => ({ kind: "hall" as const, square: door.square }));
  }
  const { x, y } = parseSquare(location.square);
  const next: ClueLocation[] = [];
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ]) {
    const id = squareId(x + dx, y + dy);
    if (isHallway(id) && !blocked.has(id)) {
      next.push({ kind: "hall", square: id });
    }
  }
  for (const room of DOOR_ROOMS_BY_SQUARE.get(location.square) ?? []) {
    if (room !== forbiddenRoom) {
      next.push({ kind: "room", room });
    }
  }
  return next;
}

/** Hall squares exactly `roll` steps away, plus any room entered on the way. */
export function clueDestinations(args: {
  from: ClueLocation;
  roll: number;
  occupied: ReadonlySet<string>;
}): ClueLocation[] {
  const roll = Math.max(0, Math.floor(args.roll));
  const forbiddenRoom = args.from.kind === "room" ? args.from.room : null;
  const rooms = new Set<ClueRoomId>();
  const halls = new Set<string>();
  type Node = { location: ClueLocation; steps: number; visited: ReadonlySet<string> };
  const startVisited = args.from.kind === "hall" ? new Set([args.from.square]) : new Set<string>();
  const queue: Node[] = [{ location: args.from, steps: 0, visited: startVisited }];

  while (queue.length > 0) {
    const node = queue.shift()!;
    if (node.steps >= roll) continue;
    for (const next of neighbors(node.location, args.occupied, forbiddenRoom)) {
      const steps = node.steps + 1;
      if (next.kind === "room") {
        if (steps <= roll) rooms.add(next.room);
        continue;
      }
      if (node.visited.has(next.square)) continue;
      const visited = new Set(node.visited);
      visited.add(next.square);
      if (steps === roll) halls.add(next.square);
      if (steps < roll) queue.push({ location: next, steps, visited });
    }
  }

  return [
    ...[...rooms].sort().map((room) => ({ kind: "room" as const, room })),
    ...[...halls].sort().map((square) => ({ kind: "hall" as const, square }))
  ];
}

export function clueHasHallMove(location: ClueLocation, occupied: ReadonlySet<string>): boolean {
  for (let roll = 1; roll <= 6; roll += 1) {
    if (clueDestinations({ from: location, roll, occupied }).length > 0) return true;
  }
  return false;
}

export function cluePlayerOrder(assignments: Partial<Record<ClueSuspectId, string | null>>): string[] {
  const order: string[] = [];
  for (const suspect of CLUE_TURN_ORDER) {
    const playerId = assignments[suspect];
    if (playerId) order.push(playerId);
  }
  return order;
}

/** Friday Fusion points for solving the case: one per detective in the game. */
export function clueWinPoints(playerCount: number): number {
  return Math.max(1, Math.floor(playerCount));
}

/**
 * Players asked to disprove after a suggestion, in turn order (next after the
 * suggester, wrapping until back to them). The first with a matching card shows.
 */
export function clueDisproveAskOrder(playerOrder: readonly string[], suggesterId: string): string[] {
  const start = playerOrder.indexOf(suggesterId);
  if (start < 0 || playerOrder.length < 2) return [];
  const order: string[] = [];
  for (let step = 1; step < playerOrder.length; step += 1) {
    const playerId = playerOrder[(start + step) % playerOrder.length];
    if (playerId) order.push(playerId);
  }
  return order;
}

export function clueCanSuggest(location: ClueLocation, maySuggest: boolean, phase: CluePlayPhase): boolean {
  return maySuggest && location.kind === "room" && (phase === "choose" || phase === "room");
}

export function clueCanAccuse(phase: CluePlayPhase, eliminated: boolean): boolean {
  if (eliminated) return false;
  return phase !== "disprove";
}

export type ClueTurnOptions = {
  canRoll: boolean;
  canPassage: boolean;
  passageTo: ClueRoomId | null;
  canSuggest: boolean;
  canAccuse: boolean;
  canEnd: boolean;
  legalMoves: ClueLocation[];
};

export function clueTurnOptions(input: {
  phase: CluePlayPhase;
  location: ClueLocation;
  occupied: ReadonlySet<string>;
  maySuggest: boolean;
  eliminated: boolean;
  isCurrent: boolean;
  dieRoll: number | null;
}): ClueTurnOptions {
  const passageTo =
    input.location.kind === "room" ? CLUE_SECRET_PASSAGES[input.location.room] ?? null : null;
  const active = input.isCurrent && !input.eliminated;
  const legalMoves =
    active && input.phase === "moving" && input.dieRoll != null
      ? clueDestinations({ from: input.location, roll: input.dieRoll, occupied: input.occupied })
      : [];
  const canRoll = active && input.phase === "choose" && clueHasHallMove(input.location, input.occupied);
  const canPassage = active && input.phase === "choose" && passageTo != null;
  const canSuggest = active && clueCanSuggest(input.location, input.maySuggest, input.phase);
  const canAccuse = active && clueCanAccuse(input.phase, input.eliminated);
  const canEnd =
    active &&
    (input.phase === "settled" ||
      input.phase === "room" ||
      input.phase === "afterSuggestion" ||
      (input.phase === "choose" && !canRoll && !canPassage && !canSuggest) ||
      (input.phase === "moving" && legalMoves.length === 0));
  return { canRoll, canPassage, passageTo: canPassage ? passageTo : null, canSuggest, canAccuse, canEnd, legalMoves };
}

export function clueCardMatchesSuggestion(
  card: ClueCardId,
  suggestion: { suspect: ClueSuspectId; weapon: ClueWeaponId; room: ClueRoomId }
): boolean {
  return (
    card === suspectCard(suggestion.suspect) ||
    card === weaponCard(suggestion.weapon) ||
    card === roomCard(suggestion.room)
  );
}

export function shuffleClue<T>(items: readonly T[], rng: () => number): T[] {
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
