import { z } from "zod";
import rawCards from "./data/taboo/cards.json";

export const tabooLibraryCardSchema = z.object({
  id: z.string().min(1),
  target: z.string().trim().min(1),
  forbidden: z.array(z.string().trim().min(1)).length(5)
});

export type TabooCard = z.infer<typeof tabooLibraryCardSchema>;

const CARDS: readonly TabooCard[] = tabooLibraryCardSchema.array().parse(rawCards);

export const TABOO_CARDS = CARDS;

const shuffleInPlace = <T>(items: T[]): T[] => {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
};

/** Prefers a card that has not been used yet, then reshuffles the full deck. */
export const pickTabooCard = (usedIds: readonly string[]): TabooCard => {
  const used = new Set(usedIds);
  const unused = CARDS.filter((card) => !used.has(card.id));
  shuffleInPlace(unused);
  if (unused.length > 0) {
    return unused[0]!;
  }
  const recycled = [...CARDS];
  shuffleInPlace(recycled);
  return recycled[0]!;
};
