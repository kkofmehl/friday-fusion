import { describe, expect, it } from "vitest";
import { TABOO_CARDS, pickTabooCard } from "./tabooCardLoader";

const normalize = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, "");

const BRITISH_ONLY = new Set([
  "lorry",
  "trousers",
  "sledge",
  "queue",
  "fortnight",
  "petrol",
  "maths",
  "crisps",
  "loo",
  "postcode",
  "motorway",
  "nappy",
  "pram",
  "colour",
  "favourite",
  "neighbour",
  "pavement",
  "bonnet",
  "jumper"
]);

describe("taboo cards", () => {
  it("is a large original deck of distinct US-English cards", () => {
    expect(TABOO_CARDS.length).toBeGreaterThanOrEqual(300);
    const targets = new Set(TABOO_CARDS.map((card) => normalize(card.target)));
    expect(targets.size).toBe(TABOO_CARDS.length);
    const ids = new Set(TABOO_CARDS.map((card) => card.id));
    expect(ids.size).toBe(TABOO_CARDS.length);

    for (const card of TABOO_CARDS) {
      expect(normalize(card.target)).not.toBe("lift");
      const targetNorm = normalize(card.target);
      const forbiddenNorms = card.forbidden.map(normalize);
      expect(new Set(forbiddenNorms).size).toBe(5);
      for (const word of [card.target, ...card.forbidden]) {
        for (const token of word.toLowerCase().split(/[^a-z0-9]+/)) {
          expect(BRITISH_ONLY.has(token), `${card.target} uses ${token}`).toBe(false);
        }
      }
      for (const forbidden of forbiddenNorms) {
        expect(forbidden).not.toBe(targetNorm);
        if (forbidden.length >= 3) {
          expect(targetNorm.includes(forbidden), `${card.target} contains ${forbidden}`).toBe(false);
        }
        if (targetNorm.length >= 4) {
          expect(forbidden.includes(targetNorm), `${forbidden} contains ${card.target}`).toBe(false);
        }
      }
    }
  });

  it("can still pick a card after every id has been used", () => {
    const pick = pickTabooCard(TABOO_CARDS.map((card) => card.id));
    expect(TABOO_CARDS.some((card) => card.id === pick.id)).toBe(true);
  });
});