import type { UnoCard } from "../../shared/contracts";

export {
  advanceTurnAfterPlay,
  handHasMatchingColor,
  normPlayerIndex,
  peekNextParticipantId,
  unoCanPlayCard
} from "../../shared/unoRules";

export const isColoredNumberCard = (c: UnoCard): boolean =>
  c.color !== "wild" && typeof c.rank === "number";

export const shuffleUnoCardsInPlace = (cards: UnoCard[]): void => {
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
};

/** When draw is empty, shuffle discard (except top card) back into draw pile. */
export const refillUnoDrawPileFromDiscard = (drawPile: UnoCard[], discardPile: UnoCard[]): void => {
  if (drawPile.length > 0 || discardPile.length <= 1) {
    return;
  }
  const top = discardPile.pop()!;
  const rest = discardPile.splice(0);
  shuffleUnoCardsInPlace(rest);
  for (const c of rest) {
    drawPile.push(c);
  }
  discardPile.push(top);
};
