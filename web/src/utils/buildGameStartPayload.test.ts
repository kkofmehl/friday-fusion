import { describe, expect, it } from "vitest";
import { buildGameStartPayload } from "./buildGameStartPayload";

const baseOptions = {
  hangmanMode: "turns" as const,
  hangmanCreatorId: "p2",
  guessImagePreparer: "p1",
  twentyQSelectorId: "p1",
  twentyQMaxQuestions: 20,
  captionThisProviderId: "p1",
  pictionaryDrawSecs: 60,
  tabooTurnSecs: 60,
  tabooTargetScore: 10,
  applesMode: "standard" as const,
  yahtzeeMode: "turns" as const,
  wouldYouRatherQuestions: 10,
  wouldYouRatherAllowSubmissions: true,
  badAdviceRounds: 5,
  wheelOfFortunePuzzleSource: "bank" as const,
  storyBuilderMode: "stock" as const,
  storyBuilderFirstTurnId: "p1",
  memoryBoardSize: "36" as const,
  trivialPursuitWedgeMode: "fast" as const,
  unoMode: "classic" as const
};

describe("buildGameStartPayload", () => {
  it("builds hangman start payload from lobby options", () => {
    expect(buildGameStartPayload("hangman", baseOptions)).toEqual({
      game: "hangman",
      options: { hangmanMode: "turns", hangmanCreatorId: "p2" }
    });
  });

  it("builds memory start payload from lobby options", () => {
    expect(buildGameStartPayload("memory", baseOptions)).toEqual({
      game: "memory",
      options: { memoryBoardSize: "36" }
    });
  });

  it("builds Bad Advice start payload from lobby options", () => {
    expect(buildGameStartPayload("badAdvice", baseOptions)).toEqual({
      game: "badAdvice",
      options: { badAdviceTotalRounds: 5 }
    });
  });

  it("builds Wheel of Fortune start payload from lobby options", () => {
    expect(buildGameStartPayload("wheelOfFortune", baseOptions)).toEqual({
      game: "wheelOfFortune",
      options: { wheelOfFortunePuzzleSource: "bank" }
    });
    expect(
      buildGameStartPayload("wheelOfFortune", {
        ...baseOptions,
        wheelOfFortunePuzzleSource: "custom"
      })
    ).toEqual({
      game: "wheelOfFortune",
      options: { wheelOfFortunePuzzleSource: "custom" }
    });
  });

  it("builds Trivial Pursuit start payload from lobby options", () => {
    expect(buildGameStartPayload("trivialPursuit", baseOptions)).toEqual({
      game: "trivialPursuit",
      options: { trivialPursuitWedgeMode: "fast" }
    });
    expect(
      buildGameStartPayload("trivialPursuit", {
        ...baseOptions,
        trivialPursuitWedgeMode: "classic"
      })
    ).toEqual({
      game: "trivialPursuit",
      options: { trivialPursuitWedgeMode: "classic" }
    });
  });

  it("builds UNO start payload from lobby options", () => {
    expect(buildGameStartPayload("uno", baseOptions)).toEqual({
      game: "uno",
      options: { unoMode: "classic" }
    });
    expect(buildGameStartPayload("uno", { ...baseOptions, unoMode: "noMercy" })).toEqual({
      game: "uno",
      options: { unoMode: "noMercy" }
    });
  });
});
