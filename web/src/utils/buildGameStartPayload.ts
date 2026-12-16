import {
  PICTORY_ROUND_DURATION_MAX_MS,
  PICTORY_ROUND_DURATION_MIN_MS,
  TABOO_TARGET_DEFAULT,
  TABOO_TARGET_MAX,
  TABOO_TARGET_MIN,
  TABOO_TURN_DEFAULT_MS,
  TABOO_TURN_MAX_MS,
  TABOO_TURN_MIN_MS,
  type ApplesToApplesMode,
  type GameStartOptions,
  type GameType,
  type HangmanMode,
  type MemoryBoardSize,
  type StoryBuilderMode,
  type TrivialPursuitWedgeMode,
  type UnoMode,
  type WheelOfFortunePuzzleSource,
  type YahtzeeMode
} from "../../../shared/contracts";

export const GUESS_IMAGE_LOBBY_EVERYONE = "everyone";

export type LobbyGameOptions = {
  hangmanMode: HangmanMode;
  hangmanCreatorId: string;
  guessImagePreparer: string;
  twentyQSelectorId: string;
  twentyQMaxQuestions: number;
  captionThisProviderId: string;
  pictionaryDrawSecs: number;
  tabooTurnSecs: number;
  tabooTargetScore: number;
  applesMode: ApplesToApplesMode;
  yahtzeeMode: YahtzeeMode;
  wouldYouRatherQuestions: number;
  wouldYouRatherAllowSubmissions: boolean;
  badAdviceRounds: number;
  wheelOfFortunePuzzleSource: WheelOfFortunePuzzleSource;
  storyBuilderMode: StoryBuilderMode;
  storyBuilderFirstTurnId: string;
  memoryBoardSize: MemoryBoardSize;
  trivialPursuitWedgeMode: TrivialPursuitWedgeMode;
  unoMode: UnoMode;
};

export function buildGameStartPayload(
  game: GameType,
  options: LobbyGameOptions
): { game: GameType; options?: GameStartOptions } {
  if (game === "hangman") {
    return {
      game,
      options: { hangmanMode: options.hangmanMode, hangmanCreatorId: options.hangmanCreatorId }
    };
  }
  if (game === "guessTheImage") {
    if (options.guessImagePreparer === GUESS_IMAGE_LOBBY_EVERYONE) {
      return { game, options: { guessImageSetupMode: "everyone" } };
    }
    return { game, options: { guessImageSetupParticipantId: options.guessImagePreparer } };
  }
  if (game === "twentyQuestions") {
    const maxQ = Math.min(50, Math.max(1, Math.floor(options.twentyQMaxQuestions) || 20));
    return {
      game,
      options: {
        twentyQuestionsItemSelectorId: options.twentyQSelectorId,
        twentyQuestionsMaxQuestions: maxQ
      }
    };
  }
  if (game === "captionThis") {
    return { game, options: { captionThisImageProviderId: options.captionThisProviderId } };
  }
  if (game === "pictionary") {
    const minSec = PICTORY_ROUND_DURATION_MIN_MS / 1000;
    const maxSec = PICTORY_ROUND_DURATION_MAX_MS / 1000;
    const sec = Math.min(maxSec, Math.max(minSec, Math.floor(options.pictionaryDrawSecs) || minSec));
    return { game, options: { pictionaryRoundDurationMs: sec * 1000 } };
  }
  if (game === "taboo") {
    const minSec = TABOO_TURN_MIN_MS / 1000;
    const maxSec = TABOO_TURN_MAX_MS / 1000;
    const sec = Math.min(maxSec, Math.max(minSec, Math.floor(options.tabooTurnSecs) || TABOO_TURN_DEFAULT_MS / 1000));
    const target = Math.min(
      TABOO_TARGET_MAX,
      Math.max(TABOO_TARGET_MIN, Math.floor(options.tabooTargetScore) || TABOO_TARGET_DEFAULT)
    );
    return { game, options: { tabooTurnDurationMs: sec * 1000, tabooTargetScore: target } };
  }
  if (game === "applesToApples") {
    return { game, options: { applesToApplesMode: options.applesMode } };
  }
  if (game === "yahtzee") {
    return { game, options: { yahtzeeMode: options.yahtzeeMode } };
  }
  if (game === "wouldYouRather") {
    const totalQuestions = Math.max(1, Math.min(200, Math.floor(options.wouldYouRatherQuestions) || 10));
    return {
      game,
      options: {
        wouldYouRatherTotalQuestions: totalQuestions,
        wouldYouRatherAllowParticipantSubmissions: options.wouldYouRatherAllowSubmissions
      }
    };
  }
  if (game === "badAdvice") {
    const totalRounds = Math.max(1, Math.min(50, Math.floor(options.badAdviceRounds) || 5));
    return {
      game,
      options: { badAdviceTotalRounds: totalRounds }
    };
  }
  if (game === "wheelOfFortune") {
    return {
      game,
      options: {
        wheelOfFortunePuzzleSource: options.wheelOfFortunePuzzleSource === "custom" ? "custom" : "bank"
      }
    };
  }
  if (game === "storyBuilder") {
    return {
      game,
      options: {
        storyBuilderMode: options.storyBuilderMode,
        storyBuilderFirstTurnParticipantId: options.storyBuilderFirstTurnId
      }
    };
  }
  if (game === "memory") {
    return { game, options: { memoryBoardSize: options.memoryBoardSize } };
  }
  if (game === "trivialPursuit") {
    return {
      game,
      options: {
        trivialPursuitWedgeMode:
          options.trivialPursuitWedgeMode === "classic" ? "classic" : "fast"
      }
    };
  }
  if (game === "uno") {
    return {
      game,
      options: { unoMode: options.unoMode === "noMercy" ? "noMercy" : "classic" }
    };
  }
  return { game };
}

export function describeQueuedGameOptions(
  game: GameType,
  options: GameStartOptions | undefined
): string | null {
  if (!options) {
    return null;
  }
  if (game === "hangman" && options.hangmanMode) {
    return options.hangmanMode === "team" ? "Team vs host" : "Turn-based";
  }
  if (game === "memory" && options.memoryBoardSize) {
    return `${options.memoryBoardSize} cards`;
  }
  if (game === "yahtzee" && options.yahtzeeMode) {
    return options.yahtzeeMode === "turns" ? "Turn-based" : "Simultaneous";
  }
  if (game === "applesToApples" && options.applesToApplesMode) {
    return options.applesToApplesMode === "standard" ? "Standard" : "Finite deck";
  }
  if (game === "storyBuilder" && options.storyBuilderMode) {
    return options.storyBuilderMode === "stock" ? "Story starter" : "From scratch";
  }
  if (game === "wouldYouRather" && options.wouldYouRatherTotalQuestions) {
    return `${options.wouldYouRatherTotalQuestions} questions`;
  }
  if (game === "badAdvice" && options.badAdviceTotalRounds) {
    return `${options.badAdviceTotalRounds} rounds`;
  }
  if (game === "wheelOfFortune" && options.wheelOfFortunePuzzleSource) {
    return options.wheelOfFortunePuzzleSource === "custom" ? "Custom puzzles" : "Puzzle bank";
  }
  if (game === "twentyQuestions" && options.twentyQuestionsMaxQuestions) {
    return `${options.twentyQuestionsMaxQuestions} questions max`;
  }
  if (game === "guessTheImage" && options.guessImageSetupMode === "everyone") {
    return "Everyone prepares";
  }
  if (game === "taboo") {
    const seconds = Math.round((options.tabooTurnDurationMs ?? TABOO_TURN_DEFAULT_MS) / 1000);
    const target = options.tabooTargetScore ?? TABOO_TARGET_DEFAULT;
    return `${seconds}s turns, first to ${target}`;
  }
  if (game === "trivialPursuit" && options.trivialPursuitWedgeMode) {
    return options.trivialPursuitWedgeMode === "classic"
      ? "Classic wedges"
      : "Fast wedges";
  }
  if (game === "uno" && options.unoMode) {
    return options.unoMode === "noMercy" ? "No Mercy" : "Classic";
  }
  return null;
}
