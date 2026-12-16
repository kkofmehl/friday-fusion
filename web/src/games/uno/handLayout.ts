/** Max cards shown in one visual row of the player's hand. */
export const UNO_HAND_ROW_SIZE = 10;

/** Split a hand into display rows of up to `rowSize` cards (left-to-right, top-to-bottom). */
export function chunkUnoHandRows<T>(cards: readonly T[], rowSize: number = UNO_HAND_ROW_SIZE): T[][] {
  const size = Math.max(1, Math.floor(rowSize));
  if (cards.length === 0) {
    return [];
  }
  const rows: T[][] = [];
  for (let i = 0; i < cards.length; i += size) {
    rows.push(cards.slice(i, i + size));
  }
  return rows;
}
