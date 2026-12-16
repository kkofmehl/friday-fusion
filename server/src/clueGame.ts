import { nanoid } from "nanoid";
import type { ClueState } from "../../shared/contracts";
import {
  CLUE_MAX_PLAYERS,
  CLUE_MIN_PLAYERS,
  CLUE_ROOM_IDS,
  CLUE_STARTS,
  CLUE_SUSPECT_IDS,
  CLUE_WEAPON_IDS,
  type ClueCardId,
  type ClueLocation,
  type CluePlayPhase,
  type ClueRoomId,
  type ClueSuspectId,
  type ClueWeaponId,
  clueCardMatchesSuggestion,
  clueDestinations,
  cluePlayerOrder,
  clueRoomName,
  clueSuspectName,
  clueTurnOptions,
  clueWeaponName,
  clueWinPoints,
  isClueCardId,
  occupiedHallSquares,
  roomCard,
  sameClueLocation,
  shuffleClue,
  suspectCard,
  weaponCard
} from "../../shared/clueLogic";

const LOG_LIMIT = 40;

export type ClueEnvelope = {
  suspect: ClueSuspectId;
  weapon: ClueWeaponId;
  room: ClueRoomId;
};

type ClueSuggestion = {
  suspect: ClueSuspectId;
  weapon: ClueWeaponId;
  room: ClueRoomId;
  suggesterId: string;
  disproverId: string | null;
};

export type ClueGameInternal = {
  id: string;
  type: "clue";
  status: "claiming" | "playing" | "finished";
  phase: CluePlayPhase | null;
  playerIds: string[];
  assignments: Record<ClueSuspectId, string | null>;
  locations: Record<ClueSuspectId, ClueLocation>;
  weapons: Record<ClueWeaponId, ClueRoomId>;
  maySuggest: Record<ClueSuspectId, boolean>;
  hands: Record<string, ClueCardId[]>;
  known: Record<string, ClueCardId[]>;
  notes: Record<string, ClueCardId[]>;
  envelope: ClueEnvelope | null;
  eliminated: string[];
  currentParticipantId: string | null;
  dieRoll: number | null;
  suggestion: ClueSuggestion | null;
  reveal: { suggesterId: string; showerId: string; card: ClueCardId } | null;
  log: {
    id: string;
    text: string;
    participantId: string | null;
    suspectId: ClueSuspectId | null;
  }[];
  winnerId: string | null;
  unsolved: boolean;
  abandoned: boolean;
  winnerPoints: number;
  scoresApplied: boolean;
};

const emptySuspectMap = <T>(value: T): Record<ClueSuspectId, T> => {
  const out = {} as Record<ClueSuspectId, T>;
  for (const id of CLUE_SUSPECT_IDS) out[id] = value;
  return out;
};

function addLog(
  game: ClueGameInternal,
  text: string,
  actor?: { participantId: string; suspectId?: ClueSuspectId | null }
): void {
  const participantId = actor?.participantId ?? null;
  const suspectId =
    actor == null
      ? null
      : actor.suspectId !== undefined
        ? actor.suspectId
        : suspectFor(game, actor.participantId);
  game.log.push({ id: nanoid(8), text, participantId, suspectId });
  if (game.log.length > LOG_LIMIT) {
    game.log.splice(0, game.log.length - LOG_LIMIT);
  }
}

function suspectFor(game: ClueGameInternal, participantId: string): ClueSuspectId | null {
  for (const id of CLUE_SUSPECT_IDS) {
    if (game.assignments[id] === participantId) return id;
  }
  return null;
}

export function createClueGame(playerIds: string[], rng: () => number = Math.random): ClueGameInternal {
  if (playerIds.length < CLUE_MIN_PLAYERS || playerIds.length > CLUE_MAX_PLAYERS) {
    throw new Error("Clue needs three to six active players.");
  }
  const rooms = shuffleClue(CLUE_ROOM_IDS, rng);
  const weapons = {} as Record<ClueWeaponId, ClueRoomId>;
  CLUE_WEAPON_IDS.forEach((weapon, index) => {
    weapons[weapon] = rooms[index] ?? "hall";
  });
  const locations = {} as Record<ClueSuspectId, ClueLocation>;
  for (const id of CLUE_SUSPECT_IDS) {
    locations[id] = { kind: "hall", square: CLUE_STARTS[id] };
  }
  return {
    id: nanoid(6),
    type: "clue",
    status: "claiming",
    phase: null,
    playerIds: [...playerIds],
    assignments: emptySuspectMap<string | null>(null),
    locations,
    weapons,
    maySuggest: emptySuspectMap(false),
    hands: {},
    known: {},
    notes: {},
    envelope: null,
    eliminated: [],
    currentParticipantId: null,
    dieRoll: null,
    suggestion: null,
    reveal: null,
    log: [],
    winnerId: null,
    unsolved: false,
    abandoned: false,
    winnerPoints: 0,
    scoresApplied: false
  };
}

function isSuspectId(value: unknown): value is ClueSuspectId {
  return CLUE_SUSPECT_IDS.includes(value as ClueSuspectId);
}

function isWeaponId(value: unknown): value is ClueWeaponId {
  return CLUE_WEAPON_IDS.includes(value as ClueWeaponId);
}

function isRoomId(value: unknown): value is ClueRoomId {
  return CLUE_ROOM_IDS.includes(value as ClueRoomId);
}

function isLocation(value: unknown): value is ClueLocation {
  if (!value || typeof value !== "object") return false;
  const location = value as Partial<ClueLocation>;
  if (location.kind === "hall" && typeof location.square === "string") return true;
  if (location.kind === "room" && isRoomId(location.room)) return true;
  return false;
}

function readCards(value: unknown): ClueCardId[] {
  if (!Array.isArray(value)) return [];
  return value.filter((card): card is ClueCardId => typeof card === "string" && isClueCardId(card));
}

export function hydrateClueGame(raw: unknown): ClueGameInternal {
  const source = raw && typeof raw === "object" ? (raw as Partial<ClueGameInternal>) : {};
  const playerIds = Array.isArray(source.playerIds)
    ? source.playerIds.filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];
  const fallback = createClueGame(
    playerIds.length >= CLUE_MIN_PLAYERS && playerIds.length <= CLUE_MAX_PLAYERS
      ? playerIds
      : ["missing-a", "missing-b", "missing-c"]
  );
  fallback.id = typeof source.id === "string" && source.id ? source.id : fallback.id;
  if (playerIds.length >= CLUE_MIN_PLAYERS && playerIds.length <= CLUE_MAX_PLAYERS) {
    fallback.playerIds = playerIds;
  }
  for (const id of CLUE_SUSPECT_IDS) {
    const assigned = source.assignments?.[id];
    fallback.assignments[id] = typeof assigned === "string" && assigned ? assigned : null;
    const location = source.locations?.[id];
    if (isLocation(location)) fallback.locations[id] = location;
    fallback.maySuggest[id] = source.maySuggest?.[id] === true;
  }
  for (const id of CLUE_WEAPON_IDS) {
    const room = source.weapons?.[id];
    if (isRoomId(room)) fallback.weapons[id] = room;
  }
  const hands: Record<string, ClueCardId[]> = {};
  const known: Record<string, ClueCardId[]> = {};
  const notes: Record<string, ClueCardId[]> = {};
  for (const playerId of fallback.playerIds) {
    hands[playerId] = readCards(source.hands?.[playerId]);
    known[playerId] = readCards(source.known?.[playerId]);
    notes[playerId] = readCards(source.notes?.[playerId]);
    for (const card of hands[playerId]) {
      if (!known[playerId].includes(card)) known[playerId].push(card);
    }
  }
  fallback.hands = hands;
  fallback.known = known;
  fallback.notes = notes;
  const envelope = source.envelope;
  fallback.envelope =
    envelope && isSuspectId(envelope.suspect) && isWeaponId(envelope.weapon) && isRoomId(envelope.room)
      ? { suspect: envelope.suspect, weapon: envelope.weapon, room: envelope.room }
      : null;
  fallback.eliminated = Array.isArray(source.eliminated)
    ? source.eliminated.filter((id): id is string => typeof id === "string")
    : [];
  fallback.currentParticipantId =
    typeof source.currentParticipantId === "string" ? source.currentParticipantId : null;
  fallback.dieRoll =
    typeof source.dieRoll === "number" && source.dieRoll >= 1 && source.dieRoll <= 6 ? Math.floor(source.dieRoll) : null;
  const suggestion = source.suggestion;
  fallback.suggestion =
    suggestion &&
    isSuspectId(suggestion.suspect) &&
    isWeaponId(suggestion.weapon) &&
    isRoomId(suggestion.room) &&
    typeof suggestion.suggesterId === "string"
      ? {
          suspect: suggestion.suspect,
          weapon: suggestion.weapon,
          room: suggestion.room,
          suggesterId: suggestion.suggesterId,
          disproverId: typeof suggestion.disproverId === "string" ? suggestion.disproverId : null
        }
      : null;
  const reveal = source.reveal;
  fallback.reveal =
    reveal &&
    typeof reveal.suggesterId === "string" &&
    typeof reveal.showerId === "string" &&
    typeof reveal.card === "string" &&
    isClueCardId(reveal.card)
      ? { suggesterId: reveal.suggesterId, showerId: reveal.showerId, card: reveal.card }
      : null;
  fallback.log = Array.isArray(source.log)
    ? source.log
        .filter((entry) => entry && typeof entry.text === "string")
        .map((entry) => ({
          id: typeof entry.id === "string" && entry.id ? entry.id : nanoid(8),
          text: entry.text,
          participantId: typeof entry.participantId === "string" ? entry.participantId : null,
          suspectId: isSuspectId(entry.suspectId) ? entry.suspectId : null
        }))
        .slice(-LOG_LIMIT)
    : [];
  const status = source.status === "playing" || source.status === "finished" ? source.status : "claiming";
  fallback.status = status === "playing" && !fallback.envelope ? "claiming" : status;
  fallback.phase =
    fallback.status === "playing" &&
    (source.phase === "choose" ||
      source.phase === "moving" ||
      source.phase === "room" ||
      source.phase === "disprove" ||
      source.phase === "settled" ||
      source.phase === "afterSuggestion")
      ? source.phase
      : null;
  fallback.winnerId = typeof source.winnerId === "string" ? source.winnerId : null;
  fallback.unsolved = source.unsolved === true;
  fallback.abandoned = source.abandoned === true;
  fallback.winnerPoints =
    typeof source.winnerPoints === "number" && source.winnerPoints > 0
      ? Math.floor(source.winnerPoints)
      : 0;
  fallback.scoresApplied = source.scoresApplied === true;
  return fallback;
}

function dealCards(playerIds: readonly string[], rng: () => number): { envelope: ClueEnvelope; hands: Record<string, ClueCardId[]> } {
  const suspects = shuffleClue(CLUE_SUSPECT_IDS, rng);
  const weapons = shuffleClue(CLUE_WEAPON_IDS, rng);
  const rooms = shuffleClue(CLUE_ROOM_IDS, rng);
  const envelope: ClueEnvelope = {
    suspect: suspects[0] ?? "scarlet",
    weapon: weapons[0] ?? "knife",
    room: rooms[0] ?? "hall"
  };
  const deck = shuffleClue(
    [
      ...suspects.slice(1).map((id) => suspectCard(id)),
      ...weapons.slice(1).map((id) => weaponCard(id)),
      ...rooms.slice(1).map((id) => roomCard(id))
    ],
    rng
  );
  const hands: Record<string, ClueCardId[]> = {};
  for (const playerId of playerIds) hands[playerId] = [];
  deck.forEach((card, index) => {
    const playerId = playerIds[index % playerIds.length];
    if (playerId) hands[playerId]?.push(card);
  });
  return { envelope, hands };
}

function beginPlay(game: ClueGameInternal, rng: () => number): void {
  const order = cluePlayerOrder(game.assignments);
  if (order.length < CLUE_MIN_PLAYERS) {
    throw new Error("Clue needs three to six active players.");
  }
  const dealt = dealCards(order, rng);
  game.envelope = dealt.envelope;
  game.hands = dealt.hands;
  game.known = {};
  game.notes = {};
  for (const playerId of order) {
    game.known[playerId] = [...(dealt.hands[playerId] ?? [])];
    game.notes[playerId] = game.notes[playerId] ?? [];
  }
  game.status = "playing";
  game.phase = "choose";
  game.currentParticipantId = order[0] ?? null;
  game.dieRoll = null;
  game.suggestion = null;
  game.reveal = null;
  game.eliminated = [];
  game.winnerId = null;
  game.unsolved = false;
  game.abandoned = false;
  game.winnerPoints = 0;
  game.scoresApplied = false;
  game.maySuggest = emptySuspectMap(false);
  if (game.currentParticipantId) {
    addLog(game, "goes first.", { participantId: game.currentParticipantId });
  } else {
    addLog(game, "The first detective goes first.");
  }
}

export function clueClaim(
  game: ClueGameInternal,
  participantId: string,
  suspectId: ClueSuspectId,
  rng: () => number = Math.random
): void {
  if (game.status !== "claiming") throw new Error("Suspects are already dealt.");
  if (!game.playerIds.includes(participantId)) throw new Error("You are not in this game.");
  if (!isSuspectId(suspectId)) throw new Error("Unknown suspect.");
  if (game.assignments[suspectId]) throw new Error("That suspect is already taken.");
  if (suspectFor(game, participantId)) throw new Error("You already have a suspect.");
  game.assignments[suspectId] = participantId;
  if (game.playerIds.every((id) => suspectFor(game, id))) {
    beginPlay(game, rng);
  }
}

export function clueAssignRemaining(game: ClueGameInternal, rng: () => number = Math.random): void {
  if (game.status !== "claiming") throw new Error("The case has already started.");
  const open = shuffleClue(
    CLUE_SUSPECT_IDS.filter((id) => !game.assignments[id]),
    rng
  );
  let index = 0;
  for (const playerId of game.playerIds) {
    if (suspectFor(game, playerId)) continue;
    const suspect = open[index];
    index += 1;
    if (!suspect) throw new Error("Not enough suspects for the table.");
    game.assignments[suspect] = playerId;
  }
  beginPlay(game, rng);
}

function requireCurrent(game: ClueGameInternal, participantId: string): ClueSuspectId {
  if (game.status !== "playing" || !game.phase) throw new Error("The case is not in play.");
  if (game.currentParticipantId !== participantId) throw new Error("Not your turn.");
  if (game.eliminated.includes(participantId)) throw new Error("You are out of the investigation.");
  const suspect = suspectFor(game, participantId);
  if (!suspect) throw new Error("You do not have a suspect.");
  return suspect;
}

function turnOptions(game: ClueGameInternal, suspect: ClueSuspectId) {
  return clueTurnOptions({
    phase: game.phase ?? "choose",
    location: game.locations[suspect],
    occupied: occupiedHallSquares(game.locations, suspect),
    maySuggest: game.maySuggest[suspect] === true,
    eliminated: false,
    isCurrent: true,
    dieRoll: game.dieRoll
  });
}

function activePlayers(game: ClueGameInternal): string[] {
  return cluePlayerOrder(game.assignments).filter((id) => !game.eliminated.includes(id));
}

function advanceTurn(game: ClueGameInternal): void {
  const order = cluePlayerOrder(game.assignments);
  const remaining = activePlayers(game);
  if (remaining.length === 0) {
    finishUnsolved(game);
    return;
  }
  const start = Math.max(0, order.indexOf(game.currentParticipantId ?? ""));
  let next = remaining[0] ?? null;
  for (let step = 1; step <= order.length; step += 1) {
    const candidate = order[(start + step) % order.length];
    if (candidate && !game.eliminated.includes(candidate)) {
      next = candidate;
      break;
    }
  }
  game.currentParticipantId = next;
  game.phase = "choose";
  game.dieRoll = null;
  game.suggestion = null;
  game.reveal = null;
}

function finishUnsolved(game: ClueGameInternal): void {
  game.status = "finished";
  game.phase = null;
  game.winnerId = null;
  game.unsolved = true;
  game.abandoned = false;
  game.winnerPoints = 0;
  game.dieRoll = null;
  game.suggestion = null;
  game.reveal = null;
  addLog(game, "Everyone accused wrongly. The case goes unsolved.");
}

function finishAbandoned(game: ClueGameInternal): void {
  game.status = "finished";
  game.phase = null;
  game.winnerId = null;
  game.unsolved = true;
  game.abandoned = true;
  game.winnerPoints = 0;
  game.dieRoll = null;
  game.suggestion = null;
  game.reveal = null;
  addLog(game, "Too few detectives remain. The case file is opened.");
}

function clearPlayerAssignment(game: ClueGameInternal, participantId: string): void {
  for (const id of CLUE_SUSPECT_IDS) {
    if (game.assignments[id] === participantId) {
      game.assignments[id] = null;
    }
  }
}

function redistributeHand(
  game: ClueGameInternal,
  cards: readonly ClueCardId[],
  recipients: readonly string[],
  rng: () => number
): void {
  if (cards.length === 0 || recipients.length === 0) return;
  const shuffled = shuffleClue(cards, rng);
  for (const card of shuffled) {
    const pick = Math.min(recipients.length - 1, Math.max(0, Math.floor(rng() * recipients.length)));
    const recipient = recipients[pick];
    if (!recipient) continue;
    const hand = game.hands[recipient] ?? [];
    hand.push(card);
    game.hands[recipient] = hand;
    const known = game.known[recipient] ?? [];
    if (!known.includes(card)) known.push(card);
    game.known[recipient] = known;
  }
}

/**
 * Drop a player mid-case: deal their cards randomly to whoever remains.
 * With fewer than three detectives left, the case ends with no winner.
 */
export function clueRemovePlayer(
  game: ClueGameInternal,
  participantId: string,
  rng: () => number = Math.random
): { clearGame: boolean } {
  if (!game.playerIds.includes(participantId)) {
    return { clearGame: false };
  }

  const wasCurrent = game.currentParticipantId === participantId;
  const wasDisprover =
    game.phase === "disprove" && game.suggestion?.disproverId === participantId;
  const wasSuggester = game.suggestion?.suggesterId === participantId;
  const pendingSuggestion =
    wasDisprover && game.suggestion ? { ...game.suggestion, disproverId: null } : null;
  const cards = [...(game.hands[participantId] ?? [])];
  const previousOrder = cluePlayerOrder(game.assignments);
  const leaveIndex = previousOrder.indexOf(participantId);

  clearPlayerAssignment(game, participantId);
  game.playerIds = game.playerIds.filter((id) => id !== participantId);
  game.eliminated = game.eliminated.filter((id) => id !== participantId);
  delete game.hands[participantId];
  delete game.known[participantId];
  delete game.notes[participantId];

  if (game.status === "finished") {
    return { clearGame: false };
  }

  if (game.status === "claiming") {
    return { clearGame: game.playerIds.length < CLUE_MIN_PLAYERS };
  }

  const remaining = cluePlayerOrder(game.assignments);
  redistributeHand(game, cards, remaining, rng);
  addLog(game, "A detective left. Their cards were dealt to the remaining players.");

  if (remaining.length < CLUE_MIN_PLAYERS) {
    finishAbandoned(game);
    return { clearGame: false };
  }

  if (wasSuggester) {
    game.suggestion = null;
    game.reveal = null;
    if (game.phase === "disprove" || game.phase === "afterSuggestion") {
      game.phase = "choose";
      game.dieRoll = null;
    }
  } else if (pendingSuggestion) {
    askForDisproof(game, pendingSuggestion);
  }

  const currentStillSeated =
    game.currentParticipantId != null && remaining.includes(game.currentParticipantId);

  if (wasCurrent || !currentStillSeated) {
    const start = leaveIndex >= 0 ? leaveIndex : Math.max(0, previousOrder.indexOf(game.currentParticipantId ?? ""));
    let next = remaining[0] ?? null;
    for (let step = 1; step <= previousOrder.length; step += 1) {
      const candidate = previousOrder[(start + step) % previousOrder.length];
      if (candidate && remaining.includes(candidate) && !game.eliminated.includes(candidate)) {
        next = candidate;
        break;
      }
    }
    game.currentParticipantId = next;
    if (game.phase !== "disprove") {
      game.phase = "choose";
      game.dieRoll = null;
      if (wasSuggester || !pendingSuggestion) {
        game.suggestion = null;
        game.reveal = null;
      }
    }
  }

  return { clearGame: false };
}

export function clueRoll(game: ClueGameInternal, participantId: string, rng: () => number = Math.random): void {
  const suspect = requireCurrent(game, participantId);
  const options = turnOptions(game, suspect);
  if (!options.canRoll) throw new Error("You cannot roll right now.");
  game.maySuggest[suspect] = false;
  game.dieRoll = 1 + Math.floor(rng() * 6);
  game.phase = "moving";
  game.reveal = null;
}

export function clueMove(game: ClueGameInternal, participantId: string, location: ClueLocation): void {
  const suspect = requireCurrent(game, participantId);
  if (game.phase !== "moving" || game.dieRoll == null) throw new Error("Roll before you move.");
  const options = turnOptions(game, suspect);
  if (!options.legalMoves.some((move) => sameClueLocation(move, location))) {
    throw new Error("That move isn't legal.");
  }
  game.locations[suspect] = location;
  game.dieRoll = null;
  if (location.kind === "room") {
    game.phase = "room";
    game.maySuggest[suspect] = true;
  } else {
    game.phase = "settled";
    game.maySuggest[suspect] = false;
  }
}

export function cluePassage(game: ClueGameInternal, participantId: string): void {
  const suspect = requireCurrent(game, participantId);
  const options = turnOptions(game, suspect);
  if (!options.canPassage || !options.passageTo) throw new Error("No secret passage from here.");
  const destination = options.passageTo;
  game.locations[suspect] = { kind: "room", room: destination };
  game.phase = "room";
  game.maySuggest[suspect] = true;
  game.dieRoll = null;
  game.reveal = null;
  addLog(game, `took the secret passage to the ${clueRoomName(destination)}.`, {
    participantId,
    suspectId: suspect
  });
}

function matchingCards(game: ClueGameInternal, participantId: string, suggestion: ClueSuggestion): ClueCardId[] {
  return (game.hands[participantId] ?? []).filter((card) => clueCardMatchesSuggestion(card, suggestion));
}

function askForDisproof(game: ClueGameInternal, suggestion: ClueSuggestion): void {
  const order = cluePlayerOrder(game.assignments);
  const start = order.indexOf(suggestion.suggesterId);
  for (let step = 1; step < order.length; step += 1) {
    const playerId = order[(start + step) % order.length];
    if (!playerId) continue;
    const matches = matchingCards(game, playerId, suggestion);
    if (matches.length === 0) {
      addLog(game, "could not show a card.", { participantId: playerId });
      continue;
    }
    suggestion.disproverId = playerId;
    game.suggestion = suggestion;
    game.phase = "disprove";
    return;
  }
  game.suggestion = { ...suggestion, disproverId: null };
  game.phase = "afterSuggestion";
  addLog(game, "Nobody could show a card.");
}

export function clueSuggest(
  game: ClueGameInternal,
  participantId: string,
  suspectId: ClueSuspectId,
  weaponId: ClueWeaponId
): void {
  const suspect = requireCurrent(game, participantId);
  const options = turnOptions(game, suspect);
  if (!options.canSuggest) throw new Error("You cannot make a suggestion right now.");
  const location = game.locations[suspect];
  if (location.kind !== "room") throw new Error("A suggestion has to be about the room you are in.");
  if (!isSuspectId(suspectId) || !isWeaponId(weaponId)) throw new Error("Unknown suspect or weapon.");
  const room = location.room;
  const previous = game.locations[suspectId];
  game.locations[suspectId] = { kind: "room", room };
  const movedPlayer = game.assignments[suspectId];
  const changed = previous.kind !== "room" || previous.room !== room;
  if (movedPlayer && movedPlayer !== participantId && changed && !game.eliminated.includes(movedPlayer)) {
    game.maySuggest[suspectId] = true;
  }
  game.weapons[weaponId] = room;
  game.maySuggest[suspect] = false;
  game.reveal = null;
  const suggestion: ClueSuggestion = {
    suspect: suspectId,
    weapon: weaponId,
    room,
    suggesterId: participantId,
    disproverId: null
  };
  addLog(
    game,
    `suggested ${clueSuspectName(suspectId)} with the ${clueWeaponName(weaponId)} in the ${clueRoomName(room)}.`,
    { participantId, suspectId: suspect }
  );
  askForDisproof(game, suggestion);
}

export function clueShow(game: ClueGameInternal, participantId: string, cardId: string): void {
  if (game.status !== "playing" || game.phase !== "disprove" || !game.suggestion) {
    throw new Error("Nobody is waiting for a card.");
  }
  if (game.suggestion.disproverId !== participantId) throw new Error("You don't have a card to show.");
  if (!isClueCardId(cardId) || !matchingCards(game, participantId, game.suggestion).includes(cardId)) {
    throw new Error("Show one of the cards they named.");
  }
  const suggesterId = game.suggestion.suggesterId;
  const known = game.known[suggesterId] ?? [];
  if (!known.includes(cardId)) known.push(cardId);
  game.known[suggesterId] = known;
  game.reveal = { suggesterId, showerId: participantId, card: cardId };
  addLog(game, "showed a card.", { participantId });
  game.suggestion = { ...game.suggestion, disproverId: null };
  game.phase = "afterSuggestion";
}

export function clueAccuse(
  game: ClueGameInternal,
  participantId: string,
  suspectId: ClueSuspectId,
  weaponId: ClueWeaponId,
  roomId: ClueRoomId
): void {
  const suspect = requireCurrent(game, participantId);
  const options = turnOptions(game, suspect);
  if (!options.canAccuse) throw new Error("You cannot make an accusation right now.");
  if (!game.envelope) throw new Error("The case file is empty.");
  if (!isSuspectId(suspectId) || !isWeaponId(weaponId) || !isRoomId(roomId)) {
    throw new Error("Unknown suspect, weapon, or room.");
  }
  const statement = `accused ${clueSuspectName(suspectId)} with the ${clueWeaponName(weaponId)} in the ${clueRoomName(roomId)}.`;
  const correct =
    game.envelope.suspect === suspectId &&
    game.envelope.weapon === weaponId &&
    game.envelope.room === roomId;
  game.suggestion = null;
  game.dieRoll = null;
  game.reveal = null;
  if (correct) {
    addLog(game, `${statement} That was the solution.`, { participantId, suspectId: suspect });
    game.status = "finished";
    game.phase = null;
    game.winnerId = participantId;
    game.unsolved = false;
    game.abandoned = false;
    game.winnerPoints = clueWinPoints(game.playerIds.length);
    return;
  }
  addLog(game, `${statement} The accusation was wrong.`, { participantId, suspectId: suspect });
  if (!game.eliminated.includes(participantId)) game.eliminated.push(participantId);
  if (activePlayers(game).length === 0) {
    finishUnsolved(game);
    return;
  }
  advanceTurn(game);
}

export function clueEndTurn(game: ClueGameInternal, participantId: string): void {
  const suspect = requireCurrent(game, participantId);
  const options = turnOptions(game, suspect);
  if (!options.canEnd) throw new Error("You cannot end your turn yet.");
  game.maySuggest[suspect] = false;
  advanceTurn(game);
}

export function clueNote(game: ClueGameInternal, participantId: string, cardId: string, checked: boolean): void {
  if (!game.playerIds.includes(participantId)) throw new Error("You are not in this game.");
  if (!isClueCardId(cardId)) throw new Error("Unknown card.");
  const known = new Set(game.known[participantId] ?? []);
  if (known.has(cardId)) throw new Error("That card is already marked from your hand or a showing.");
  const notes = new Set(game.notes[participantId] ?? []);
  if (checked) notes.add(cardId);
  else notes.delete(cardId);
  game.notes[participantId] = [...notes];
}

export function applyClueScores(participants: { id: string; score: number }[], game: ClueGameInternal): void {
  if (game.status !== "finished" || game.scoresApplied || !game.winnerId) return;
  const winner = participants.find((participant) => participant.id === game.winnerId);
  if (winner) winner.score += game.winnerPoints;
  game.scoresApplied = true;
}

export function toPublicClueState(game: ClueGameInternal, viewerParticipantId: string | null): ClueState {
  const currentSuspect = game.currentParticipantId ? suspectFor(game, game.currentParticipantId) : null;
  const legalMoves =
    game.status === "playing" && game.phase === "moving" && game.dieRoll != null && currentSuspect
      ? clueDestinations({
          from: game.locations[currentSuspect],
          roll: game.dieRoll,
          occupied: occupiedHallSquares(game.locations, currentSuspect)
        })
      : [];
  const suggestion = game.suggestion;
  const disproverId = game.phase === "disprove" ? suggestion?.disproverId ?? null : null;
  const viewer = viewerParticipantId ?? "";
  const matching =
    disproverId && disproverId === viewer && suggestion ? matchingCards(game, viewer, suggestion) : [];
  const reveal = game.reveal;
  const shownCard =
    reveal && (reveal.suggesterId === viewer || reveal.showerId === viewer) ? reveal.card : null;
  const handCounts: Record<string, number> = {};
  for (const playerId of game.playerIds) {
    handCounts[playerId] = game.hands[playerId]?.length ?? 0;
  }
  return {
    status: game.status,
    phase: game.status === "playing" ? game.phase : null,
    suspects: CLUE_SUSPECT_IDS.map((id) => ({
      id,
      participantId: game.assignments[id],
      location: game.locations[id],
      maySuggest: game.maySuggest[id] === true
    })),
    weapons: CLUE_WEAPON_IDS.map((id) => ({ id, room: game.weapons[id] })),
    mySuspectId: viewer ? suspectFor(game, viewer) : null,
    myHand: viewer ? [...(game.hands[viewer] ?? [])] : [],
    myKnown: viewer ? [...(game.known[viewer] ?? [])] : [],
    myNotes: viewer ? [...(game.notes[viewer] ?? [])] : [],
    handCounts,
    log: game.log.map((entry) => ({ ...entry })),
    currentParticipantId: game.currentParticipantId,
    dieRoll: game.dieRoll,
    legalMoves,
    suggestion: suggestion
      ? {
          suspect: suggestion.suspect,
          weapon: suggestion.weapon,
          room: suggestion.room,
          suggesterId: suggestion.suggesterId
        }
      : null,
    disproverId,
    matchingCards: matching,
    shownCard,
    eliminatedParticipantIds: [...game.eliminated],
    solution: game.status === "finished" && game.envelope ? { ...game.envelope } : null,
    winnerId: game.winnerId,
    unsolved: game.unsolved,
    abandoned: game.abandoned,
    winnerPoints: game.winnerPoints,
    playerOrder: cluePlayerOrder(game.assignments)
  };
}
