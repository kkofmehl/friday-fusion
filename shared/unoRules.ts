import type { UnoActiveColor, UnoCard, UnoMode, UnoRank } from "./contracts";

const ranksEqual = (a: UnoCard["rank"], b: UnoCard["rank"]): boolean => a === b;

export const handHasMatchingColor = (
  hand: UnoCard[],
  activeColor: UnoActiveColor,
  excludeCardId?: string
): boolean =>
  hand.some((c) => c.id !== excludeCardId && c.color !== "wild" && c.color === activeColor);

export const isUnoWildRank = (rank: UnoRank): boolean =>
  rank === "wild" ||
  rank === "wildDrawFour" ||
  rank === "wildReverseDrawFour" ||
  rank === "wildDrawSix" ||
  rank === "wildDrawTen" ||
  rank === "wildColorRoulette";

/** Wilds that set active color when played. Color Roulette defers the color choice to the next player. */
export const unoCardRequiresChosenColor = (card: UnoCard): boolean =>
  isUnoWildRank(card.rank) && card.rank !== "wildColorRoulette";

/** Draw-card penalty value for stacking; 0 if not a stackable draw card. */
export const unoDrawCardValue = (rank: UnoRank): number => {
  switch (rank) {
    case "drawTwo":
      return 2;
    case "drawFour":
    case "wildDrawFour":
    case "wildReverseDrawFour":
      return 4;
    case "wildDrawSix":
      return 6;
    case "wildDrawTen":
      return 10;
    default:
      return 0;
  }
};

export const unoCanStackDrawCard = (card: UnoCard, pendingDrawMinValue: number): boolean => {
  if (pendingDrawMinValue <= 0) {
    return false;
  }
  const value = unoDrawCardValue(card.rank);
  return value >= pendingDrawMinValue;
};

/** Whether `handCard` can be legally played on top of `topDiscard` with current `activeColor`. */
export const unoCanPlayCard = (
  handCard: UnoCard,
  topDiscard: UnoCard,
  activeColor: UnoActiveColor,
  fullHand: UnoCard[],
  mode: UnoMode = "classic"
): boolean => {
  if (mode === "classic" && handCard.rank === "wildDrawFour") {
    return !handHasMatchingColor(fullHand, activeColor, handCard.id);
  }
  if (isUnoWildRank(handCard.rank)) {
    return true;
  }
  if (handCard.color !== "wild" && handCard.color === activeColor) {
    return true;
  }
  if (topDiscard.color !== "wild") {
    if (ranksEqual(handCard.rank, topDiscard.rank)) {
      return true;
    }
  } else if (mode === "noMercy" && isUnoWildRank(topDiscard.rank) && ranksEqual(handCard.rank, topDiscard.rank)) {
    // Matching symbol after a wild that set activeColor is already covered by color;
    // same-rank match against a wild top is not needed for colored cards.
  }
  return false;
};

/**
 * Whether the current player may play this card given optional pending draw stack (No Mercy)
 * and optional forced post-draw card (`pendingDrawnCardId`).
 * When a stack is open, only equal-or-higher draw cards are legal.
 * After drawing, only the drawn card may be played (classic pass, or No Mercy must-play).
 */
export const unoCanPlayCardOnTurn = (
  handCard: UnoCard,
  topDiscard: UnoCard,
  activeColor: UnoActiveColor,
  fullHand: UnoCard[],
  mode: UnoMode,
  pendingDrawAmount: number,
  pendingDrawMinValue: number,
  pendingDrawnCardId: string | null = null
): boolean => {
  if (pendingDrawnCardId !== null && handCard.id !== pendingDrawnCardId) {
    return false;
  }
  if (mode === "noMercy" && pendingDrawAmount > 0) {
    return unoCanStackDrawCard(handCard, pendingDrawMinValue);
  }
  return unoCanPlayCard(handCard, topDiscard, activeColor, fullHand, mode);
};

export const normPlayerIndex = (idx: number, n: number): number => ((idx % n) + n) % n;

/** Advance turn after a card was played by the player at `currentPlayerIndex` (before advance). */
export const advanceTurnAfterPlay = (
  playerOrder: string[],
  currentPlayerIndex: number,
  direction: 1 | -1,
  playedRank: UnoCard["rank"],
  options?: {
    mode?: UnoMode;
    /** When true (No Mercy draw stack opened), advance one seat only — victim faces the stack. */
    openDrawStack?: boolean;
    eliminatedParticipantIds?: readonly string[];
  }
): { currentPlayerIndex: number; direction: 1 | -1 } => {
  const mode = options?.mode ?? "classic";
  const eliminated = new Set(options?.eliminatedParticipantIds ?? []);
  const n = playerOrder.length;
  let dir = direction;
  let idx = currentPlayerIndex;

  const advanceSkippingEliminated = (from: number, steps: number, stepDir: 1 | -1): number => {
    let i = from;
    let remaining = steps;
    let guard = 0;
    while (remaining > 0 && guard < n * 4) {
      guard += 1;
      i = normPlayerIndex(i + stepDir, n);
      const pid = playerOrder[i]!;
      if (!eliminated.has(pid)) {
        remaining -= 1;
      }
    }
    return i;
  };

  if (mode === "noMercy" && playedRank === "skipEveryone") {
    return { currentPlayerIndex: idx, direction: dir };
  }

  if (playedRank === "reverse" || playedRank === "wildReverseDrawFour") {
    dir = (dir * -1) as 1 | -1;
    const activeCount = playerOrder.filter((pid) => !eliminated.has(pid)).length;
    if (activeCount === 2) {
      // Reverse acts like skip / stay for 2 players; Wild Reverse Draw 4 still targets "next" in new direction (= self).
      if (playedRank === "wildReverseDrawFour" || options?.openDrawStack) {
        return { currentPlayerIndex: idx, direction: dir };
      }
      return { currentPlayerIndex: idx, direction: dir };
    }
    if (options?.openDrawStack || playedRank === "wildReverseDrawFour") {
      idx = advanceSkippingEliminated(idx, 1, dir);
      return { currentPlayerIndex: idx, direction: dir };
    }
    idx = advanceSkippingEliminated(idx, 1, dir);
    return { currentPlayerIndex: idx, direction: dir };
  }

  let steps = 1;
  if (mode === "classic") {
    if (playedRank === "skip" || playedRank === "drawTwo" || playedRank === "wildDrawFour") {
      steps = 2;
    }
  } else if (options?.openDrawStack) {
    steps = 1;
  } else if (playedRank === "skip") {
    steps = 2;
  } else if (
    playedRank === "drawTwo" ||
    playedRank === "drawFour" ||
    playedRank === "wildDrawSix" ||
    playedRank === "wildDrawTen" ||
    playedRank === "wildColorRoulette"
  ) {
    // Draw / roulette open a pending action for the next player — advance one.
    steps = 1;
  }

  idx = advanceSkippingEliminated(idx, steps, dir);
  return { currentPlayerIndex: idx, direction: dir };
};

/** Participant id `steps` ahead among non-eliminated players (1 = immediate next) in current direction. */
export const peekNextParticipantId = (
  playerOrder: string[],
  currentPlayerIndex: number,
  direction: 1 | -1,
  steps: number,
  eliminatedParticipantIds: readonly string[] = []
): string => {
  const n = playerOrder.length;
  const eliminated = new Set(eliminatedParticipantIds);
  let idx = currentPlayerIndex;
  let remaining = steps;
  let guard = 0;
  while (remaining > 0 && guard < n * 4) {
    guard += 1;
    idx = normPlayerIndex(idx + direction, n);
    const pid = playerOrder[idx]!;
    if (!eliminated.has(pid)) {
      remaining -= 1;
    }
  }
  return playerOrder[idx]!;
};

export const unoIsActionOrWildCard = (card: UnoCard): boolean =>
  typeof card.rank !== "number" || card.color === "wild";
