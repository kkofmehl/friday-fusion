import {
  UNO_DECK_SIZE,
  UNO_NO_MERCY_DECK_SIZE,
  type UnoCard,
  type UnoColor,
  type UnoMode,
  type UnoRank
} from "../../shared/contracts";

const COLORS: Exclude<UnoColor, "wild">[] = ["red", "yellow", "green", "blue"];

const shuffleInPlace = <T>(items: T[]): T[] => {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
};

const numRank = (n: number): UnoRank => {
  if (n < 0 || n > 9 || !Number.isInteger(n)) {
    throw new Error(`Invalid UNO number rank: ${n}`);
  }
  return n as UnoRank;
};

/**
 * Builds a standard 108-card UNO deck (stable ids for persistence).
 * One 0 and two of each 1–9 per color; two Skip, Reverse, Draw Two per color; four Wild; four Wild Draw Four.
 */
export const buildUnoDeck = (): UnoCard[] => {
  const out: UnoCard[] = [];

  for (const color of COLORS) {
    out.push({ id: `${color}-0`, color, rank: numRank(0) });
    for (let n = 1; n <= 9; n += 1) {
      out.push({ id: `${color}-${n}-a`, color, rank: numRank(n) });
      out.push({ id: `${color}-${n}-b`, color, rank: numRank(n) });
    }
    for (const rank of ["skip", "reverse", "drawTwo"] as const) {
      out.push({ id: `${color}-${rank}-a`, color, rank });
      out.push({ id: `${color}-${rank}-b`, color, rank });
    }
  }

  for (let i = 0; i < 4; i += 1) {
    out.push({ id: `wild-${i}`, color: "wild", rank: "wild" });
    out.push({ id: `wild-draw-four-${i}`, color: "wild", rank: "wildDrawFour" });
  }

  return out;
};

/**
 * Builds the official Show 'Em No Mercy 168-card deck.
 * 2× 0–9 per color; 3× Skip / Reverse / Draw 2 / Discard All; 2× colored Draw 4 / Skip Everyone;
 * 8× Wild Reverse Draw 4; 8× Wild Color Roulette; 4× Wild Draw 6; 4× Wild Draw 10.
 */
export const buildUnoNoMercyDeck = (): UnoCard[] => {
  const out: UnoCard[] = [];

  for (const color of COLORS) {
    for (const suffix of ["a", "b"] as const) {
      for (let n = 0; n <= 9; n += 1) {
        out.push({ id: `${color}-${n}-${suffix}`, color, rank: numRank(n) });
      }
    }
    for (const rank of ["skip", "reverse", "drawTwo", "discardAll"] as const) {
      for (const suffix of ["a", "b", "c"] as const) {
        out.push({ id: `${color}-${rank}-${suffix}`, color, rank });
      }
    }
    for (const rank of ["drawFour", "skipEveryone"] as const) {
      for (const suffix of ["a", "b"] as const) {
        out.push({ id: `${color}-${rank}-${suffix}`, color, rank });
      }
    }
  }

  for (let i = 0; i < 8; i += 1) {
    out.push({ id: `wild-reverse-draw-four-${i}`, color: "wild", rank: "wildReverseDrawFour" });
    out.push({ id: `wild-color-roulette-${i}`, color: "wild", rank: "wildColorRoulette" });
  }
  for (let i = 0; i < 4; i += 1) {
    out.push({ id: `wild-draw-six-${i}`, color: "wild", rank: "wildDrawSix" });
    out.push({ id: `wild-draw-ten-${i}`, color: "wild", rank: "wildDrawTen" });
  }

  return out;
};

export const validateUnoDeckSize = (deck: UnoCard[], mode: UnoMode = "classic"): void => {
  const expected = mode === "noMercy" ? UNO_NO_MERCY_DECK_SIZE : UNO_DECK_SIZE;
  if (deck.length !== expected) {
    throw new Error(`Expected ${expected} UNO cards, got ${deck.length}`);
  }
};

/** Returns a new shuffled deck (Fisher–Yates). */
export const shuffledUnoDeck = (mode: UnoMode = "classic"): UnoCard[] => {
  const deck = mode === "noMercy" ? buildUnoNoMercyDeck() : buildUnoDeck();
  shuffleInPlace(deck);
  return deck;
};
