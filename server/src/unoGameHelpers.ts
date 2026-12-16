import type { UnoCard } from "../../shared/contracts";

export {
  advanceTurnAfterPlay,
  handHasMatchingColor,
  isUnoWildRank,
  normPlayerIndex,
  peekNextParticipantId,
  unoCanPlayCard,
  unoCanPlayCardOnTurn,
  unoCanStackDrawCard,
  unoCardRequiresChosenColor,
  unoDrawCardValue,
  unoIsActionOrWildCard
} from "../../shared/unoRules";

export const isColoredNumberCard = (c: UnoCard): boolean =>
  c.color !== "wild" && typeof c.rank === "number";

export const shuffleUnoCardsInPlace = (cards: UnoCard[]): void => {
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
};

/**
 * When draw is empty, shuffle discard (except top card) back into draw pile.
 * Optionally fold in set-aside eliminated hands (No Mercy Mercy rule).
 */
export const refillUnoDrawPileFromDiscard = (
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  setAsideHands?: UnoCard[][]
): void => {
  if (drawPile.length > 0) {
    return;
  }
  const extra: UnoCard[] = [];
  if (setAsideHands) {
    for (const hand of setAsideHands) {
      while (hand.length > 0) {
        extra.push(hand.pop()!);
      }
    }
  }
  if (discardPile.length <= 1 && extra.length === 0) {
    return;
  }
  const top = discardPile.length > 0 ? discardPile.pop()! : null;
  const rest = discardPile.splice(0);
  for (const c of extra) {
    rest.push(c);
  }
  shuffleUnoCardsInPlace(rest);
  for (const c of rest) {
    drawPile.push(c);
  }
  if (top) {
    discardPile.push(top);
  }
};
