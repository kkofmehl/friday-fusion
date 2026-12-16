import { nanoid } from "nanoid";
import {
  APPLES_TO_APPLES_FINITE_ROUNDS,
  APPLES_TO_APPLES_HAND_SIZE,
  CATCH_PHRASE_MIN_PLAYERS,
  CATCH_PHRASE_PHASE1_MAX_MS,
  CATCH_PHRASE_PHASE1_MIN_MS,
  CATCH_PHRASE_PHASE2_MAX_MS,
  CATCH_PHRASE_PHASE2_MIN_MS,
  CATCH_PHRASE_PHASE3_MAX_MS,
  CATCH_PHRASE_PHASE3_MIN_MS,
  CATCH_PHRASE_WIN_SCORE,
  TABOO_MIN_PLAYERS,
  TABOO_TARGET_DEFAULT,
  TABOO_TARGET_MAX,
  TABOO_TARGET_MIN,
  TABOO_TURN_DEFAULT_MS,
  TABOO_TURN_MAX_MS,
  TABOO_TURN_MIN_MS,
  FRIENDLY_FEUD_GAME_WIN_FF_POINTS,
  FRIENDLY_FEUD_MIN_PLAYERS,
  FRIENDLY_FEUD_ROUND_WIN_FF_POINTS,
  WHEEL_OF_FORTUNE_MIN_PLAYERS,
  WHEEL_OF_FORTUNE_ROUNDS,
  UNO_HAND_SIZE,
  UNO_MERCY_ELIMINATION_HAND_SIZE,
  BAD_ADVICE_DEFAULT_ROUNDS,
  BAD_ADVICE_MAX_CHARS,
  BAD_ADVICE_MAX_ROUNDS,
  CAPTION_THIS_MAX_CHARS,
  ICEBREAKER_PROMPT_MAX_CHARS,
  WOULD_YOU_RATHER_OPTION_MAX_CHARS,
  PICTORY_MAX_STROKES_PER_ROUND,
  PICTORY_ROUND_DURATION_DEFAULT_MS,
  PICTORY_ROUND_DURATION_MAX_MS,
  PICTORY_ROUND_DURATION_MIN_MS,
  PICTORY_STROKE_MAX_POINTS,
  TWENTY_QUESTIONS_ITEM_MAX_CHARS,
  TWENTY_QUESTIONS_QUESTION_MAX_CHARS,
  STORY_BUILDER_SENTENCE_MAX_CHARS,
  WORDLE_COUNTDOWN_MS,
  WORDLE_MAX_GUESSES,
  WORDLE_WORD_LENGTH,
  TYPE_RACE_COUNTDOWN_MS,
  TYPE_RACE_SUBMISSION_MAX_CHARS,
  gameTypeSchema,
  MAX_LOBBY_GAME_PREFERENCES,
  type GameStartOptions,
  type GameType,
  type HangmanActivity,
  type HangmanMode,
  type PictionaryStrokePayload,
  type QueuedGame,
  type SessionState,
  type TriviaBlock,
  type TriviaDifficulty,
  type TriviaGoogleCard,
  type TriviaLoadingState,
  type TriviaPowerUpKind,
  type TriviaQuestion,
  type TriviaScoreEffect,
  type TriviaUsePowerUpPayload,
  type BsCard,
  type MadlibsBlankPrompt,
  type BsRank,
  type UnoActiveColor,
  type UnoCard,
  type UnoMode,
  type UnoPendingAction,
  type YahtzeeCategory,
  type YahtzeeMode,
  type YahtzeeSheetRow,
  type MemoryCardPublic,
  type WordleStanding,
  type WordleTile,
  type TypeRacePrompt,
  type TypeRaceStanding,
  SCATTERGORIES_ANSWER_MAX_CHARS,
  SCATTERGORIES_COUNTDOWN_MS
} from "../../shared/contracts";
import { getMemorySymbolById } from "../../shared/memorySymbols";
import {
  computeYahtzeePlacement,
  grandTotalFromSheetRows,
  scoreCategory
} from "../../shared/yahtzeeScoring";
import {
  computeWordlePlacement,
  evaluateGuess,
  isSolvedEvaluation
} from "../../shared/wordleLogic";
import { buildTypeRacePlayerResult, computeTypeRaceStandings } from "../../shared/typeRaceLogic";
import { isValidWordleGuess, pickWordleAnswer } from "./wordleWords";
import { pickTypeRacePrompt } from "./typeRacePromptLoader";
import { pickPictionaryClue } from "./pictionaryClues";
import { pickCatchPhraseClue } from "./catchPhraseClues";
import { pickTabooCard } from "./tabooCardLoader";
import { pickIcebreakerQuestions } from "./icebreakerQuestionLoader";
import { pickGuessWhoSaidItQuestions } from "./guessWhoSaidItQuestionLoader";
import { pickWouldYouRatherPrompts } from "./wouldYouRatherPromptLoader";
import { pickBadAdvicePrompts } from "./badAdvicePromptLoader";
import { purgeAllIcebreakerSessionUploads, purgeIcebreakerQuestionUploads } from "./icebreakerUploads";
import {
  purgeAllGuessWhoSaidItSessionUploads,
  purgeGuessWhoSaidItQuestionUploads
} from "./guessWhoSaidItUploads";
import {
  deleteCaptionThisStoredFile,
  purgeAllCaptionThisSessionUploads
} from "./captionThisUploads";
import {
  deleteGuessTheImageStoredFile,
  purgeAllGuessTheImageSessionUploads
} from "./guessTheImageUploads";
import { purgeSessionChatMessages } from "./chatMessagesStore";
import {
  getApplesResponseText,
  pickApplesTopic,
  shuffledResponseCardIds
} from "./applesToApplesCardLoader";
import { shuffledBsDeck } from "./bsDeck";
import {
  createMonopolyDealGame,
  monopolyDealBankCard,
  monopolyDealUndoBank,
  monopolyDealCancelResolution,
  monopolyDealDiscard,
  monopolyDealEndTurn,
  monopolyDealForceEndTurn,
  monopolyDealFlipWild,
  monopolyDealForcedDealPickMine,
  monopolyDealLayProperty,
  monopolyDealLayPropertyWithResolution,
  monopolyDealMoveWild,
  monopolyDealPlayAction,
  monopolyDealRemovePlayer,
  monopolyDealRespondJustSayNo,
  monopolyDealExtendJustSayNo,
  monopolyDealExpireJustSayNo,
  monopolyDealSelectRentColor,
  monopolyDealSelectTarget,
  monopolyDealSelectWildColor,
  monopolyDealSetWager,
  monopolyDealStartAfterWagers,
  monopolyDealSubmitPayment,
  projectMonopolyDealState,
  type MonopolyDealGameInternal
} from "./monopolyDealGame";
import {
  createSplendorGame,
  projectSplendorState,
  splendorBuyCard,
  splendorChooseNoble,
  splendorReserveCard,
  splendorReturnTokens,
  splendorTakeDifferentGems,
  splendorTakeSameGems,
  type SplendorGameInternal
} from "./splendorGame";
import {
  advanceFriendlyFeudAfterReveal,
  beginFriendlyFeudPlay,
  createFriendlyFeudGame,
  friendlyFeudBuzz,
  friendlyFeudFaceOffTimeout,
  friendlyFeudSubmitGuess,
  hydrateFriendlyFeudGame,
  toPublicFriendlyFeudState,
  type FriendlyFeudGameInternal
} from "./friendlyFeudGame";
import {
  codenamesBeginPlay,
  codenamesEndTurn,
  codenamesGiveClue,
  codenamesGuess,
  codenamesSelect,
  codenamesNewBoard,
  codenamesSetRoster,
  createCodenamesGame,
  hydrateCodenamesGame,
  toPublicCodenamesState,
  type CodenamesGameInternal
} from "./codenamesGame";
import { CODENAMES_MIN_PLAYERS } from "../../shared/codenamesLogic";
import { pickFriendlyFeudWinners } from "../../shared/friendlyFeudLogic";
import {
  applyWheelOfFortuneScores,
  bonusPickLetters,
  bonusSolve,
  bonusTimedOut,
  buyVowel,
  callConsonant,
  continueAfterRound,
  createWheelOfFortuneGame,
  detachWheelOfFortunePlayer,
  hydrateWheelOfFortuneGame,
  respondFreeSpin,
  setWheelOfFortunePuzzles,
  settleWheelSpin,
  solvePuzzle,
  startWheelSpin,
  toPublicWheelOfFortuneState,
  type WheelOfFortuneGameInternal
} from "./wheelOfFortuneGame";
import { normalizeCustomPuzzles, pickWheelOfFortunePuzzles } from "./wheelOfFortunePuzzles";
import {
  TRIVIAL_PURSUIT_MAX_PLAYERS,
  TRIVIAL_PURSUIT_MIN_PLAYERS,
  applyTrivialPursuitScores,
  createTrivialPursuitGame,
  detachTrivialPursuitPlayer,
  hydrateTrivialPursuitGame,
  toPublicTrivialPursuitState,
  trivialPursuitChooseFinalCategory as tpChooseFinalCategory,
  trivialPursuitJudge as tpJudge,
  trivialPursuitMove as tpMove,
  trivialPursuitReveal as tpReveal,
  trivialPursuitRequestChoices as tpRequestChoices,
  trivialPursuitRelaxExactCenterRoll as tpRelaxExactCenterRoll,
  trivialPursuitRetryQuestion as tpRetryQuestion,
  trivialPursuitRoll as tpRoll,
  trivialPursuitShowQuestion as tpShowQuestion,
  trivialPursuitStartClock as tpStartClock,
  type TrivialPursuitGameInternal
} from "./trivialPursuitGame";
import type { TrivialPursuitCategory } from "../../shared/trivialPursuitLogic";
import {
  SPLENDOR_MAX_PLAYERS,
  SPLENDOR_MIN_PLAYERS,
  marketSlotsForPlayerCount,
  prestigeToEndForPlayerCount
} from "../../shared/splendorData";
import { buildMemoryDeck } from "./memoryDeck";
import {
  fillMadlibTemplate,
  madlibBlankCount,
  pickMadlibTemplate,
  type MadlibTemplate
} from "./madlibsTemplates";
import { pickStoryBuilderStarter } from "./storyBuilderStarters";
import { shuffledUnoDeck } from "./unoDeck";
import {
  getScattergoriesListById,
  pickScattergoriesLetter,
  pickScattergoriesList,
  type ScattergoriesList
} from "./scattergoriesCardLoader";
import { participantHasDuplicateForPrompt } from "../../shared/scattergoriesDuplicates";
import { countLetterWords } from "../../shared/scattergoriesScoring";
import {
  advanceTurnAfterPlay,
  isColoredNumberCard,
  isUnoWildRank,
  normPlayerIndex,
  peekNextParticipantId,
  refillUnoDrawPileFromDiscard,
  shuffleUnoCardsInPlace,
  unoCanPlayCardOnTurn,
  unoCardRequiresChosenColor,
  unoDrawCardValue
} from "./unoGameHelpers";
import { FileStore } from "./storage/fileStore";
import type { ProfileService } from "./profileService";
import {
  createTriviaQuestionLoader,
  type TriviaQuestionLoadProgress,
  type TriviaQuestionLoader
} from "./triviaQuestionLoader";
import { createTriviaWebSearch, type TriviaWebSearch } from "./triviaWebSearch";

type ParticipantInternal = {
  id: string;
  displayName: string;
  score: number;
  isHost: boolean;
  /** Omitted or true = participates in games; false = in session but benched. */
  isActive?: boolean;
  profileUsername?: string;
};

type HangmanGameInternal = {
  id: string;
  type: "hangman";
  puzzleCreatorId: string;
  secretWord: string | null;
  maskedWord: string;
  guessedLetters: string[];
  wrongGuessCount: number;
  maxWrongGuesses: number;
  status: "waitingForWord" | "inProgress" | "won" | "lost";
  mode: HangmanMode;
  currentTurnId: string | null;
  activeSolverId: string | null;
  activityLog: HangmanActivity[];
};

type TwoTruthsGameInternal = {
  id: string;
  type: "twoTruthsLie";
  submissions: Record<string, { statements: string[]; lieIndex: number }>;
  currentPresenterId: string | null;
  votes: Record<string, number>;
  status: "collecting" | "voting" | "revealed" | "finished";
};

type TriviaPlayerPowerUps = {
  usedKinds: TriviaPowerUpKind[];
  kindThisQuestion: TriviaPowerUpKind | null;
};

const TRIVIA_POWER_UP_LIMIT = 3;

const freshTriviaPowerUpBookkeeping = (): Pick<
  TriviaGameInternal,
  | "powerUpsEnabled"
  | "difficulties"
  | "powerUpsByPlayer"
  | "pointsEarnedThisGame"
  | "hiddenOptionsByPlayer"
  | "googleCardByPlayer"
  | "blocks"
  | "poisonerId"
  | "plusOnePlayerIds"
  | "scoreEffects"
> => ({
  powerUpsEnabled: false,
  difficulties: ["easy", "medium", "hard"],
  powerUpsByPlayer: {},
  pointsEarnedThisGame: {},
  hiddenOptionsByPlayer: {},
  googleCardByPlayer: {},
  blocks: [],
  poisonerId: null,
  plusOnePlayerIds: [],
  scoreEffects: {}
});

const clearTriviaQuestionEffects = (game: TriviaGameInternal): void => {
  game.hiddenOptionsByPlayer = {};
  game.googleCardByPlayer = {};
  game.blocks = [];
  game.poisonerId = null;
  game.plusOnePlayerIds = [];
  game.scoreEffects = {};
};

const resetTriviaPowerUpsForNextQuestion = (game: TriviaGameInternal): void => {
  clearTriviaQuestionEffects(game);
  for (const entry of Object.values(game.powerUpsByPlayer)) {
    entry.kindThisQuestion = null;
  }
};

const shuffleTriviaOptions = <T>(input: T[]): T[] => {
  const copy = [...input];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = current;
  }
  return copy;
};

type TriviaGameInternal = {
  id: string;
  type: "trivia";
  questions: TriviaQuestion[];
  totalQuestions: number;
  questionIndex: number;
  activeQuestion: TriviaQuestion | null;
  answers: Record<string, string>;
  usedQuestionIds: string[];
  loading: TriviaLoadingState | null;
  status: "idle" | "loading" | "questionOpen" | "questionClosed" | "finished";
  powerUpsEnabled: boolean;
  difficulties: TriviaDifficulty[];
  powerUpsByPlayer: Record<string, TriviaPlayerPowerUps>;
  pointsEarnedThisGame: Record<string, number>;
  hiddenOptionsByPlayer: Record<string, string[]>;
  googleCardByPlayer: Record<string, TriviaGoogleCard>;
  blocks: TriviaBlock[];
  poisonerId: string | null;
  plusOnePlayerIds: string[];
  scoreEffects: Record<string, TriviaScoreEffect>;
};

type WouldYouRatherChoiceInternal = "optionA" | "optionB" | "pass";

type WouldYouRatherPromptInternal = {
  id: string;
  optionA: string;
  optionB: string;
  source: "library" | "submitted";
  submittedByParticipantId: string | null;
};

type WouldYouRatherSubmissionInternal = {
  id: string;
  optionA: string;
  optionB: string;
  submittedByParticipantId: string;
  status: "pending" | "approved" | "rejected";
};

type WouldYouRatherGameInternal = {
  id: string;
  type: "wouldYouRather";
  status: "questionOpen" | "results" | "finished";
  roundPrompts: WouldYouRatherPromptInternal[];
  totalQuestions: number;
  questionIndex: number;
  activePrompt: WouldYouRatherPromptInternal | null;
  responses: Record<string, WouldYouRatherChoiceInternal>;
  results: { optionACount: number; optionBCount: number; passCount: number; totalResponses: number } | null;
  usedPromptIds: string[];
  allowParticipantSubmissions: boolean;
  inSubmittedRound: boolean;
  submissions: WouldYouRatherSubmissionInternal[];
};

type IcebreakerRevealedInternal = {
  participantId: string;
  text: string;
  imageFileId: string | null;
};

type IcebreakerGameInternal = {
  id: string;
  type: "icebreaker";
  questions: Array<{ id: string; text: string }>;
  totalQuestions: number;
  questionIndex: number;
  activeQuestion: { id: string; text: string } | null;
  privateSubmissions: Record<string, { text: string; imageFileId: string | null }>;
  revealed: IcebreakerRevealedInternal[];
  usedQuestionIds: string[];
  status: "idle" | "gatheringPrompts" | "collecting" | "revealing" | "finished";
  /** Set while status is `gatheringPrompts`. */
  promptsPerParticipant: number | null;
  promptDraftsByParticipant: Record<string, string[]>;
};

type GuessWhoAnswerInternal = { text: string; imageFileId: string | null };

type GuessWhoSlotInternal = {
  slotId: string;
  authorId: string;
  text: string;
  imageFileId: string | null;
};

type GuessWhoVotingPromptInternal = {
  question: { id: string; text: string };
  slots: GuessWhoSlotInternal[];
};

type GuessWhoRevealRowInternal = {
  slotId: string;
  guessedParticipantId: string;
  actualAuthorId: string;
  correct: boolean;
  pointsEarned: number;
};

type GuessWhoPromptRevealSnapshotInternal = {
  question: { id: string; text: string };
  slots: GuessWhoSlotInternal[];
  byVoter: Array<{
    voterId: string;
    rows: GuessWhoRevealRowInternal[];
    pointsThisPrompt: number;
  }>;
};

type GuessWhoSaidItGameInternal = {
  id: string;
  type: "guessWhoSaidIt";
  questions: Array<{ id: string; text: string }>;
  totalQuestions: number;
  questionIndex: number;
  activeQuestion: { id: string; text: string } | null;
  privateSubmissions: Record<string, GuessWhoAnswerInternal>;
  answersByQuestionIndex: Record<number, Record<string, GuessWhoAnswerInternal>>;
  usedQuestionIds: string[];
  status: "idle" | "collecting" | "votingReady" | "voting" | "promptReveal" | "roundSummary";
  /** Which prompt (0-based) is active during voting / promptReveal */
  votingQuestionIndex: number;
  votingPrompt: GuessWhoVotingPromptInternal | null;
  votes: Record<string, Record<string, string>>;
  cumulativeCorrectByParticipant: Record<string, number>;
  promptRevealSnapshot: GuessWhoPromptRevealSnapshotInternal | null;
};

type GuessTheImageResultInternal = {
  participantId: string;
  choiceDisplayIndex: number | null;
  correct: boolean;
  elapsedMs: number | null;
  pointsAwarded: number;
};

type GuessImageParticipantSlotInternal = {
  imageFileId: string | null;
  canonicalDescriptions: [string, string, string, string];
  canonicalCorrectIndex: number;
  revealDurationMs: number;
  configured: boolean;
};

type GuessTheImageGameInternal = {
  id: string;
  type: "guessTheImage";
  status: "setup" | "playing" | "finished";
  /** `single`: only setupParticipantId may prepare. `everyone`: each slot in participantSetups; host picks selectedRoundParticipantId to play. */
  setupMode: "single" | "everyone";
  /** Participant who may upload/configure in single mode; during play, who prepared (sits out guessing). */
  setupParticipantId: string;
  /** Everyone mode setup: whose saved setup becomes this round (set by host). */
  selectedRoundParticipantId: string | null;
  participantSetups: Record<string, GuessImageParticipantSlotInternal>;
  imageFileId: string | null;
  canonicalDescriptions: [string, string, string, string];
  canonicalCorrectIndex: number;
  revealDurationMs: number;
  configured: boolean;
  displayPerm: [number, number, number, number] | null;
  roundStartedAt: number | null;
  locks: Record<string, { choiceIndex: number; lockedAt: number }>;
  results: GuessTheImageResultInternal[] | null;
  /** Everyone mode: after a finished round, host uses begin-next-selection instead of full reset. */
  everyoneBetweenRounds: boolean;
};

type TwentyQuestionsLogEntryInternal = {
  id: string;
  participantId: string;
  text: string;
  askedAt: number;
  answer: "yes" | "no" | null;
};

type TwentyQuestionsGameInternal = {
  id: string;
  type: "twentyQuestions";
  status: "waitingForItem" | "playing" | "finished";
  itemSelectorId: string;
  maxQuestions: number;
  secretItem: string | null;
  questionsUsed: number;
  currentAskerId: string | null;
  questionLog: TwentyQuestionsLogEntryInternal[];
  questionDraft: { participantId: string; text: string } | null;
  outcome: "team" | "selector" | null;
  scoresApplied: boolean;
};

type CaptionThisEntryInternal = {
  id: string;
  authorId: string;
  text: string;
};

type CaptionThisGameInternal = {
  id: string;
  type: "captionThis";
  status: "waitingForImage" | "collectingCaptions" | "voting" | "results";
  imageProviderId: string;
  imageFileId: string | null;
  roundNumber: number;
  captions: Record<string, string>;
  entries: CaptionThisEntryInternal[];
  /** Shuffled entry ids for display order in voting. */
  displayOrder: string[];
  votes: Record<string, string>;
};

type BadAdvicePromptInternal = {
  id: string;
  text: string;
};

type BadAdviceEntryInternal = {
  id: string;
  authorId: string;
  text: string;
};

type BadAdviceGameInternal = {
  id: string;
  type: "badAdvice";
  status: "collecting" | "voting" | "results" | "finished";
  prompts: BadAdvicePromptInternal[];
  roundIndex: number;
  totalRounds: number;
  advice: Record<string, string>;
  entries: BadAdviceEntryInternal[];
  displayOrder: string[];
  votes: Record<string, string>;
  usedPromptIds: string[];
  roundScoreApplied: boolean;
};

type PictionaryStrokeInternal = {
  id: string;
  tool: "pen" | "eraser";
  width: number;
  points: { x: number; y: number }[];
};

type PictionaryGameInternal = {
  id: string;
  type: "pictionary";
  status: "teamSetup" | "drawing" | "roundBreak";
  roundDurationMs: number;
  teamAIds: string[];
  teamBIds: string[];
  drawCounts: Record<string, number>;
  strokes: PictionaryStrokeInternal[];
  usedClueIds: string[];
  currentPrompt: string | null;
  currentClueId: string | null;
  drawerId: string | null;
  activeTeam: "A" | "B" | null;
  roundStartedAt: number | null;
  roundEndsAt: number | null;
  roundBreakEndsAt: number | null;
  revealedPrompt: string | null;
  lastRoundResult: "correct" | "timeout" | null;
  /** Team that will draw when `roundBreak` ends. */
  roundBreakNextTeam: "A" | "B" | null;
};

type ApplesToApplesEntryInternal = {
  entryId: string;
  authorId: string;
  cardId: string;
};

type ApplesToApplesGameInternal = {
  id: string;
  type: "applesToApples";
  mode: "standard" | "finite";
  status: "collecting" | "judging" | "roundResult" | "finished";
  roundNumber: number;
  judgeOrder: string[];
  judgeIndex: number;
  topicId: string;
  topicText: string;
  usedTopicIds: string[];
  hands: Record<string, string[]>;
  drawPile: string[];
  discardPile: string[];
  submissions: Record<string, string>;
  entries: ApplesToApplesEntryInternal[];
  displayOrder: string[];
  roundWinnerEntryId: string | null;
  roundWinnerParticipantId: string | null;
  roundWinningText: string | null;
  /** Snapshot for round-result reveal (display order); cleared when the next round starts. */
  roundResultReveal: { entryId: string; authorId: string; text: string }[] | null;
  /** Judging-only: submissions moved from the center to the row in front of the judge. */
  setAsideEntryIds: string[];
};

type UnoGameInternal = {
  id: string;
  type: "uno";
  status: "playing" | "finished";
  mode: UnoMode;
  playerOrder: string[];
  hands: Record<string, UnoCard[]>;
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  activeColor: UnoActiveColor;
  winnerParticipantId: string | null;
  scoresApplied: boolean;
  /** Player with one card who has not declared UNO; catchable until next player's first action. */
  unoCatchOpenFor: string | null;
  /** First moment (epoch ms) a missed-UNO call is allowed after `unoCatchOpenFor` is set. */
  unoCatchAllowedAfterMs: number | null;
  /** Shown in clients until that player wins or no longer has exactly one card (e.g. drew back up). */
  unoAnnouncedParticipantId: string | null;
  /** After drawing one card on a turn, only this card id may be played (or pass). */
  pendingDrawnCardId: string | null;
  /** No Mercy: accumulated draw-stack penalty for the current player. */
  pendingDrawAmount: number;
  /** No Mercy: minimum draw value required to continue the stack. */
  pendingDrawMinValue: number;
  eliminatedParticipantIds: string[];
  /** Hands of eliminated players, returned to the draw pile on reshuffle. */
  eliminatedHands: Record<string, UnoCard[]>;
  pendingAction: UnoPendingAction | null;
};

type BsGameInternal = {
  id: string;
  type: "bs";
  status: "playing" | "challenging" | "challenged" | "finished";
  playerOrder: string[];
  hands: Record<string, BsCard[]>;
  discardPile: BsCard[];
  currentPlayerIndex: number;
  currentRankIndex: number;
  pendingPlayerId: string | null;
  pendingPlayedCards: BsCard[];
  believedParticipantIds: string[];
  calledBsParticipantId: string | null;
  finishedPlayerIds: string[];
  finalScores: Record<string, number>;
};

type MadlibsGameInternal = {
  id: string;
  type: "madlibs";
  status: "filling" | "reading";
  template: MadlibTemplate;
  usedTemplateIds: string[];
  currentBlankIndex: number;
  fillerParticipantIds: string[];
  words: Array<string | null>;
  readerParticipantId: string | null;
};

type CatchPhraseGameInternal = {
  id: string;
  type: "catchPhrase";
  status: "teamSetup" | "playing" | "finished";
  roundPhase: "awaitingRoundStart" | "live" | null;
  teamAIds: string[];
  teamBIds: string[];
  teamScores: { A: number; B: number };
  passOrder: string[];
  holderIndex: number | null;
  usedClueIds: string[];
  currentClueId: string | null;
  currentPhrase: string | null;
  /** True after the current holder used their one new-clue skip this hold. */
  clueSkipUsedThisHold: boolean;
  roundStartedAt: number | null;
  slowPhaseEndsAt: number | null;
  mediumPhaseEndsAt: number | null;
  roundEndsAt: number | null;
  winnerTeam: "A" | "B" | null;
};

type TabooTeamId = "A" | "B";

type TabooGameInternal = {
  id: string;
  type: "taboo";
  status: "teamSetup" | "playing" | "finished";
  roundPhase: "awaitingTurnStart" | "live" | null;
  turnDurationMs: number;
  targetScore: number;
  teamAIds: string[];
  teamBIds: string[];
  teamAOrder: string[];
  teamBOrder: string[];
  teamScores: { A: number; B: number };
  givingTeam: TabooTeamId | null;
  giverCursor: { A: number; B: number };
  buzzerCursor: { A: number; B: number };
  usedCardIds: string[];
  currentCard: { id: string; target: string; forbidden: string[] } | null;
  turnStartedAt: number | null;
  turnEndsAt: number | null;
  lastResult: {
    target: string;
    reason: "guessed" | "buzz" | "skip" | "time";
    scoringTeam: TabooTeamId | null;
  } | null;
  winnerTeam: TabooTeamId | null;
};

type YahtzeeGameInternal = {
  id: string;
  type: "yahtzee";
  status: "playing" | "finished";
  mode: YahtzeeMode;
  playerOrder: string[];
  currentPlayerIndex: number;
  dice: [number, number, number, number, number];
  held: [boolean, boolean, boolean, boolean, boolean];
  rollsUsed: 1 | 2 | 3;
  pendingCategory: YahtzeeCategory | null;
  diceByParticipant?: Record<string, [number, number, number, number, number]>;
  heldByParticipant?: Record<string, [boolean, boolean, boolean, boolean, boolean]>;
  rollsUsedByParticipant?: Record<string, 1 | 2 | 3>;
  pendingCategoryByParticipant?: Record<string, YahtzeeCategory | null>;
  latestYahtzee?: { participantId: string; createdAtMs: number } | null;
  sheetsByParticipant: Record<string, YahtzeeSheetRow[]>;
  scoresApplied: boolean;
  yahtzeeGrandTotals?: Record<string, number>;
  placementAwards?: Record<string, number>;
  winnerParticipantId?: string | null;
};

type ScattergoriesGameInternal = {
  id: string;
  type: "scattergories";
  status: "idle" | "countdown" | "answering" | "reviewing" | "roundComplete";
  listId: string;
  listTitle: string;
  prompts: string[];
  letter: string | null;
  answerDurationMs: number;
  usedListIds: string[];
  usedLetters: string[];
  countdownEndsAt: number | null;
  roundEndsAt: number | null;
  answers: Record<string, string[]>;
  currentPromptIndex: number;
  verdictsByPrompt: Record<number, Record<string, "valid" | "invalid">>;
  awardedPointsByPrompt: Record<number, Record<string, number>>;
  roundScoreDelta: Record<string, number>;
};

type StoryBuilderGameInternal = {
  id: string;
  type: "storyBuilder";
  status: "building" | "complete";
  mode: "stock" | "scratch";
  firstTurnParticipantId: string;
  turnOrder: string[];
  currentTurnIndex: number;
  sentences: { participantId: string | null; text: string }[];
  usedStarterIds: string[];
};

type MemoryCardInternal = {
  id: string;
  symbolId: string;
  matched: boolean;
};

type MemoryGameInternal = {
  id: string;
  type: "memory";
  phase: "playing" | "resolving" | "finished";
  boardSize: "30" | "36";
  cols: number;
  rows: number;
  cards: MemoryCardInternal[];
  playerOrder: string[];
  currentPlayerIndex: number;
  flippedCardIds: string[];
  scores: Record<string, number>;
  resolveEndsAtMs: number | null;
  finalScores: Record<string, number> | null;
};

type WordlePlayerInternal = {
  evaluations: WordleTile[][];
  guesses: string[];
  status: "racing" | "solved" | "failed";
  finishedAt: number | null;
};

type WordleGameInternal = {
  id: string;
  type: "wordle";
  status: "idle" | "countdown" | "racing" | "roundComplete";
  answer: string | null;
  usedAnswers: string[];
  countdownEndsAt: number | null;
  startedAt: number | null;
  players: Record<string, WordlePlayerInternal>;
  standings: WordleStanding[] | null;
  placementAwards: Record<string, number> | null;
  scoresApplied: boolean;
};

type TypeRacePlayerInternal = {
  status: "racing" | "finished" | "dnf";
  finishedAt: number | null;
  submittedText: string | null;
};

type TypeRaceGameInternal = {
  id: string;
  type: "typeRace";
  status: "idle" | "countdown" | "racing" | "results";
  prompt: TypeRacePrompt | null;
  usedPromptIds: string[];
  countdownEndsAt: number | null;
  startedAt: number | null;
  players: Record<string, TypeRacePlayerInternal>;
  standings: TypeRaceStanding[] | null;
  winnerIds: string[] | null;
  scoresApplied: boolean;
};

type GameInternal =
  | HangmanGameInternal
  | TwoTruthsGameInternal
  | TriviaGameInternal
  | WouldYouRatherGameInternal
  | IcebreakerGameInternal
  | GuessWhoSaidItGameInternal
  | GuessTheImageGameInternal
  | TwentyQuestionsGameInternal
  | CaptionThisGameInternal
  | PictionaryGameInternal
  | ApplesToApplesGameInternal
  | UnoGameInternal
  | BsGameInternal
  | MadlibsGameInternal
  | CatchPhraseGameInternal
  | TabooGameInternal
  | YahtzeeGameInternal
  | ScattergoriesGameInternal
  | StoryBuilderGameInternal
  | MemoryGameInternal
  | WordleGameInternal
  | TypeRaceGameInternal
  | MonopolyDealGameInternal
  | SplendorGameInternal
  | FriendlyFeudGameInternal
  | BadAdviceGameInternal
  | WheelOfFortuneGameInternal
  | TrivialPursuitGameInternal
  | CodenamesGameInternal;

// NOTE: Stored as an array even though the UI currently only allows one active
// game at a time. This keeps the room open for true multi-game-per-session
// support later without another data-model migration.
type SessionInternal = {
  sessionId: string;
  sessionName: string;
  joinCode: string;
  participants: ParticipantInternal[];
  games: GameInternal[];
  updatedAt: number;
  lobbyGamePreferences: Record<string, GameType[]>;
  sessionGameQueue: QueuedGame[];
  /** Ephemeral: host score edit in progress; not persisted to disk. */
  scoreEditingParticipantId?: string;
};

const normalizeLobbyGamePreferenceList = (value: unknown): GameType[] => {
  const asList = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  const out: GameType[] = [];
  for (const entry of asList) {
    const parsed = gameTypeSchema.safeParse(entry);
    if (parsed.success && !out.includes(parsed.data)) {
      out.push(parsed.data);
      if (out.length >= MAX_LOBBY_GAME_PREFERENCES) break;
    }
  }
  return out;
};

const pruneLobbyGamePreferences = (
  session: SessionInternal,
  prefs: Record<string, GameType[] | GameType> | undefined
): Record<string, GameType[]> => {
  const raw = prefs ?? {};
  const out: Record<string, GameType[]> = {};
  for (const [participantId, value] of Object.entries(raw)) {
    const p = session.participants.find((x) => x.id === participantId);
    if (!p || p.isHost || !participantIsActive(p)) continue;
    const games = normalizeLobbyGamePreferenceList(value);
    if (games.length > 0) {
      out[participantId] = games;
    }
  }
  return out;
};

const participantIsActive = (p: ParticipantInternal): boolean => p.isActive !== false;

const activeParticipants = (session: SessionInternal): ParticipantInternal[] =>
  session.participants.filter(participantIsActive);

const assertParticipantActiveForGameplay = (session: SessionInternal, participantId: string): void => {
  const p = session.participants.find((x) => x.id === participantId);
  if (!p || !participantIsActive(p)) {
    throw new Error("Inactive players cannot take this action.");
  }
};

const assertHost = (session: SessionInternal, participantId: string): void => {
  if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
    throw new Error("Only the host can perform this action.");
  }
};

const sessionGameQueueForPublicState = (session: SessionInternal): QueuedGame[] | undefined =>
  session.sessionGameQueue.length > 0 ? [...session.sessionGameQueue] : undefined;

type PersistedState = {
  sessions: SessionInternal[];
};

const WORD_ADJECTIVES = [
  "bright",
  "happy",
  "swift",
  "brave",
  "clever",
  "lively",
  "sunny",
  "kind",
  "mellow",
  "spark"
];

const WORD_NOUNS = [
  "otter",
  "eagle",
  "river",
  "comet",
  "maple",
  "echo",
  "summit",
  "harbor",
  "groove",
  "horizon"
];

const normalizeSessionCode = (input: string): string =>
  input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toUpperCase();

const randomWordCode = (): string => {
  const adjective = WORD_ADJECTIVES[Math.floor(Math.random() * WORD_ADJECTIVES.length)];
  const noun = WORD_NOUNS[Math.floor(Math.random() * WORD_NOUNS.length)];
  return `${adjective}-${noun}`.toUpperCase();
};

const maskWord = (word: string, guessedLetters: string[]): string => {
  const upperWord = word.toUpperCase();
  return upperWord
    .split("")
    .map((char) => {
      if (!/[A-Z]/.test(char)) {
        return char;
      }
      return guessedLetters.includes(char) ? char : "_";
    })
    .join("");
};

const nonCreatorGuessers = (
  session: SessionInternal,
  game: HangmanGameInternal
): ParticipantInternal[] =>
  activeParticipants(session).filter((p) => p.id !== game.puzzleCreatorId);

const firstGuesserId = (
  session: SessionInternal,
  game: HangmanGameInternal
): string | null => nonCreatorGuessers(session, game)[0]?.id ?? null;

const pickNextGuesser = (
  session: SessionInternal,
  game: HangmanGameInternal,
  currentId: string | null
): string | null => {
  const guessers = nonCreatorGuessers(session, game);
  if (guessers.length === 0) return null;
  if (!currentId) return guessers[0]!.id;
  const idx = guessers.findIndex((g) => g.id === currentId);
  if (idx === -1) return guessers[0]!.id;
  return guessers[(idx + 1) % guessers.length]!.id;
};

const appendHangmanActivity = (
  game: HangmanGameInternal,
  entry: Omit<HangmanActivity, "createdAt">
): void => {
  game.activityLog.push({ ...entry, createdAt: Date.now() });
  if (game.activityLog.length > 30) {
    game.activityLog = game.activityLog.slice(-30);
  }
};

const ensureGameShape = (game: GameInternal): GameInternal => {
  if (game.type === "hangman") {
    return {
      ...game,
      id: game.id ?? nanoid(6),
      mode: game.mode ?? "team",
      currentTurnId: game.currentTurnId ?? null,
      activeSolverId: game.activeSolverId ?? null,
      activityLog: game.activityLog ?? []
    };
  }
  if (game.type === "trivia") {
    const powerUps = freshTriviaPowerUpBookkeeping();
    return {
      ...game,
      id: game.id ?? nanoid(6),
      usedQuestionIds: game.usedQuestionIds ?? [],
      loading: game.loading ?? null,
      totalQuestions: game.totalQuestions ?? (game.questions.length || 1),
      powerUpsEnabled: game.powerUpsEnabled === true,
      difficulties: game.difficulties ?? powerUps.difficulties,
      powerUpsByPlayer: game.powerUpsByPlayer ?? {},
      pointsEarnedThisGame: game.pointsEarnedThisGame ?? {},
      hiddenOptionsByPlayer: game.hiddenOptionsByPlayer ?? {},
      googleCardByPlayer: game.googleCardByPlayer ?? {},
      blocks: game.blocks ?? [],
      poisonerId: game.poisonerId ?? null,
      plusOnePlayerIds: game.plusOnePlayerIds ?? [],
      scoreEffects: game.scoreEffects ?? {}
    };
  }
  if (game.type === "wouldYouRather") {
    return {
      ...game,
      id: game.id ?? nanoid(6),
      roundPrompts: game.roundPrompts ?? [],
      totalQuestions: Math.max(1, Number(game.totalQuestions) || 1),
      questionIndex: Math.max(0, Number(game.questionIndex) || 0),
      activePrompt: game.activePrompt ?? null,
      responses: game.responses ?? {},
      results: game.results ?? null,
      usedPromptIds: Array.isArray(game.usedPromptIds) ? game.usedPromptIds : [],
      allowParticipantSubmissions: game.allowParticipantSubmissions === true,
      inSubmittedRound: game.inSubmittedRound === true,
      submissions: Array.isArray(game.submissions) ? game.submissions : [],
      status: game.status === "results" || game.status === "finished" ? game.status : "questionOpen"
    };
  }
  if (game.type === "icebreaker") {
    const raw = game as IcebreakerGameInternal & { promptsPerParticipant?: number | null };
    return {
      ...game,
      id: game.id ?? nanoid(6),
      questions: game.questions ?? [],
      totalQuestions: game.totalQuestions ?? (game.questions?.length || 1),
      questionIndex: game.questionIndex ?? 0,
      activeQuestion: game.activeQuestion ?? null,
      privateSubmissions: game.privateSubmissions ?? {},
      revealed: game.revealed ?? [],
      usedQuestionIds: game.usedQuestionIds ?? [],
      promptsPerParticipant: raw.promptsPerParticipant ?? null,
      promptDraftsByParticipant: raw.promptDraftsByParticipant ?? {}
    };
  }
  if (game.type === "guessWhoSaidIt") {
    const g = game as GuessWhoSaidItGameInternal & { votingPrompts?: GuessWhoVotingPromptInternal[] | null };
    const legacyPrompts = Array.isArray(g.votingPrompts) ? g.votingPrompts : null;
    const migratedPrompt =
      g.votingPrompt ?? (legacyPrompts && legacyPrompts.length > 0 ? legacyPrompts[0]! : null);
    return {
      ...g,
      id: g.id ?? nanoid(6),
      questions: Array.isArray(g.questions) ? g.questions : [],
      totalQuestions: Math.max(1, Number(g.totalQuestions) || 1),
      questionIndex: Math.max(0, Number(g.questionIndex) || 0),
      activeQuestion: g.activeQuestion ?? null,
      privateSubmissions: g.privateSubmissions && typeof g.privateSubmissions === "object" ? g.privateSubmissions : {},
      answersByQuestionIndex:
        g.answersByQuestionIndex && typeof g.answersByQuestionIndex === "object" ? g.answersByQuestionIndex : {},
      usedQuestionIds: Array.isArray(g.usedQuestionIds) ? g.usedQuestionIds : [],
      votingQuestionIndex: Math.max(0, Number(g.votingQuestionIndex) || 0),
      votingPrompt: migratedPrompt,
      votes: g.votes && typeof g.votes === "object" ? g.votes : {},
      cumulativeCorrectByParticipant:
        g.cumulativeCorrectByParticipant && typeof g.cumulativeCorrectByParticipant === "object"
          ? g.cumulativeCorrectByParticipant
          : {},
      promptRevealSnapshot: g.promptRevealSnapshot ?? null,
      status:
        g.status === "idle" ||
        g.status === "collecting" ||
        g.status === "votingReady" ||
        g.status === "voting" ||
        g.status === "promptReveal" ||
        g.status === "roundSummary"
          ? g.status
          : "idle"
    };
  }
  if (game.type === "guessTheImage") {
    const desc = game.canonicalDescriptions ?? ["", "", "", ""];
    const setupMode: "single" | "everyone" = game.setupMode === "everyone" ? "everyone" : "single";
    const rawSlots = (game as GuessTheImageGameInternal).participantSetups;
    const participantSetups: Record<string, GuessImageParticipantSlotInternal> =
      rawSlots && typeof rawSlots === "object"
        ? Object.fromEntries(
            Object.entries(rawSlots).map(([id, slot]) => {
              const s = slot as GuessImageParticipantSlotInternal | undefined;
              const d0 = s?.canonicalDescriptions ?? ["", "", "", ""];
              return [
                id,
                {
                  imageFileId: s?.imageFileId ?? null,
                  canonicalDescriptions: [d0[0] ?? "", d0[1] ?? "", d0[2] ?? "", d0[3] ?? ""] as [
                    string,
                    string,
                    string,
                    string
                  ],
                  canonicalCorrectIndex: s?.canonicalCorrectIndex ?? 0,
                  revealDurationMs: s?.revealDurationMs ?? 60_000,
                  configured: s?.configured ?? false
                }
              ];
            })
          )
        : {};
    return {
      ...game,
      id: game.id ?? nanoid(6),
      setupMode,
      selectedRoundParticipantId:
        (game as GuessTheImageGameInternal).selectedRoundParticipantId === undefined
          ? null
          : (game as GuessTheImageGameInternal).selectedRoundParticipantId,
      participantSetups,
      canonicalDescriptions: [desc[0] ?? "", desc[1] ?? "", desc[2] ?? "", desc[3] ?? ""] as [
        string,
        string,
        string,
        string
      ],
      canonicalCorrectIndex: game.canonicalCorrectIndex ?? 0,
      revealDurationMs: game.revealDurationMs ?? 60_000,
      configured: game.configured ?? false,
      displayPerm: game.displayPerm ?? null,
      roundStartedAt: game.roundStartedAt ?? null,
      locks: game.locks ?? {},
      results: game.results ?? null,
      setupParticipantId: game.setupParticipantId ?? "",
      everyoneBetweenRounds: (game as GuessTheImageGameInternal).everyoneBetweenRounds === true
    };
  }
  if (game.type === "twentyQuestions") {
    const g = game as TwentyQuestionsGameInternal;
    const maxQ = Math.min(50, Math.max(1, Number(g.maxQuestions) || 20));
    return {
      ...g,
      id: g.id ?? nanoid(6),
      maxQuestions: maxQ,
      secretItem: g.secretItem ?? null,
      questionsUsed: g.questionsUsed ?? 0,
      currentAskerId: g.currentAskerId === undefined ? null : g.currentAskerId,
      questionLog: Array.isArray(g.questionLog) ? g.questionLog : [],
      questionDraft: g.questionDraft ?? null,
      outcome: g.outcome ?? null,
      scoresApplied: g.scoresApplied === true
    };
  }
  if (game.type === "captionThis") {
    const g = game as CaptionThisGameInternal;
    return {
      ...g,
      id: g.id ?? nanoid(6),
      imageFileId: g.imageFileId ?? null,
      roundNumber: Math.max(1, Number(g.roundNumber) || 1),
      captions: g.captions && typeof g.captions === "object" ? g.captions : {},
      entries: Array.isArray(g.entries) ? g.entries : [],
      displayOrder: Array.isArray(g.displayOrder) ? g.displayOrder : [],
      votes: g.votes && typeof g.votes === "object" ? g.votes : {}
    };
  }
  if (game.type === "pictionary") {
    const g = game as PictionaryGameInternal;
    const clampMs = (v: number): number =>
      Math.min(PICTORY_ROUND_DURATION_MAX_MS, Math.max(PICTORY_ROUND_DURATION_MIN_MS, v));
    const rd = clampMs(Number(g.roundDurationMs) || PICTORY_ROUND_DURATION_DEFAULT_MS);
    return {
      ...g,
      id: g.id ?? nanoid(6),
      roundDurationMs: rd,
      teamAIds: Array.isArray(g.teamAIds) ? g.teamAIds : [],
      teamBIds: Array.isArray(g.teamBIds) ? g.teamBIds : [],
      drawCounts: g.drawCounts && typeof g.drawCounts === "object" ? g.drawCounts : {},
      strokes: Array.isArray(g.strokes) ? g.strokes : [],
      usedClueIds: Array.isArray(g.usedClueIds) ? g.usedClueIds : [],
      currentPrompt: g.currentPrompt ?? null,
      currentClueId: g.currentClueId ?? null,
      drawerId: g.drawerId ?? null,
      activeTeam: g.activeTeam === "A" || g.activeTeam === "B" ? g.activeTeam : null,
      roundStartedAt: g.roundStartedAt ?? null,
      roundEndsAt: g.roundEndsAt ?? null,
      roundBreakEndsAt: g.roundBreakEndsAt ?? null,
      revealedPrompt: g.revealedPrompt ?? null,
      lastRoundResult: g.lastRoundResult === "correct" || g.lastRoundResult === "timeout" ? g.lastRoundResult : null,
      roundBreakNextTeam: g.roundBreakNextTeam === "A" || g.roundBreakNextTeam === "B" ? g.roundBreakNextTeam : null
    };
  }
  if (game.type === "applesToApples") {
    const g = game as ApplesToApplesGameInternal;
    return {
      ...g,
      id: g.id ?? nanoid(6),
      mode: g.mode === "finite" ? "finite" : "standard",
      roundNumber: Math.max(1, Number(g.roundNumber) || 1),
      judgeOrder: Array.isArray(g.judgeOrder) ? g.judgeOrder : [],
      judgeIndex: Math.max(0, Number(g.judgeIndex) || 0),
      topicId: g.topicId ?? "",
      topicText: g.topicText ?? "",
      usedTopicIds: Array.isArray(g.usedTopicIds) ? g.usedTopicIds : [],
      hands: g.hands && typeof g.hands === "object" ? g.hands : {},
      drawPile: Array.isArray(g.drawPile) ? g.drawPile : [],
      discardPile: Array.isArray(g.discardPile) ? g.discardPile : [],
      submissions: g.submissions && typeof g.submissions === "object" ? g.submissions : {},
      entries: Array.isArray(g.entries) ? g.entries : [],
      displayOrder: Array.isArray(g.displayOrder) ? g.displayOrder : [],
      roundWinnerEntryId: g.roundWinnerEntryId ?? null,
      roundWinnerParticipantId: g.roundWinnerParticipantId ?? null,
      roundWinningText: g.roundWinningText ?? null,
      roundResultReveal: Array.isArray(g.roundResultReveal) ? g.roundResultReveal : null,
      setAsideEntryIds: Array.isArray(g.setAsideEntryIds) ? g.setAsideEntryIds : [],
      status:
        g.status === "collecting" ||
        g.status === "judging" ||
        g.status === "roundResult" ||
        g.status === "finished"
          ? g.status
          : "collecting"
    };
  }
  if (game.type === "uno") {
    const g = game as UnoGameInternal;
    const ac = g.activeColor;
    const activeColor: UnoActiveColor =
      ac === "red" || ac === "yellow" || ac === "green" || ac === "blue" ? ac : "red";
    return {
      ...g,
      id: g.id ?? nanoid(6),
      mode: g.mode === "noMercy" ? "noMercy" : "classic",
      playerOrder: Array.isArray(g.playerOrder) ? g.playerOrder : [],
      hands: g.hands && typeof g.hands === "object" ? g.hands : {},
      drawPile: Array.isArray(g.drawPile) ? g.drawPile : [],
      discardPile: Array.isArray(g.discardPile) ? g.discardPile : [],
      currentPlayerIndex: Math.max(0, Number(g.currentPlayerIndex) || 0),
      direction: g.direction === -1 ? -1 : 1,
      activeColor,
      winnerParticipantId: g.winnerParticipantId ?? null,
      scoresApplied: g.scoresApplied === true,
      unoCatchOpenFor: g.unoCatchOpenFor ?? null,
      unoCatchAllowedAfterMs:
        typeof g.unoCatchAllowedAfterMs === "number" && Number.isFinite(g.unoCatchAllowedAfterMs)
          ? g.unoCatchAllowedAfterMs
          : null,
      unoAnnouncedParticipantId: g.unoAnnouncedParticipantId ?? null,
      pendingDrawnCardId: g.pendingDrawnCardId ?? null,
      pendingDrawAmount: Math.max(0, Number(g.pendingDrawAmount) || 0),
      pendingDrawMinValue: Math.max(0, Number(g.pendingDrawMinValue) || 0),
      eliminatedParticipantIds: Array.isArray(g.eliminatedParticipantIds)
        ? g.eliminatedParticipantIds.filter((id) => typeof id === "string" && id.length > 0)
        : [],
      eliminatedHands:
        g.eliminatedHands && typeof g.eliminatedHands === "object" ? g.eliminatedHands : {},
      pendingAction: g.pendingAction ?? null,
      status: g.status === "finished" || g.status === "playing" ? g.status : "playing"
    };
  }
  if (game.type === "bs") {
    const g = game as BsGameInternal;
    return {
      ...g,
      id: g.id ?? nanoid(6),
      playerOrder: Array.isArray(g.playerOrder) ? g.playerOrder : [],
      hands: g.hands && typeof g.hands === "object" ? g.hands : {},
      discardPile: Array.isArray(g.discardPile) ? g.discardPile : [],
      currentPlayerIndex: Math.max(0, Number(g.currentPlayerIndex) || 0),
      currentRankIndex: Math.max(0, Number(g.currentRankIndex) || 0) % 13,
      pendingPlayerId: g.pendingPlayerId ?? null,
      pendingPlayedCards: Array.isArray(g.pendingPlayedCards) ? g.pendingPlayedCards : [],
      believedParticipantIds: Array.isArray(g.believedParticipantIds) ? g.believedParticipantIds : [],
      calledBsParticipantId: g.calledBsParticipantId ?? null,
      finishedPlayerIds: Array.isArray(g.finishedPlayerIds) ? g.finishedPlayerIds : [],
      finalScores: g.finalScores && typeof g.finalScores === "object" ? g.finalScores : {},
      status:
        g.status === "playing" || g.status === "challenging" || g.status === "challenged" || g.status === "finished"
          ? g.status
          : "playing"
    };
  }
  if (game.type === "monopolyDeal") {
    const g = game as MonopolyDealGameInternal;
    return {
      ...g,
      id: g.id ?? nanoid(6),
      playerOrder: Array.isArray(g.playerOrder) ? g.playerOrder : [],
      hands: g.hands && typeof g.hands === "object" ? g.hands : {},
      boards: g.boards && typeof g.boards === "object" ? g.boards : {},
      drawPile: Array.isArray(g.drawPile) ? g.drawPile : [],
      discardPile: Array.isArray(g.discardPile) ? g.discardPile : [],
      currentPlayerIndex: Math.max(0, Number(g.currentPlayerIndex) || 0),
      playsRemaining: Math.max(0, Number(g.playsRemaining) || 0),
      wagers: g.wagers && typeof g.wagers === "object" ? g.wagers : {},
      submittedWagerIds: Array.isArray(g.submittedWagerIds) ? g.submittedWagerIds : [],
      pot: Math.max(0, Number(g.pot) || 0),
      pendingResolution: g.pendingResolution ?? null,
      recentEvent: g.recentEvent ?? null,
      recentEventBatch: Array.isArray(g.recentEventBatch) ? g.recentEventBatch : [],
      eventSeq: Math.max(0, Number(g.eventSeq) || 0),
      winnerHand: Array.isArray(g.winnerHand) ? g.winnerHand : null,
      winnerBoard: g.winnerBoard ?? null,
      pendingActionRestore: g.pendingActionRestore ?? null,
      undoableBank: g.undoableBank ?? null,
      actionLog: Array.isArray(g.actionLog) ? g.actionLog : [],
      justSayNoLate: g.justSayNoLate ?? null,
      justSayNoUndoBoards: g.justSayNoUndoBoards ?? null,
      winnerParticipantId: g.winnerParticipantId ?? null,
      scoresApplied: g.scoresApplied === true,
      status: g.status === "wagering" || g.status === "playing" || g.status === "finished" ? g.status : "wagering",
      phase: g.phase === "discarding" ? "discarding" : "playing",
      drawnThisTurn: g.drawnThisTurn === true,
      hadEmptyHandAtTurnStart: g.hadEmptyHandAtTurnStart === true
    };
  }
  if (game.type === "splendor") {
    const g = game as SplendorGameInternal;
    const playerOrder = Array.isArray(g.playerOrder) ? g.playerOrder : [];
    const playerCount = Math.max(SPLENDOR_MIN_PLAYERS, Math.min(playerOrder.length, SPLENDOR_MAX_PLAYERS));
    const marketSlots = marketSlotsForPlayerCount(playerCount || SPLENDOR_MIN_PLAYERS);
    const normalizeMarketTier = (tier: 1 | 2 | 3): (string | null)[] => {
      const row = Array.isArray(g.market?.[tier]) ? [...g.market[tier]] : [];
      while (row.length < marketSlots) {
        row.push(null);
      }
      return row.slice(0, marketSlots);
    };
    return {
      ...g,
      id: g.id ?? nanoid(6),
      type: "splendor" as const,
      playerOrder,
      currentPlayerIndex: Math.max(0, Number(g.currentPlayerIndex) || 0),
      bank: g.bank ?? {
        white: 0,
        blue: 0,
        green: 0,
        red: 0,
        black: 0,
        gold: 0
      },
      decks: g.decks ?? { 1: [], 2: [], 3: [] },
      market: {
        1: normalizeMarketTier(1),
        2: normalizeMarketTier(2),
        3: normalizeMarketTier(3)
      },
      nobleIds: Array.isArray(g.nobleIds) ? g.nobleIds : [],
      players: g.players && typeof g.players === "object" ? g.players : {},
      pending: g.pending ?? null,
      prestigeToEnd:
        typeof g.prestigeToEnd === "number" && g.prestigeToEnd > 0
          ? g.prestigeToEnd
          : prestigeToEndForPlayerCount(playerCount || SPLENDOR_MIN_PLAYERS),
      finalRoundAnchorPlayerId:
        typeof g.finalRoundAnchorPlayerId === "string" ? g.finalRoundAnchorPlayerId : null,
      finalRoundCompletedIds: Array.isArray(g.finalRoundCompletedIds) ? g.finalRoundCompletedIds : [],
      winnerParticipantIds: Array.isArray(g.winnerParticipantIds) ? g.winnerParticipantIds : null,
      scoresApplied: g.scoresApplied === true,
      status: g.status === "finished" || g.status === "playing" ? g.status : "playing"
    };
  }
  if (game.type === "madlibs") {
    const g = game as MadlibsGameInternal;
    const template = g.template ?? pickMadlibTemplate([]);
    const blankCount = madlibBlankCount(template);
    const words =
      Array.isArray(g.words) && g.words.length === blankCount
        ? g.words.map((word) => (typeof word === "string" ? word : null))
        : Array.from({ length: blankCount }, () => null);
    const fillerParticipantIds =
      Array.isArray(g.fillerParticipantIds) && g.fillerParticipantIds.length === blankCount
        ? g.fillerParticipantIds
        : Array.from({ length: blankCount }, () => "");
    return {
      ...g,
      id: g.id ?? nanoid(6),
      template,
      status: g.status === "reading" ? "reading" : "filling",
      currentBlankIndex: Math.max(0, Math.min(blankCount, Number(g.currentBlankIndex) || 0)),
      words,
      fillerParticipantIds,
      readerParticipantId: g.readerParticipantId ?? null,
      usedTemplateIds: Array.isArray(g.usedTemplateIds) ? g.usedTemplateIds : []
    };
  }
  if (game.type === "catchPhrase") {
    const g = game as CatchPhraseGameInternal;
    const roundStartedAt = g.roundStartedAt ?? null;
    const roundEndsAt = g.roundEndsAt ?? null;
    let slowPhaseEndsAt = typeof g.slowPhaseEndsAt === "number" ? g.slowPhaseEndsAt : null;
    let mediumPhaseEndsAt = typeof g.mediumPhaseEndsAt === "number" ? g.mediumPhaseEndsAt : null;
    if (
      roundStartedAt !== null
      && roundEndsAt !== null
      && roundEndsAt > roundStartedAt
      && (slowPhaseEndsAt === null || mediumPhaseEndsAt === null)
    ) {
      const span = roundEndsAt - roundStartedAt;
      slowPhaseEndsAt = roundStartedAt + Math.floor(span / 3);
      mediumPhaseEndsAt = roundStartedAt + Math.floor((2 * span) / 3);
    }
    return {
      ...g,
      id: g.id ?? nanoid(6),
      status: g.status === "teamSetup" || g.status === "playing" || g.status === "finished" ? g.status : "teamSetup",
      roundPhase: g.roundPhase === "awaitingRoundStart" || g.roundPhase === "live" ? g.roundPhase : null,
      teamAIds: Array.isArray(g.teamAIds) ? g.teamAIds : [],
      teamBIds: Array.isArray(g.teamBIds) ? g.teamBIds : [],
      teamScores: {
        A: Math.max(0, Number(g.teamScores?.A) || 0),
        B: Math.max(0, Number(g.teamScores?.B) || 0)
      },
      passOrder: Array.isArray(g.passOrder) ? g.passOrder : [],
      holderIndex: typeof g.holderIndex === "number" ? g.holderIndex : null,
      usedClueIds: Array.isArray(g.usedClueIds) ? g.usedClueIds : [],
      currentClueId: g.currentClueId ?? null,
      currentPhrase: g.currentPhrase ?? null,
      clueSkipUsedThisHold: g.clueSkipUsedThisHold === true,
      roundStartedAt,
      slowPhaseEndsAt,
      mediumPhaseEndsAt,
      roundEndsAt,
      winnerTeam: g.winnerTeam === "A" || g.winnerTeam === "B" ? g.winnerTeam : null
    };
  }
  if (game.type === "yahtzee") {
    const g = game as YahtzeeGameInternal;
    const mode: YahtzeeMode = g.mode === "simultaneous" ? "simultaneous" : "turns";
    const playerOrder = Array.isArray(g.playerOrder) ? [...g.playerOrder] : [];
    const sheets: Record<string, YahtzeeSheetRow[]> = {};
    for (const pid of playerOrder) {
      const rows = g.sheetsByParticipant?.[pid];
      sheets[pid] = Array.isArray(rows)
        ? rows.filter((r) => r && typeof r.category === "string" && typeof r.points === "number")
        : [];
    }
    const clampDie = (n: number): number => Math.min(6, Math.max(1, Math.floor(Number(n)) || 1));
    const rawDice = Array.isArray(g.dice) && g.dice.length === 5 ? g.dice : [1, 1, 1, 1, 1];
    const dice: [number, number, number, number, number] = [
      clampDie(rawDice[0]!),
      clampDie(rawDice[1]!),
      clampDie(rawDice[2]!),
      clampDie(rawDice[3]!),
      clampDie(rawDice[4]!)
    ];
    const h = Array.isArray(g.held) && g.held.length === 5 ? g.held : [false, false, false, false, false];
    const held: [boolean, boolean, boolean, boolean, boolean] = [
      Boolean(h[0]),
      Boolean(h[1]),
      Boolean(h[2]),
      Boolean(h[3]),
      Boolean(h[4])
    ];
    const ru: 1 | 2 | 3 = g.rollsUsed === 2 || g.rollsUsed === 3 ? g.rollsUsed : 1;
    let currentPlayerIndex = Math.max(0, Math.floor(Number(g.currentPlayerIndex) || 0));
    if (playerOrder.length > 0) {
      currentPlayerIndex %= playerOrder.length;
    } else {
      currentPlayerIndex = 0;
    }
    const normalizeDiceTuple = (
      raw: unknown
    ): [number, number, number, number, number] => {
      const values = Array.isArray(raw) && raw.length === 5 ? raw : [1, 1, 1, 1, 1];
      return [
        clampDie(values[0] as number),
        clampDie(values[1] as number),
        clampDie(values[2] as number),
        clampDie(values[3] as number),
        clampDie(values[4] as number)
      ];
    };
    const normalizeHeldTuple = (raw: unknown): [boolean, boolean, boolean, boolean, boolean] => {
      const values = Array.isArray(raw) && raw.length === 5 ? raw : [false, false, false, false, false];
      return [Boolean(values[0]), Boolean(values[1]), Boolean(values[2]), Boolean(values[3]), Boolean(values[4])];
    };
    const diceByParticipant: Record<string, [number, number, number, number, number]> = {};
    const heldByParticipant: Record<string, [boolean, boolean, boolean, boolean, boolean]> = {};
    const rollsUsedByParticipant: Record<string, 1 | 2 | 3> = {};
    const pendingCategoryByParticipant: Record<string, YahtzeeCategory | null> = {};
    for (const pid of playerOrder) {
      const sourceDice = g.diceByParticipant?.[pid];
      const sourceHeld = g.heldByParticipant?.[pid];
      const sourceRolls = g.rollsUsedByParticipant?.[pid];
      diceByParticipant[pid] = normalizeDiceTuple(sourceDice ?? g.dice);
      heldByParticipant[pid] = normalizeHeldTuple(sourceHeld ?? g.held);
      rollsUsedByParticipant[pid] = sourceRolls === 2 || sourceRolls === 3 ? sourceRolls : 1;
      pendingCategoryByParticipant[pid] = g.pendingCategoryByParticipant?.[pid] ?? null;
    }
    const latestYahtzee =
      g.latestYahtzee
      && typeof g.latestYahtzee === "object"
      && typeof g.latestYahtzee.participantId === "string"
      && typeof g.latestYahtzee.createdAtMs === "number"
        ? {
            participantId: g.latestYahtzee.participantId,
            createdAtMs: Math.floor(g.latestYahtzee.createdAtMs)
          }
        : null;
    return {
      ...g,
      id: g.id ?? nanoid(6),
      status: g.status === "finished" || g.status === "playing" ? g.status : "playing",
      mode,
      playerOrder,
      currentPlayerIndex,
      dice,
      held,
      rollsUsed: ru,
      pendingCategory: g.pendingCategory ?? null,
      diceByParticipant,
      heldByParticipant,
      rollsUsedByParticipant,
      pendingCategoryByParticipant,
      latestYahtzee,
      sheetsByParticipant: sheets,
      scoresApplied: g.scoresApplied === true,
      yahtzeeGrandTotals:
        g.yahtzeeGrandTotals && typeof g.yahtzeeGrandTotals === "object" ? { ...g.yahtzeeGrandTotals } : undefined,
      placementAwards:
        g.placementAwards && typeof g.placementAwards === "object" ? { ...g.placementAwards } : undefined,
      winnerParticipantId: typeof g.winnerParticipantId === "string" ? g.winnerParticipantId : null
    };
  }
  if (game.type === "storyBuilder") {
    const g = game as StoryBuilderGameInternal;
    const sentences = Array.isArray(g.sentences)
      ? g.sentences
          .filter((row) => row && typeof row.text === "string")
          .map((row) => ({
            participantId: typeof row.participantId === "string" ? row.participantId : null,
            text: row.text.trim()
          }))
          .filter((row) => row.text.length > 0)
      : [];
    const turnOrder = Array.isArray(g.turnOrder) ? g.turnOrder.filter((id) => typeof id === "string" && id.length > 0) : [];
    let currentTurnIndex = Math.max(0, Math.floor(Number(g.currentTurnIndex) || 0));
    if (turnOrder.length > 0) {
      currentTurnIndex %= turnOrder.length;
    } else {
      currentTurnIndex = 0;
    }
    return {
      ...g,
      id: g.id ?? nanoid(6),
      status: g.status === "complete" ? "complete" : "building",
      mode: g.mode === "scratch" ? "scratch" : "stock",
      firstTurnParticipantId: typeof g.firstTurnParticipantId === "string" ? g.firstTurnParticipantId : "",
      turnOrder,
      currentTurnIndex,
      sentences,
      usedStarterIds: Array.isArray(g.usedStarterIds) ? g.usedStarterIds : []
    };
  }
  if (game.type === "memory") {
    const g = game as MemoryGameInternal;
    const rawBoardSize = g.boardSize as string;
    const boardSize = rawBoardSize === "36" || rawBoardSize === "40" ? "36" : "30";
    const cols = 6;
    const rows = boardSize === "36" ? 6 : Math.max(1, Math.floor(Number(g.rows) || 5));
    const cards = Array.isArray(g.cards)
      ? g.cards
          .filter((c) => c && typeof c.id === "string" && typeof c.symbolId === "string")
          .map((c) => ({
            id: c.id,
            symbolId: c.symbolId,
            matched: c.matched === true
          }))
      : [];
    const playerOrder = Array.isArray(g.playerOrder)
      ? g.playerOrder.filter((id) => typeof id === "string" && id.length > 0)
      : [];
    let currentPlayerIndex = Math.max(0, Math.floor(Number(g.currentPlayerIndex) || 0));
    if (playerOrder.length > 0) {
      currentPlayerIndex %= playerOrder.length;
    } else {
      currentPlayerIndex = 0;
    }
    const persistedPhase =
      g.phase === "finished" || g.phase === "resolving" || g.phase === "playing" ? g.phase : "playing";
    const phase: MemoryGameInternal["phase"] =
      persistedPhase === "resolving" ? "playing" : persistedPhase === "finished" ? "finished" : "playing";
    let flippedCardIds = Array.isArray(g.flippedCardIds)
      ? g.flippedCardIds.filter((id) => typeof id === "string" && id.length > 0)
      : [];
    if (persistedPhase === "resolving" || phase === "finished") {
      flippedCardIds = [];
    }
    const scores: Record<string, number> = {};
    if (g.scores && typeof g.scores === "object") {
      for (const [k, v] of Object.entries(g.scores)) {
        scores[k] = Math.max(0, Math.floor(Number(v) || 0));
      }
    }
    const finalScores =
      phase === "finished" && g.finalScores && typeof g.finalScores === "object"
        ? Object.fromEntries(
            Object.entries(g.finalScores).map(([k, v]) => [k, Math.max(0, Math.floor(Number(v) || 0))])
          )
        : phase === "finished"
          ? { ...scores }
          : null;
    return {
      ...g,
      id: g.id ?? nanoid(6),
      type: "memory",
      boardSize,
      cols,
      rows,
      cards,
      playerOrder,
      currentPlayerIndex,
      flippedCardIds,
      scores,
      phase,
      resolveEndsAtMs: null,
      finalScores
    };
  }
  if (game.type === "wordle") {
    const g = game as WordleGameInternal;
    const status =
      g.status === "countdown" || g.status === "racing" || g.status === "roundComplete" || g.status === "idle"
        ? g.status
        : "idle";
    const players: Record<string, WordlePlayerInternal> = {};
    if (g.players && typeof g.players === "object") {
      for (const [pid, raw] of Object.entries(g.players)) {
        if (!raw || typeof raw !== "object") {
          continue;
        }
        const evaluations = Array.isArray(raw.evaluations)
          ? raw.evaluations
              .filter((row) => Array.isArray(row) && row.length === WORDLE_WORD_LENGTH)
              .map((row) =>
                row.map((tile) =>
                  tile === "correct" || tile === "present" || tile === "absent" ? tile : "absent"
                )
              )
              .slice(0, WORDLE_MAX_GUESSES)
          : [];
        const guesses = Array.isArray(raw.guesses)
          ? raw.guesses
              .filter((w) => typeof w === "string" && w.length === WORDLE_WORD_LENGTH)
              .map((w) => w.toLowerCase())
              .slice(0, WORDLE_MAX_GUESSES)
          : [];
        players[pid] = {
          evaluations,
          guesses,
          status: raw.status === "solved" || raw.status === "failed" ? raw.status : "racing",
          finishedAt: typeof raw.finishedAt === "number" ? raw.finishedAt : null
        };
      }
    }
    // Mid-countdown/racing timers are not restored after process restart.
    const restoredStatus = status === "countdown" || status === "racing" ? "idle" : status;
    return {
      id: g.id ?? nanoid(6),
      type: "wordle",
      status: restoredStatus,
      answer: null,
      usedAnswers: Array.isArray(g.usedAnswers)
        ? g.usedAnswers.filter((w) => typeof w === "string").map((w) => w.toLowerCase())
        : [],
      countdownEndsAt: null,
      startedAt: null,
      players: restoredStatus === "idle" ? {} : players,
      standings: Array.isArray(g.standings) ? g.standings : null,
      placementAwards: g.placementAwards && typeof g.placementAwards === "object" ? { ...g.placementAwards } : null,
      scoresApplied: g.scoresApplied === true
    };
  }
  if (game.type === "typeRace") {
    const g = game as TypeRaceGameInternal;
    const status =
      g.status === "countdown" || g.status === "racing" || g.status === "results" || g.status === "idle"
        ? g.status
        : "idle";
    const players: Record<string, TypeRacePlayerInternal> = {};
    if (g.players && typeof g.players === "object") {
      for (const [pid, raw] of Object.entries(g.players)) {
        if (!raw || typeof raw !== "object") {
          continue;
        }
        players[pid] = {
          status: raw.status === "finished" || raw.status === "dnf" ? raw.status : "racing",
          finishedAt: typeof raw.finishedAt === "number" ? raw.finishedAt : null,
          submittedText: typeof raw.submittedText === "string" ? raw.submittedText : null
        };
      }
    }
    const restoredStatus = status === "countdown" || status === "racing" ? "idle" : status;
    const prompt =
      g.prompt && typeof g.prompt.id === "string" && typeof g.prompt.text === "string"
        ? { id: g.prompt.id, text: g.prompt.text }
        : null;
    return {
      id: g.id ?? nanoid(6),
      type: "typeRace",
      status: restoredStatus,
      prompt: restoredStatus === "results" ? prompt : null,
      usedPromptIds: Array.isArray(g.usedPromptIds)
        ? g.usedPromptIds.filter((id) => typeof id === "string")
        : [],
      countdownEndsAt: null,
      startedAt: restoredStatus === "results" && typeof g.startedAt === "number" ? g.startedAt : null,
      players: restoredStatus === "idle" ? {} : players,
      standings: Array.isArray(g.standings) ? g.standings : null,
      winnerIds: Array.isArray(g.winnerIds) ? g.winnerIds.filter((id) => typeof id === "string") : null,
      scoresApplied: g.scoresApplied === true
    };
  }
  if (game.type === "friendlyFeud") {
    return hydrateFriendlyFeudGame(game as FriendlyFeudGameInternal);
  }
  if (game.type === "wheelOfFortune") {
    return hydrateWheelOfFortuneGame(game as WheelOfFortuneGameInternal);
  }
  if (game.type === "trivialPursuit") {
    return hydrateTrivialPursuitGame(game as TrivialPursuitGameInternal);
  }
  if (game.type === "codenames") {
    return hydrateCodenamesGame(game as CodenamesGameInternal);
  }
  if (game.type === "badAdvice") {
    const g = game as BadAdviceGameInternal;
    const prompts = Array.isArray(g.prompts)
      ? g.prompts
          .filter((p) => p && typeof p.id === "string" && typeof p.text === "string")
          .map((p) => ({ id: p.id, text: p.text }))
      : [];
    const totalRounds = Math.max(1, Number(g.totalRounds) || prompts.length || 1);
    const roundIndex = Math.min(
      Math.max(0, Number(g.roundIndex) || 0),
      Math.max(0, prompts.length - 1)
    );
    const status =
      g.status === "collecting" ||
      g.status === "voting" ||
      g.status === "results" ||
      g.status === "finished"
        ? g.status
        : "collecting";
    return {
      id: g.id ?? nanoid(6),
      type: "badAdvice",
      status,
      prompts,
      roundIndex,
      totalRounds,
      advice: g.advice && typeof g.advice === "object" ? g.advice : {},
      entries: Array.isArray(g.entries) ? g.entries : [],
      displayOrder: Array.isArray(g.displayOrder) ? g.displayOrder : [],
      votes: g.votes && typeof g.votes === "object" ? g.votes : {},
      usedPromptIds: Array.isArray(g.usedPromptIds) ? g.usedPromptIds : [],
      roundScoreApplied: g.roundScoreApplied === true
    };
  }
  if (game.type === "scattergories") {
    const g = game as ScattergoriesGameInternal;
    return {
      ...g,
      id: g.id ?? nanoid(6),
      verdictsByPrompt: g.verdictsByPrompt && typeof g.verdictsByPrompt === "object" ? g.verdictsByPrompt : {},
      awardedPointsByPrompt:
        g.awardedPointsByPrompt && typeof g.awardedPointsByPrompt === "object" ? g.awardedPointsByPrompt : {},
      roundScoreDelta: g.roundScoreDelta && typeof g.roundScoreDelta === "object" ? g.roundScoreDelta : {},
      answers: g.answers && typeof g.answers === "object" ? g.answers : {}
    };
  }
  if (game.type === "taboo") {
    const g = game as TabooGameInternal;
    const cursor = (value: { A?: number; B?: number } | undefined, team: TabooTeamId): number =>
      Math.max(0, Number(value?.[team]) || 0);
    return {
      ...g,
      id: g.id ?? nanoid(6),
      status: g.status === "teamSetup" || g.status === "playing" || g.status === "finished" ? g.status : "teamSetup",
      roundPhase: g.roundPhase === "awaitingTurnStart" || g.roundPhase === "live" ? g.roundPhase : null,
      turnDurationMs: clampTabooTurnMs(g.turnDurationMs),
      targetScore: clampTabooTarget(g.targetScore),
      teamAIds: Array.isArray(g.teamAIds) ? g.teamAIds : [],
      teamBIds: Array.isArray(g.teamBIds) ? g.teamBIds : [],
      teamAOrder: Array.isArray(g.teamAOrder) ? g.teamAOrder : [],
      teamBOrder: Array.isArray(g.teamBOrder) ? g.teamBOrder : [],
      teamScores: {
        A: Math.max(0, Number(g.teamScores?.A) || 0),
        B: Math.max(0, Number(g.teamScores?.B) || 0)
      },
      givingTeam: g.givingTeam === "A" || g.givingTeam === "B" ? g.givingTeam : null,
      giverCursor: { A: cursor(g.giverCursor, "A"), B: cursor(g.giverCursor, "B") },
      buzzerCursor: { A: cursor(g.buzzerCursor, "A"), B: cursor(g.buzzerCursor, "B") },
      usedCardIds: Array.isArray(g.usedCardIds) ? g.usedCardIds : [],
      currentCard:
        g.currentCard && typeof g.currentCard.target === "string" && Array.isArray(g.currentCard.forbidden)
          ? g.currentCard
          : null,
      turnStartedAt: typeof g.turnStartedAt === "number" ? g.turnStartedAt : null,
      turnEndsAt: typeof g.turnEndsAt === "number" ? g.turnEndsAt : null,
      lastResult: g.lastResult && typeof g.lastResult.target === "string" ? g.lastResult : null,
      winnerTeam: g.winnerTeam === "A" || g.winnerTeam === "B" ? g.winnerTeam : null
    };
  }
  return { ...game, id: game.id ?? nanoid(6) };
};

const yahtzeeRollDie = (): number => Math.floor(Math.random() * 6) + 1;
const YAHTZEE_TOTAL_ROUNDS_PER_PLAYER = 13;

const yahtzeeRollFiveDice = (): [number, number, number, number, number] => [
  yahtzeeRollDie(),
  yahtzeeRollDie(),
  yahtzeeRollDie(),
  yahtzeeRollDie(),
  yahtzeeRollDie()
];

const yahtzeeRerollKeepingHeld = (
  dice: [number, number, number, number, number],
  held: [boolean, boolean, boolean, boolean, boolean]
): [number, number, number, number, number] => {
  const next: number[] = [...dice];
  for (let i = 0; i < 5; i += 1) {
    if (!held[i]) {
      next[i] = yahtzeeRollDie();
    }
  }
  return next as [number, number, number, number, number];
};

const yahtzeeSheetHasCategory = (rows: YahtzeeSheetRow[], category: YahtzeeCategory): boolean =>
  rows.some((row) => row.category === category);

const yahtzeePlayerFinished = (rows: YahtzeeSheetRow[]): boolean => rows.length >= YAHTZEE_TOTAL_ROUNDS_PER_PLAYER;

const yahtzeeEveryoneFinished = (game: YahtzeeGameInternal): boolean => {
  if (game.playerOrder.length === 0) {
    return false;
  }
  for (const pid of game.playerOrder) {
    if (!yahtzeePlayerFinished(game.sheetsByParticipant[pid] ?? [])) {
      return false;
    }
  }
  return true;
};

/** Delay before others may call missed UNO after someone plays down to one card without declaring. */
const UNO_MISS_CATCH_DELAY_MS = 2000;
/** Memory: face-up time for a non-matching pair before flipping back. */
const MEMORY_MISMATCH_DELAY_MS = 2000;

const memoryCardToPublic = (card: MemoryCardInternal, game: MemoryGameInternal): MemoryCardPublic => {
  const sym = getMemorySymbolById(card.symbolId);
  const faceUp = card.matched || game.flippedCardIds.includes(card.id);
  if (!sym || !faceUp) {
    return { id: card.id, status: "hidden" };
  }
  const status = card.matched ? ("matched" as const) : ("shown" as const);
  return {
    id: card.id,
    status,
    symbolId: card.symbolId,
    iconSrc: sym.iconSrc
  };
};
const BS_RANKS: BsRank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

const bsCurrentRank = (game: BsGameInternal): BsRank => BS_RANKS[game.currentRankIndex % BS_RANKS.length]!;

const madlibsBlankPrompts = (template: MadlibTemplate): MadlibsBlankPrompt[] =>
  template.segments
    .filter((segment): segment is { kind: "blank"; prompt: MadlibsBlankPrompt } => segment.kind === "blank")
    .map((segment) => segment.prompt);

const madlibsRotateFillers = (participantIds: string[], blankCount: number): string[] => {
  if (participantIds.length === 0) {
    return [];
  }
  return Array.from({ length: blankCount }, (_unused, index) => participantIds[index % participantIds.length]!);
};

const madlibsPickReader = (participantIds: string[], avoidParticipantId: string | null = null): string | null => {
  if (participantIds.length === 0) {
    return null;
  }
  const preferred =
    avoidParticipantId && participantIds.length > 1
      ? participantIds.filter((participantId) => participantId !== avoidParticipantId)
      : participantIds;
  const pool = preferred.length > 0 ? preferred : participantIds;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
};

const storyBuilderRotateTurnOrder = (participantIds: string[], firstTurnParticipantId: string): string[] => {
  if (participantIds.length === 0) {
    return [];
  }
  const idx = participantIds.indexOf(firstTurnParticipantId);
  const start = idx === -1 ? 0 : idx;
  return [...participantIds.slice(start), ...participantIds.slice(0, start)];
};

const storyBuilderJoinFullStory = (sentences: { text: string }[]): string =>
  sentences.map((entry) => entry.text.trim()).filter(Boolean).join(" ");

const shuffleEntryIds = (ids: string[]): string[] => {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]!;
    a[i] = a[j]!;
    a[j] = t;
  }
  return a;
};

const shuffleGuessWhoSlotsInPlace = (slots: GuessWhoSlotInternal[]): void => {
  for (let i = slots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = slots[i]!;
    slots[i] = slots[j]!;
    slots[j] = t;
  }
};

const applesJudgeId = (game: ApplesToApplesGameInternal): string => {
  if (game.judgeOrder.length === 0) {
    return "";
  }
  return game.judgeOrder[game.judgeIndex % game.judgeOrder.length]!;
};

const applesNonJudgeIds = (session: SessionInternal, game: ApplesToApplesGameInternal): string[] => {
  const j = applesJudgeId(game);
  return activeParticipants(session)
    .map((p) => p.id)
    .filter((id) => id !== j);
};

const refillApplesHands = (session: SessionInternal, game: ApplesToApplesGameInternal): void => {
  const ids = activeParticipants(session).map((p) => p.id);
  for (const pid of ids) {
    let hand = [...(game.hands[pid] ?? [])];
    while (hand.length < APPLES_TO_APPLES_HAND_SIZE) {
      if (game.drawPile.length === 0) {
        if (game.discardPile.length === 0) {
          break;
        }
        game.drawPile = shuffleEntryIds([...game.discardPile]);
        game.discardPile = [];
      }
      const next = game.drawPile.pop();
      if (!next) {
        break;
      }
      hand.push(next);
    }
    game.hands[pid] = hand;
  }
};

/** Cards still held, not counting a submission that is already on the table. */
const applesTableHandCount = (game: ApplesToApplesGameInternal, participantId: string): number => {
  const hand = game.hands[participantId] ?? [];
  const playedId = game.submissions[participantId];
  const onTable = playedId !== undefined && hand.includes(playedId) ? 1 : 0;
  return hand.length - onTable;
};

const applesHandCounts = (game: ApplesToApplesGameInternal): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const participantId of game.judgeOrder) {
    counts[participantId] = applesTableHandCount(game, participantId);
  }
  return counts;
};

/** Judge sees no rail. Everyone else sees their hand without the card they already played. */
const applesViewerHand = (
  game: ApplesToApplesGameInternal,
  viewerId: string,
  isJudge: boolean
): { id: string; text: string }[] | null => {
  if (isJudge || viewerId.length === 0) {
    return null;
  }
  const playedId = game.submissions[viewerId];
  return (game.hands[viewerId] ?? [])
    .filter((id) => id !== playedId)
    .map((id) => {
      const text = getApplesResponseText(id);
      return text ? { id, text } : null;
    })
    .filter((card): card is { id: string; text: string } => card !== null);
};

const twentyQuestionsGuesserIds = (session: SessionInternal, game: TwentyQuestionsGameInternal): string[] =>
  activeParticipants(session)
    .filter((p) => p.id !== game.itemSelectorId)
    .map((p) => p.id);

const twentyQuestionsHasPendingQuestion = (game: TwentyQuestionsGameInternal): boolean =>
  game.questionLog.some((entry) => entry.answer === null);

const twentyQuestionsFirstAskerId = (
  session: SessionInternal,
  game: TwentyQuestionsGameInternal
): string | null => {
  const ids = twentyQuestionsGuesserIds(session, game);
  return ids[0] ?? null;
};

const twentyQuestionsAdvanceAsker = (session: SessionInternal, game: TwentyQuestionsGameInternal): void => {
  const guessers = twentyQuestionsGuesserIds(session, game);
  if (guessers.length === 0) {
    game.currentAskerId = null;
    return;
  }
  if (!game.currentAskerId) {
    game.currentAskerId = guessers[0]!;
    return;
  }
  const idx = guessers.indexOf(game.currentAskerId);
  const base = idx === -1 ? 0 : idx;
  game.currentAskerId = guessers[(base + 1) % guessers.length]!;
};

/** Pause between rounds so everyone can see the clue (ms). */
const PICTORY_ROUND_BREAK_MS = 3200;

const validatePictionaryTeamRoster = (
  session: SessionInternal,
  teamAIds: string[],
  teamBIds: string[]
): void => {
  const activeIds = new Set(activeParticipants(session).map((p) => p.id));
  const a = new Set(teamAIds);
  const b = new Set(teamBIds);
  if (teamAIds.length === 0 || teamBIds.length === 0) {
    throw new Error("Each team needs at least one player.");
  }
  for (const id of teamAIds) {
    if (b.has(id)) {
      throw new Error("A player cannot be on both teams.");
    }
  }
  if (a.size !== teamAIds.length || b.size !== teamBIds.length) {
    throw new Error("Duplicate players on a team are not allowed.");
  }
  const union = new Set([...teamAIds, ...teamBIds]);
  if (union.size !== activeIds.size || ![...activeIds].every((id) => union.has(id))) {
    throw new Error("Each active player must be assigned to exactly one team.");
  }
  for (const id of union) {
    if (!activeIds.has(id)) {
      throw new Error("Teams can only include active players in this session.");
    }
  }
};

const validateCatchPhraseTeamRoster = (
  session: SessionInternal,
  teamAIds: string[],
  teamBIds: string[]
): void => {
  const activeIds = new Set(activeParticipants(session).map((p) => p.id));
  const a = new Set(teamAIds);
  const b = new Set(teamBIds);
  if (activeIds.size < CATCH_PHRASE_MIN_PLAYERS) {
    throw new Error("Catch Phrase needs at least four active players.");
  }
  if (teamAIds.length < 2 || teamBIds.length < 2) {
    throw new Error("Catch Phrase needs at least two players on each team.");
  }
  for (const id of teamAIds) {
    if (b.has(id)) {
      throw new Error("A player cannot be on both teams.");
    }
  }
  if (a.size !== teamAIds.length || b.size !== teamBIds.length) {
    throw new Error("Duplicate players on a team are not allowed.");
  }
  const union = new Set([...teamAIds, ...teamBIds]);
  if (union.size !== activeIds.size || ![...activeIds].every((id) => union.has(id))) {
    throw new Error("Each active player must be assigned to exactly one team.");
  }
};

const validateFriendlyFeudTeamRoster = (
  session: SessionInternal,
  teamAIds: string[],
  teamBIds: string[]
): void => {
  const activeIds = new Set(activeParticipants(session).map((p) => p.id));
  const a = new Set(teamAIds);
  const b = new Set(teamBIds);
  if (activeIds.size < FRIENDLY_FEUD_MIN_PLAYERS) {
    throw new Error("Friendly Feud needs at least six active players.");
  }
  if (teamAIds.length < 2 || teamBIds.length < 2) {
    throw new Error("Friendly Feud needs at least two players on each team.");
  }
  for (const id of teamAIds) {
    if (b.has(id)) {
      throw new Error("A player cannot be on both teams.");
    }
  }
  if (a.size !== teamAIds.length || b.size !== teamBIds.length) {
    throw new Error("Duplicate players on a team are not allowed.");
  }
  const union = new Set([...teamAIds, ...teamBIds]);
  if (union.size !== activeIds.size || ![...activeIds].every((id) => union.has(id))) {
    throw new Error("Each active player must be assigned to exactly one team.");
  }
};

const catchPhraseTeamForParticipant = (game: CatchPhraseGameInternal, participantId: string): "A" | "B" | null => {
  if (game.teamAIds.includes(participantId)) {
    return "A";
  }
  if (game.teamBIds.includes(participantId)) {
    return "B";
  }
  return null;
};

const buildCatchPhrasePassOrder = (
  session: SessionInternal,
  teamAIds: string[],
  teamBIds: string[]
): string[] => {
  const activeOrder = activeParticipants(session).map((p) => p.id);
  const setA = new Set(teamAIds);
  const setB = new Set(teamBIds);
  const orderedA = activeOrder.filter((id) => setA.has(id));
  const orderedB = activeOrder.filter((id) => setB.has(id));
  const out: string[] = [];
  const maxLen = Math.max(orderedA.length, orderedB.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (orderedA[i]) {
      out.push(orderedA[i]);
    }
    if (orderedB[i]) {
      out.push(orderedB[i]);
    }
  }
  return out;
};

const catchPhraseRandomInclusiveMs = (minMs: number, maxMs: number): number =>
  minMs + Math.floor(Math.random() * (maxMs - minMs + 1));

const catchPhraseRandomPhaseBoundaries = (
  now: number
): { roundStartedAt: number; slowPhaseEndsAt: number; mediumPhaseEndsAt: number; roundEndsAt: number } => {
  const d1 = catchPhraseRandomInclusiveMs(CATCH_PHRASE_PHASE1_MIN_MS, CATCH_PHRASE_PHASE1_MAX_MS);
  const d2 = catchPhraseRandomInclusiveMs(CATCH_PHRASE_PHASE2_MIN_MS, CATCH_PHRASE_PHASE2_MAX_MS);
  const d3 = catchPhraseRandomInclusiveMs(CATCH_PHRASE_PHASE3_MIN_MS, CATCH_PHRASE_PHASE3_MAX_MS);
  const roundStartedAt = now;
  const slowPhaseEndsAt = now + d1;
  const mediumPhaseEndsAt = now + d1 + d2;
  const roundEndsAt = now + d1 + d2 + d3;
  return { roundStartedAt, slowPhaseEndsAt, mediumPhaseEndsAt, roundEndsAt };
};

const nextCatchPhraseHolderOnTeam = (
  game: CatchPhraseGameInternal,
  startIndex: number,
  team: "A" | "B"
): number | null => {
  if (game.passOrder.length === 0) {
    return null;
  }
  for (let step = 1; step <= game.passOrder.length; step += 1) {
    const idx = (startIndex + step) % game.passOrder.length;
    const pid = game.passOrder[idx]!;
    if (catchPhraseTeamForParticipant(game, pid) === team) {
      return idx;
    }
  }
  return null;
};

const tabooTeamOrder = (game: TabooGameInternal, team: TabooTeamId): string[] =>
  team === "A" ? game.teamAOrder : game.teamBOrder;

const validateTabooTeamRoster = (
  session: SessionInternal,
  teamAIds: string[],
  teamBIds: string[]
): void => {
  const activeIds = new Set(activeParticipants(session).map((p) => p.id));
  const a = new Set(teamAIds);
  const b = new Set(teamBIds);
  if (activeIds.size < TABOO_MIN_PLAYERS) {
    throw new Error("Taboo needs at least four active players.");
  }
  if (teamAIds.length < 2 || teamBIds.length < 2) {
    throw new Error("Taboo needs at least two players on each team.");
  }
  for (const id of teamAIds) {
    if (b.has(id)) {
      throw new Error("A player cannot be on both teams.");
    }
  }
  if (a.size !== teamAIds.length || b.size !== teamBIds.length) {
    throw new Error("Duplicate players on a team are not allowed.");
  }
  const union = new Set([...teamAIds, ...teamBIds]);
  if (union.size !== activeIds.size || ![...activeIds].every((id) => union.has(id))) {
    throw new Error("Each active player must be assigned to exactly one team.");
  }
};

const tabooOrderedTeam = (session: SessionInternal, teamIds: string[]): string[] => {
  const wanted = new Set(teamIds);
  return activeParticipants(session)
    .map((participant) => participant.id)
    .filter((id) => wanted.has(id));
};

const clampTabooTurnMs = (raw: number | undefined): number => {
  const value = raw ?? TABOO_TURN_DEFAULT_MS;
  return Math.min(TABOO_TURN_MAX_MS, Math.max(TABOO_TURN_MIN_MS, Math.floor(value)));
};

const clampTabooTarget = (raw: number | undefined): number => {
  const value = raw ?? TABOO_TARGET_DEFAULT;
  return Math.min(TABOO_TARGET_MAX, Math.max(TABOO_TARGET_MIN, Math.floor(value)));
};

const pickPictionaryDrawer = (memberIds: string[], drawCounts: Record<string, number>): string => {
  if (memberIds.length === 0) {
    throw new Error("No players on that team.");
  }
  const min = Math.min(...memberIds.map((id) => drawCounts[id] ?? 0));
  const candidates = memberIds.filter((id) => (drawCounts[id] ?? 0) === min);
  return candidates[Math.floor(Math.random() * candidates.length)]!;
};

const otherPictionaryTeam = (t: "A" | "B"): "A" | "B" => (t === "A" ? "B" : "A");

const shuffleDisplayPerm = (): [number, number, number, number] => {
  const indices = [0, 1, 2, 3];
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = indices[i]!;
    indices[i] = indices[j]!;
    indices[j] = tmp;
  }
  return [indices[0]!, indices[1]!, indices[2]!, indices[3]!];
};

const freshGuessImageParticipantSlot = (): GuessImageParticipantSlotInternal => ({
  imageFileId: null,
  canonicalDescriptions: ["", "", "", ""],
  canonicalCorrectIndex: 0,
  revealDurationMs: 60_000,
  configured: false
});

const buildGuessImageParticipantSetups = (
  session: SessionInternal
): Record<string, GuessImageParticipantSlotInternal> =>
  Object.fromEntries(activeParticipants(session).map((p) => [p.id, freshGuessImageParticipantSlot()]));

const guessImageEveryoneAllConfigured = (
  session: SessionInternal,
  game: GuessTheImageGameInternal
): boolean => {
  const ids = activeParticipants(session).map((p) => p.id);
  return ids.length > 0 && ids.every((id) => Boolean(game.participantSetups[id]?.configured));
};

export class SessionService {
  private sessions = new Map<string, SessionInternal>();
  private readonly store: FileStore<PersistedState>;
  private readonly triviaQuestionLoader: TriviaQuestionLoader;
  private readonly triviaWebSearch: TriviaWebSearch;
  private readonly dataDirectory: string;
  private onSessionUpdated?: (sessionId: string) => void;
  private profileService?: Pick<ProfileService, "getAvatarViewByUsername" | "normalizeUsername">;
  private readonly guessImageResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly pictionaryResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly catchPhraseResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly tabooResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly scattergoriesResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly memoryResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly wordleResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly typeRaceResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly friendlyFeudResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly wheelOfFortuneResolveTimers = new Map<string, ReturnType<typeof setTimeout>>();

  public constructor(
    store: FileStore<PersistedState>,
    triviaQuestionLoader: TriviaQuestionLoader = createTriviaQuestionLoader(),
    dataDirectory: string = process.env.DATA_DIR ?? "./data",
    triviaWebSearch: TriviaWebSearch = createTriviaWebSearch()
  ) {
    this.store = store;
    this.triviaQuestionLoader = triviaQuestionLoader;
    this.dataDirectory = dataDirectory;
    this.triviaWebSearch = triviaWebSearch;
  }

  public getDataDirectory(): string {
    return this.dataDirectory;
  }

  public setProfileService(profileService: Pick<ProfileService, "getAvatarViewByUsername" | "normalizeUsername">): void {
    this.profileService = profileService;
  }

  public assertIcebreakerUploadAllowed(sessionId: string, participantId: string): { questionIndex: number } {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker" || game.status !== "collecting") {
      throw new Error("Icebreaker is not accepting uploads.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    return { questionIndex: game.questionIndex };
  }

  public assertGuessWhoSaidItUploadAllowed(sessionId: string, participantId: string): { questionIndex: number } {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "guessWhoSaidIt" || game.status !== "collecting") {
      throw new Error("Guess Who Said It is not accepting uploads.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    return { questionIndex: game.questionIndex };
  }

  public assertGuessTheImageUploadAllowed(sessionId: string, participantId: string): void {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "guessTheImage") {
      throw new Error("Guess the image is not active.");
    }
    if (game.status === "playing") {
      throw new Error("Cannot replace the image while a round is in progress.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    if (game.setupMode === "everyone") {
      if (game.status !== "setup" && game.status !== "finished") {
        throw new Error("Cannot upload outside setup.");
      }
      return;
    }
    if (participantId !== game.setupParticipantId) {
      throw new Error("Only the designated setup player can upload for this round.");
    }
  }

  public assertCaptionThisUploadAllowed(sessionId: string, participantId: string): void {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "captionThis") {
      throw new Error("Caption This is not active.");
    }
    if (game.status !== "waitingForImage") {
      throw new Error("Cannot upload an image right now.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    if (participantId !== game.imageProviderId) {
      throw new Error("Only the image provider can upload for this round.");
    }
  }

  public setStateUpdateListener(listener: ((sessionId: string) => void) | undefined): void {
    this.onSessionUpdated = listener;
  }

  public rebroadcastSessionsForProfile(username: string): void {
    const normalized = this.profileService?.normalizeUsername(username) ?? username.trim().toLowerCase();
    if (!normalized) {
      return;
    }
    for (const session of this.sessions.values()) {
      if (!session.participants.some((participant) => participant.profileUsername === normalized)) {
        continue;
      }
      this.onSessionUpdated?.(session.sessionId);
    }
  }

  public async load(): Promise<void> {
    const data = await this.store.read({ sessions: [] });
    this.sessions = new Map(
      data.sessions.map((session) => {
        const legacy = session as SessionInternal & {
          activeGame?: GameType | null;
          game?: (GameInternal & { mode?: HangmanMode }) | null;
        };
        const games: GameInternal[] = Array.isArray(legacy.games)
          ? legacy.games.map((entry) => ensureGameShape(entry as GameInternal))
          : legacy.game
            ? [ensureGameShape(legacy.game as GameInternal)]
            : [];
        const legacyPrefs = legacy as SessionInternal & {
          lobbyGamePreferences?: Record<string, GameType[] | GameType>;
        };
        const migratedPrefs: Record<string, GameType[]> = {};
        if (legacyPrefs.lobbyGamePreferences && typeof legacyPrefs.lobbyGamePreferences === "object") {
          for (const [participantId, value] of Object.entries(legacyPrefs.lobbyGamePreferences)) {
            const games = normalizeLobbyGamePreferenceList(value);
            if (games.length > 0) {
              migratedPrefs[participantId] = games;
            }
          }
        }
        const migrated: SessionInternal = {
          sessionId: session.sessionId,
          sessionName:
            session.sessionName ??
            session.joinCode
              .split("-")
              .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
              .join(" "),
          joinCode: session.joinCode,
          participants: session.participants ?? [],
          games,
          updatedAt: session.updatedAt ?? Date.now(),
          lobbyGamePreferences: migratedPrefs,
          sessionGameQueue: Array.isArray((legacy as SessionInternal).sessionGameQueue)
            ? [...(legacy as SessionInternal).sessionGameQueue]
            : []
        };
        for (const p of migrated.participants) {
          if (p.isActive === undefined) {
            p.isActive = true;
          }
        }
        return [session.sessionId, migrated] as const;
      })
    );
    let repairedGuessImageSetup = false;
    for (const s of this.sessions.values()) {
      const g = s.games[0];
      if (g?.type === "guessTheImage") {
        const hostId = s.participants.find((p) => p.isHost)?.id ?? s.participants[0]?.id;
        if (hostId && (!g.setupParticipantId || !s.participants.some((p) => p.id === g.setupParticipantId))) {
          g.setupParticipantId = hostId;
          repairedGuessImageSetup = true;
        }
        if (g.setupMode === "everyone" && g.status === "setup") {
          for (const p of activeParticipants(s)) {
            if (!g.participantSetups[p.id]) {
              g.participantSetups[p.id] = freshGuessImageParticipantSlot();
              repairedGuessImageSetup = true;
            }
          }
        }
      }
    }
    if (repairedGuessImageSetup) {
      await this.persist();
    }
  }

  private async persist(): Promise<void> {
    await this.store.write({
      sessions: [...this.sessions.values()].map(({ scoreEditingParticipantId: _editing, ...session }) => session)
    });
  }

  private getSessionOrThrow(sessionId: string): SessionInternal {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error("Session not found.");
    }
    return session;
  }

  public async createSession(displayName: string, requestedSessionName?: string): Promise<{
    sessionId: string;
    sessionName: string;
    joinCode: string;
    participantId: string;
  }> {
    const sessionId = nanoid(10);
    const preferredCode = requestedSessionName ? normalizeSessionCode(requestedSessionName) : "";
    if (preferredCode) {
      const existing = [...this.sessions.values()].find((session) => session.joinCode === preferredCode);
      if (existing) {
        throw new Error("Session name is already in use.");
      }
    }
    let joinCode = preferredCode || randomWordCode();
    while ([...this.sessions.values()].some((session) => session.joinCode === joinCode)) {
      joinCode = randomWordCode();
    }
    const participantId = nanoid(8);
    const sessionName = joinCode
      .split("-")
      .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
      .join(" ");
    const session: SessionInternal = {
      sessionId,
      sessionName,
      joinCode,
      participants: [{ id: participantId, displayName, isHost: true, score: 0, isActive: true }],
      games: [],
      updatedAt: Date.now(),
      lobbyGamePreferences: {},
      sessionGameQueue: []
    };
    this.sessions.set(sessionId, session);
    await this.persist();
    return { sessionId, sessionName, joinCode, participantId };
  }

  public async joinSession(joinCode: string, displayName: string): Promise<{
    sessionId: string;
    participantId: string;
  }> {
    const session = [...this.sessions.values()].find((item) => item.joinCode === joinCode.toUpperCase());
    if (!session) {
      throw new Error("Invalid join code.");
    }

    const existing = session.participants.find((participant) => participant.displayName === displayName);
    const participantId = existing ? existing.id : nanoid(8);
    if (existing) {
      existing.isActive = true;
      session.updatedAt = Date.now();
      await this.persist();
    } else {
      session.participants.push({
        id: participantId,
        displayName,
        isHost: false,
        score: 0,
        isActive: true
      });
      session.updatedAt = Date.now();

      const guessJoin = session.games[0];
      if (
        guessJoin?.type === "guessTheImage"
        && guessJoin.status === "setup"
        && guessJoin.setupMode === "everyone"
      ) {
        guessJoin.participantSetups[participantId] = freshGuessImageParticipantSlot();
      }

      // If a turns-mode hangman round is already in progress but has no
      // assigned guesser (because the host set the word before anyone joined),
      // the first guesser to arrive takes the first turn. Without this the
      // keyboard stays locked for everyone forever.
      const activeHangman = session.games[0];
      if (
        activeHangman?.type === "hangman"
        && activeHangman.mode === "turns"
        && activeHangman.status === "inProgress"
        && activeHangman.currentTurnId === null
        && participantId !== activeHangman.puzzleCreatorId
      ) {
        activeHangman.currentTurnId = participantId;
      }

      await this.persist();
    }
    return { sessionId: session.sessionId, participantId };
  }

  public listActiveSessions(): Array<{ sessionId: string; sessionName: string; joinCode: string; participantCount: number }> {
    return [...this.sessions.values()]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((session) => ({
        sessionId: session.sessionId,
        sessionName: session.sessionName,
        joinCode: session.joinCode,
        participantCount: session.participants.length
      }));
  }

  public getState(sessionId: string, viewerParticipantId?: string): SessionState {
    const session = this.getSessionOrThrow(sessionId);
    const state = this.toPublicState(session, viewerParticipantId);
    const lobbyGamePreferences =
      session.games.length === 0 ? pruneLobbyGamePreferences(session, session.lobbyGamePreferences) : {};
    return { ...state, lobbyGamePreferences };
  }

  public isHost(sessionId: string, participantId: string): boolean {
    const session = this.getSessionOrThrow(sessionId);
    return Boolean(session.participants.find((participant) => participant.id === participantId && participant.isHost));
  }

  public async setLobbyGamePreference(sessionId: string, participantId: string, game: GameType): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (session.games.length > 0) {
      throw new Error("Preferences can only be set in the lobby.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const prefParticipant = session.participants.find((p) => p.id === participantId);
    if (!prefParticipant || !participantIsActive(prefParticipant)) {
      throw new Error("Inactive players cannot set a game preference.");
    }
    if (session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Host cannot set a game preference.");
    }
    const current = [...(session.lobbyGamePreferences[participantId] ?? [])];
    const existingIndex = current.indexOf(game);
    if (existingIndex >= 0) {
      current.splice(existingIndex, 1);
    } else if (current.length >= MAX_LOBBY_GAME_PREFERENCES) {
      throw new Error(`You can select up to ${MAX_LOBBY_GAME_PREFERENCES} games.`);
    } else {
      current.push(game);
    }
    if (current.length === 0) {
      delete session.lobbyGamePreferences[participantId];
    } else {
      session.lobbyGamePreferences[participantId] = current;
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async startGame(
    sessionId: string,
    game: GameType,
    options: GameStartOptions = {}
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    session.lobbyGamePreferences = {};
    const previousGame = session.games[0];
    if (previousGame?.type === "guessTheImage") {
      this.clearGuessImageTimer(sessionId);
      await purgeAllGuessTheImageSessionUploads(this.dataDirectory, sessionId);
    }
    if (previousGame?.type === "captionThis") {
      await purgeAllCaptionThisSessionUploads(this.dataDirectory, sessionId);
    }
    if (previousGame?.type === "pictionary") {
      this.clearPictionaryTimer(sessionId);
    }
    if (previousGame?.type === "catchPhrase") {
      this.clearCatchPhraseTimer(sessionId);
    }
    if (previousGame?.type === "taboo") {
      this.clearTabooTimer(sessionId);
    }
    if (previousGame?.type === "scattergories") {
      this.clearScattergoriesTimer(sessionId);
    }
    if (previousGame?.type === "memory") {
      this.clearMemoryTimer(sessionId);
    }
    if (previousGame?.type === "wordle") {
      this.clearWordleTimer(sessionId);
    }
    if (previousGame?.type === "typeRace") {
      this.clearTypeRaceTimer(sessionId);
    }
    if (previousGame?.type === "friendlyFeud") {
      this.clearFriendlyFeudTimer(sessionId);
    }
    if (previousGame?.type === "wheelOfFortune") {
      this.clearWheelOfFortuneTimer(sessionId);
    }
    const previousTrivia = session.games.find((entry): entry is TriviaGameInternal => entry.type === "trivia");
    session.updatedAt = Date.now();
    let next: GameInternal;
    if (game === "hangman") {
      const requestedCreatorId = options.hangmanCreatorId;
      const actives = activeParticipants(session);
      if (requestedCreatorId && !actives.some((participant) => participant.id === requestedCreatorId)) {
        throw new Error("Puzzle creator must be an active player in this session.");
      }
      const creatorId =
        requestedCreatorId
        ?? actives.find((participant) => participant.isHost)?.id
        ?? actives[0]?.id;
      if (!creatorId) {
        throw new Error("No participants in session.");
      }
      const previousHangman = session.games.find((entry) => entry.type === "hangman") as
        | HangmanGameInternal
        | undefined;
      const mode: HangmanMode = options.hangmanMode ?? previousHangman?.mode ?? "team";
      next = {
        id: nanoid(6),
        type: "hangman",
        puzzleCreatorId: creatorId,
        secretWord: null,
        maskedWord: "",
        guessedLetters: [],
        wrongGuessCount: 0,
        maxWrongGuesses: 6,
        status: "waitingForWord",
        mode,
        currentTurnId: null,
        activeSolverId: null,
        activityLog: []
      };
    } else if (game === "twoTruthsLie") {
      next = {
        id: nanoid(6),
        type: "twoTruthsLie",
        submissions: {},
        currentPresenterId: null,
        votes: {},
        status: "collecting"
      };
    } else if (game === "trivia") {
      next = {
        id: nanoid(6),
        type: "trivia",
        questions: [],
        totalQuestions: 1,
        questionIndex: 0,
        activeQuestion: null,
        answers: {},
        usedQuestionIds: previousTrivia?.usedQuestionIds ?? [],
        loading: null,
        status: "idle",
        ...freshTriviaPowerUpBookkeeping()
      };
    } else if (game === "wouldYouRather") {
      const previousWouldYouRather = session.games.find(
        (entry): entry is WouldYouRatherGameInternal => entry.type === "wouldYouRather"
      );
      const count = Math.max(1, Math.min(200, Math.floor(options.wouldYouRatherTotalQuestions ?? 12)));
      const usedPromptIds = new Set(previousWouldYouRather?.usedPromptIds ?? []);
      const picked = pickWouldYouRatherPrompts(usedPromptIds, count).map((prompt) => ({
        id: prompt.id,
        optionA: prompt.optionA,
        optionB: prompt.optionB,
        source: prompt.source,
        submittedByParticipantId: prompt.submittedByParticipantId
      }));
      picked.forEach((prompt) => usedPromptIds.add(prompt.id));
      next = {
        id: nanoid(6),
        type: "wouldYouRather",
        status: picked.length > 0 ? "questionOpen" : "finished",
        roundPrompts: picked,
        totalQuestions: picked.length || 1,
        questionIndex: 0,
        activePrompt: picked[0] ?? null,
        responses: {},
        results: null,
        usedPromptIds: [...usedPromptIds],
        allowParticipantSubmissions: options.wouldYouRatherAllowParticipantSubmissions === true,
        inSubmittedRound: false,
        submissions: []
      };
    } else if (game === "icebreaker") {
      const previousIcebreaker = session.games.find((entry): entry is IcebreakerGameInternal => entry.type === "icebreaker");
      next = {
        id: nanoid(6),
        type: "icebreaker",
        questions: [],
        totalQuestions: 1,
        questionIndex: 0,
        activeQuestion: null,
        privateSubmissions: {},
        revealed: [],
        usedQuestionIds: previousIcebreaker?.usedQuestionIds ?? [],
        status: "idle",
        promptsPerParticipant: null,
        promptDraftsByParticipant: {}
      };
    } else if (game === "guessWhoSaidIt") {
      if (activeParticipants(session).length < 2) {
        throw new Error("Guess Who Said It needs at least two active players.");
      }
      const previousGuessWho = session.games.find(
        (entry): entry is GuessWhoSaidItGameInternal => entry.type === "guessWhoSaidIt"
      );
      next = {
        id: nanoid(6),
        type: "guessWhoSaidIt",
        questions: [],
        totalQuestions: 1,
        questionIndex: 0,
        activeQuestion: null,
        privateSubmissions: {},
        answersByQuestionIndex: {},
        usedQuestionIds: previousGuessWho?.usedQuestionIds ?? [],
        status: "idle",
        votingQuestionIndex: 0,
        votingPrompt: null,
        votes: {},
        cumulativeCorrectByParticipant: {},
        promptRevealSnapshot: null
      };
    } else if (game === "guessTheImage") {
      const actives = activeParticipants(session);
      const hostId = actives.find((p) => p.isHost)?.id ?? actives[0]?.id;
      if (!hostId) {
        throw new Error("No active participants in session.");
      }
      const requestedSetup = options.guessImageSetupParticipantId;
      const setupParticipantId =
        requestedSetup && actives.some((p) => p.id === requestedSetup) ? requestedSetup : hostId;
      const setupMode = options.guessImageSetupMode === "everyone" ? "everyone" : "single";
      next = {
        id: nanoid(6),
        type: "guessTheImage",
        status: "setup",
        setupMode,
        setupParticipantId,
        selectedRoundParticipantId: null,
        participantSetups: setupMode === "everyone" ? buildGuessImageParticipantSetups(session) : {},
        imageFileId: null,
        canonicalDescriptions: ["", "", "", ""],
        canonicalCorrectIndex: 0,
        revealDurationMs: 60_000,
        configured: false,
        displayPerm: null,
        roundStartedAt: null,
        locks: {},
        results: null,
        everyoneBetweenRounds: false
      };
    } else if (game === "twentyQuestions") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("20 Questions needs at least two active players.");
      }
      const requestedSelector = options.twentyQuestionsItemSelectorId;
      const itemSelectorId =
        requestedSelector && actives.some((p) => p.id === requestedSelector)
          ? requestedSelector
          : (actives.find((p) => p.isHost)?.id ?? actives[0]!.id);
      const guessers = actives.filter((p) => p.id !== itemSelectorId);
      if (guessers.length === 0) {
        throw new Error("20 Questions needs at least one person who is not the item selector.");
      }
      const rawMax = options.twentyQuestionsMaxQuestions ?? 20;
      const maxQuestions = Math.min(50, Math.max(1, Math.floor(Number(rawMax)) || 20));
      next = {
        id: nanoid(6),
        type: "twentyQuestions",
        status: "waitingForItem",
        itemSelectorId,
        maxQuestions,
        secretItem: null,
        questionsUsed: 0,
        currentAskerId: null,
        questionLog: [],
        questionDraft: null,
        outcome: null,
        scoresApplied: false
      };
    } else if (game === "captionThis") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Caption This needs at least two active players.");
      }
      const requestedProvider = options.captionThisImageProviderId;
      const imageProviderId =
        requestedProvider && actives.some((p) => p.id === requestedProvider)
          ? requestedProvider
          : (actives.find((p) => p.isHost)?.id ?? actives[0]!.id);
      next = {
        id: nanoid(6),
        type: "captionThis",
        status: "waitingForImage",
        imageProviderId,
        imageFileId: null,
        roundNumber: 1,
        captions: {},
        entries: [],
        displayOrder: [],
        votes: {}
      };
    } else if (game === "pictionary") {
      if (activeParticipants(session).length < 2) {
        throw new Error("Pictionary needs at least two active players.");
      }
      const rawMs = options.pictionaryRoundDurationMs ?? PICTORY_ROUND_DURATION_DEFAULT_MS;
      const roundDurationMs = Math.min(
        PICTORY_ROUND_DURATION_MAX_MS,
        Math.max(PICTORY_ROUND_DURATION_MIN_MS, Math.floor(Number(rawMs)) || PICTORY_ROUND_DURATION_DEFAULT_MS)
      );
      this.clearPictionaryTimer(sessionId);
      next = {
        id: nanoid(6),
        type: "pictionary",
        status: "teamSetup",
        roundDurationMs,
        teamAIds: [],
        teamBIds: [],
        drawCounts: {},
        strokes: [],
        usedClueIds: [],
        currentPrompt: null,
        currentClueId: null,
        drawerId: null,
        activeTeam: null,
        roundStartedAt: null,
        roundEndsAt: null,
        roundBreakEndsAt: null,
        revealedPrompt: null,
        lastRoundResult: null,
        roundBreakNextTeam: null
      };
    } else if (game === "applesToApples") {
      const actives = activeParticipants(session);
      if (actives.length < 3) {
        throw new Error("Apples to Apples needs at least three active players.");
      }
      const mode = options.applesToApplesMode === "finite" ? "finite" : "standard";
      const judgeOrder = actives.map((p) => p.id);
      const deck = shuffledResponseCardIds();
      const need = judgeOrder.length * APPLES_TO_APPLES_HAND_SIZE;
      if (deck.length < need) {
        throw new Error("Not enough response cards in the library to deal hands.");
      }
      const hands: Record<string, string[]> = {};
      for (const pid of judgeOrder) {
        hands[pid] = deck.splice(0, APPLES_TO_APPLES_HAND_SIZE);
      }
      const usedTopicIds: string[] = [];
      const topic = pickApplesTopic(new Set(usedTopicIds));
      usedTopicIds.push(topic.id);
      next = {
        id: nanoid(6),
        type: "applesToApples",
        mode,
        status: "collecting",
        roundNumber: 1,
        judgeOrder,
        judgeIndex: 0,
        topicId: topic.id,
        topicText: topic.text,
        usedTopicIds,
        hands,
        drawPile: deck,
        discardPile: [],
        submissions: {},
        entries: [],
        displayOrder: [],
        roundWinnerEntryId: null,
        roundWinnerParticipantId: null,
        roundWinningText: null,
        roundResultReveal: null,
        setAsideEntryIds: []
      };
    } else if (game === "uno") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("UNO needs at least two active players.");
      }
      const unoMode: UnoMode = options.unoMode === "noMercy" ? "noMercy" : "classic";
      const playerOrder = actives.map((p) => p.id);
      const deck = shuffledUnoDeck(unoMode);
      const hands: Record<string, UnoCard[]> = {};
      for (const pid of playerOrder) {
        hands[pid] = [];
      }
      for (let h = 0; h < UNO_HAND_SIZE; h += 1) {
        for (const pid of playerOrder) {
          hands[pid]!.push(deck.pop()!);
        }
      }
      let guard = 0;
      while (deck.length > 0 && guard < 200) {
        guard += 1;
        const top = deck[deck.length - 1]!;
        if (unoMode === "noMercy") {
          if (isColoredNumberCard(top)) {
            break;
          }
        } else if (isColoredNumberCard(top)) {
          break;
        }
        deck.unshift(deck.pop()!);
      }
      if (deck.length === 0) {
        throw new Error("Could not find a valid UNO starter card.");
      }
      const starter = deck.pop()!;
      const discardPile: UnoCard[] = [starter];
      const activeColor = starter.color as UnoActiveColor;
      next = {
        id: nanoid(6),
        type: "uno",
        status: "playing",
        mode: unoMode,
        playerOrder,
        hands,
        drawPile: deck,
        discardPile,
        currentPlayerIndex: normPlayerIndex(0 + 1, playerOrder.length),
        direction: 1,
        activeColor,
        winnerParticipantId: null,
        scoresApplied: false,
        unoCatchOpenFor: null,
        unoCatchAllowedAfterMs: null,
        unoAnnouncedParticipantId: null,
        pendingDrawnCardId: null,
        pendingDrawAmount: 0,
        pendingDrawMinValue: 0,
        eliminatedParticipantIds: [],
        eliminatedHands: {},
        pendingAction: null
      };
    } else if (game === "bs") {
      const actives = activeParticipants(session);
      if (actives.length < 3) {
        throw new Error("BS needs at least three active players.");
      }
      const playerOrder = actives.map((p) => p.id);
      const deck = shuffledBsDeck();
      const hands: Record<string, BsCard[]> = {};
      for (const pid of playerOrder) {
        hands[pid] = [];
      }
      for (let i = 0; i < deck.length; i += 1) {
        const pid = playerOrder[i % playerOrder.length]!;
        hands[pid]!.push(deck[i]!);
      }
      next = {
        id: nanoid(6),
        type: "bs",
        status: "playing",
        playerOrder,
        hands,
        discardPile: [],
        currentPlayerIndex: 0,
        currentRankIndex: 0,
        pendingPlayerId: null,
        pendingPlayedCards: [],
        believedParticipantIds: [],
        calledBsParticipantId: null,
        finishedPlayerIds: [],
        finalScores: {}
      };
    } else if (game === "monopolyDeal") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Monopoly Deal needs at least two active players.");
      }
      if (actives.length > 5) {
        throw new Error("Monopoly Deal supports at most five active players.");
      }
      next = createMonopolyDealGame(actives.map((p) => p.id));
    } else if (game === "splendor") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Splendor needs at least two active players.");
      }
      if (actives.length > SPLENDOR_MAX_PLAYERS) {
        throw new Error("Splendor supports at most six active players.");
      }
      next = createSplendorGame(actives.map((p) => p.id));
    } else if (game === "friendlyFeud") {
      const actives = activeParticipants(session);
      if (actives.length < FRIENDLY_FEUD_MIN_PLAYERS) {
        throw new Error("Friendly Feud needs at least six active players.");
      }
      this.clearFriendlyFeudTimer(sessionId);
      next = createFriendlyFeudGame();
    } else if (game === "wheelOfFortune") {
      const actives = activeParticipants(session);
      if (actives.length < WHEEL_OF_FORTUNE_MIN_PLAYERS) {
        throw new Error("Wheel of Fortune needs at least two active players.");
      }
      this.clearWheelOfFortuneTimer(sessionId);
      const previousWof = session.games.find(
        (entry): entry is WheelOfFortuneGameInternal => entry.type === "wheelOfFortune"
      );
      const puzzleSource = options.wheelOfFortunePuzzleSource === "custom" ? "custom" : "bank";
      const usedPuzzleIds = new Set(previousWof?.usedPuzzleIds ?? []);
      if (puzzleSource === "bank") {
        const picked = pickWheelOfFortunePuzzles(usedPuzzleIds, WHEEL_OF_FORTUNE_ROUNDS + 1);
        if (picked.length < WHEEL_OF_FORTUNE_ROUNDS + 1) {
          throw new Error("Not enough Wheel of Fortune puzzles available.");
        }
        picked.forEach((p) => usedPuzzleIds.add(p.id));
        next = createWheelOfFortuneGame({
          playerOrder: actives.map((p) => p.id),
          puzzleSource: "bank",
          puzzles: picked,
          usedPuzzleIds: [...usedPuzzleIds]
        });
      } else {
        next = createWheelOfFortuneGame({
          playerOrder: actives.map((p) => p.id),
          puzzleSource: "custom",
          usedPuzzleIds: [...usedPuzzleIds]
        });
      }
    } else if (game === "trivialPursuit") {
      const actives = activeParticipants(session);
      if (
        actives.length < TRIVIAL_PURSUIT_MIN_PLAYERS
        || actives.length > TRIVIAL_PURSUIT_MAX_PLAYERS
      ) {
        throw new Error(
          `Trivial Pursuit needs ${TRIVIAL_PURSUIT_MIN_PLAYERS}–${TRIVIAL_PURSUIT_MAX_PLAYERS} active players.`
        );
      }
      const previousTp = session.games.find(
        (entry): entry is TrivialPursuitGameInternal => entry.type === "trivialPursuit"
      );
      next = await createTrivialPursuitGame({
        playerOrder: actives.map((p) => p.id),
        usedQuestionIds: previousTp?.usedQuestionIds ?? [],
        wedgeMode: options.trivialPursuitWedgeMode === "classic" ? "classic" : "fast"
      });
    } else if (game === "badAdvice") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Bad Advice needs at least two active players.");
      }
      const previousBadAdvice = session.games.find(
        (entry): entry is BadAdviceGameInternal => entry.type === "badAdvice"
      );
      const count = Math.max(
        1,
        Math.min(
          BAD_ADVICE_MAX_ROUNDS,
          Math.floor(options.badAdviceTotalRounds ?? BAD_ADVICE_DEFAULT_ROUNDS)
        )
      );
      const usedPromptIds = new Set(previousBadAdvice?.usedPromptIds ?? []);
      const picked = pickBadAdvicePrompts(usedPromptIds, count).map((prompt) => ({
        id: prompt.id,
        text: prompt.text
      }));
      if (picked.length === 0) {
        throw new Error("No Bad Advice prompts available.");
      }
      picked.forEach((prompt) => usedPromptIds.add(prompt.id));
      next = {
        id: nanoid(6),
        type: "badAdvice",
        status: "collecting",
        prompts: picked,
        roundIndex: 0,
        totalRounds: picked.length,
        advice: {},
        entries: [],
        displayOrder: [],
        votes: {},
        usedPromptIds: [...usedPromptIds],
        roundScoreApplied: false
      };
    } else if (game === "madlibs") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Madlibs needs at least two active players.");
      }
      const template = pickMadlibTemplate([]);
      const blankCount = madlibBlankCount(template);
      const participantIds = actives.map((participant) => participant.id);
      next = {
        id: nanoid(6),
        type: "madlibs",
        status: "filling",
        template,
        usedTemplateIds: [template.id],
        currentBlankIndex: 0,
        fillerParticipantIds: madlibsRotateFillers(participantIds, blankCount),
        words: Array.from({ length: blankCount }, () => null),
        readerParticipantId: null
      };
    } else if (game === "catchPhrase") {
      const actives = activeParticipants(session);
      if (actives.length < CATCH_PHRASE_MIN_PLAYERS) {
        throw new Error("Catch Phrase needs at least four active players.");
      }
      this.clearCatchPhraseTimer(sessionId);
      next = {
        id: nanoid(6),
        type: "catchPhrase",
        status: "teamSetup",
        roundPhase: null,
        teamAIds: [],
        teamBIds: [],
        teamScores: { A: 0, B: 0 },
        passOrder: [],
        holderIndex: null,
        usedClueIds: [],
        currentClueId: null,
        currentPhrase: null,
        clueSkipUsedThisHold: false,
        roundStartedAt: null,
        slowPhaseEndsAt: null,
        mediumPhaseEndsAt: null,
        roundEndsAt: null,
        winnerTeam: null
      };
    } else if (game === "taboo") {
      const actives = activeParticipants(session);
      if (actives.length < TABOO_MIN_PLAYERS) {
        throw new Error("Taboo needs at least four active players.");
      }
      this.clearTabooTimer(sessionId);
      next = {
        id: nanoid(6),
        type: "taboo",
        status: "teamSetup",
        roundPhase: null,
        turnDurationMs: clampTabooTurnMs(options.tabooTurnDurationMs),
        targetScore: clampTabooTarget(options.tabooTargetScore),
        teamAIds: [],
        teamBIds: [],
        teamAOrder: [],
        teamBOrder: [],
        teamScores: { A: 0, B: 0 },
        givingTeam: null,
        giverCursor: { A: 0, B: 0 },
        buzzerCursor: { A: 0, B: 0 },
        usedCardIds: [],
        currentCard: null,
        turnStartedAt: null,
        turnEndsAt: null,
        lastResult: null,
        winnerTeam: null
      };
    } else if (game === "yahtzee") {
      const actives = activeParticipants(session);
      if (actives.length < 1) {
        throw new Error("Yahtzee needs at least one active player.");
      }
      const yahtzeeMode: YahtzeeMode = options?.yahtzeeMode === "simultaneous" ? "simultaneous" : "turns";
      const playerOrder = actives.map((p) => p.id);
      const sheetsByParticipant: Record<string, YahtzeeSheetRow[]> = {};
      const diceByParticipant: Record<string, [number, number, number, number, number]> = {};
      const heldByParticipant: Record<string, [boolean, boolean, boolean, boolean, boolean]> = {};
      const rollsUsedByParticipant: Record<string, 1 | 2 | 3> = {};
      const pendingCategoryByParticipant: Record<string, YahtzeeCategory | null> = {};
      for (const pid of playerOrder) {
        sheetsByParticipant[pid] = [];
        diceByParticipant[pid] = yahtzeeRollFiveDice();
        heldByParticipant[pid] = [false, false, false, false, false];
        rollsUsedByParticipant[pid] = 1;
        pendingCategoryByParticipant[pid] = null;
      }
      const dice = yahtzeeRollFiveDice();
      next = {
        id: nanoid(6),
        type: "yahtzee",
        status: "playing",
        mode: yahtzeeMode,
        playerOrder,
        currentPlayerIndex: 0,
        dice,
        held: [false, false, false, false, false],
        rollsUsed: 1,
        pendingCategory: null,
        diceByParticipant,
        heldByParticipant,
        rollsUsedByParticipant,
        pendingCategoryByParticipant,
        latestYahtzee: null,
        sheetsByParticipant,
        scoresApplied: false
      };
    } else if (game === "storyBuilder") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Story Builder needs at least two active players.");
      }
      const activeIds = actives.map((participant) => participant.id);
      const hostId = actives.find((participant) => participant.isHost)?.id ?? actives[0]!.id;
      const requestedFirst = options.storyBuilderFirstTurnParticipantId;
      const firstTurnId =
        requestedFirst && activeIds.includes(requestedFirst) ? requestedFirst : hostId;
      const mode = options.storyBuilderMode === "scratch" ? "scratch" : "stock";
      const turnOrder = storyBuilderRotateTurnOrder(activeIds, firstTurnId);
      let sentences: { participantId: string | null; text: string }[] = [];
      let usedStarterIds: string[] = [];
      if (mode === "stock") {
        const starter = pickStoryBuilderStarter([]);
        sentences = [{ participantId: null, text: starter.text }];
        usedStarterIds = [starter.id];
      }
      next = {
        id: nanoid(6),
        type: "storyBuilder",
        status: "building",
        mode,
        firstTurnParticipantId: firstTurnId,
        turnOrder,
        currentTurnIndex: 0,
        sentences,
        usedStarterIds
      };
    } else if (game === "memory") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Memory needs at least two active players.");
      }
      this.clearMemoryTimer(sessionId);
      const requested = options?.memoryBoardSize as string | undefined;
      const boardSize = requested === "36" || requested === "40" ? "36" : "30";
      const pairCount = boardSize === "36" ? 18 : 15;
      const cols = 6;
      const rows = boardSize === "36" ? 6 : 5;
      const deck = buildMemoryDeck(pairCount);
      const playerOrder = actives.map((p) => p.id);
      const scores: Record<string, number> = {};
      for (const pid of playerOrder) {
        scores[pid] = 0;
      }
      next = {
        id: nanoid(6),
        type: "memory",
        phase: "playing",
        boardSize,
        cols,
        rows,
        cards: deck.map((c) => ({ id: c.id, symbolId: c.symbolId, matched: false })),
        playerOrder,
        currentPlayerIndex: 0,
        flippedCardIds: [],
        scores,
        resolveEndsAtMs: null,
        finalScores: null
      };
    } else if (game === "wordle") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Wordle needs at least two active players.");
      }
      next = {
        id: nanoid(6),
        type: "wordle",
        status: "idle",
        answer: null,
        usedAnswers: [],
        countdownEndsAt: null,
        startedAt: null,
        players: {},
        standings: null,
        placementAwards: null,
        scoresApplied: false
      };
    } else if (game === "typeRace") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Type Race needs at least two active players.");
      }
      next = {
        id: nanoid(6),
        type: "typeRace",
        status: "idle",
        prompt: null,
        usedPromptIds: [],
        countdownEndsAt: null,
        startedAt: null,
        players: {},
        standings: null,
        winnerIds: null,
        scoresApplied: false
      };
    } else if (game === "scattergories") {
      const actives = activeParticipants(session);
      if (actives.length < 2) {
        throw new Error("Scattergories needs at least two active players.");
      }
      const firstList = pickScattergoriesList(new Set());
      next = {
        id: nanoid(6),
        type: "scattergories",
        status: "idle",
        listId: firstList.id,
        listTitle: firstList.title,
        prompts: [...firstList.prompts],
        letter: null,
        answerDurationMs: 90_000,
        usedListIds: [firstList.id],
        usedLetters: [],
        countdownEndsAt: null,
        roundEndsAt: null,
        answers: {},
        currentPromptIndex: 0,
        verdictsByPrompt: {},
        awardedPointsByPrompt: {},
        roundScoreDelta: {}
      };
    } else if (game === "codenames") {
      const actives = activeParticipants(session);
      if (actives.length < CODENAMES_MIN_PLAYERS) {
        throw new Error("Codenames needs at least four active players.");
      }
      next = createCodenamesGame();
    } else {
      throw new Error(`Unknown game type: ${String(game)}`);
    }
    session.games = [next];
    await this.persist();
  }

  public async endActiveGame(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const isHost = session.participants.some((p) => p.id === participantId && p.isHost);
    if (!isHost) {
      throw new Error("Only the host can end the game.");
    }
    assertParticipantActiveForGameplay(session, participantId);
    const active = session.games[0];
    if (active?.type === "icebreaker") {
      await purgeAllIcebreakerSessionUploads(this.dataDirectory, sessionId);
    }
    if (active?.type === "guessWhoSaidIt") {
      await purgeAllGuessWhoSaidItSessionUploads(this.dataDirectory, sessionId);
    }
    if (active?.type === "guessTheImage") {
      this.clearGuessImageTimer(sessionId);
      await purgeAllGuessTheImageSessionUploads(this.dataDirectory, sessionId);
    }
    if (active?.type === "captionThis") {
      await purgeAllCaptionThisSessionUploads(this.dataDirectory, sessionId);
    }
    if (active?.type === "pictionary") {
      this.clearPictionaryTimer(sessionId);
    }
    if (active?.type === "catchPhrase") {
      this.clearCatchPhraseTimer(sessionId);
    }
    if (active?.type === "taboo") {
      this.clearTabooTimer(sessionId);
    }
    if (active?.type === "scattergories") {
      this.clearScattergoriesTimer(sessionId);
    }
    if (active?.type === "memory") {
      this.clearMemoryTimer(sessionId);
    }
    if (active?.type === "wordle") {
      this.clearWordleTimer(sessionId);
    }
    if (active?.type === "typeRace") {
      this.clearTypeRaceTimer(sessionId);
    }
    if (active?.type === "friendlyFeud") {
      this.clearFriendlyFeudTimer(sessionId);
    }
    if (active?.type === "wheelOfFortune") {
      this.clearWheelOfFortuneTimer(sessionId);
    }
    session.games = [];
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async addToGameQueue(
    sessionId: string,
    participantId: string,
    game: GameType,
    options: GameStartOptions = {}
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    if (session.games.length > 0) {
      throw new Error("The queue can only be edited in the lobby.");
    }
    session.sessionGameQueue.push({ id: nanoid(8), game, options: Object.keys(options).length > 0 ? options : undefined });
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async removeFromGameQueue(
    sessionId: string,
    participantId: string,
    queueItemId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    if (session.games.length > 0) {
      throw new Error("The queue can only be edited in the lobby.");
    }
    const index = session.sessionGameQueue.findIndex((item) => item.id === queueItemId);
    if (index < 0) {
      throw new Error("Queue item not found.");
    }
    session.sessionGameQueue.splice(index, 1);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async startGameQueue(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    if (session.games.length > 0) {
      throw new Error("Start the queue from the lobby when no game is active.");
    }
    const next = session.sessionGameQueue.shift();
    if (!next) {
      throw new Error("The session queue is empty.");
    }
    session.updatedAt = Date.now();
    try {
      await this.startGame(sessionId, next.game, next.options ?? {});
    } catch (error) {
      session.sessionGameQueue.unshift(next);
      session.updatedAt = Date.now();
      await this.persist();
      throw error;
    }
  }

  public async advanceGameQueue(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    if (session.games.length === 0) {
      throw new Error("No active game to advance from.");
    }
    const next = session.sessionGameQueue.shift();
    if (!next) {
      throw new Error("The session queue is empty.");
    }
    session.updatedAt = Date.now();
    try {
      await this.startGame(sessionId, next.game, next.options ?? {});
    } catch (error) {
      session.sessionGameQueue.unshift(next);
      session.updatedAt = Date.now();
      await this.persist();
      throw error;
    }
  }

  public async closeSession(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const isHost = session.participants.some((p) => p.id === participantId && p.isHost);
    if (!isHost) {
      throw new Error("Only the host can close the session.");
    }
    assertParticipantActiveForGameplay(session, participantId);
    this.clearGuessImageTimer(sessionId);
    this.clearPictionaryTimer(sessionId);
    this.clearCatchPhraseTimer(sessionId);
    this.clearTabooTimer(sessionId);
    this.clearScattergoriesTimer(sessionId);
    this.clearMemoryTimer(sessionId);
    this.clearWordleTimer(sessionId);
    this.clearFriendlyFeudTimer(sessionId);
    this.clearWheelOfFortuneTimer(sessionId);
    await purgeAllIcebreakerSessionUploads(this.dataDirectory, sessionId);
    await purgeAllGuessWhoSaidItSessionUploads(this.dataDirectory, sessionId);
    await purgeAllGuessTheImageSessionUploads(this.dataDirectory, sessionId);
    await purgeAllCaptionThisSessionUploads(this.dataDirectory, sessionId);
    await purgeSessionChatMessages(this.dataDirectory, sessionId);
    this.sessions.delete(sessionId);
    await this.persist();
  }

  public async closeSessionUnchecked(sessionId: string): Promise<boolean> {
    if (!this.sessions.has(sessionId)) {
      return false;
    }
    this.clearGuessImageTimer(sessionId);
    this.clearPictionaryTimer(sessionId);
    this.clearCatchPhraseTimer(sessionId);
    this.clearTabooTimer(sessionId);
    this.clearScattergoriesTimer(sessionId);
    this.clearMemoryTimer(sessionId);
    this.clearWordleTimer(sessionId);
    this.clearFriendlyFeudTimer(sessionId);
    this.clearWheelOfFortuneTimer(sessionId);
    await purgeAllIcebreakerSessionUploads(this.dataDirectory, sessionId);
    await purgeAllGuessWhoSaidItSessionUploads(this.dataDirectory, sessionId);
    await purgeAllGuessTheImageSessionUploads(this.dataDirectory, sessionId);
    await purgeAllCaptionThisSessionUploads(this.dataDirectory, sessionId);
    await purgeSessionChatMessages(this.dataDirectory, sessionId);
    this.sessions.delete(sessionId);
    await this.persist();
    return true;
  }

  private async detachParticipantFromActiveGame(
    session: SessionInternal,
    sessionId: string,
    participantId: string
  ): Promise<void> {
    const activeHangman = session.games.find((entry) => entry.type === "hangman") as HangmanGameInternal | undefined;
    if (activeHangman) {
      if (activeHangman.puzzleCreatorId === participantId) {
        session.games = [];
      } else if (activeHangman.currentTurnId === participantId) {
        activeHangman.currentTurnId = pickNextGuesser(session, activeHangman, participantId);
      }
    }

    const activeIcebreaker = session.games[0];
    if (activeIcebreaker?.type === "icebreaker") {
      delete activeIcebreaker.privateSubmissions[participantId];
      activeIcebreaker.revealed = activeIcebreaker.revealed.filter((r) => r.participantId !== participantId);
      delete activeIcebreaker.promptDraftsByParticipant[participantId];
    }

    const activeWouldYouRather = session.games[0];
    if (activeWouldYouRather?.type === "wouldYouRather") {
      delete activeWouldYouRather.responses[participantId];
    }

    const activeGuessWho = session.games[0];
    if (activeGuessWho?.type === "guessWhoSaidIt" && activeGuessWho.status !== "idle") {
      session.games = [];
      await purgeAllGuessWhoSaidItSessionUploads(this.dataDirectory, sessionId);
    }

    const activeGuess = session.games[0];
    if (activeGuess?.type === "guessTheImage") {
      delete activeGuess.locks[participantId];
      delete activeGuess.participantSetups[participantId];
      if (activeGuess.selectedRoundParticipantId === participantId) {
        activeGuess.selectedRoundParticipantId = null;
      }
      if (activeGuess.setupMode === "single" && activeGuess.setupParticipantId === participantId) {
        activeGuess.setupParticipantId =
          activeParticipants(session).find((p) => p.isHost)?.id
          ?? activeParticipants(session)[0]?.id
          ?? session.participants.find((p) => p.isHost)?.id
          ?? session.participants[0]!.id;
      }
    }

    const active20q = session.games[0];
    if (active20q?.type === "twentyQuestions") {
      if (active20q.itemSelectorId === participantId) {
        session.games = [];
      } else if (active20q.status === "playing") {
        const guessersAfter = twentyQuestionsGuesserIds(session, active20q);
        if (guessersAfter.length === 0) {
          session.games = [];
        } else if (active20q.currentAskerId === participantId) {
          active20q.currentAskerId = guessersAfter[0] ?? null;
          active20q.questionDraft = null;
        }
      }
    }

    const activeCap = session.games[0];
    if (activeCap?.type === "captionThis") {
      if (activeCap.imageProviderId === participantId || activeParticipants(session).length < 2) {
        session.games = [];
        await purgeAllCaptionThisSessionUploads(this.dataDirectory, sessionId);
      } else if (activeCap.status === "voting" || activeCap.status === "results") {
        session.games = [];
        await purgeAllCaptionThisSessionUploads(this.dataDirectory, sessionId);
      } else if (activeCap.status === "collectingCaptions") {
        delete activeCap.captions[participantId];
      }
    }

    const activePic = session.games[0];
    if (activePic?.type === "pictionary") {
      const strip = (ids: string[]): string[] => ids.filter((id) => id !== participantId);
      const nextA = strip(activePic.teamAIds);
      const nextB = strip(activePic.teamBIds);
      if (activePic.status === "drawing" && activePic.drawerId === participantId) {
        this.clearPictionaryTimer(sessionId);
        session.games = [];
      } else if (nextA.length === 0 || nextB.length === 0) {
        this.clearPictionaryTimer(sessionId);
        session.games = [];
      } else {
        activePic.teamAIds = nextA;
        activePic.teamBIds = nextB;
        delete activePic.drawCounts[participantId];
      }
    }

    const activeApples = session.games[0];
    if (activeApples?.type === "applesToApples") {
      session.games = [];
    }

    const activeUno = session.games[0];
    if (activeUno?.type === "uno") {
      session.games = [];
    }

    const activeBs = session.games[0];
    if (activeBs?.type === "bs") {
      session.games = [];
    }

    const activeMemory = session.games[0];
    if (activeMemory?.type === "memory") {
      this.clearMemoryTimer(sessionId);
      session.games = [];
    }

    const activeWordle = session.games[0];
    if (activeWordle?.type === "wordle") {
      delete activeWordle.players[participantId];
      if (activeWordle.status === "racing" || activeWordle.status === "countdown") {
        const remaining = Object.keys(activeWordle.players);
        if (remaining.length === 0) {
          this.clearWordleTimer(sessionId);
          activeWordle.status = "idle";
          activeWordle.answer = null;
          activeWordle.countdownEndsAt = null;
          activeWordle.startedAt = null;
          activeWordle.standings = null;
          activeWordle.placementAwards = null;
          activeWordle.scoresApplied = false;
        } else if (activeWordle.status === "racing") {
          this.wordleMaybeFinalizeRound(session, activeWordle);
        }
      }
    }

    const activeTypeRace = session.games[0];
    if (activeTypeRace?.type === "typeRace") {
      delete activeTypeRace.players[participantId];
      if (activeTypeRace.status === "racing" || activeTypeRace.status === "countdown") {
        const remaining = Object.keys(activeTypeRace.players);
        if (remaining.length === 0) {
          this.clearTypeRaceTimer(sessionId);
          activeTypeRace.status = "idle";
          activeTypeRace.prompt = null;
          activeTypeRace.countdownEndsAt = null;
          activeTypeRace.startedAt = null;
          activeTypeRace.standings = null;
          activeTypeRace.winnerIds = null;
          activeTypeRace.scoresApplied = false;
        } else if (activeTypeRace.status === "racing") {
          this.typeRaceMaybeFinalizeRound(session, activeTypeRace);
        }
      }
    }

    const activeStoryBuilder = session.games[0];
    if (activeStoryBuilder?.type === "storyBuilder") {
      const sb = activeStoryBuilder;
      const removedIdx = sb.turnOrder.indexOf(participantId);
      if (removedIdx !== -1) {
        sb.turnOrder = sb.turnOrder.filter((id) => id !== participantId);
        if (removedIdx < sb.currentTurnIndex) {
          sb.currentTurnIndex -= 1;
        }
        if (sb.turnOrder.length < 2) {
          session.games = [];
        } else if (sb.currentTurnIndex >= sb.turnOrder.length) {
          sb.currentTurnIndex = 0;
        }
      }
    }

    const activeMadlibs = session.games[0];
    if (activeMadlibs?.type === "madlibs") {
      session.games = [];
    }

    const activeCatchPhrase = session.games[0];
    if (activeCatchPhrase?.type === "catchPhrase") {
      this.clearCatchPhraseTimer(sessionId);
      session.games = [];
    }

    const activeTaboo = session.games[0];
    if (activeTaboo?.type === "taboo") {
      this.clearTabooTimer(sessionId);
      session.games = [];
    }

    const activeMonopolyDeal = session.games[0];
    if (activeMonopolyDeal?.type === "monopolyDeal") {
      const result = monopolyDealRemovePlayer(activeMonopolyDeal, participantId);
      if (result.clearGame) {
        session.games = [];
      } else {
        this.monopolyDealMaybeApplyScores(session, activeMonopolyDeal);
      }
    }

    const activeWof = session.games[0];
    if (activeWof?.type === "wheelOfFortune") {
      this.clearWheelOfFortuneTimer(sessionId);
      detachWheelOfFortunePlayer(activeWof, participantId);
      if (activeWof.status === "finished") {
        this.applyWheelOfFortuneSessionScores(session, activeWof);
      } else if (activeWof.status === "spinning") {
        this.scheduleWheelOfFortuneSpinSettle(sessionId);
      } else if (activeWof.status === "bonusSolve") {
        this.scheduleWheelOfFortuneBonusDeadline(sessionId);
      }
    }

    const activeTp = session.games[0];
    if (activeTp?.type === "trivialPursuit") {
      detachTrivialPursuitPlayer(activeTp, participantId);
      if (activeTp.status === "finished") {
        this.applyTrivialPursuitSessionScores(session, activeTp);
      }
    }
  }

  public async removeParticipant(
    sessionId: string,
    participantId: string
  ): Promise<{ sessionDeleted: boolean }> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return { sessionDeleted: true };
    }
    const leaving = session.participants.find((p) => p.id === participantId);
    const before = session.participants.length;
    session.participants = session.participants.filter((p) => p.id !== participantId);
    if (leaving?.isHost || session.scoreEditingParticipantId === participantId) {
      session.scoreEditingParticipantId = undefined;
    }
    if (session.participants.length === before) {
      return { sessionDeleted: false };
    }

    session.updatedAt = Date.now();

    delete session.lobbyGamePreferences[participantId];

    if (session.participants.length === 0) {
      this.clearGuessImageTimer(sessionId);
      this.clearPictionaryTimer(sessionId);
      this.clearCatchPhraseTimer(sessionId);
      this.clearTabooTimer(sessionId);
      this.clearScattergoriesTimer(sessionId);
      this.clearMemoryTimer(sessionId);
      this.clearWordleTimer(sessionId);
      this.clearFriendlyFeudTimer(sessionId);
      this.clearWheelOfFortuneTimer(sessionId);
      await purgeAllIcebreakerSessionUploads(this.dataDirectory, sessionId);
      await purgeAllGuessWhoSaidItSessionUploads(this.dataDirectory, sessionId);
      await purgeAllGuessTheImageSessionUploads(this.dataDirectory, sessionId);
      await purgeAllCaptionThisSessionUploads(this.dataDirectory, sessionId);
      await purgeSessionChatMessages(this.dataDirectory, sessionId);
      this.sessions.delete(sessionId);
      await this.persist();
      return { sessionDeleted: true };
    }

    // Host left: promote the oldest remaining participant so the session
    // still has someone able to close it / end games.
    if (!session.participants.some((p) => p.isHost)) {
      session.participants[0]!.isHost = true;
      const promotedId = session.participants[0]!.id;
      delete session.lobbyGamePreferences[promotedId];
    }

    await this.detachParticipantFromActiveGame(session, sessionId, participantId);

    await this.persist();
    return { sessionDeleted: false };
  }

  public async setParticipantActive(
    sessionId: string,
    hostParticipantId: string,
    targetId: string,
    isActive: boolean
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can change participant activity.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const target = session.participants.find((p) => p.id === targetId);
    if (!target) {
      throw new Error("Participant is not in this session.");
    }
    if (target.isHost && !isActive) {
      throw new Error("Cannot deactivate the host.");
    }
    if (isActive && session.games.length > 0) {
      throw new Error("Cannot activate a player while a game is in progress.");
    }
    if (!isActive && session.games.length > 0) {
      throw new Error("Cannot bench a player while a game is in progress.");
    }
    if (participantIsActive(target) === isActive) {
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    target.isActive = isActive;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async linkParticipantProfile(sessionId: string, participantId: string, username: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const participant = session.participants.find((p) => p.id === participantId);
    if (!participant) {
      throw new Error("Participant is not in this session.");
    }
    const normalizedUsername = username.trim().toLowerCase();
    if (!normalizedUsername) {
      throw new Error("Username is required.");
    }
    const existing = session.participants.find(
      (entry) => entry.id !== participantId && entry.profileUsername === normalizedUsername
    );
    if (existing) {
      throw new Error("This profile is already linked to another player in this session.");
    }
    participant.profileUsername = normalizedUsername;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public getParticipantProfileUsername(sessionId: string, participantId: string): string | null {
    const session = this.getSessionOrThrow(sessionId);
    const participant = session.participants.find((p) => p.id === participantId);
    if (!participant) {
      throw new Error("Participant is not in this session.");
    }
    return participant.profileUsername ?? null;
  }

  public async beginScoreEdit(sessionId: string, hostParticipantId: string, targetId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can edit scores.");
    }
    const target = session.participants.find((p) => p.id === targetId);
    if (!target) {
      throw new Error("Participant is not in this session.");
    }
    session.scoreEditingParticipantId = targetId;
    session.updatedAt = Date.now();
  }

  public async cancelScoreEdit(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can edit scores.");
    }
    session.scoreEditingParticipantId = undefined;
    session.updatedAt = Date.now();
  }

  public async setParticipantScore(
    sessionId: string,
    hostParticipantId: string,
    targetId: string,
    score: number
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can edit scores.");
    }
    const target = session.participants.find((p) => p.id === targetId);
    if (!target) {
      throw new Error("Participant is not in this session.");
    }
    target.score = score;
    session.scoreEditingParticipantId = undefined;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async setHangmanWord(sessionId: string, participantId: string, word: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "hangman") {
      throw new Error("Hangman game is not active.");
    }
    if (game.puzzleCreatorId !== participantId) {
      throw new Error("Only the puzzle creator can set the word.");
    }
    const normalizedWord = word.trim().toUpperCase();
    game.secretWord = normalizedWord;
    game.guessedLetters = [];
    game.wrongGuessCount = 0;
    game.maskedWord = maskWord(normalizedWord, []);
    game.status = "inProgress";
    game.currentTurnId = game.mode === "turns" ? firstGuesserId(session, game) : null;
    game.activeSolverId = null;
    game.activityLog = [];
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async openHangmanSolve(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "hangman") {
      throw new Error("Hangman game is not active.");
    }
    if (game.status !== "inProgress" || !game.secretWord) {
      throw new Error("Hangman round is not ready.");
    }
    if (game.puzzleCreatorId === participantId) {
      throw new Error("Puzzle creator cannot guess.");
    }
    if (game.mode === "turns") {
      if (game.currentTurnId === null) {
        game.currentTurnId = participantId;
      } else if (game.currentTurnId !== participantId) {
        throw new Error("Not your turn.");
      }
      if (game.activeSolverId && game.activeSolverId !== participantId) {
        throw new Error("Only the active solver can continue solving.");
      }
    }
    if (game.mode === "team" && game.activeSolverId && game.activeSolverId !== participantId) {
      throw new Error("Another player is attempting to solve.");
    }
    if (game.activeSolverId === participantId) {
      return;
    }
    game.activeSolverId = participantId;
    appendHangmanActivity(game, {
      kind: "solveAttempt",
      participantId,
      letter: null
    });
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async cancelHangmanSolve(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "hangman") {
      throw new Error("Hangman game is not active.");
    }
    if (game.activeSolverId !== participantId) {
      throw new Error("Only the active solver can cancel.");
    }
    game.activeSolverId = null;
    appendHangmanActivity(game, {
      kind: "solveCancelled",
      participantId,
      letter: null
    });
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async guessHangmanLetter(sessionId: string, participantId: string, letter: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "hangman") {
      throw new Error("Hangman game is not active.");
    }
    if (game.status !== "inProgress" || !game.secretWord) {
      throw new Error("Hangman round is not ready.");
    }
    if (game.puzzleCreatorId === participantId) {
      throw new Error("Puzzle creator cannot guess.");
    }
    if (game.mode === "team" && game.activeSolverId && game.activeSolverId !== participantId) {
      throw new Error("Another player is attempting to solve.");
    }
    if (game.mode === "turns") {
      if (game.currentTurnId === null) {
        // Defensive: if the turn pointer somehow got orphaned (e.g. the host
        // set the word before any guessers joined), claim the turn for the
        // first guesser who acts instead of locking the game forever.
        game.currentTurnId = participantId;
      } else if (game.currentTurnId !== participantId) {
        throw new Error("Not your turn.");
      }
    }
    const normalizedLetter = letter.trim().toUpperCase();
    if (!/[A-Z]/.test(normalizedLetter)) {
      throw new Error("Only letters A-Z are allowed.");
    }
    if (game.guessedLetters.includes(normalizedLetter)) {
      return;
    }

    game.guessedLetters.push(normalizedLetter);
    const before = game.maskedWord;
    game.maskedWord = maskWord(game.secretWord, game.guessedLetters);
    const wasCorrect = game.maskedWord !== before;
    if (!wasCorrect) {
      game.wrongGuessCount += 1;
    }
    appendHangmanActivity(game, {
      kind: wasCorrect ? "letterCorrect" : "letterWrong",
      participantId,
      letter: normalizedLetter
    });

    const guesser = session.participants.find((participant) => participant.id === participantId);

    if (game.mode === "turns" && wasCorrect && guesser) {
      guesser.score += 1;
    }

    if (!game.maskedWord.includes("_")) {
      game.status = "won";
      if (game.mode === "turns") {
        if (guesser) {
          guesser.score += 3;
        }
      } else {
        const creatorId = game.puzzleCreatorId;
        session.participants.forEach((participant) => {
          if (participant.id !== creatorId) {
            participant.score += 1;
          }
        });
      }
      game.currentTurnId = null;
    } else if (game.wrongGuessCount >= game.maxWrongGuesses) {
      game.status = "lost";
      if (game.mode === "turns") {
        if (guesser) {
          guesser.score -= 5;
        }
        const creator = session.participants.find((p) => p.id === game.puzzleCreatorId);
        if (creator) {
          creator.score += 5;
        }
      } else {
        const creator = session.participants.find((p) => p.id === game.puzzleCreatorId);
        if (creator) {
          creator.score += 1;
        }
      }
      game.currentTurnId = null;
      game.activeSolverId = null;
    } else if (game.mode === "turns") {
      game.currentTurnId = pickNextGuesser(session, game, participantId);
    }

    session.updatedAt = Date.now();
    await this.persist();
  }

  public async solveHangman(sessionId: string, participantId: string, guess: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "hangman") {
      throw new Error("Hangman game is not active.");
    }
    if (game.status !== "inProgress" || !game.secretWord) {
      throw new Error("Hangman round is not ready.");
    }
    if (game.puzzleCreatorId === participantId) {
      throw new Error("Puzzle creator cannot guess.");
    }
    if (game.activeSolverId === null) {
      game.activeSolverId = participantId;
    } else if (game.activeSolverId !== participantId) {
      if (game.mode === "team") {
        throw new Error("Another player is attempting to solve.");
      }
      throw new Error("Only the active solver can submit.");
    }
    if (game.mode === "turns") {
      if (game.currentTurnId === null) {
        game.currentTurnId = participantId;
      } else if (game.currentTurnId !== participantId) {
        throw new Error("Not your turn.");
      }
    }

    const normalize = (value: string): string => value.toUpperCase().replace(/[^A-Z]/g, "");
    const normalizedGuess = normalize(guess);
    const normalizedAnswer = normalize(game.secretWord);
    if (normalizedGuess.length === 0) {
      throw new Error("Guess cannot be empty.");
    }

    const guesser = session.participants.find((participant) => participant.id === participantId);

    if (normalizedGuess === normalizedAnswer) {
      game.maskedWord = game.secretWord;
      game.status = "won";
      if (game.mode === "turns") {
        if (guesser) {
          guesser.score += 3;
        }
      } else {
        const creatorId = game.puzzleCreatorId;
        session.participants.forEach((participant) => {
          if (participant.id !== creatorId) {
            participant.score += 1;
          }
        });
      }
      game.currentTurnId = null;
    } else {
      game.wrongGuessCount += 1;
      if (game.wrongGuessCount >= game.maxWrongGuesses) {
        game.status = "lost";
        if (game.mode === "turns") {
          if (guesser) {
            guesser.score -= 5;
          }
        const creator = session.participants.find((p) => p.id === game.puzzleCreatorId);
        if (creator) {
          creator.score += 5;
        }
        } else {
          const creator = session.participants.find((p) => p.id === game.puzzleCreatorId);
          if (creator) {
            creator.score += 1;
          }
        }
        game.currentTurnId = null;
      } else if (game.mode === "turns") {
        game.currentTurnId = pickNextGuesser(session, game, participantId);
      }
    }
    game.activeSolverId = null;

    session.updatedAt = Date.now();
    await this.persist();
  }

  public async setHangmanTurn(sessionId: string, participantId: string, targetId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const isHost = session.participants.some((p) => p.id === participantId && p.isHost);
    if (!isHost) {
      throw new Error("Only the host can override the current guesser.");
    }
    const game = session.games[0];
    if (game?.type !== "hangman") {
      throw new Error("Hangman game is not active.");
    }
    if (game.mode !== "turns") {
      throw new Error("Turn override only applies in turns mode.");
    }
    const target = session.participants.find((p) => p.id === targetId);
    if (!target) {
      throw new Error("Target participant not found.");
    }
    if (target.id === game.puzzleCreatorId) {
      throw new Error("Puzzle creator cannot take a turn.");
    }
    assertParticipantActiveForGameplay(session, target.id);
    game.currentTurnId = target.id;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async reorderParticipants(
    sessionId: string,
    participantId: string,
    orderedIds: string[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const isHost = session.participants.some((p) => p.id === participantId && p.isHost);
    if (!isHost) {
      throw new Error("Only the host can reorder participants.");
    }
    const currentIds = new Set(session.participants.map((p) => p.id));
    const nextIds = new Set(orderedIds);
    if (
      orderedIds.length !== session.participants.length
      || nextIds.size !== orderedIds.length
      || [...currentIds].some((id) => !nextIds.has(id))
    ) {
      throw new Error("Ordered participant list does not match session participants.");
    }
    const byId = new Map(session.participants.map((p) => [p.id, p]));
    session.participants = orderedIds.map((id) => byId.get(id)!);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async submitTwoTruths(sessionId: string, participantId: string, statements: string[], lieIndex: number): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "twoTruthsLie") {
      throw new Error("Two Truths and a Lie is not active.");
    }
    game.submissions[participantId] = { statements, lieIndex };
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async beginVoting(sessionId: string, presenterId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, presenterId);
    const game = session.games[0];
    if (game?.type !== "twoTruthsLie") {
      throw new Error("Two Truths and a Lie is not active.");
    }
    if (!game.submissions[presenterId]) {
      throw new Error("Presenter has no submission.");
    }
    game.currentPresenterId = presenterId;
    game.votes = {};
    game.status = "voting";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async voteLie(sessionId: string, participantId: string, lieIndex: number): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "twoTruthsLie" || game.status !== "voting") {
      throw new Error("Voting is not active.");
    }
    if (participantId === game.currentPresenterId) {
      throw new Error("Presenter cannot vote.");
    }
    game.votes[participantId] = lieIndex;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async revealTwoTruths(sessionId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const game = session.games[0];
    if (game?.type !== "twoTruthsLie" || !game.currentPresenterId) {
      throw new Error("No current presenter.");
    }
    const presenterId = game.currentPresenterId;
    const submission = game.submissions[presenterId];
    const lieIndex = submission.lieIndex;
    let fooled = 0;
    Object.entries(game.votes).forEach(([voterId, vote]) => {
      if (vote === lieIndex) {
        const voter = session.participants.find((participant) => participant.id === voterId);
        if (voter) {
          voter.score += 1;
        }
      } else {
        fooled += 1;
      }
    });
    const presenter = session.participants.find((participant) => participant.id === presenterId);
    if (presenter) {
      presenter.score += fooled;
    }
    game.status = "revealed";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async startTrivia(
    sessionId: string,
    participantId: string,
    config:
      | number
      | {
        totalQuestions: number;
        categoryMode: "all" | "single";
        categoryId?: number;
        difficulties: Array<"easy" | "medium" | "hard">;
        powerUpsEnabled?: boolean;
      }
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivia") {
      throw new Error("Trivia game is not active.");
    }
    const roundConfig = typeof config === "number"
      ? {
        totalQuestions: config,
        categoryMode: "all" as const,
        difficulties: ["easy", "medium", "hard"] as Array<"easy" | "medium" | "hard">
      }
      : config;
    const powerUpsEnabled = typeof config === "number" ? false : config.powerUpsEnabled === true;

    Object.assign(game, freshTriviaPowerUpBookkeeping());
    game.powerUpsEnabled = powerUpsEnabled;
    game.difficulties = [...roundConfig.difficulties];
    game.totalQuestions = roundConfig.totalQuestions;
    game.questions = [];
    game.questionIndex = 0;
    game.activeQuestion = null;
    game.answers = {};
    game.loading = {
      totalCalls: 1,
      completedCalls: 0,
      message: "Building trivia round..."
    };
    game.status = "loading";
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);

    const usedQuestionIds = new Set(game.usedQuestionIds);
    const updateProgress = async (progress: TriviaQuestionLoadProgress): Promise<void> => {
      game.loading = progress;
      session.updatedAt = Date.now();
      await this.persist();
      this.onSessionUpdated?.(sessionId);
    };
    const picked = await this.triviaQuestionLoader(roundConfig, usedQuestionIds, updateProgress);
    game.questions = picked;
    game.questionIndex = 0;
    game.activeQuestion = picked[0] ?? null;
    if (picked[0]) {
      usedQuestionIds.add(picked[0].id);
      game.usedQuestionIds = [...usedQuestionIds];
    }
    game.answers = {};
    game.loading = null;
    game.status = picked[0] ? "questionOpen" : "finished";
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  public async submitTriviaAnswer(sessionId: string, participantId: string, answer: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivia" || game.status !== "questionOpen") {
      throw new Error("No trivia question is open.");
    }
    game.answers[participantId] = answer;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async closeTriviaQuestion(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivia" || game.status !== "questionOpen" || !game.activeQuestion) {
      throw new Error("No trivia question is open.");
    }
    const allParticipantsAnswered = activeParticipants(session).every(
      (participant) => typeof game.answers[participant.id] === "string"
    );
    if (!allParticipantsAnswered) {
      throw new Error("Not all participants have answered.");
    }
    this.applyTriviaScores(session, game);
    game.status = "questionClosed";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async nextTriviaQuestion(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivia") {
      throw new Error("Trivia game is not active.");
    }
    const nextIndex = game.questionIndex + 1;
    const nextQuestion = game.questions[nextIndex];
    if (nextQuestion) {
      const usedQuestionIds = new Set(game.usedQuestionIds);
      usedQuestionIds.add(nextQuestion.id);
      game.usedQuestionIds = [...usedQuestionIds];
    }
    game.questionIndex = nextIndex;
    game.activeQuestion = nextQuestion ?? null;
    game.answers = {};
    resetTriviaPowerUpsForNextQuestion(game);
    game.status = nextQuestion ? "questionOpen" : "finished";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async useTriviaPowerUp(
    sessionId: string,
    participantId: string,
    payload: TriviaUsePowerUpPayload
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivia") {
      throw new Error("Trivia game is not active.");
    }
    const entry = this.assertTriviaPowerUpAvailable(game, participantId, payload.kind);
    const question = game.activeQuestion;
    if (!question) {
      throw new Error("No trivia question is open.");
    }

    if (payload.kind === "google" || payload.kind === "fiftyFifty") {
      if (typeof game.answers[participantId] === "string") {
        throw new Error("Use this power-up before you answer.");
      }
    }

    if (payload.kind === "google") {
      const card = await this.triviaWebSearch(question.question);
      this.spendTriviaPowerUp(entry, payload.kind);
      game.googleCardByPlayer[participantId] = card;
    } else if (payload.kind === "fiftyFifty") {
      const wrongOptions = question.options.filter((option) => option !== question.correctAnswer);
      game.hiddenOptionsByPlayer[participantId] = shuffleTriviaOptions(wrongOptions).slice(0, 2);
      this.spendTriviaPowerUp(entry, payload.kind);
    } else if (payload.kind === "swap") {
      const excluded = new Set(game.usedQuestionIds);
      excluded.add(question.id);
      const picked = await this.triviaQuestionLoader(
        {
          totalQuestions: 1,
          categoryMode: "single",
          categoryId: payload.categoryId,
          difficulties: game.difficulties.length > 0 ? game.difficulties : ["easy", "medium", "hard"]
        },
        excluded
      );
      const replacement = picked[0];
      if (!replacement) {
        throw new Error("No question is available in that category.");
      }
      this.spendTriviaPowerUp(entry, payload.kind);
      this.refundOtherTriviaPowerUps(game, participantId);
      clearTriviaQuestionEffects(game);
      const usedQuestionIds = new Set(game.usedQuestionIds);
      usedQuestionIds.add(replacement.id);
      game.usedQuestionIds = [...usedQuestionIds];
      game.questions[game.questionIndex] = replacement;
      game.activeQuestion = replacement;
      game.answers = {};
    } else if (payload.kind === "block") {
      const target = activeParticipants(session).find((player) => player.id === payload.targetParticipantId);
      if (!target) {
        throw new Error("Choose an active player to block.");
      }
      if (target.id === participantId) {
        throw new Error("You cannot block yourself.");
      }
      if (game.blocks.some((block) => block.targetId === target.id)) {
        throw new Error("That player is already blocked.");
      }
      this.spendTriviaPowerUp(entry, payload.kind);
      game.blocks = [...game.blocks, { blockerId: participantId, targetId: target.id }];
    } else if (payload.kind === "poison") {
      if (game.poisonerId) {
        throw new Error("This question is already poisoned.");
      }
      this.spendTriviaPowerUp(entry, payload.kind);
      game.poisonerId = participantId;
    } else {
      this.spendTriviaPowerUp(entry, payload.kind);
      if (!game.plusOnePlayerIds.includes(participantId)) {
        game.plusOnePlayerIds = [...game.plusOnePlayerIds, participantId];
      }
    }

    session.updatedAt = Date.now();
    await this.persist();
  }

  private toPublicTriviaState(game: TriviaGameInternal, viewerParticipantId?: string) {
    const viewerEntry = viewerParticipantId ? game.powerUpsByPlayer[viewerParticipantId] : undefined;
    const questionClosed = game.status === "questionClosed";
    return {
      questionIndex: game.questionIndex,
      totalQuestions: game.totalQuestions,
      activeQuestion: game.activeQuestion,
      answers: game.answers,
      loading: game.loading,
      status: game.status,
      powerUpsEnabled: game.powerUpsEnabled,
      myPowerUps:
        game.powerUpsEnabled && viewerParticipantId
          ? {
            usesRemaining: Math.max(0, TRIVIA_POWER_UP_LIMIT - (viewerEntry?.usedKinds.length ?? 0)),
            usedKinds: viewerEntry?.usedKinds ?? [],
            usedOnThisQuestion: Boolean(viewerEntry?.kindThisQuestion),
            hiddenOptions: game.hiddenOptionsByPlayer[viewerParticipantId] ?? [],
            googleCard: game.googleCardByPlayer[viewerParticipantId] ?? null,
            plusOneActive: game.plusOnePlayerIds.includes(viewerParticipantId)
          }
          : null,
      blocks: game.blocks,
      poison: questionClosed && game.poisonerId ? { poisonerId: game.poisonerId } : null,
      scoreEffects: questionClosed && game.powerUpsEnabled ? game.scoreEffects : {}
    };
  }

  private applyTriviaScores(session: SessionInternal, game: TriviaGameInternal): void {
    const correctAnswer = game.activeQuestion?.correctAnswer;
    if (!correctAnswer) {
      return;
    }
    if (!game.powerUpsEnabled) {
      Object.entries(game.answers).forEach(([answerParticipantId, answer]) => {
        if (answer !== correctAnswer) {
          return;
        }
        const participant = session.participants.find((item) => item.id === answerParticipantId);
        if (participant) {
          participant.score += 1;
        }
      });
      game.scoreEffects = {};
      return;
    }

    const blocked = new Set(game.blocks.map((block) => block.targetId));
    const effects: Record<string, TriviaScoreEffect> = {};
    for (const [answerParticipantId, answer] of Object.entries(game.answers)) {
      const participant = session.participants.find((item) => item.id === answerParticipantId);
      if (!participant) {
        continue;
      }
      const correct = answer === correctAnswer;
      const plusOne = game.plusOnePlayerIds.includes(answerParticipantId);
      if (blocked.has(answerParticipantId)) {
        effects[answerParticipantId] = { kind: "blocked", points: 0 };
        continue;
      }
      const addEarned = (points: number): void => {
        game.pointsEarnedThisGame[answerParticipantId] =
          (game.pointsEarnedThisGame[answerParticipantId] ?? 0) + points;
      };
      if (!game.poisonerId) {
        if (correct) {
          const points = plusOne ? 2 : 1;
          participant.score += points;
          addEarned(points);
          effects[answerParticipantId] = { kind: "plus", points };
        } else {
          effects[answerParticipantId] = { kind: "none", points: 0 };
        }
        continue;
      }
      if (answerParticipantId === game.poisonerId) {
        if (correct) {
          participant.score += 1;
          addEarned(1);
          effects[answerParticipantId] = { kind: "plus", points: 1 };
        } else {
          const lost = game.pointsEarnedThisGame[answerParticipantId] ?? 0;
          participant.score -= lost;
          game.pointsEarnedThisGame[answerParticipantId] = 0;
          effects[answerParticipantId] = { kind: "lostTriviaPoints", points: lost };
        }
        continue;
      }
      if (correct) {
        participant.score -= 1;
        if (plusOne) {
          participant.score += 1;
          addEarned(1);
          effects[answerParticipantId] = { kind: "none", points: 0 };
        } else {
          effects[answerParticipantId] = { kind: "minus", points: 1 };
        }
      } else {
        effects[answerParticipantId] = { kind: "none", points: 0 };
      }
    }
    game.scoreEffects = effects;
  }

  private assertTriviaPowerUpAvailable(
    game: TriviaGameInternal,
    participantId: string,
    kind: TriviaPowerUpKind
  ): TriviaPlayerPowerUps {
    if (!game.powerUpsEnabled) {
      throw new Error("Power-ups are not enabled for this round.");
    }
    if (game.status !== "questionOpen" || !game.activeQuestion) {
      throw new Error("No trivia question is open.");
    }
    const existing = game.powerUpsByPlayer[participantId];
    const entry = existing ?? { usedKinds: [], kindThisQuestion: null };
    if (!existing) {
      game.powerUpsByPlayer[participantId] = entry;
    }
    if (entry.kindThisQuestion) {
      throw new Error("You already used a power-up on this question.");
    }
    if (entry.usedKinds.includes(kind)) {
      throw new Error("You already used that power-up.");
    }
    if (entry.usedKinds.length >= TRIVIA_POWER_UP_LIMIT) {
      throw new Error("You have no power-ups left.");
    }
    return entry;
  }

  private spendTriviaPowerUp(entry: TriviaPlayerPowerUps, kind: TriviaPowerUpKind): void {
    entry.usedKinds = [...entry.usedKinds, kind];
    entry.kindThisQuestion = kind;
  }

  private refundOtherTriviaPowerUps(game: TriviaGameInternal, keeperId: string): void {
    for (const [playerId, entry] of Object.entries(game.powerUpsByPlayer)) {
      if (playerId === keeperId || !entry.kindThisQuestion) {
        continue;
      }
      const used = entry.kindThisQuestion;
      entry.usedKinds = entry.usedKinds.filter((kind) => kind !== used);
      entry.kindThisQuestion = null;
    }
  }

  private wouldYouRatherResultsFor(
    session: SessionInternal,
    game: WouldYouRatherGameInternal
  ): { optionACount: number; optionBCount: number; passCount: number; totalResponses: number } {
    const tallies = { optionACount: 0, optionBCount: 0, passCount: 0, totalResponses: 0 };
    for (const participant of activeParticipants(session)) {
      const choice = game.responses[participant.id];
      if (choice === "optionA") {
        tallies.optionACount += 1;
      } else if (choice === "optionB") {
        tallies.optionBCount += 1;
      } else if (choice === "pass") {
        tallies.passCount += 1;
      }
    }
    tallies.totalResponses = tallies.optionACount + tallies.optionBCount + tallies.passCount;
    return tallies;
  }

  public async submitWouldYouRatherAnswer(
    sessionId: string,
    participantId: string,
    choice: WouldYouRatherChoiceInternal
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wouldYouRather" || game.status !== "questionOpen" || !game.activePrompt) {
      throw new Error("Would You Rather is not accepting answers right now.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    game.responses[participantId] = choice;
    const everyoneAnswered = activeParticipants(session).every(
      (participant) => typeof game.responses[participant.id] === "string"
    );
    if (everyoneAnswered) {
      game.results = this.wouldYouRatherResultsFor(session, game);
      game.status = "results";
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async nextWouldYouRatherPrompt(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can move to the next prompt.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "wouldYouRather") {
      throw new Error("Would You Rather game is not active.");
    }
    if (game.status !== "results") {
      throw new Error("Move to the next prompt after results are shown.");
    }
    const nextIndex = game.questionIndex + 1;
    const nextPrompt = game.roundPrompts[nextIndex] ?? null;
    game.questionIndex = nextIndex;
    game.activePrompt = nextPrompt;
    game.responses = {};
    game.results = null;
    game.status = nextPrompt ? "questionOpen" : "finished";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async submitWouldYouRatherPrompt(
    sessionId: string,
    participantId: string,
    optionAInput: string,
    optionBInput: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wouldYouRather") {
      throw new Error("Would You Rather game is not active.");
    }
    if (!game.allowParticipantSubmissions) {
      throw new Error("Custom prompt submissions are disabled for this round.");
    }
    const optionA = optionAInput.trim();
    const optionB = optionBInput.trim();
    if (!optionA || !optionB) {
      throw new Error("Both options are required.");
    }
    if (optionA.length > WOULD_YOU_RATHER_OPTION_MAX_CHARS || optionB.length > WOULD_YOU_RATHER_OPTION_MAX_CHARS) {
      throw new Error(`Each option must be ${WOULD_YOU_RATHER_OPTION_MAX_CHARS} characters or less.`);
    }
    if (optionA.toLowerCase() === optionB.toLowerCase()) {
      throw new Error("The two options must be different.");
    }
    game.submissions.push({
      id: `wyr-sub-${nanoid(10)}`,
      optionA,
      optionB,
      submittedByParticipantId: participantId,
      status: "pending"
    });
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async reviewWouldYouRatherSubmission(
    sessionId: string,
    hostParticipantId: string,
    submissionId: string,
    decision: "approve" | "reject"
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can review submissions.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "wouldYouRather") {
      throw new Error("Would You Rather game is not active.");
    }
    const submission = game.submissions.find((item) => item.id === submissionId);
    if (!submission || submission.status !== "pending") {
      throw new Error("Submission is no longer pending.");
    }
    submission.status = decision === "approve" ? "approved" : "rejected";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async startWouldYouRatherSubmittedRound(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can start submitted prompts.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "wouldYouRather") {
      throw new Error("Would You Rather game is not active.");
    }
    if (game.inSubmittedRound) {
      throw new Error("Submitted prompt round already started.");
    }
    if (game.status !== "finished") {
      throw new Error("Finish the configured prompts before starting submitted prompts.");
    }
    const approved = game.submissions.filter((submission) => submission.status === "approved");
    if (approved.length === 0) {
      throw new Error("No approved submitted prompts available.");
    }
    const roundPrompts: WouldYouRatherPromptInternal[] = approved.map((submission) => ({
      id: submission.id,
      optionA: submission.optionA,
      optionB: submission.optionB,
      source: "submitted",
      submittedByParticipantId: submission.submittedByParticipantId
    }));
    game.inSubmittedRound = true;
    game.roundPrompts = roundPrompts;
    game.totalQuestions = roundPrompts.length;
    game.questionIndex = 0;
    game.activePrompt = roundPrompts[0] ?? null;
    game.responses = {};
    game.results = null;
    game.status = game.activePrompt ? "questionOpen" : "finished";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async cleanupStaleSessions(maxAgeMs: number): Promise<void> {
    const now = Date.now();
    let changed = false;
    for (const [sessionId, session] of this.sessions.entries()) {
      if (now - session.updatedAt > maxAgeMs) {
        await purgeAllIcebreakerSessionUploads(this.dataDirectory, sessionId);
        await purgeSessionChatMessages(this.dataDirectory, sessionId);
        this.sessions.delete(sessionId);
        changed = true;
      }
    }
    if (changed) {
      await this.persist();
    }
  }

  public async startIcebreakerRound(sessionId: string, hostParticipantId: string, totalQuestions: number): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can start the icebreaker round.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker") {
      throw new Error("Icebreaker game is not active.");
    }
    if (game.status !== "idle") {
      throw new Error("Icebreaker stock round can only start from the lobby.");
    }
    const count = Math.max(1, Math.min(500, Math.floor(totalQuestions)));
    const used = new Set(game.usedQuestionIds);
    const picked = pickIcebreakerQuestions(used, count);
    picked.forEach((q) => used.add(q.id));
    game.usedQuestionIds = [...used];
    game.questions = picked;
    game.totalQuestions = picked.length;
    game.questionIndex = 0;
    game.activeQuestion = picked[0] ?? null;
    game.privateSubmissions = {};
    game.revealed = [];
    game.status = picked.length > 0 ? "collecting" : "finished";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async beginIcebreakerPromptGathering(
    sessionId: string,
    hostParticipantId: string,
    promptsPerParticipant: number
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can begin custom question gathering.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker") {
      throw new Error("Icebreaker game is not active.");
    }
    if (game.status !== "idle") {
      throw new Error("Custom questions can only be gathered from the lobby.");
    }
    const n = Math.max(1, Math.min(5, Math.floor(promptsPerParticipant)));
    game.status = "gatheringPrompts";
    game.promptsPerParticipant = n;
    game.promptDraftsByParticipant = {};
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async submitIcebreakerPrompts(sessionId: string, participantId: string, texts: string[]): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker" || game.status !== "gatheringPrompts") {
      throw new Error("Icebreaker is not accepting custom questions.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const expected = game.promptsPerParticipant;
    if (typeof expected !== "number" || expected < 1) {
      throw new Error("Invalid prompt gathering configuration.");
    }
    if (texts.length !== expected) {
      throw new Error(`Submit exactly ${expected} question(s).`);
    }
    const trimmed: string[] = [];
    for (const raw of texts) {
      const t = raw.trim();
      if (t.length === 0) {
        throw new Error("Each question must be non-empty.");
      }
      if (t.length > ICEBREAKER_PROMPT_MAX_CHARS) {
        throw new Error(`Each question must be at most ${ICEBREAKER_PROMPT_MAX_CHARS} characters.`);
      }
      trimmed.push(t);
    }
    game.promptDraftsByParticipant[participantId] = trimmed;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async startIcebreakerCustomRound(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can start the icebreaker round.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker" || game.status !== "gatheringPrompts") {
      throw new Error("Icebreaker is not ready to start from submitted questions.");
    }
    const expected = game.promptsPerParticipant;
    if (typeof expected !== "number") {
      throw new Error("Invalid prompt gathering configuration.");
    }
    const pool: Array<{ id: string; text: string }> = [];
    for (const p of activeParticipants(session)) {
      const draft = game.promptDraftsByParticipant[p.id];
      if (!draft || draft.length !== expected) {
        throw new Error("Not all participants have submitted their questions.");
      }
      for (const text of draft) {
        pool.push({ id: `custom-${nanoid(12)}`, text });
      }
    }
    if (pool.length === 0) {
      throw new Error("No questions to play.");
    }
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j]!, pool[i]!];
    }
    game.questions = pool;
    game.totalQuestions = pool.length;
    game.questionIndex = 0;
    game.activeQuestion = pool[0] ?? null;
    game.privateSubmissions = {};
    game.revealed = [];
    game.promptDraftsByParticipant = {};
    game.promptsPerParticipant = null;
    game.status = "collecting";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async resetIcebreakerToIdle(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can return to setup.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker" || game.status !== "finished") {
      throw new Error("Icebreaker can only return to setup after the round has finished.");
    }
    game.questions = [];
    game.totalQuestions = 1;
    game.questionIndex = 0;
    game.activeQuestion = null;
    game.privateSubmissions = {};
    game.revealed = [];
    game.promptDraftsByParticipant = {};
    game.promptsPerParticipant = null;
    game.status = "idle";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async submitIcebreakerAnswer(
    sessionId: string,
    participantId: string,
    payload: { text: string; imageFileId: string | null }
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker" || game.status !== "collecting") {
      throw new Error("Icebreaker is not accepting answers.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const text = payload.text.trim();
    const imageFileId = payload.imageFileId?.trim() || null;
    if (text.length === 0 && !imageFileId) {
      throw new Error("Enter an answer or attach an image.");
    }
    game.privateSubmissions[participantId] = { text, imageFileId };
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async beginIcebreakerReveals(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can begin reveals.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker" || game.status !== "collecting") {
      throw new Error("Icebreaker is not ready for reveals.");
    }
    const valid = (s: { text: string; imageFileId: string | null }): boolean =>
      s.text.trim().length > 0 || Boolean(s.imageFileId);
    const allReady = activeParticipants(session).every((p) => {
      const sub = game.privateSubmissions[p.id];
      return sub && valid(sub);
    });
    if (!allReady) {
      throw new Error("Not all participants have submitted.");
    }
    game.status = "revealing";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async revealIcebreakerParticipant(
    sessionId: string,
    hostParticipantId: string,
    participantId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can reveal an answer.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker" || game.status !== "revealing") {
      throw new Error("Icebreaker reveals are not active.");
    }
    const submission = game.privateSubmissions[participantId];
    if (!submission) {
      throw new Error("That participant has no submission.");
    }
    if (game.revealed.some((r) => r.participantId === participantId)) {
      throw new Error("That answer is already revealed.");
    }
    game.revealed.push({
      participantId,
      text: submission.text,
      imageFileId: submission.imageFileId
    });
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async nextIcebreakerQuestion(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can move to the next question.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "icebreaker") {
      throw new Error("Icebreaker game is not active.");
    }
    if (game.status !== "revealing") {
      throw new Error("Move to the next question after the reveal phase.");
    }
    await purgeIcebreakerQuestionUploads(this.dataDirectory, sessionId, game.questionIndex);
    const nextIndex = game.questionIndex + 1;
    const nextQuestion = game.questions[nextIndex];
    if (nextQuestion) {
      game.questionIndex = nextIndex;
      game.activeQuestion = nextQuestion;
      game.privateSubmissions = {};
      game.revealed = [];
      game.status = "collecting";
    } else {
      game.questionIndex = nextIndex;
      game.activeQuestion = null;
      game.privateSubmissions = {};
      game.status = "finished";
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  private guessWhoAdvanceIfAllAnswered(session: SessionInternal, game: GuessWhoSaidItGameInternal): void {
    if (game.status !== "collecting") {
      return;
    }
    const valid = (s: GuessWhoAnswerInternal): boolean =>
      s.text.trim().length > 0 || Boolean(s.imageFileId);
    const allReady = activeParticipants(session).every((p) => {
      const sub = game.privateSubmissions[p.id];
      return sub && valid(sub);
    });
    if (!allReady) {
      return;
    }
    game.answersByQuestionIndex[game.questionIndex] = { ...game.privateSubmissions };
    game.privateSubmissions = {};
    if (game.questionIndex < game.totalQuestions - 1) {
      game.questionIndex += 1;
      game.activeQuestion = game.questions[game.questionIndex] ?? null;
    } else {
      game.status = "votingReady";
      game.activeQuestion = null;
      game.questionIndex = game.totalQuestions;
    }
  }

  public async startGuessWhoSaidItRound(
    sessionId: string,
    hostParticipantId: string,
    totalQuestions: number
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can start the round.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    if (activeParticipants(session).length < 2) {
      throw new Error("Guess Who Said It needs at least two active players.");
    }
    const game = session.games[0];
    if (game?.type !== "guessWhoSaidIt" || game.status !== "idle") {
      throw new Error("Guess Who Said It can only start from the lobby.");
    }
    const count = Math.max(1, Math.min(500, Math.floor(totalQuestions)));
    const used = new Set(game.usedQuestionIds);
    const picked = pickGuessWhoSaidItQuestions(used, count);
    picked.forEach((q) => used.add(q.id));
    game.usedQuestionIds = [...used];
    game.questions = picked;
    game.totalQuestions = picked.length;
    game.questionIndex = 0;
    game.activeQuestion = picked[0] ?? null;
    game.privateSubmissions = {};
    game.answersByQuestionIndex = {};
    game.votingQuestionIndex = 0;
    game.votingPrompt = null;
    game.votes = {};
    game.cumulativeCorrectByParticipant = {};
    game.promptRevealSnapshot = null;
    game.status = picked.length > 0 ? "collecting" : "idle";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async submitGuessWhoSaidItAnswer(
    sessionId: string,
    participantId: string,
    payload: { text: string; imageFileId: string | null }
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "guessWhoSaidIt" || game.status !== "collecting") {
      throw new Error("Guess Who Said It is not accepting answers.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const text = payload.text.trim();
    const imageFileId = payload.imageFileId?.trim() || null;
    if (text.length === 0 && !imageFileId) {
      throw new Error("Enter an answer or attach an image.");
    }
    game.privateSubmissions[participantId] = { text, imageFileId };
    this.guessWhoAdvanceIfAllAnswered(session, game);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async beginGuessWhoSaidItVoting(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can begin guessing.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "guessWhoSaidIt" || game.status !== "votingReady") {
      throw new Error("Guess Who Said It is not ready for guessing.");
    }
    game.votingQuestionIndex = 0;
    game.votingPrompt = this.guessWhoBuildPromptForQuestion(session, game, 0);
    game.votes = {};
    game.status = "voting";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async setGuessWhoSaidItVotes(
    sessionId: string,
    participantId: string,
    votes: Record<string, string>
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "guessWhoSaidIt" || game.status !== "voting") {
      throw new Error("Guess Who Said It is not in the guessing phase.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const prompt = game.votingPrompt;
    if (!prompt) {
      throw new Error("Voting is not configured.");
    }
    const expected = new Set(this.guessWhoExpectedSlotIdsForVoter(game, participantId));
    const submitted = new Set(Object.keys(votes));
    if (submitted.size !== expected.size || ![...expected].every((id) => submitted.has(id))) {
      throw new Error("Submit one guess for every answer shown.");
    }
    const participantIds = new Set(session.participants.map((p) => p.id));
    for (const slotId of expected) {
      const gid = votes[slotId]!;
      if (!participantIds.has(gid)) {
        throw new Error("Invalid participant choice.");
      }
      if (gid === participantId) {
        throw new Error("You cannot guess yourself.");
      }
    }
    game.votes[participantId] = { ...votes };
    if (this.guessWhoAllVotesIn(session, game)) {
      this.guessWhoFinalizeCurrentPrompt(session, game);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async advanceGuessWhoPrompt(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can continue.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "guessWhoSaidIt" || game.status !== "promptReveal") {
      throw new Error("Guess Who Said It is not ready to continue.");
    }
    const idx = game.votingQuestionIndex;
    game.promptRevealSnapshot = null;
    if (idx < game.totalQuestions - 1) {
      game.votingQuestionIndex = idx + 1;
      game.votingPrompt = this.guessWhoBuildPromptForQuestion(session, game, game.votingQuestionIndex);
      game.votes = {};
      game.status = "voting";
    } else {
      game.status = "roundSummary";
      game.votingPrompt = null;
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async resetGuessWhoSaidItToIdle(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only host can return to setup.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "guessWhoSaidIt" || game.status !== "roundSummary") {
      throw new Error("Guess Who Said It can only return to setup after the round summary.");
    }
    await purgeAllGuessWhoSaidItSessionUploads(this.dataDirectory, sessionId);
    game.questions = [];
    game.totalQuestions = 1;
    game.questionIndex = 0;
    game.activeQuestion = null;
    game.privateSubmissions = {};
    game.answersByQuestionIndex = {};
    game.votingQuestionIndex = 0;
    game.votingPrompt = null;
    game.votes = {};
    game.cumulativeCorrectByParticipant = {};
    game.promptRevealSnapshot = null;
    game.status = "idle";
    session.updatedAt = Date.now();
    await this.persist();
  }

  private guessWhoBuildPromptForQuestion(
    session: SessionInternal,
    game: GuessWhoSaidItGameInternal,
    questionIdx: number
  ): GuessWhoVotingPromptInternal {
    const q = game.questions[questionIdx];
    const byParticipant = game.answersByQuestionIndex[questionIdx];
    if (!q || !byParticipant) {
      throw new Error("Missing answers for a prompt.");
    }
    const slots: GuessWhoSlotInternal[] = [];
    for (const p of session.participants) {
      const ans = byParticipant[p.id];
      if (!ans || (!(ans.text.trim().length > 0) && !ans.imageFileId)) {
        throw new Error("Missing answers for a prompt.");
      }
      slots.push({
        slotId: nanoid(12),
        authorId: p.id,
        text: ans.text,
        imageFileId: ans.imageFileId
      });
    }
    shuffleGuessWhoSlotsInPlace(slots);
    return { question: { id: q.id, text: q.text }, slots };
  }

  private guessWhoExpectedSlotIdsForVoter(game: GuessWhoSaidItGameInternal, voterId: string): string[] {
    const prompt = game.votingPrompt;
    if (!prompt) {
      return [];
    }
    return prompt.slots.filter((sl) => sl.authorId !== voterId).map((sl) => sl.slotId);
  }

  private guessWhoAllVotesIn(session: SessionInternal, game: GuessWhoSaidItGameInternal): boolean {
    if (!game.votingPrompt) {
      return false;
    }
    for (const p of activeParticipants(session)) {
      const expected = new Set(this.guessWhoExpectedSlotIdsForVoter(game, p.id));
      const vm = game.votes[p.id];
      if (!vm) {
        return false;
      }
      if (Object.keys(vm).length !== expected.size) {
        return false;
      }
      for (const sid of expected) {
        if (vm[sid] === undefined) {
          return false;
        }
      }
    }
    return true;
  }

  private guessWhoFinalizeCurrentPrompt(session: SessionInternal, game: GuessWhoSaidItGameInternal): void {
    const prompt = game.votingPrompt;
    if (!prompt) {
      throw new Error("No voting prompt to finalize.");
    }
    const byVoter: GuessWhoPromptRevealSnapshotInternal["byVoter"] = [];
    for (const voter of activeParticipants(session)) {
      const vm = game.votes[voter.id];
      if (!vm) {
        throw new Error("Missing votes.");
      }
      let pointsThisPrompt = 0;
      const rows: GuessWhoRevealRowInternal[] = [];
      for (const sl of prompt.slots) {
        if (sl.authorId === voter.id) {
          continue;
        }
        const guessedParticipantId = vm[sl.slotId] ?? "";
        const correct = guessedParticipantId === sl.authorId;
        const pointsEarned = correct ? 1 : 0;
        if (correct) {
          voter.score += 1;
          pointsThisPrompt += 1;
          game.cumulativeCorrectByParticipant[voter.id] =
            (game.cumulativeCorrectByParticipant[voter.id] ?? 0) + 1;
        }
        rows.push({
          slotId: sl.slotId,
          guessedParticipantId,
          actualAuthorId: sl.authorId,
          correct,
          pointsEarned
        });
      }
      byVoter.push({ voterId: voter.id, rows, pointsThisPrompt });
    }
    game.promptRevealSnapshot = {
      question: prompt.question,
      slots: [...prompt.slots],
      byVoter
    };
    game.votingPrompt = null;
    game.status = "promptReveal";
  }

  private clearGuessImageTimer(sessionId: string): void {
    const existing = this.guessImageResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.guessImageResolveTimers.delete(sessionId);
    }
  }

  private guessTheImageOptionsFrom(game: GuessTheImageGameInternal): [string, string, string, string] {
    const perm = game.displayPerm;
    const d = game.canonicalDescriptions;
    if (!perm) {
      return d;
    }
    return [d[perm[0]]!, d[perm[1]]!, d[perm[2]]!, d[perm[3]]!];
  }

  private guessTheImageCorrectDisplayIndex(game: GuessTheImageGameInternal): number {
    const perm = game.displayPerm;
    if (!perm) {
      return game.canonicalCorrectIndex;
    }
    return perm.findIndex((canonicalSlot) => canonicalSlot === game.canonicalCorrectIndex);
  }

  public async configureGuessTheImage(
    sessionId: string,
    participantId: string,
    payload: {
      imageFileId: string;
      descriptions: [string, string, string, string];
      correctIndex: number;
      revealDurationMs: number;
    }
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "guessTheImage") {
      throw new Error("Guess the image is not active.");
    }
    const canConfigureEveryoneSlot =
      game.setupMode === "everyone" && (game.status === "setup" || game.status === "finished");
    if (!canConfigureEveryoneSlot && game.status !== "setup") {
      throw new Error("Configure is only available during setup.");
    }
    if (game.setupMode === "everyone") {
      const slot = game.participantSetups[participantId];
      if (!slot) {
        throw new Error("You are not in this session.");
      }
      this.clearGuessImageTimer(sessionId);
      slot.imageFileId = payload.imageFileId.trim();
      slot.canonicalDescriptions = payload.descriptions.map((line) => line.trim()) as [
        string,
        string,
        string,
        string
      ];
      slot.canonicalCorrectIndex = payload.correctIndex;
      slot.revealDurationMs = payload.revealDurationMs;
      slot.configured = true;
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    if (participantId !== game.setupParticipantId) {
      throw new Error("Only the designated setup player can configure this round.");
    }
    this.clearGuessImageTimer(sessionId);
    game.status = "setup";
    game.imageFileId = payload.imageFileId.trim();
    game.canonicalDescriptions = payload.descriptions.map((line) => line.trim()) as [
      string,
      string,
      string,
      string
    ];
    game.canonicalCorrectIndex = payload.correctIndex;
    game.revealDurationMs = payload.revealDurationMs;
    game.configured = true;
    game.displayPerm = null;
    game.roundStartedAt = null;
    game.locks = {};
    game.results = null;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async startGuessTheImageRound(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "guessTheImage") {
      throw new Error("Guess the image is not active.");
    }
    if (game.status === "playing") {
      throw new Error("A round is already in progress.");
    }

    if (game.setupMode === "everyone") {
      if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
        throw new Error("Only the host can start the round when everyone prepares setups.");
      }
      if (!game.everyoneBetweenRounds && !guessImageEveryoneAllConfigured(session, game)) {
        throw new Error("Wait until every participant has saved their setup.");
      }
      const presenterId = game.selectedRoundParticipantId;
      if (!presenterId || !session.participants.some((p) => p.id === presenterId)) {
        throw new Error("The host must choose whose image to use before starting.");
      }
      const slot = game.participantSetups[presenterId];
      if (!slot?.configured || !slot.imageFileId) {
        throw new Error("The selected participant does not have a completed setup.");
      }
      this.clearGuessImageTimer(sessionId);
      game.imageFileId = slot.imageFileId;
      game.canonicalDescriptions = [...slot.canonicalDescriptions];
      game.canonicalCorrectIndex = slot.canonicalCorrectIndex;
      game.revealDurationMs = slot.revealDurationMs;
      game.setupParticipantId = presenterId;
      game.configured = true;
      game.displayPerm = shuffleDisplayPerm();
      game.roundStartedAt = Date.now();
      game.locks = {};
      game.results = null;
      game.status = "playing";
      game.everyoneBetweenRounds = false;
      session.updatedAt = Date.now();
      await this.persist();
      this.scheduleGuessImageDeadline(sessionId);
      return;
    }

    if (participantId !== game.setupParticipantId) {
      throw new Error("Only the designated setup player can start this round.");
    }
    if (!game.configured || !game.imageFileId) {
      throw new Error("Configure the image and descriptions before starting.");
    }
    this.clearGuessImageTimer(sessionId);
    game.displayPerm = shuffleDisplayPerm();
    game.roundStartedAt = Date.now();
    game.locks = {};
    game.results = null;
    game.status = "playing";
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleGuessImageDeadline(sessionId);
  }

  public async returnGuessTheImageToSetup(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can return to setup.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "guessTheImage") {
      throw new Error("Guess the image is not active.");
    }
    if (game.status !== "finished") {
      throw new Error("Return to setup is only available after a round ends.");
    }
    this.clearGuessImageTimer(sessionId);
    await purgeAllGuessTheImageSessionUploads(this.dataDirectory, sessionId);
    const revealMs = game.revealDurationMs;
    game.status = "setup";
    game.imageFileId = null;
    game.canonicalDescriptions = ["", "", "", ""];
    game.canonicalCorrectIndex = 0;
    game.revealDurationMs = revealMs;
    game.configured = false;
    game.displayPerm = null;
    game.roundStartedAt = null;
    game.locks = {};
    game.results = null;
    game.setupParticipantId =
      session.participants.find((p) => p.isHost)?.id ?? session.participants[0]!.id;
    if (game.setupMode === "everyone") {
      game.participantSetups = buildGuessImageParticipantSetups(session);
      game.selectedRoundParticipantId = null;
      game.everyoneBetweenRounds = false;
    } else {
      game.participantSetups = {};
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async beginGuessTheImageNextRoundSelection(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can continue to the next image.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "guessTheImage") {
      throw new Error("Guess the image is not active.");
    }
    if (game.setupMode !== "everyone") {
      throw new Error("That action is only for everyone-preparer mode.");
    }
    if (game.status !== "finished") {
      throw new Error("Choose the next image only after a round has finished.");
    }
    this.clearGuessImageTimer(sessionId);
    const presenterId = game.setupParticipantId;
    const fid = game.imageFileId;
    if (fid && presenterId) {
      await deleteGuessTheImageStoredFile(this.dataDirectory, sessionId, fid);
      if (game.participantSetups[presenterId]) {
        game.participantSetups[presenterId] = freshGuessImageParticipantSlot();
      }
    }
    game.imageFileId = null;
    game.status = "setup";
    game.everyoneBetweenRounds = true;
    game.displayPerm = null;
    game.roundStartedAt = null;
    game.locks = {};
    game.results = null;
    game.configured = false;
    game.canonicalDescriptions = ["", "", "", ""];
    game.canonicalCorrectIndex = 0;
    game.selectedRoundParticipantId = null;
    game.setupParticipantId =
      session.participants.find((p) => p.isHost)?.id ?? session.participants[0]!.id;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async setGuessTheImageSetupParticipant(
    sessionId: string,
    hostParticipantId: string,
    targetParticipantId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can choose who sets up the round.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const target = session.participants.find((p) => p.id === targetParticipantId);
    if (!target) {
      throw new Error("That participant is not in this session.");
    }
    if (!participantIsActive(target)) {
      throw new Error("Setup player must be an active participant.");
    }
    const game = session.games[0];
    if (game?.type !== "guessTheImage" || game.status !== "setup") {
      throw new Error("Setup player can only be changed while the game is in setup.");
    }
    if (game.setupMode === "everyone") {
      throw new Error("That action is only for single-preparer mode.");
    }
    if (game.setupParticipantId === targetParticipantId) {
      return;
    }
    if (game.configured) {
      this.clearGuessImageTimer(sessionId);
      await purgeAllGuessTheImageSessionUploads(this.dataDirectory, sessionId);
      game.imageFileId = null;
      game.canonicalDescriptions = ["", "", "", ""];
      game.canonicalCorrectIndex = 0;
      game.configured = false;
      game.displayPerm = null;
      game.roundStartedAt = null;
      game.locks = {};
      game.results = null;
    }
    game.setupParticipantId = targetParticipantId;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async setGuessTheImageRoundPresenter(
    sessionId: string,
    hostParticipantId: string,
    targetParticipantId: string | null
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    if (!session.participants.some((p) => p.id === hostParticipantId && p.isHost)) {
      throw new Error("Only the host can choose whose image to use.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "guessTheImage" || game.status !== "setup" || game.setupMode !== "everyone") {
      throw new Error("Round image selection is only available during everyone setup.");
    }
    if (!game.everyoneBetweenRounds && !guessImageEveryoneAllConfigured(session, game)) {
      throw new Error("Wait until every participant has saved their setup.");
    }
    if (targetParticipantId === null) {
      game.selectedRoundParticipantId = null;
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    const t = session.participants.find((p) => p.id === targetParticipantId);
    if (!t) {
      throw new Error("That participant is not in this session.");
    }
    if (!participantIsActive(t)) {
      throw new Error("Round presenter must be an active participant.");
    }
    const slot = game.participantSetups[targetParticipantId];
    if (!slot?.configured) {
      throw new Error("That participant has not saved a setup yet.");
    }
    game.selectedRoundParticipantId = targetParticipantId;
    session.updatedAt = Date.now();
    await this.persist();
  }

  private scheduleGuessImageDeadline(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (game?.type !== "guessTheImage" || game.status !== "playing" || game.roundStartedAt === null) {
      return;
    }
    this.clearGuessImageTimer(sessionId);
    const deadline = game.roundStartedAt + game.revealDurationMs;
    const delay = Math.max(0, deadline - Date.now());
    const timer = setTimeout(() => {
      void this.finalizeGuessTheImageRound(sessionId).catch(() => {});
    }, delay);
    this.guessImageResolveTimers.set(sessionId, timer);
  }

  private guessTheImageGuesserIds(session: SessionInternal, game: GuessTheImageGameInternal): string[] {
    return activeParticipants(session)
      .filter((p) => p.id !== game.setupParticipantId)
      .map((p) => p.id);
  }

  private allGuessTheImageGuessersLocked(session: SessionInternal, game: GuessTheImageGameInternal): boolean {
    const guesserIds = this.guessTheImageGuesserIds(session, game);
    if (guesserIds.length === 0) {
      return true;
    }
    return guesserIds.every((id) => typeof game.locks[id] !== "undefined");
  }

  public async lockGuessTheImageAnswer(
    sessionId: string,
    participantId: string,
    choiceIndex: number
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const participant = session.participants.find((p) => p.id === participantId);
    if (!participant) {
      throw new Error("Participant is not in this session.");
    }
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "guessTheImage" || game.status !== "playing") {
      throw new Error("No Guess the image round is open.");
    }
    if (participantId === game.setupParticipantId) {
      throw new Error("The setup player does not submit guesses.");
    }
    if (game.locks[participantId]) {
      throw new Error("You already submitted.");
    }
    const now = Date.now();
    const deadline = (game.roundStartedAt ?? 0) + game.revealDurationMs;
    if (now > deadline) {
      throw new Error("Time is up for this round.");
    }
    if (choiceIndex < 0 || choiceIndex > 3) {
      throw new Error("Invalid choice.");
    }
    game.locks[participantId] = { choiceIndex, lockedAt: now };
    session.updatedAt = Date.now();
    await this.persist();
    if (this.allGuessTheImageGuessersLocked(session, game)) {
      await this.finalizeGuessTheImageRound(sessionId);
    }
  }

  private async finalizeGuessTheImageRound(sessionId: string): Promise<void> {
    this.clearGuessImageTimer(sessionId);
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "guessTheImage" || game.status !== "playing") {
      return;
    }
    if (game.roundStartedAt === null || !game.displayPerm) {
      return;
    }
    const roundStartedAt = game.roundStartedAt;
    const deadline = roundStartedAt + game.revealDurationMs;
    const perm = game.displayPerm;
    const guesserIds = this.guessTheImageGuesserIds(session, game);
    const correctDisplayIndex = this.guessTheImageCorrectDisplayIndex(game);

    type Row = {
      participantId: string;
      choiceDisplayIndex: number | null;
      correct: boolean;
      elapsedMs: number | null;
      lockedAt: number | null;
    };

    const rows: Row[] = guesserIds.map((id) => {
      const lock = game.locks[id];
      if (!lock) {
        return {
          participantId: id,
          choiceDisplayIndex: null,
          correct: false,
          elapsedMs: null,
          lockedAt: null
        };
      }
      const inTime = lock.lockedAt <= deadline;
      const canonicalChosen = perm[lock.choiceIndex];
      const correct = inTime && canonicalChosen === game.canonicalCorrectIndex;
      const elapsedMs = inTime ? lock.lockedAt - roundStartedAt : null;
      return {
        participantId: id,
        choiceDisplayIndex: lock.choiceIndex,
        correct,
        elapsedMs,
        lockedAt: lock.lockedAt
      };
    });

    const correctInTime = rows.filter((r) => r.correct && r.elapsedMs !== null);
    correctInTime.sort((a, b) => {
      const da = a.elapsedMs ?? 0;
      const db = b.elapsedMs ?? 0;
      if (da !== db) {
        return da - db;
      }
      return (a.lockedAt ?? 0) - (b.lockedAt ?? 0);
    });
    const fastestId = correctInTime[0]?.participantId ?? null;

    const results: GuessTheImageResultInternal[] = rows.map((r) => {
      let pointsAwarded = 0;
      if (r.correct) {
        pointsAwarded = r.participantId === fastestId ? 3 : 1;
        const p = session.participants.find((x) => x.id === r.participantId);
        if (p) {
          p.score += pointsAwarded;
        }
      }
      return {
        participantId: r.participantId,
        choiceDisplayIndex: r.choiceDisplayIndex,
        correct: r.correct,
        elapsedMs: r.elapsedMs,
        pointsAwarded
      };
    });

    const everyone = game.setupMode === "everyone";

    game.status = "finished";
    game.results = results;

    if (everyone) {
      game.selectedRoundParticipantId = null;
    }

    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  private applyTwentyQuestionsScores(session: SessionInternal, game: TwentyQuestionsGameInternal): void {
    if (game.scoresApplied) {
      return;
    }
    game.scoresApplied = true;
    if (game.outcome === "team") {
      for (const p of activeParticipants(session)) {
        if (p.id !== game.itemSelectorId) {
          p.score += 1;
        }
      }
    } else if (game.outcome === "selector") {
      const guesserCount = activeParticipants(session).filter((p) => p.id !== game.itemSelectorId).length;
      const sel = session.participants.find((p) => p.id === game.itemSelectorId);
      if (sel && guesserCount > 0) {
        sel.score += guesserCount;
      }
    }
  }

  private finishTwentyQuestions(session: SessionInternal, game: TwentyQuestionsGameInternal): void {
    if (game.secretItem === null) {
      return;
    }
    game.status = "finished";
    if (!game.outcome) {
      game.outcome = "selector";
    }
    this.applyTwentyQuestionsScores(session, game);
  }

  public async setTwentyQuestionsItem(sessionId: string, participantId: string, text: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "twentyQuestions" || game.status !== "waitingForItem") {
      throw new Error("Cannot set the item right now.");
    }
    if (participantId !== game.itemSelectorId) {
      throw new Error("Only the item selector can set the secret.");
    }
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > TWENTY_QUESTIONS_ITEM_MAX_CHARS) {
      throw new Error("Invalid item text.");
    }
    game.secretItem = trimmed;
    game.status = "playing";
    game.currentAskerId = twentyQuestionsFirstAskerId(session, game);
    game.questionsUsed = 0;
    game.questionLog = [];
    game.questionDraft = null;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async setTwentyQuestionsQuestionDraft(
    sessionId: string,
    participantId: string,
    text: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "twentyQuestions" || game.status !== "playing") {
      throw new Error("Cannot update a question draft right now.");
    }
    if (!game.currentAskerId || participantId !== game.currentAskerId) {
      throw new Error("Only the current asker can draft a question.");
    }
    if (twentyQuestionsHasPendingQuestion(game)) {
      throw new Error("Answer the pending question first.");
    }
    const t = text.slice(0, TWENTY_QUESTIONS_QUESTION_MAX_CHARS);
    game.questionDraft = { participantId, text: t };
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async submitTwentyQuestionsQuestion(
    sessionId: string,
    participantId: string,
    text: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "twentyQuestions" || game.status !== "playing") {
      throw new Error("Cannot submit a question right now.");
    }
    if (!game.currentAskerId || participantId !== game.currentAskerId) {
      throw new Error("Not your turn to ask.");
    }
    if (twentyQuestionsHasPendingQuestion(game)) {
      throw new Error("There is already a question waiting for an answer.");
    }
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > TWENTY_QUESTIONS_QUESTION_MAX_CHARS) {
      throw new Error("Invalid question.");
    }
    game.questionLog.push({
      id: nanoid(8),
      participantId,
      text: trimmed,
      askedAt: Date.now(),
      answer: null
    });
    game.questionDraft = null;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async answerTwentyQuestions(
    sessionId: string,
    participantId: string,
    questionId: string,
    answer: "yes" | "no"
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "twentyQuestions" || game.status !== "playing") {
      throw new Error("Cannot answer right now.");
    }
    if (participantId !== game.itemSelectorId) {
      throw new Error("Only the item selector can answer.");
    }
    const entry = game.questionLog.find((e) => e.id === questionId && e.answer === null);
    if (!entry) {
      throw new Error("No matching open question.");
    }
    entry.answer = answer;
    game.questionsUsed += 1;
    game.questionDraft = null;
    if (game.questionsUsed >= game.maxQuestions) {
      game.outcome = "selector";
      this.finishTwentyQuestions(session, game);
      await this.persist();
      return;
    }
    twentyQuestionsAdvanceAsker(session, game);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async twentyQuestionsTeamSolved(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "twentyQuestions" || game.status !== "playing") {
      throw new Error("Cannot mark solved right now.");
    }
    if (participantId !== game.itemSelectorId) {
      throw new Error("Only the item selector can confirm the team solved it.");
    }
    if (twentyQuestionsHasPendingQuestion(game)) {
      throw new Error("Answer the current question before marking the round solved.");
    }
    game.outcome = "team";
    this.finishTwentyQuestions(session, game);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async captionThisSetImageProvider(
    sessionId: string,
    participantId: string,
    newProviderId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!this.isHost(sessionId, participantId)) {
      throw new Error("Only the host can change the image provider.");
    }
    const game = session.games[0];
    if (game?.type !== "captionThis" || game.status !== "waitingForImage") {
      throw new Error("Cannot change the image provider right now.");
    }
    const newProvider = session.participants.find((p) => p.id === newProviderId);
    if (!newProvider) {
      throw new Error("Participant must be in the session.");
    }
    if (!participantIsActive(newProvider)) {
      throw new Error("Image provider must be an active player.");
    }
    game.imageProviderId = newProviderId;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async captionThisSubmitImage(
    sessionId: string,
    participantId: string,
    imageFileId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "captionThis" || game.status !== "waitingForImage") {
      throw new Error("Cannot submit an image right now.");
    }
    if (participantId !== game.imageProviderId) {
      throw new Error("Only the image provider can submit the image.");
    }
    if (game.imageFileId && game.imageFileId !== imageFileId) {
      await deleteCaptionThisStoredFile(this.dataDirectory, sessionId, game.imageFileId);
    }
    game.imageFileId = imageFileId;
    game.status = "collectingCaptions";
    game.captions = {};
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async captionThisSubmitCaption(sessionId: string, participantId: string, text: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "captionThis" || game.status !== "collectingCaptions") {
      throw new Error("Cannot submit a caption right now.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > CAPTION_THIS_MAX_CHARS) {
      throw new Error("Invalid caption.");
    }
    game.captions[participantId] = trimmed;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async captionThisBeginVoting(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!this.isHost(sessionId, participantId)) {
      throw new Error("Only the host can start voting.");
    }
    const game = session.games[0];
    if (game?.type !== "captionThis" || game.status !== "collectingCaptions") {
      throw new Error("Cannot start voting right now.");
    }
    const allIn = activeParticipants(session).every((p) => {
      const c = game.captions[p.id];
      return typeof c === "string" && c.trim().length > 0;
    });
    if (!allIn) {
      throw new Error("Not everyone has submitted a caption yet.");
    }
    const entries: CaptionThisEntryInternal[] = activeParticipants(session).map((p) => ({
      id: nanoid(10),
      authorId: p.id,
      text: game.captions[p.id]!.trim()
    }));
    game.entries = entries;
    game.displayOrder = shuffleEntryIds(entries.map((e) => e.id));
    game.votes = {};
    game.status = "voting";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async captionThisVote(sessionId: string, participantId: string, entryId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "captionThis" || game.status !== "voting") {
      throw new Error("Cannot vote right now.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const entry = game.entries.find((e) => e.id === entryId);
    if (!entry) {
      throw new Error("Invalid caption choice.");
    }
    if (entry.authorId === participantId) {
      throw new Error("You cannot vote for your own caption.");
    }
    game.votes[participantId] = entryId;
    session.updatedAt = Date.now();
    const allVoted = activeParticipants(session).every((p) => game.votes[p.id] !== undefined);
    if (allVoted) {
      game.status = "results";
    }
    await this.persist();
  }

  public async captionThisBeginNextRound(
    sessionId: string,
    participantId: string,
    nextImageProviderId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!this.isHost(sessionId, participantId)) {
      throw new Error("Only the host can start the next round.");
    }
    const game = session.games[0];
    if (game?.type !== "captionThis" || game.status !== "results") {
      throw new Error("Cannot start the next round right now.");
    }
    const nextProv = session.participants.find((p) => p.id === nextImageProviderId);
    if (!nextProv) {
      throw new Error("Image provider must be in the session.");
    }
    if (!participantIsActive(nextProv)) {
      throw new Error("Image provider must be an active player.");
    }
    if (game.imageFileId) {
      await deleteCaptionThisStoredFile(this.dataDirectory, sessionId, game.imageFileId);
    }
    game.status = "waitingForImage";
    game.imageProviderId = nextImageProviderId;
    game.imageFileId = null;
    game.captions = {};
    game.entries = [];
    game.displayOrder = [];
    game.votes = {};
    game.roundNumber += 1;
    session.updatedAt = Date.now();
    await this.persist();
  }

  private badAdviceEnterVoting(session: SessionInternal, game: BadAdviceGameInternal): void {
    const submitters = activeParticipants(session).filter((p) => {
      const text = game.advice[p.id];
      return typeof text === "string" && text.trim().length > 0;
    });
    if (submitters.length < 2) {
      throw new Error("Need at least two pieces of advice before voting.");
    }
    const entries: BadAdviceEntryInternal[] = submitters.map((p) => ({
      id: nanoid(10),
      authorId: p.id,
      text: game.advice[p.id]!.trim()
    }));
    game.entries = entries;
    game.displayOrder = shuffleEntryIds(entries.map((e) => e.id));
    game.votes = {};
    game.status = "voting";
  }

  private applyBadAdviceRoundScores(session: SessionInternal, game: BadAdviceGameInternal): void {
    if (game.status !== "results" || game.roundScoreApplied) {
      return;
    }
    const tallyMap = new Map<string, number>();
    for (const e of game.entries) {
      tallyMap.set(e.id, 0);
    }
    for (const eid of Object.values(game.votes)) {
      tallyMap.set(eid, (tallyMap.get(eid) ?? 0) + 1);
    }
    const tallies = game.entries.map((e) => ({
      entryId: e.id,
      authorId: e.authorId,
      voteCount: tallyMap.get(e.id) ?? 0
    }));
    if (tallies.length === 0) {
      game.roundScoreApplied = true;
      return;
    }
    const maxVotes = Math.max(...tallies.map((t) => t.voteCount));
    const winners = tallies.filter((t) => t.voteCount === maxVotes);
    for (const winner of winners) {
      const participant = session.participants.find((p) => p.id === winner.authorId);
      if (participant) {
        participant.score += 1;
      }
    }
    game.roundScoreApplied = true;
  }

  private badAdviceComputeTallies(game: BadAdviceGameInternal): {
    tallies: { entryId: string; authorId: string; text: string; voteCount: number }[];
    winnerEntryIds: string[];
  } {
    const tallyMap = new Map<string, number>();
    for (const e of game.entries) {
      tallyMap.set(e.id, 0);
    }
    for (const eid of Object.values(game.votes)) {
      tallyMap.set(eid, (tallyMap.get(eid) ?? 0) + 1);
    }
    const tallies = game.entries.map((e) => ({
      entryId: e.id,
      authorId: e.authorId,
      text: e.text,
      voteCount: tallyMap.get(e.id) ?? 0
    }));
    const maxVotes = tallies.length === 0 ? 0 : Math.max(...tallies.map((t) => t.voteCount));
    const winnerEntryIds = tallies.filter((t) => t.voteCount === maxVotes).map((t) => t.entryId);
    return { tallies, winnerEntryIds };
  }

  public async badAdviceSubmitAdvice(sessionId: string, participantId: string, text: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "badAdvice" || game.status !== "collecting") {
      throw new Error("Cannot submit advice right now.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > BAD_ADVICE_MAX_CHARS) {
      throw new Error("Invalid advice.");
    }
    game.advice[participantId] = trimmed;
    session.updatedAt = Date.now();
    const allIn = activeParticipants(session).every((p) => {
      const advice = game.advice[p.id];
      return typeof advice === "string" && advice.trim().length > 0;
    });
    if (allIn) {
      this.badAdviceEnterVoting(session, game);
    }
    await this.persist();
  }

  public async badAdviceBeginVoting(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!this.isHost(sessionId, participantId)) {
      throw new Error("Only the host can start voting.");
    }
    const game = session.games[0];
    if (game?.type !== "badAdvice" || game.status !== "collecting") {
      throw new Error("Cannot start voting right now.");
    }
    this.badAdviceEnterVoting(session, game);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async badAdviceVote(sessionId: string, participantId: string, entryId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "badAdvice" || game.status !== "voting") {
      throw new Error("Cannot vote right now.");
    }
    if (!session.participants.some((p) => p.id === participantId)) {
      throw new Error("Participant is not in this session.");
    }
    const entry = game.entries.find((e) => e.id === entryId);
    if (!entry) {
      throw new Error("Invalid advice choice.");
    }
    if (entry.authorId === participantId) {
      throw new Error("You cannot vote for your own advice.");
    }
    game.votes[participantId] = entryId;
    session.updatedAt = Date.now();
    const eligibleVoters = activeParticipants(session).filter((p) =>
      game.entries.some((e) => e.authorId !== p.id)
    );
    const allVoted =
      eligibleVoters.length > 0 && eligibleVoters.every((p) => game.votes[p.id] !== undefined);
    if (allVoted) {
      game.status = "results";
      this.applyBadAdviceRoundScores(session, game);
    }
    await this.persist();
  }

  public async badAdviceBeginNextRound(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!this.isHost(sessionId, participantId)) {
      throw new Error("Only the host can start the next round.");
    }
    const game = session.games[0];
    if (game?.type !== "badAdvice" || game.status !== "results") {
      throw new Error("Cannot start the next round right now.");
    }
    this.applyBadAdviceRoundScores(session, game);
    if (game.roundIndex + 1 >= game.prompts.length) {
      game.status = "finished";
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    game.roundIndex += 1;
    game.advice = {};
    game.entries = [];
    game.displayOrder = [];
    game.votes = {};
    game.roundScoreApplied = false;
    game.status = "collecting";
    session.updatedAt = Date.now();
    await this.persist();
  }

  private maybeAdvanceApplesToJudging(session: SessionInternal, game: ApplesToApplesGameInternal): void {
    const nonJudges = applesNonJudgeIds(session, game);
    const allIn =
      nonJudges.length > 0 && nonJudges.every((id) => game.submissions[id] !== undefined);
    if (!allIn) {
      return;
    }
    game.entries = nonJudges.map((pid) => ({
      entryId: nanoid(10),
      authorId: pid,
      cardId: game.submissions[pid]!
    }));
    game.displayOrder = shuffleEntryIds(game.entries.map((e) => e.entryId));
    game.setAsideEntryIds = [];
    game.status = "judging";
  }

  public async applesToApplesSubmitCard(sessionId: string, participantId: string, cardId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "applesToApples" || game.status !== "collecting") {
      throw new Error("Cannot play a card right now.");
    }
    const judgeId = applesJudgeId(game);
    if (participantId === judgeId) {
      throw new Error("The judge does not submit a card.");
    }
    const hand = game.hands[participantId];
    if (!hand || !hand.includes(cardId)) {
      throw new Error("That card is not in your hand.");
    }
    if (getApplesResponseText(cardId) === undefined) {
      throw new Error("Unknown card.");
    }
    game.submissions[participantId] = cardId;
    session.updatedAt = Date.now();
    this.maybeAdvanceApplesToJudging(session, game);
    await this.persist();
  }

  public async applesToApplesSetAside(sessionId: string, participantId: string, entryId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "applesToApples" || game.status !== "judging") {
      throw new Error("Cannot set a card aside right now.");
    }
    if (participantId !== applesJudgeId(game)) {
      throw new Error("Only the judge can set a card aside.");
    }
    const entry = game.entries.find((e) => e.entryId === entryId);
    if (!entry) {
      throw new Error("Invalid entry.");
    }
    if (game.setAsideEntryIds.includes(entryId)) {
      throw new Error("That card is already set aside.");
    }
    const centerCount = game.entries.length - game.setAsideEntryIds.length;
    if (centerCount <= 1) {
      throw new Error("Leave at least one card in the center.");
    }
    game.setAsideEntryIds.push(entryId);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async applesToApplesRestore(sessionId: string, participantId: string, entryId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "applesToApples" || game.status !== "judging") {
      throw new Error("Cannot return a card right now.");
    }
    if (participantId !== applesJudgeId(game)) {
      throw new Error("Only the judge can return a card to the center.");
    }
    const index = game.setAsideEntryIds.indexOf(entryId);
    if (index < 0) {
      throw new Error("That card is not set aside.");
    }
    game.setAsideEntryIds.splice(index, 1);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async applesToApplesJudgePick(sessionId: string, participantId: string, entryId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "applesToApples" || game.status !== "judging") {
      throw new Error("Cannot pick a winner right now.");
    }
    if (participantId !== applesJudgeId(game)) {
      throw new Error("Only the judge can pick the winning card.");
    }
    const entry = game.entries.find((e) => e.entryId === entryId);
    if (!entry) {
      throw new Error("Invalid entry.");
    }
    if (game.setAsideEntryIds.includes(entryId)) {
      throw new Error("That card has been set aside.");
    }
    const winner = session.participants.find((p) => p.id === entry.authorId);
    if (winner) {
      winner.score += 1;
    }
    const winningEntryId = entry.entryId;
    const winningText = getApplesResponseText(entry.cardId) ?? "";
    const winnerParticipantId = entry.authorId;
    const byEntryIdForReveal = new Map(game.entries.map((e) => [e.entryId, e] as const));
    game.roundResultReveal = game.displayOrder
      .map((eid) => {
        const row = byEntryIdForReveal.get(eid);
        if (!row) {
          return null;
        }
        return {
          entryId: row.entryId,
          authorId: row.authorId,
          text: getApplesResponseText(row.cardId) ?? ""
        };
      })
      .filter((row): row is { entryId: string; authorId: string; text: string } => row !== null);
    for (const [, cid] of Object.entries(game.submissions)) {
      game.discardPile.push(cid);
    }
    for (const pid of Object.keys(game.submissions)) {
      const hand = game.hands[pid];
      if (!hand) {
        continue;
      }
      const cid = game.submissions[pid];
      if (!cid) {
        continue;
      }
      const ix = hand.indexOf(cid);
      if (ix >= 0) {
        hand.splice(ix, 1);
      }
    }
    game.submissions = {};
    game.entries = [];
    game.displayOrder = [];
    game.setAsideEntryIds = [];
    if (game.mode === "standard") {
      refillApplesHands(session, game);
    }
    game.roundWinnerEntryId = winningEntryId;
    game.roundWinnerParticipantId = winnerParticipantId;
    game.roundWinningText = winningText;
    game.status = "roundResult";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async applesToApplesBeginNextRound(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!this.isHost(sessionId, participantId)) {
      throw new Error("Only the host can continue the game.");
    }
    const game = session.games[0];
    if (game?.type !== "applesToApples" || game.status !== "roundResult") {
      throw new Error("Cannot advance the round right now.");
    }
    const canContinue = !(game.mode === "finite" && game.roundNumber >= APPLES_TO_APPLES_FINITE_ROUNDS);
    if (!canContinue) {
      game.status = "finished";
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    game.roundNumber += 1;
    game.judgeIndex = (game.judgeIndex + 1) % Math.max(1, game.judgeOrder.length);
    const topic = pickApplesTopic(new Set(game.usedTopicIds));
    game.topicId = topic.id;
    game.topicText = topic.text;
    game.usedTopicIds.push(topic.id);
    game.roundWinnerEntryId = null;
    game.roundWinnerParticipantId = null;
    game.roundWinningText = null;
    game.roundResultReveal = null;
    game.setAsideEntryIds = [];
    game.status = "collecting";
    session.updatedAt = Date.now();
    await this.persist();
  }

  /** Clear UNO shout banner when the announcer wins or no longer holds exactly one card. */
  private unoSyncAnnouncementBanner(game: UnoGameInternal): void {
    const pid = game.unoAnnouncedParticipantId;
    if (!pid) {
      return;
    }
    const hand = game.hands[pid];
    const len = hand?.length ?? 0;
    if (len !== 1) {
      game.unoAnnouncedParticipantId = null;
    }
  }

  private unoSetAsideHandsList(game: UnoGameInternal): UnoCard[][] {
    return Object.values(game.eliminatedHands);
  }

  private unoDrawNCards(game: UnoGameInternal, participantId: string, n: number): void {
    const hand = game.hands[participantId];
    if (!hand) {
      return;
    }
    for (let i = 0; i < n; i += 1) {
      refillUnoDrawPileFromDiscard(game.drawPile, game.discardPile, this.unoSetAsideHandsList(game));
      if (game.drawPile.length === 0) {
        break;
      }
      hand.push(game.drawPile.pop()!);
    }
  }

  private unoActivePlayerIds(game: UnoGameInternal): string[] {
    return game.playerOrder.filter((pid) => !game.eliminatedParticipantIds.includes(pid));
  }

  private unoAdvanceToNextActive(
    game: UnoGameInternal,
    fromIndex: number,
    direction: 1 | -1,
    steps: number
  ): number {
    const n = game.playerOrder.length;
    let idx = fromIndex;
    let remaining = steps;
    let guard = 0;
    while (remaining > 0 && guard < n * 4) {
      guard += 1;
      idx = normPlayerIndex(idx + direction, n);
      const pid = game.playerOrder[idx]!;
      if (!game.eliminatedParticipantIds.includes(pid)) {
        remaining -= 1;
      }
    }
    return idx;
  }

  private unoFinishWithWinner(
    session: SessionInternal,
    game: UnoGameInternal,
    winnerParticipantId: string
  ): void {
    game.status = "finished";
    game.winnerParticipantId = winnerParticipantId;
    game.pendingAction = null;
    game.pendingDrawAmount = 0;
    game.pendingDrawMinValue = 0;
    game.pendingDrawnCardId = null;
    if (!game.scoresApplied) {
      game.scoresApplied = true;
      const pts = Math.max(0, this.unoActivePlayerIds(game).length - 1);
      const winner = session.participants.find((p) => p.id === winnerParticipantId);
      if (winner) {
        winner.score += pts;
      }
    }
    this.unoSyncAnnouncementBanner(game);
  }

  /** Eliminate a player at 25+ cards (No Mercy). Returns true if the game ended. */
  private unoMaybeMercyEliminate(
    session: SessionInternal,
    game: UnoGameInternal,
    participantId: string
  ): boolean {
    if (game.mode !== "noMercy") {
      return false;
    }
    if (game.eliminatedParticipantIds.includes(participantId)) {
      return false;
    }
    const hand = game.hands[participantId];
    if (!hand || hand.length < UNO_MERCY_ELIMINATION_HAND_SIZE) {
      return false;
    }
    game.eliminatedParticipantIds.push(participantId);
    game.eliminatedHands[participantId] = [...hand];
    game.hands[participantId] = [];
    if (game.unoCatchOpenFor === participantId) {
      game.unoCatchOpenFor = null;
      game.unoCatchAllowedAfterMs = null;
    }
    if (game.unoAnnouncedParticipantId === participantId) {
      game.unoAnnouncedParticipantId = null;
    }
    const remaining = this.unoActivePlayerIds(game);
    if (remaining.length === 1) {
      this.unoFinishWithWinner(session, game, remaining[0]!);
      return true;
    }
    if (remaining.length === 0) {
      return false;
    }
    const currentId = game.playerOrder[game.currentPlayerIndex];
    if (currentId && game.eliminatedParticipantIds.includes(currentId)) {
      game.currentPlayerIndex = this.unoAdvanceToNextActive(
        game,
        game.currentPlayerIndex,
        game.direction,
        1
      );
    }
    return false;
  }

  private unoRotateHandsZero(game: UnoGameInternal): void {
    const active = this.unoActivePlayerIds(game);
    if (active.length < 2) {
      return;
    }
    const snapshots = active.map((pid) => [...(game.hands[pid] ?? [])]);
    for (let i = 0; i < active.length; i += 1) {
      const fromIdx = game.direction === 1 ? (i - 1 + active.length) % active.length : (i + 1) % active.length;
      game.hands[active[i]!] = snapshots[fromIdx]!;
    }
  }

  private unoApplyDiscardAll(game: UnoGameInternal, participantId: string, color: UnoActiveColor): void {
    const hand = game.hands[participantId];
    if (!hand) {
      return;
    }
    const keep: UnoCard[] = [];
    const dumped: UnoCard[] = [];
    for (const card of hand) {
      if (card.color === color) {
        dumped.push(card);
      } else {
        keep.push(card);
      }
    }
    game.hands[participantId] = keep;
    // Place matching color cards under the Discard All (already on top).
    if (dumped.length > 0) {
      const top = game.discardPile.pop()!;
      for (const card of dumped) {
        game.discardPile.push(card);
      }
      game.discardPile.push(top);
    }
  }

  /** When the current turn holder acts, close the UNO catch window without penalty. */
  private unoMaybeClearCatchWindow(game: UnoGameInternal, actorId: string): void {
    const currentId = game.playerOrder[game.currentPlayerIndex];
    if (actorId !== currentId) {
      return;
    }
    if (game.unoCatchOpenFor !== null && actorId !== game.unoCatchOpenFor) {
      game.unoCatchOpenFor = null;
      game.unoCatchAllowedAfterMs = null;
    }
  }

  public async unoPlayCard(
    sessionId: string,
    participantId: string,
    cardId: string,
    chosenColor?: UnoActiveColor,
    swapWithParticipantId?: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (g.eliminatedParticipantIds.includes(participantId)) {
      throw new Error("You are eliminated.");
    }
    if (g.pendingAction) {
      throw new Error("Resolve the pending action first.");
    }
    this.unoMaybeClearCatchWindow(g, participantId);
    const currentId = g.playerOrder[g.currentPlayerIndex];
    if (currentId !== participantId) {
      throw new Error("Not your turn.");
    }
    const hand = g.hands[participantId];
    if (!hand) {
      throw new Error("No hand.");
    }
    const cardIdx = hand.findIndex((c) => c.id === cardId);
    if (cardIdx < 0) {
      throw new Error("Card not in hand.");
    }
    const played = hand[cardIdx]!;
    if (g.pendingDrawnCardId !== null && played.id !== g.pendingDrawnCardId) {
      throw new Error("You must play the drawn card or pass.");
    }
    const top = g.discardPile[g.discardPile.length - 1]!;
    const mode = g.mode === "noMercy" ? "noMercy" : "classic";
    if (
      !unoCanPlayCardOnTurn(
        played,
        top,
        g.activeColor,
        hand,
        mode,
        g.pendingDrawAmount,
        g.pendingDrawMinValue
      )
    ) {
      throw new Error("Illegal play.");
    }
    if (
      unoCardRequiresChosenColor(played) &&
      (chosenColor === undefined || !["red", "yellow", "green", "blue"].includes(chosenColor))
    ) {
      throw new Error("Choose a color for Wild.");
    }
    if (mode === "noMercy" && played.rank === 7) {
      if (
        !swapWithParticipantId ||
        swapWithParticipantId === participantId ||
        !g.playerOrder.includes(swapWithParticipantId) ||
        g.eliminatedParticipantIds.includes(swapWithParticipantId)
      ) {
        throw new Error("Choose a player to swap hands with.");
      }
    }

    const stackingReply = mode === "noMercy" && g.pendingDrawAmount > 0;
    hand.splice(cardIdx, 1);
    g.discardPile.push(played);
    g.pendingDrawnCardId = null;

    if (unoCardRequiresChosenColor(played)) {
      g.activeColor = chosenColor!;
    } else if (played.color !== "wild") {
      g.activeColor = played.color;
    }

    if (mode === "noMercy" && played.rank === 7 && swapWithParticipantId) {
      const other = g.hands[swapWithParticipantId] ?? [];
      g.hands[swapWithParticipantId] = [...(g.hands[participantId] ?? [])];
      g.hands[participantId] = [...other];
    }

    if (mode === "noMercy" && played.rank === 0) {
      this.unoRotateHandsZero(g);
    }

    if (mode === "noMercy" && played.rank === "discardAll" && played.color !== "wild") {
      this.unoApplyDiscardAll(g, participantId, played.color);
    }

    // Re-read hand after discard-all / swaps.
    const handAfter = g.hands[participantId] ?? [];

    if (handAfter.length === 0) {
      this.unoFinishWithWinner(session, g, participantId);
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    if (handAfter.length === 1) {
      g.unoCatchOpenFor = participantId;
      g.unoCatchAllowedAfterMs = Date.now() + UNO_MISS_CATCH_DELAY_MS;
    }

    if (mode === "classic") {
      if (played.rank === "drawTwo") {
        const victim = peekNextParticipantId(g.playerOrder, g.currentPlayerIndex, g.direction, 1);
        this.unoDrawNCards(g, victim, 2);
      }
      if (played.rank === "wildDrawFour") {
        const victim = peekNextParticipantId(g.playerOrder, g.currentPlayerIndex, g.direction, 1);
        this.unoDrawNCards(g, victim, 4);
      }
      const adv = advanceTurnAfterPlay(g.playerOrder, g.currentPlayerIndex, g.direction, played.rank, {
        mode: "classic"
      });
      g.currentPlayerIndex = adv.currentPlayerIndex;
      g.direction = adv.direction;
      this.unoSyncAnnouncementBanner(g);
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    // --- No Mercy ---
    const drawValue = unoDrawCardValue(played.rank);
    if (stackingReply) {
      g.pendingDrawAmount += drawValue;
      g.pendingDrawMinValue = drawValue;
      const adv = advanceTurnAfterPlay(g.playerOrder, g.currentPlayerIndex, g.direction, played.rank, {
        mode: "noMercy",
        openDrawStack: true,
        eliminatedParticipantIds: g.eliminatedParticipantIds
      });
      g.currentPlayerIndex = adv.currentPlayerIndex;
      g.direction = adv.direction;
      this.unoSyncAnnouncementBanner(g);
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    if (played.rank === "wildColorRoulette") {
      const adv = advanceTurnAfterPlay(g.playerOrder, g.currentPlayerIndex, g.direction, played.rank, {
        mode: "noMercy",
        eliminatedParticipantIds: g.eliminatedParticipantIds
      });
      g.currentPlayerIndex = adv.currentPlayerIndex;
      g.direction = adv.direction;
      const victimId = g.playerOrder[g.currentPlayerIndex]!;
      g.pendingAction = { kind: "colorRoulette", victimId };
      this.unoSyncAnnouncementBanner(g);
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    if (drawValue > 0) {
      const openDrawStack = true;
      const adv = advanceTurnAfterPlay(g.playerOrder, g.currentPlayerIndex, g.direction, played.rank, {
        mode: "noMercy",
        openDrawStack,
        eliminatedParticipantIds: g.eliminatedParticipantIds
      });
      g.pendingDrawAmount = drawValue;
      g.pendingDrawMinValue = drawValue;
      g.currentPlayerIndex = adv.currentPlayerIndex;
      g.direction = adv.direction;
      this.unoSyncAnnouncementBanner(g);
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    const adv = advanceTurnAfterPlay(g.playerOrder, g.currentPlayerIndex, g.direction, played.rank, {
      mode: "noMercy",
      eliminatedParticipantIds: g.eliminatedParticipantIds
    });
    g.currentPlayerIndex = adv.currentPlayerIndex;
    g.direction = adv.direction;
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async unoDraw(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (g.eliminatedParticipantIds.includes(participantId)) {
      throw new Error("You are eliminated.");
    }
    if (g.pendingAction) {
      throw new Error("Resolve the pending action first.");
    }
    if (g.pendingDrawAmount > 0) {
      throw new Error("Accept or stack the draw penalty.");
    }
    this.unoMaybeClearCatchWindow(g, participantId);
    const currentId = g.playerOrder[g.currentPlayerIndex];
    if (currentId !== participantId) {
      throw new Error("Not your turn.");
    }
    if (g.pendingDrawnCardId !== null) {
      throw new Error("Already drew this turn.");
    }
    const hand = g.hands[participantId];
    if (!hand) {
      throw new Error("No hand.");
    }
    const mode = g.mode === "noMercy" ? "noMercy" : "classic";
    const top = g.discardPile[g.discardPile.length - 1]!;

    if (mode === "classic") {
      refillUnoDrawPileFromDiscard(g.drawPile, g.discardPile, this.unoSetAsideHandsList(g));
      if (g.drawPile.length === 0) {
        throw new Error("No cards to draw.");
      }
      const c = g.drawPile.pop()!;
      hand.push(c);
      g.pendingDrawnCardId = c.id;
      this.unoSyncAnnouncementBanner(g);
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    // No Mercy: draw until a playable card appears, then that card is pending.
    let drawnPlayable: UnoCard | null = null;
    let guard = 0;
    while (guard < 400) {
      guard += 1;
      refillUnoDrawPileFromDiscard(g.drawPile, g.discardPile, this.unoSetAsideHandsList(g));
      if (g.drawPile.length === 0) {
        throw new Error("No cards to draw.");
      }
      const c = g.drawPile.pop()!;
      hand.push(c);
      if (
        unoCanPlayCardOnTurn(c, top, g.activeColor, hand, "noMercy", 0, 0)
      ) {
        drawnPlayable = c;
        break;
      }
      if (this.unoMaybeMercyEliminate(session, g, participantId)) {
        session.updatedAt = Date.now();
        await this.persist();
        return;
      }
    }
    if (!drawnPlayable) {
      throw new Error("No playable card found while drawing.");
    }
    if (this.unoMaybeMercyEliminate(session, g, participantId)) {
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    g.pendingDrawnCardId = drawnPlayable.id;
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async unoPassAfterDraw(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (g.mode === "noMercy") {
      throw new Error("You must play the drawn card.");
    }
    this.unoMaybeClearCatchWindow(g, participantId);
    const currentId = g.playerOrder[g.currentPlayerIndex];
    if (currentId !== participantId) {
      throw new Error("Not your turn.");
    }
    if (g.pendingDrawnCardId === null) {
      throw new Error("Nothing to pass.");
    }
    g.currentPlayerIndex = this.unoAdvanceToNextActive(g, g.currentPlayerIndex, g.direction, 1);
    g.pendingDrawnCardId = null;
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async unoAcceptDrawStack(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (g.mode !== "noMercy") {
      throw new Error("Draw stacking is only in No Mercy.");
    }
    if (g.pendingAction) {
      throw new Error("Resolve the pending action first.");
    }
    this.unoMaybeClearCatchWindow(g, participantId);
    const currentId = g.playerOrder[g.currentPlayerIndex];
    if (currentId !== participantId) {
      throw new Error("Not your turn.");
    }
    if (g.pendingDrawAmount <= 0) {
      throw new Error("No draw stack to accept.");
    }
    const amount = g.pendingDrawAmount;
    g.pendingDrawAmount = 0;
    g.pendingDrawMinValue = 0;
    this.unoDrawNCards(g, participantId, amount);
    if (this.unoMaybeMercyEliminate(session, g, participantId)) {
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    // Accepting the stack ends the turn.
    g.currentPlayerIndex = this.unoAdvanceToNextActive(g, g.currentPlayerIndex, g.direction, 1);
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async unoChooseSwapTarget(
    sessionId: string,
    participantId: string,
    targetParticipantId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (g.pendingAction?.kind !== "swapHands" || g.pendingAction.actorId !== participantId) {
      throw new Error("No hand swap pending.");
    }
    if (
      targetParticipantId === participantId ||
      !g.playerOrder.includes(targetParticipantId) ||
      g.eliminatedParticipantIds.includes(targetParticipantId)
    ) {
      throw new Error("Invalid swap target.");
    }
    const other = g.hands[targetParticipantId] ?? [];
    g.hands[targetParticipantId] = [...(g.hands[participantId] ?? [])];
    g.hands[participantId] = [...other];
    g.pendingAction = null;
    g.currentPlayerIndex = this.unoAdvanceToNextActive(g, g.currentPlayerIndex, g.direction, 1);
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async unoColorRouletteChoose(
    sessionId: string,
    participantId: string,
    color: UnoActiveColor
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (g.pendingAction?.kind !== "colorRoulette" || g.pendingAction.victimId !== participantId) {
      throw new Error("No color roulette pending for you.");
    }
    if (!["red", "yellow", "green", "blue"].includes(color)) {
      throw new Error("Choose a valid color.");
    }
    const revealed: UnoCard[] = [];
    let guard = 0;
    while (guard < 400) {
      guard += 1;
      refillUnoDrawPileFromDiscard(g.drawPile, g.discardPile, this.unoSetAsideHandsList(g));
      if (g.drawPile.length === 0) {
        break;
      }
      const c = g.drawPile.pop()!;
      revealed.push(c);
      if (c.color === color && !isUnoWildRank(c.rank)) {
        break;
      }
    }
    const hand = g.hands[participantId] ?? [];
    for (const c of revealed) {
      hand.push(c);
    }
    g.hands[participantId] = hand;
    g.pendingAction = null;
    g.activeColor = color;
    if (this.unoMaybeMercyEliminate(session, g, participantId)) {
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    // Victim loses their turn.
    g.currentPlayerIndex = this.unoAdvanceToNextActive(g, g.currentPlayerIndex, g.direction, 1);
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async unoDeclareUno(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (g.eliminatedParticipantIds.includes(participantId)) {
      throw new Error("You are eliminated.");
    }
    const hand = g.hands[participantId];
    if (!hand || hand.length !== 1) {
      throw new Error("You can only declare UNO with exactly one card.");
    }
    if (g.unoCatchOpenFor === participantId) {
      g.unoCatchOpenFor = null;
      g.unoCatchAllowedAfterMs = null;
    }
    g.unoAnnouncedParticipantId = participantId;
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async unoCatchPlayer(
    sessionId: string,
    callerParticipantId: string,
    targetParticipantId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, callerParticipantId);
    const g = session.games[0];
    if (g?.type !== "uno" || g.status !== "playing") {
      throw new Error("UNO is not active.");
    }
    if (callerParticipantId === targetParticipantId) {
      throw new Error("Cannot catch yourself.");
    }
    if (g.unoCatchOpenFor !== targetParticipantId) {
      throw new Error("That player is not missing UNO.");
    }
    if (
      typeof g.unoCatchAllowedAfterMs === "number" &&
      Number.isFinite(g.unoCatchAllowedAfterMs) &&
      Date.now() < g.unoCatchAllowedAfterMs
    ) {
      throw new Error("Wait before calling out missed UNO.");
    }
    this.unoDrawNCards(g, targetParticipantId, 2);
    g.unoCatchOpenFor = null;
    g.unoCatchAllowedAfterMs = null;
    if (this.unoMaybeMercyEliminate(session, g, targetParticipantId)) {
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    this.unoSyncAnnouncementBanner(g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  private bsClearPending(game: BsGameInternal): void {
    game.pendingPlayerId = null;
    game.pendingPlayedCards = [];
    game.believedParticipantIds = [];
    game.calledBsParticipantId = null;
  }

  private bsAdvanceToNextActivePlayer(game: BsGameInternal): void {
    const n = game.playerOrder.length;
    if (n === 0) {
      return;
    }
    for (let step = 1; step <= n; step += 1) {
      const idx = (game.currentPlayerIndex + step) % n;
      const pid = game.playerOrder[idx]!;
      if (!game.finishedPlayerIds.includes(pid)) {
        game.currentPlayerIndex = idx;
        return;
      }
    }
  }

  private bsChallengerIds(game: BsGameInternal): string[] {
    const pendingPlayerId = game.pendingPlayerId;
    return game.playerOrder.filter((pid) => pid !== pendingPlayerId && !game.finishedPlayerIds.includes(pid));
  }

  private bsAwardFinishPoints(session: SessionInternal, game: BsGameInternal, participantId: string): void {
    if (game.finishedPlayerIds.includes(participantId)) {
      return;
    }
    const hand = game.hands[participantId] ?? [];
    if (hand.length !== 0) {
      return;
    }
    const activeCount = game.playerOrder.length;
    const points = Math.max(0, activeCount - game.finishedPlayerIds.length);
    const participant = session.participants.find((p) => p.id === participantId);
    if (participant) {
      participant.score += points;
    }
    game.finishedPlayerIds.push(participantId);
  }

  private bsFinalizeGameIfNeeded(session: SessionInternal, game: BsGameInternal): boolean {
    const remaining = game.playerOrder.filter((pid) => !game.finishedPlayerIds.includes(pid));
    if (remaining.length > 2) {
      return false;
    }
    for (const pid of remaining) {
      if (!game.finishedPlayerIds.includes(pid)) {
        game.finishedPlayerIds.push(pid);
      }
    }
    const scores: Record<string, number> = {};
    for (const p of session.participants) {
      scores[p.id] = p.score;
    }
    game.finalScores = scores;
    game.status = "finished";
    this.bsClearPending(game);
    return true;
  }

  private bsCompleteTurn(session: SessionInternal, game: BsGameInternal): void {
    const pendingPlayerId = game.pendingPlayerId;
    if (!pendingPlayerId) {
      throw new Error("No BS turn is awaiting resolution.");
    }
    this.bsAwardFinishPoints(session, game, pendingPlayerId);
    if (this.bsFinalizeGameIfNeeded(session, game)) {
      return;
    }
    game.currentRankIndex = (game.currentRankIndex + 1) % BS_RANKS.length;
    this.bsAdvanceToNextActivePlayer(game);
    game.status = "playing";
    this.bsClearPending(game);
  }

  public async bsPlayCards(sessionId: string, participantId: string, cardIds: string[]): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "bs" || g.status !== "playing") {
      throw new Error("BS is not in a playable state.");
    }
    const currentPlayerId = g.playerOrder[g.currentPlayerIndex];
    if (currentPlayerId !== participantId) {
      throw new Error("Not your turn.");
    }
    if (cardIds.length < 1 || cardIds.length > 4) {
      throw new Error("Play between 1 and 4 cards.");
    }
    const uniqueCardIds = new Set(cardIds);
    if (uniqueCardIds.size !== cardIds.length) {
      throw new Error("Cannot play duplicate cards.");
    }
    const hand = g.hands[participantId] ?? [];
    const playedCards: BsCard[] = [];
    for (const cardId of cardIds) {
      const idx = hand.findIndex((card) => card.id === cardId);
      if (idx < 0) {
        throw new Error("Card not in hand.");
      }
      const [removed] = hand.splice(idx, 1);
      playedCards.push(removed!);
    }
    g.discardPile.push(...playedCards);
    g.pendingPlayerId = participantId;
    g.pendingPlayedCards = playedCards;
    g.believedParticipantIds = [];
    g.calledBsParticipantId = null;
    g.status = "challenging";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async bsBelieve(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "bs" || g.status !== "challenging") {
      throw new Error("BS is not waiting for belief votes.");
    }
    const challengers = this.bsChallengerIds(g);
    if (!challengers.includes(participantId)) {
      throw new Error("Only opponents can vote on this challenge.");
    }
    if (g.believedParticipantIds.includes(participantId)) {
      throw new Error("You already voted.");
    }
    g.believedParticipantIds.push(participantId);
    if (g.believedParticipantIds.length === challengers.length) {
      this.bsCompleteTurn(session, g);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async bsCallBS(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const g = session.games[0];
    if (g?.type !== "bs" || g.status !== "challenging") {
      throw new Error("BS cannot be called right now.");
    }
    const challengers = this.bsChallengerIds(g);
    if (!challengers.includes(participantId)) {
      throw new Error("Only opponents can call BS.");
    }
    if (g.believedParticipantIds.includes(participantId)) {
      throw new Error("You already voted.");
    }
    g.calledBsParticipantId = participantId;
    g.status = "challenged";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async bsResolveChallenge(sessionId: string, participantId: string, truth: boolean): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can resolve BS challenges.");
    }
    const g = session.games[0];
    if (g?.type !== "bs" || g.status !== "challenged") {
      throw new Error("BS challenge is not awaiting host resolution.");
    }
    const pendingPlayerId = g.pendingPlayerId;
    const callerId = g.calledBsParticipantId;
    if (!pendingPlayerId || !callerId) {
      throw new Error("Challenge state is invalid.");
    }
    const recipientId = truth ? callerId : pendingPlayerId;
    const recipientHand = g.hands[recipientId];
    if (!recipientHand) {
      throw new Error("Challenge recipient has no hand.");
    }
    recipientHand.push(...g.discardPile);
    g.discardPile = [];
    this.bsCompleteTurn(session, g);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async madlibsSubmitWord(sessionId: string, participantId: string, word: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "madlibs" || game.status !== "filling") {
      throw new Error("Madlibs is not waiting for a submission.");
    }
    const nextIndex = game.currentBlankIndex;
    if (nextIndex >= game.words.length) {
      throw new Error("All Madlibs blanks are already filled.");
    }
    const expectedParticipantId = game.fillerParticipantIds[nextIndex];
    if (expectedParticipantId !== participantId) {
      throw new Error("It is not your turn to submit a word.");
    }
    const trimmedWord = word.trim();
    if (!trimmedWord) {
      throw new Error("Please enter a word.");
    }
    game.words[nextIndex] = trimmedWord;
    game.currentBlankIndex += 1;
    if (game.currentBlankIndex >= game.words.length) {
      game.status = "reading";
      const participants = activeParticipants(session).map((entry) => entry.id);
      game.readerParticipantId = madlibsPickReader(participants);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async madlibsPassRead(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "madlibs" || game.status !== "reading") {
      throw new Error("Madlibs is not in reading mode.");
    }
    if (game.readerParticipantId !== participantId) {
      throw new Error("Only the current reader can pass.");
    }
    const participants = activeParticipants(session).map((entry) => entry.id);
    game.readerParticipantId = madlibsPickReader(participants, participantId);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async madlibsNextRound(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((participant) => participant.id === participantId && participant.isHost)) {
      throw new Error("Only the host can start the next Madlibs round.");
    }
    const game = session.games[0];
    if (game?.type !== "madlibs" || game.status !== "reading") {
      throw new Error("Madlibs is not ready for the next round.");
    }
    const participants = activeParticipants(session).map((entry) => entry.id);
    if (participants.length < 2) {
      throw new Error("Madlibs needs at least two active players.");
    }
    const nextTemplate = pickMadlibTemplate(game.usedTemplateIds);
    const blankCount = madlibBlankCount(nextTemplate);
    game.status = "filling";
    game.template = nextTemplate;
    game.usedTemplateIds = [...game.usedTemplateIds, nextTemplate.id];
    game.currentBlankIndex = 0;
    game.fillerParticipantIds = madlibsRotateFillers(participants, blankCount);
    game.words = Array.from({ length: blankCount }, () => null);
    game.readerParticipantId = null;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async storyBuilderSubmitSentence(sessionId: string, participantId: string, sentence: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "storyBuilder" || game.status !== "building") {
      throw new Error("Story Builder is not accepting sentences right now.");
    }
    if (game.turnOrder.length === 0) {
      throw new Error("Story Builder has no turn order.");
    }
    const currentTurnParticipantId =
      game.turnOrder[game.currentTurnIndex % game.turnOrder.length] ?? null;
    if (currentTurnParticipantId !== participantId) {
      throw new Error("It is not your turn to add a sentence.");
    }
    const trimmed = sentence.trim();
    if (!trimmed) {
      throw new Error("Please enter a sentence.");
    }
    if (trimmed.length > STORY_BUILDER_SENTENCE_MAX_CHARS) {
      throw new Error(`Sentences must be at most ${STORY_BUILDER_SENTENCE_MAX_CHARS} characters.`);
    }
    game.sentences.push({ participantId, text: trimmed });
    game.currentTurnIndex = (game.currentTurnIndex + 1) % game.turnOrder.length;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async storyBuilderComplete(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can complete the story.");
    }
    const game = session.games[0];
    if (game?.type !== "storyBuilder" || game.status !== "building") {
      throw new Error("Story Builder is not in progress.");
    }
    if (
      game.mode === "scratch"
      && !game.sentences.some((row) => row.participantId !== null)
    ) {
      throw new Error("Add at least one sentence before completing the story.");
    }
    game.status = "complete";
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async storyBuilderNewStory(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can start a new story.");
    }
    const game = session.games[0];
    if (game?.type !== "storyBuilder" || game.status !== "complete") {
      throw new Error("Story Builder is not ready for a new story.");
    }
    const actives = activeParticipants(session);
    if (actives.length < 2) {
      throw new Error("Story Builder needs at least two active players.");
    }
    const activeIds = actives.map((p) => p.id);
    let firstId = game.firstTurnParticipantId;
    if (!activeIds.includes(firstId)) {
      firstId = actives.find((p) => p.isHost)?.id ?? actives[0]!.id;
    }
    game.firstTurnParticipantId = firstId;
    game.turnOrder = storyBuilderRotateTurnOrder(activeIds, firstId);
    game.currentTurnIndex = 0;
    game.status = "building";
    if (game.mode === "stock") {
      const starter = pickStoryBuilderStarter(game.usedStarterIds);
      game.sentences = [{ participantId: null, text: starter.text }];
      game.usedStarterIds = [...game.usedStarterIds, starter.id];
    } else {
      game.sentences = [];
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  private clearCatchPhraseTimer(sessionId: string): void {
    const existing = this.catchPhraseResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.catchPhraseResolveTimers.delete(sessionId);
    }
  }

  private catchPhraseCurrentHolderId(game: CatchPhraseGameInternal): string | null {
    if (game.holderIndex === null || game.holderIndex < 0 || game.holderIndex >= game.passOrder.length) {
      return null;
    }
    return game.passOrder[game.holderIndex] ?? null;
  }

  /** New phrase only; used when passing—timer continues until buzz. */
  private catchPhraseAssignNewClue(game: CatchPhraseGameInternal): void {
    const clue = pickCatchPhraseClue(game.usedClueIds);
    if (!clue) {
      throw new Error("No Catch Phrase clues available.");
    }
    if (game.usedClueIds.includes(clue.id)) {
      game.usedClueIds = [];
    }
    game.usedClueIds.push(clue.id);
    game.currentClueId = clue.id;
    game.currentPhrase = clue.text;
  }

  private catchPhraseStartLiveRound(game: CatchPhraseGameInternal): void {
    this.catchPhraseAssignNewClue(game);
    const now = Date.now();
    const phases = catchPhraseRandomPhaseBoundaries(now);
    game.roundStartedAt = phases.roundStartedAt;
    game.slowPhaseEndsAt = phases.slowPhaseEndsAt;
    game.mediumPhaseEndsAt = phases.mediumPhaseEndsAt;
    game.roundEndsAt = phases.roundEndsAt;
    game.roundPhase = "live";
  }

  private scheduleCatchPhraseDeadline(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (game?.type !== "catchPhrase" || game.status !== "playing" || game.roundPhase !== "live" || game.roundEndsAt === null) {
      return;
    }
    this.clearCatchPhraseTimer(sessionId);
    const delay = Math.max(0, game.roundEndsAt - Date.now());
    const timer = setTimeout(() => {
      void this.catchPhraseTimedOut(sessionId).catch(() => {});
    }, delay);
    this.catchPhraseResolveTimers.set(sessionId, timer);
  }

  private async catchPhraseTimedOut(sessionId: string): Promise<void> {
    let session: SessionInternal;
    try {
      session = this.getSessionOrThrow(sessionId);
    } catch {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "catchPhrase" || game.status !== "playing" || game.roundPhase !== "live") {
      return;
    }

    const holderId = this.catchPhraseCurrentHolderId(game);
    if (!holderId) {
      this.clearCatchPhraseTimer(sessionId);
      session.games = [];
      session.updatedAt = Date.now();
      await this.persist();
      this.onSessionUpdated?.(sessionId);
      return;
    }
    const holderTeam = catchPhraseTeamForParticipant(game, holderId);
    if (!holderTeam) {
      this.clearCatchPhraseTimer(sessionId);
      session.games = [];
      session.updatedAt = Date.now();
      await this.persist();
      this.onSessionUpdated?.(sessionId);
      return;
    }

    // Buzzer: the team with the device was giving clues to their own side; the *other* team (not guessing this clue) scores.
    const nonGuessingTeam: "A" | "B" = holderTeam === "A" ? "B" : "A";
    const scoringIds = nonGuessingTeam === "A" ? game.teamAIds : game.teamBIds;
    for (const pid of scoringIds) {
      const participant = session.participants.find((p) => p.id === pid);
      if (participant && participantIsActive(participant)) {
        participant.score += 1;
      }
    }
    game.teamScores[nonGuessingTeam] += 1;

    this.clearCatchPhraseTimer(sessionId);
    game.currentClueId = null;
    game.currentPhrase = null;
    game.roundStartedAt = null;
    game.slowPhaseEndsAt = null;
    game.mediumPhaseEndsAt = null;
    game.roundEndsAt = null;

    if (game.teamScores[nonGuessingTeam] >= CATCH_PHRASE_WIN_SCORE) {
      game.status = "finished";
      game.roundPhase = null;
      game.winnerTeam = nonGuessingTeam;
      session.updatedAt = Date.now();
      await this.persist();
      this.onSessionUpdated?.(sessionId);
      return;
    }

    const nextHolderTeam: "A" | "B" = nonGuessingTeam;
    const currentIndex = game.holderIndex ?? -1;
    const nextIndex = nextCatchPhraseHolderOnTeam(game, currentIndex, nextHolderTeam);
    if (nextIndex === null) {
      session.games = [];
      session.updatedAt = Date.now();
      await this.persist();
      this.onSessionUpdated?.(sessionId);
      return;
    }
    game.holderIndex = nextIndex;
    game.clueSkipUsedThisHold = false;
    game.roundPhase = "awaitingRoundStart";
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  public async catchPhraseSetTeams(
    sessionId: string,
    participantId: string,
    teamAIds: string[],
    teamBIds: string[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can set teams.");
    }
    const game = session.games[0];
    if (game?.type !== "catchPhrase" || game.status !== "teamSetup") {
      throw new Error("Teams can only be edited during setup.");
    }
    validateCatchPhraseTeamRoster(session, teamAIds, teamBIds);
    game.teamAIds = [...teamAIds];
    game.teamBIds = [...teamBIds];
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async catchPhraseBeginPlay(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can start play.");
    }
    const game = session.games[0];
    if (game?.type !== "catchPhrase" || game.status !== "teamSetup") {
      throw new Error("Catch Phrase is not waiting for team setup.");
    }
    validateCatchPhraseTeamRoster(session, game.teamAIds, game.teamBIds);
    const passOrder = buildCatchPhrasePassOrder(session, game.teamAIds, game.teamBIds);
    if (passOrder.length < CATCH_PHRASE_MIN_PLAYERS) {
      throw new Error("Could not create a valid pass order.");
    }

    this.clearCatchPhraseTimer(sessionId);
    game.status = "playing";
    game.roundPhase = "awaitingRoundStart";
    game.passOrder = passOrder;
    game.holderIndex = 0;
    game.currentClueId = null;
    game.currentPhrase = null;
    game.clueSkipUsedThisHold = false;
    game.roundStartedAt = null;
    game.slowPhaseEndsAt = null;
    game.mediumPhaseEndsAt = null;
    game.roundEndsAt = null;
    game.teamScores = { A: 0, B: 0 };
    game.winnerTeam = null;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async catchPhraseStartRound(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "catchPhrase" || game.status !== "playing" || game.roundPhase !== "awaitingRoundStart") {
      throw new Error("Catch Phrase is not waiting to start a round.");
    }
    const holderId = this.catchPhraseCurrentHolderId(game);
    if (!holderId || holderId !== participantId) {
      throw new Error("Only the current holder can start this round.");
    }

    game.clueSkipUsedThisHold = false;
    this.catchPhraseStartLiveRound(game);
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleCatchPhraseDeadline(sessionId);
  }

  public async catchPhraseGuessed(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "catchPhrase" || game.status !== "playing" || game.roundPhase !== "live") {
      throw new Error("Catch Phrase is not in an active round.");
    }
    const holderId = this.catchPhraseCurrentHolderId(game);
    if (!holderId || holderId !== participantId) {
      throw new Error("Only the current holder can pass.");
    }
    if (game.passOrder.length === 0 || game.holderIndex === null) {
      throw new Error("Pass order is not configured.");
    }

    this.clearCatchPhraseTimer(sessionId);
    game.holderIndex = (game.holderIndex + 1) % game.passOrder.length;
    game.clueSkipUsedThisHold = false;
    this.catchPhraseAssignNewClue(game);
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleCatchPhraseDeadline(sessionId);
  }

  public async catchPhraseSkipClue(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "catchPhrase" || game.status !== "playing" || game.roundPhase !== "live") {
      throw new Error("Catch Phrase is not in an active round.");
    }
    const holderId = this.catchPhraseCurrentHolderId(game);
    if (!holderId || holderId !== participantId) {
      throw new Error("Only the current holder can skip a clue.");
    }
    if (game.clueSkipUsedThisHold) {
      throw new Error("You already used your clue skip this turn.");
    }

    const previousPhrase = game.currentPhrase;
    this.catchPhraseAssignNewClue(game);
    if (game.currentPhrase === previousPhrase) {
      this.catchPhraseAssignNewClue(game);
    }
    game.clueSkipUsedThisHold = true;
    session.updatedAt = Date.now();
    await this.persist();
  }

  private clearTabooTimer(sessionId: string): void {
    const existing = this.tabooResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.tabooResolveTimers.delete(sessionId);
    }
  }

  private tabooGiverId(game: TabooGameInternal): string | null {
    if (!game.givingTeam) {
      return null;
    }
    const order = tabooTeamOrder(game, game.givingTeam);
    return order[game.giverCursor[game.givingTeam] ?? 0] ?? null;
  }

  private tabooBuzzerId(game: TabooGameInternal): string | null {
    if (!game.givingTeam) {
      return null;
    }
    const other: TabooTeamId = game.givingTeam === "A" ? "B" : "A";
    const order = tabooTeamOrder(game, other);
    return order[game.buzzerCursor[other] ?? 0] ?? null;
  }

  private tabooRole(
    game: TabooGameInternal,
    viewerId: string | undefined
  ): "clueGiver" | "guesser" | "buzzer" | "sideline" {
    if (!viewerId || !game.givingTeam) {
      return "sideline";
    }
    if (viewerId === this.tabooGiverId(game)) {
      return "clueGiver";
    }
    if (viewerId === this.tabooBuzzerId(game)) {
      return "buzzer";
    }
    const givingIds = game.givingTeam === "A" ? game.teamAIds : game.teamBIds;
    return givingIds.includes(viewerId) ? "guesser" : "sideline";
  }

  private tabooDealNext(game: TabooGameInternal): void {
    const card = pickTabooCard(game.usedCardIds);
    if (game.usedCardIds.includes(card.id)) {
      game.usedCardIds = [];
    }
    game.usedCardIds.push(card.id);
    game.currentCard = { id: card.id, target: card.target, forbidden: [...card.forbidden] };
  }

  private tabooAwardTeam(session: SessionInternal, game: TabooGameInternal, team: TabooTeamId): boolean {
    const ids = team === "A" ? game.teamAIds : game.teamBIds;
    for (const pid of ids) {
      const participant = session.participants.find((p) => p.id === pid);
      if (participant && participantIsActive(participant)) {
        participant.score += 1;
      }
    }
    game.teamScores[team] += 1;
    return game.teamScores[team] >= game.targetScore;
  }

  private tabooFinish(game: TabooGameInternal, team: TabooTeamId): void {
    game.status = "finished";
    game.roundPhase = null;
    game.winnerTeam = team;
    game.currentCard = null;
    game.turnStartedAt = null;
    game.turnEndsAt = null;
  }

  private tabooRotateAfterTurn(game: TabooGameInternal): void {
    if (!game.givingTeam) {
      return;
    }
    const giving = game.givingTeam;
    const other: TabooTeamId = giving === "A" ? "B" : "A";
    const giverCount = tabooTeamOrder(game, giving).length;
    const buzzerCount = tabooTeamOrder(game, other).length;
    if (giverCount > 0) {
      game.giverCursor[giving] = (game.giverCursor[giving] + 1) % giverCount;
    }
    if (buzzerCount > 0) {
      game.buzzerCursor[other] = (game.buzzerCursor[other] + 1) % buzzerCount;
    }
    game.givingTeam = other;
    game.currentCard = null;
    game.turnStartedAt = null;
    game.turnEndsAt = null;
    game.roundPhase = "awaitingTurnStart";
  }

  private scheduleTabooDeadline(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (game?.type !== "taboo" || game.status !== "playing" || game.roundPhase !== "live" || game.turnEndsAt === null) {
      return;
    }
    this.clearTabooTimer(sessionId);
    const delay = Math.max(0, game.turnEndsAt - Date.now());
    const timer = setTimeout(() => {
      void this.tabooTimedOut(sessionId).catch(() => {});
    }, delay);
    this.tabooResolveTimers.set(sessionId, timer);
  }

  private async tabooTimedOut(sessionId: string): Promise<void> {
    this.clearTabooTimer(sessionId);
    let session: SessionInternal;
    try {
      session = this.getSessionOrThrow(sessionId);
    } catch {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "taboo" || game.status !== "playing" || game.roundPhase !== "live") {
      return;
    }
    if (game.currentCard) {
      game.lastResult = { target: game.currentCard.target, reason: "time", scoringTeam: null };
    }
    this.tabooRotateAfterTurn(game);
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  private tabooLiveGame(session: SessionInternal): TabooGameInternal {
    const game = session.games[0];
    if (game?.type !== "taboo" || game.status !== "playing" || game.roundPhase !== "live" || !game.currentCard) {
      throw new Error("Taboo is not in an active turn.");
    }
    return game;
  }

  public async tabooSetTeams(
    sessionId: string,
    participantId: string,
    teamAIds: string[],
    teamBIds: string[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can set teams.");
    }
    const game = session.games[0];
    if (game?.type !== "taboo" || game.status !== "teamSetup") {
      throw new Error("Teams can only be edited during setup.");
    }
    validateTabooTeamRoster(session, teamAIds, teamBIds);
    game.teamAIds = [...teamAIds];
    game.teamBIds = [...teamBIds];
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async tabooBeginPlay(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can start play.");
    }
    const game = session.games[0];
    if (game?.type !== "taboo" || game.status !== "teamSetup") {
      throw new Error("Taboo is not waiting for team setup.");
    }
    validateTabooTeamRoster(session, game.teamAIds, game.teamBIds);
    const teamAOrder = tabooOrderedTeam(session, game.teamAIds);
    const teamBOrder = tabooOrderedTeam(session, game.teamBIds);
    if (teamAOrder.length < 2 || teamBOrder.length < 2) {
      throw new Error("Taboo needs at least two players on each team.");
    }
    this.clearTabooTimer(sessionId);
    game.status = "playing";
    game.roundPhase = "awaitingTurnStart";
    game.teamAOrder = teamAOrder;
    game.teamBOrder = teamBOrder;
    game.givingTeam = "A";
    game.giverCursor = { A: 0, B: 0 };
    game.buzzerCursor = { A: 0, B: 0 };
    game.currentCard = null;
    game.turnStartedAt = null;
    game.turnEndsAt = null;
    game.lastResult = null;
    game.teamScores = { A: 0, B: 0 };
    game.winnerTeam = null;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async tabooStartTurn(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "taboo" || game.status !== "playing" || game.roundPhase !== "awaitingTurnStart") {
      throw new Error("Taboo is not waiting to start a turn.");
    }
    const giverId = this.tabooGiverId(game);
    if (!giverId || giverId !== participantId) {
      throw new Error("Only the clue giver can start this turn.");
    }
    this.tabooDealNext(game);
    const now = Date.now();
    game.turnStartedAt = now;
    game.turnEndsAt = now + game.turnDurationMs;
    game.roundPhase = "live";
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleTabooDeadline(sessionId);
  }

  public async tabooGuessed(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.tabooLiveGame(session);
    const giverId = this.tabooGiverId(game);
    if (!giverId || giverId !== participantId) {
      throw new Error("Only the clue giver can do that.");
    }
    const givingTeam = game.givingTeam;
    const card = game.currentCard;
    if (!givingTeam || !card) {
      throw new Error("Taboo is not in an active turn.");
    }
    game.lastResult = { target: card.target, reason: "guessed", scoringTeam: givingTeam };
    if (this.tabooAwardTeam(session, game, givingTeam)) {
      this.clearTabooTimer(sessionId);
      this.tabooFinish(game, givingTeam);
    } else {
      this.tabooDealNext(game);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async tabooSkip(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.tabooLiveGame(session);
    const giverId = this.tabooGiverId(game);
    if (!giverId || giverId !== participantId) {
      throw new Error("Only the clue giver can do that.");
    }
    const card = game.currentCard;
    if (!card) {
      throw new Error("Taboo is not in an active turn.");
    }
    game.lastResult = { target: card.target, reason: "skip", scoringTeam: null };
    this.tabooDealNext(game);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async tabooBuzz(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.tabooLiveGame(session);
    const buzzerId = this.tabooBuzzerId(game);
    if (!buzzerId || buzzerId !== participantId) {
      throw new Error("Only the buzzer can buzz.");
    }
    const givingTeam = game.givingTeam;
    const card = game.currentCard;
    if (!givingTeam || !card) {
      throw new Error("Taboo is not in an active turn.");
    }
    const scoringTeam: TabooTeamId = givingTeam === "A" ? "B" : "A";
    game.lastResult = { target: card.target, reason: "buzz", scoringTeam };
    if (this.tabooAwardTeam(session, game, scoringTeam)) {
      this.clearTabooTimer(sessionId);
      this.tabooFinish(game, scoringTeam);
    } else {
      this.tabooDealNext(game);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async yahtzeeToggleHold(sessionId: string, participantId: string, dieIndex: number): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "yahtzee" || game.status !== "playing") {
      throw new Error("Yahtzee is not in play.");
    }
    if (dieIndex < 0 || dieIndex > 4 || !Number.isInteger(dieIndex)) {
      throw new Error("Invalid die index.");
    }
    if (game.mode === "simultaneous") {
      const rows = game.sheetsByParticipant[participantId] ?? [];
      if (yahtzeePlayerFinished(rows)) {
        throw new Error("You have already finished your scorecard.");
      }
      const heldByParticipant = game.heldByParticipant ?? {};
      const heldCurrent = heldByParticipant[participantId] ?? [false, false, false, false, false];
      const held = [...heldCurrent] as boolean[];
      held[dieIndex] = !held[dieIndex];
      heldByParticipant[participantId] = held as [boolean, boolean, boolean, boolean, boolean];
      game.heldByParticipant = heldByParticipant;
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    const currentId = game.playerOrder[game.currentPlayerIndex];
    if (currentId !== participantId) {
      throw new Error("Not your turn.");
    }
    const held = [...game.held] as boolean[];
    held[dieIndex] = !held[dieIndex];
    game.held = held as [boolean, boolean, boolean, boolean, boolean];
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async yahtzeeRoll(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "yahtzee" || game.status !== "playing") {
      throw new Error("Yahtzee is not in play.");
    }
    if (game.mode === "simultaneous") {
      const rows = game.sheetsByParticipant[participantId] ?? [];
      if (yahtzeePlayerFinished(rows)) {
        throw new Error("You have already finished your scorecard.");
      }
      const diceByParticipant = game.diceByParticipant ?? {};
      const heldByParticipant = game.heldByParticipant ?? {};
      const rollsUsedByParticipant = game.rollsUsedByParticipant ?? {};
      const dice = diceByParticipant[participantId];
      const held = heldByParticipant[participantId];
      const rollsUsed = rollsUsedByParticipant[participantId] ?? 1;
      if (!dice || !held) {
        throw new Error("Your Yahtzee turn state is missing.");
      }
      if (rollsUsed >= 3) {
        throw new Error("No rolls remaining.");
      }
      diceByParticipant[participantId] = yahtzeeRerollKeepingHeld(dice, held);
      rollsUsedByParticipant[participantId] = rollsUsed === 1 ? 2 : 3;
      game.diceByParticipant = diceByParticipant;
      game.rollsUsedByParticipant = rollsUsedByParticipant;
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    const currentId = game.playerOrder[game.currentPlayerIndex];
    if (currentId !== participantId) {
      throw new Error("Not your turn.");
    }
    if (game.rollsUsed >= 3) {
      throw new Error("No rolls remaining.");
    }
    game.dice = yahtzeeRerollKeepingHeld(game.dice, game.held);
    game.rollsUsed = game.rollsUsed === 1 ? 2 : 3;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async yahtzeeSetPendingCategory(
    sessionId: string,
    participantId: string,
    category: YahtzeeCategory
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "yahtzee" || game.status !== "playing") {
      throw new Error("Yahtzee is not in play.");
    }
    const rows = game.sheetsByParticipant[participantId] ?? [];
    if (game.mode === "turns") {
      const currentId = game.playerOrder[game.currentPlayerIndex];
      if (currentId !== participantId) {
        throw new Error("Not your turn.");
      }
    } else if (yahtzeePlayerFinished(rows)) {
      throw new Error("You have already finished your scorecard.");
    }
    if (yahtzeeSheetHasCategory(rows, category)) {
      throw new Error("That category is already filled.");
    }
    if (game.mode === "simultaneous") {
      const pendingCategoryByParticipant = game.pendingCategoryByParticipant ?? {};
      pendingCategoryByParticipant[participantId] = category;
      game.pendingCategoryByParticipant = pendingCategoryByParticipant;
    } else {
      game.pendingCategory = category;
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  private yahtzeeFinalize(session: SessionInternal, game: YahtzeeGameInternal): void {
    if (game.scoresApplied) {
      return;
    }
    const totals: Record<string, number> = {};
    for (const pid of game.playerOrder) {
      totals[pid] = grandTotalFromSheetRows(game.sheetsByParticipant[pid] ?? []);
    }
    const standings = computeYahtzeePlacement(game.playerOrder, totals);
    for (const row of standings) {
      const p = session.participants.find((x) => x.id === row.participantId);
      if (p) {
        p.score += row.award;
      }
    }
    game.scoresApplied = true;
    game.status = "finished";
    game.yahtzeeGrandTotals = totals;
    game.placementAwards = Object.fromEntries(standings.map((s) => [s.participantId, s.award]));
    game.winnerParticipantId = standings[0]?.participantId ?? game.playerOrder[0] ?? "";
    game.pendingCategory = null;
  }

  private yahtzeeAdvanceToNextTurn(game: YahtzeeGameInternal): void {
    const n = game.playerOrder.length;
    if (n === 0) {
      return;
    }
    game.currentPlayerIndex = (game.currentPlayerIndex + 1) % n;
    game.dice = yahtzeeRollFiveDice();
    game.held = [false, false, false, false, false];
    game.rollsUsed = 1;
    game.pendingCategory = null;
  }

  public async yahtzeePassTurn(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "yahtzee" || game.status !== "playing") {
      throw new Error("Yahtzee is not in play.");
    }
    const rows = game.sheetsByParticipant[participantId] ?? [];
    if (game.mode === "simultaneous") {
      if (yahtzeePlayerFinished(rows)) {
        throw new Error("You have already finished your scorecard.");
      }
      const pendingCategoryByParticipant = game.pendingCategoryByParticipant ?? {};
      const pendingCategory = pendingCategoryByParticipant[participantId] ?? null;
      if (pendingCategory === null) {
        throw new Error("Choose a scoring row before passing.");
      }
      if (yahtzeeSheetHasCategory(rows, pendingCategory)) {
        throw new Error("That category is already filled.");
      }
      const dice = game.diceByParticipant?.[participantId];
      if (!dice) {
        throw new Error("Your Yahtzee turn state is missing.");
      }
      const points = scoreCategory(dice, pendingCategory);
      const nextRows = [...rows, { category: pendingCategory, points }];
      game.sheetsByParticipant[participantId] = nextRows;
      if (pendingCategory === "yahtzee" && points === 50) {
        game.latestYahtzee = { participantId, createdAtMs: Date.now() };
      }
      if (yahtzeeEveryoneFinished(game)) {
        this.yahtzeeFinalize(session, game);
      } else {
        const diceByParticipant = game.diceByParticipant ?? {};
        const heldByParticipant = game.heldByParticipant ?? {};
        const rollsUsedByParticipant = game.rollsUsedByParticipant ?? {};
        diceByParticipant[participantId] = yahtzeeRollFiveDice();
        heldByParticipant[participantId] = [false, false, false, false, false];
        rollsUsedByParticipant[participantId] = 1;
        pendingCategoryByParticipant[participantId] = null;
        game.diceByParticipant = diceByParticipant;
        game.heldByParticipant = heldByParticipant;
        game.rollsUsedByParticipant = rollsUsedByParticipant;
        game.pendingCategoryByParticipant = pendingCategoryByParticipant;
      }
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    const currentId = game.playerOrder[game.currentPlayerIndex];
    if (currentId !== participantId) {
      throw new Error("Not your turn.");
    }
    if (game.pendingCategory === null) {
      throw new Error("Choose a scoring row before passing.");
    }
    if (yahtzeeSheetHasCategory(rows, game.pendingCategory)) {
      throw new Error("That category is already filled.");
    }
    const points = scoreCategory(game.dice, game.pendingCategory);
    const nextRows = [...rows, { category: game.pendingCategory, points }];
    game.sheetsByParticipant[participantId] = nextRows;
    if (game.pendingCategory === "yahtzee" && points === 50) {
      game.latestYahtzee = { participantId, createdAtMs: Date.now() };
    }

    if (yahtzeeEveryoneFinished(game)) {
      this.yahtzeeFinalize(session, game);
    } else {
      this.yahtzeeAdvanceToNextTurn(game);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  private scattergoriesAssertHost(session: SessionInternal, participantId: string): void {
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can do that.");
    }
    assertParticipantActiveForGameplay(session, participantId);
  }

  private scattergoriesGameOrThrow(session: SessionInternal): ScattergoriesGameInternal {
    const game = session.games[0];
    if (game?.type !== "scattergories") {
      throw new Error("Scattergories is not active.");
    }
    return game;
  }

  private applyScattergoriesList(game: ScattergoriesGameInternal, list: ScattergoriesList): void {
    game.listId = list.id;
    game.listTitle = list.title;
    game.prompts = [...list.prompts];
    if (!game.usedListIds.includes(list.id)) {
      game.usedListIds.push(list.id);
    }
  }

  private scattergoriesEmptyAnswers(promptCount: number): string[] {
    return Array.from({ length: promptCount }, () => "");
  }

  private scattergoriesInitAnswersForRoster(
    session: SessionInternal,
    game: ScattergoriesGameInternal
  ): void {
    const empty = this.scattergoriesEmptyAnswers(game.prompts.length);
    game.answers = {};
    for (const participant of activeParticipants(session)) {
      game.answers[participant.id] = [...empty];
    }
  }

  private clearScattergoriesTimer(sessionId: string): void {
    const existing = this.scattergoriesResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.scattergoriesResolveTimers.delete(sessionId);
    }
  }

  private clearMemoryTimer(sessionId: string): void {
    const existing = this.memoryResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.memoryResolveTimers.delete(sessionId);
    }
  }

  private clearWordleTimer(sessionId: string): void {
    const existing = this.wordleResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.wordleResolveTimers.delete(sessionId);
    }
  }

  private scheduleWordleTimer(sessionId: string, deadlineMs: number, onFire: () => Promise<void>): void {
    this.clearWordleTimer(sessionId);
    const delay = Math.max(0, deadlineMs - Date.now());
    const timer = setTimeout(() => {
      void onFire().catch(() => {});
    }, delay);
    this.wordleResolveTimers.set(sessionId, timer);
  }

  private wordleEmptyPlayer(): WordlePlayerInternal {
    return {
      evaluations: [],
      guesses: [],
      status: "racing",
      finishedAt: null
    };
  }

  private wordlePublicPlayers(
    game: WordleGameInternal
  ): Record<string, { evaluations: WordleTile[][]; status: WordlePlayerInternal["status"]; guessCount: number; finishedAt: number | null }> {
    const out: Record<
      string,
      { evaluations: WordleTile[][]; status: WordlePlayerInternal["status"]; guessCount: number; finishedAt: number | null }
    > = {};
    for (const [pid, player] of Object.entries(game.players)) {
      out[pid] = {
        evaluations: player.evaluations.map((row) => [...row]),
        status: player.status,
        guessCount: player.guesses.length,
        finishedAt: player.finishedAt
      };
    }
    return out;
  }

  private wordleMaybeFinalizeRound(session: SessionInternal, game: WordleGameInternal): void {
    if (game.status !== "racing" || !game.startedAt || !game.answer) {
      return;
    }
    const entries = Object.entries(game.players);
    if (entries.length === 0) {
      return;
    }
    if (!entries.every(([, p]) => p.status === "solved" || p.status === "failed")) {
      return;
    }
    if (game.scoresApplied) {
      return;
    }
    const results = entries.map(([participantId, player]) => ({
      participantId,
      solved: player.status === "solved",
      guessCount: player.guesses.length,
      elapsedMs: Math.max(0, (player.finishedAt ?? Date.now()) - game.startedAt!)
    }));
    const standings = computeWordlePlacement(results);
    for (const row of standings) {
      const p = session.participants.find((x) => x.id === row.participantId);
      if (p) {
        p.score += row.award;
      }
    }
    game.scoresApplied = true;
    game.status = "roundComplete";
    game.standings = standings.map((row) => ({
      participantId: row.participantId,
      place: row.place,
      solved: row.solved,
      guessCount: row.guessCount,
      elapsedMs: row.elapsedMs,
      ffPoints: row.award
    }));
    game.placementAwards = Object.fromEntries(standings.map((s) => [s.participantId, s.award]));
  }

  private async wordleTransitionToRacing(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "wordle" || game.status !== "countdown") {
      return;
    }
    this.clearWordleTimer(sessionId);
    game.status = "racing";
    game.countdownEndsAt = null;
    game.startedAt = Date.now();
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  public async wordleStartRound(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const isHost = session.participants.some((p) => p.id === hostParticipantId && p.isHost);
    if (!isHost) {
      throw new Error("Only the host can start a Wordle race.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "wordle") {
      throw new Error("Wordle is not the active game.");
    }
    if (game.status !== "idle" && game.status !== "roundComplete") {
      throw new Error("A Wordle race is already in progress.");
    }
    const actives = activeParticipants(session);
    if (actives.length < 2) {
      throw new Error("Wordle needs at least two active players.");
    }
    this.clearWordleTimer(sessionId);
    const answer = pickWordleAnswer(game.usedAnswers);
    game.answer = answer;
    game.usedAnswers = [...game.usedAnswers, answer];
    game.players = Object.fromEntries(actives.map((p) => [p.id, this.wordleEmptyPlayer()]));
    game.standings = null;
    game.placementAwards = null;
    game.scoresApplied = false;
    game.startedAt = null;
    const countdownEndsAt = Date.now() + WORDLE_COUNTDOWN_MS;
    game.countdownEndsAt = countdownEndsAt;
    game.status = "countdown";
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleWordleTimer(sessionId, countdownEndsAt, () => this.wordleTransitionToRacing(sessionId));
  }

  public async wordleSubmitGuess(sessionId: string, participantId: string, rawGuess: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wordle" || game.status !== "racing" || !game.answer || !game.startedAt) {
      throw new Error("Wordle race is not in progress.");
    }
    const player = game.players[participantId];
    if (!player) {
      throw new Error("You are not in this Wordle race.");
    }
    if (player.status !== "racing") {
      throw new Error("You have already finished this race.");
    }
    const guess = rawGuess.trim().toLowerCase();
    if (guess.length !== WORDLE_WORD_LENGTH) {
      throw new Error(`Guesses must be ${WORDLE_WORD_LENGTH} letters.`);
    }
    if (!isValidWordleGuess(guess)) {
      throw new Error("Not in word list.");
    }
    if (player.guesses.includes(guess)) {
      throw new Error("You already guessed that word.");
    }
    const evaluation = evaluateGuess(game.answer, guess);
    player.guesses.push(guess);
    player.evaluations.push(evaluation);
    if (isSolvedEvaluation(evaluation)) {
      player.status = "solved";
      player.finishedAt = Date.now();
    } else if (player.guesses.length >= WORDLE_MAX_GUESSES) {
      player.status = "failed";
      player.finishedAt = Date.now();
    }
    this.wordleMaybeFinalizeRound(session, game);
    session.updatedAt = Date.now();
    await this.persist();
  }

  private clearTypeRaceTimer(sessionId: string): void {
    const existing = this.typeRaceResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.typeRaceResolveTimers.delete(sessionId);
    }
  }

  private scheduleTypeRaceTimer(sessionId: string, deadlineMs: number, onFire: () => Promise<void>): void {
    this.clearTypeRaceTimer(sessionId);
    const delay = Math.max(0, deadlineMs - Date.now());
    const timer = setTimeout(() => {
      void onFire().catch(() => {});
    }, delay);
    this.typeRaceResolveTimers.set(sessionId, timer);
  }

  private typeRaceEmptyPlayer(): TypeRacePlayerInternal {
    return {
      status: "racing",
      finishedAt: null,
      submittedText: null
    };
  }

  private typeRacePublicPlayers(
    game: TypeRaceGameInternal
  ): Record<string, { status: TypeRacePlayerInternal["status"]; finishedAt: number | null }> {
    const revealTimes = game.status === "results";
    const out: Record<string, { status: TypeRacePlayerInternal["status"]; finishedAt: number | null }> = {};
    for (const [pid, player] of Object.entries(game.players)) {
      out[pid] = {
        status: player.status,
        finishedAt: revealTimes ? player.finishedAt : null
      };
    }
    return out;
  }

  private typeRaceFinalizeRound(session: SessionInternal, game: TypeRaceGameInternal, markRemainingDnf: boolean): void {
    if (game.status !== "racing" || !game.startedAt || !game.prompt) {
      return;
    }
    if (game.scoresApplied) {
      return;
    }
    if (markRemainingDnf) {
      for (const player of Object.values(game.players)) {
        if (player.status === "racing") {
          player.status = "dnf";
          player.finishedAt = null;
          player.submittedText = null;
        }
      }
    }
    const entries = Object.entries(game.players);
    if (entries.length === 0) {
      return;
    }
    if (!entries.every(([, p]) => p.status === "finished" || p.status === "dnf")) {
      return;
    }
    const results = entries.map(([participantId, player]) =>
      buildTypeRacePlayerResult({
        participantId,
        finished: player.status === "finished",
        elapsedMs:
          player.status === "finished" && player.finishedAt !== null
            ? Math.max(0, player.finishedAt - game.startedAt!)
            : 0,
        submittedText: player.submittedText ?? "",
        prompt: game.prompt!.text
      })
    );
    const standings = computeTypeRaceStandings(results);
    for (const row of standings) {
      if (row.ffPoints <= 0) {
        continue;
      }
      const p = session.participants.find((x) => x.id === row.participantId);
      if (p) {
        p.score += row.ffPoints;
      }
    }
    game.scoresApplied = true;
    game.status = "results";
    game.standings = standings.map((row) => ({
      participantId: row.participantId,
      place: row.place,
      finished: row.finished,
      elapsedMs: row.finished ? row.elapsedMs : 0,
      errors: row.finished ? row.errors : 0,
      correct: row.finished ? row.correct : 0,
      accuracy: row.finished ? row.accuracy : 0,
      penaltyMs: row.finished ? row.penaltyMs : 0,
      adjustedMs: row.finished ? row.adjustedMs : 0,
      wordsPerMinute: row.finished ? row.wordsPerMinute : 0,
      submittedText: row.finished ? row.submittedText : "",
      ffPoints: row.ffPoints
    }));
    game.winnerIds = standings.filter((s) => s.ffPoints > 0).map((s) => s.participantId);
  }

  private typeRaceMaybeFinalizeRound(session: SessionInternal, game: TypeRaceGameInternal): void {
    this.typeRaceFinalizeRound(session, game, false);
  }

  private async typeRaceTransitionToRacing(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "typeRace" || game.status !== "countdown") {
      return;
    }
    this.clearTypeRaceTimer(sessionId);
    game.status = "racing";
    game.countdownEndsAt = null;
    game.startedAt = Date.now();
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  public async typeRaceStartRound(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const isHost = session.participants.some((p) => p.id === hostParticipantId && p.isHost);
    if (!isHost) {
      throw new Error("Only the host can start a Type Race.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "typeRace") {
      throw new Error("Type Race is not the active game.");
    }
    if (game.status !== "idle" && game.status !== "results") {
      throw new Error("A Type Race is already in progress.");
    }
    const actives = activeParticipants(session);
    if (actives.length < 2) {
      throw new Error("Type Race needs at least two active players.");
    }
    this.clearTypeRaceTimer(sessionId);
    const prompt = pickTypeRacePrompt(new Set(game.usedPromptIds));
    game.prompt = prompt;
    game.usedPromptIds = [...game.usedPromptIds, prompt.id];
    game.players = Object.fromEntries(actives.map((p) => [p.id, this.typeRaceEmptyPlayer()]));
    game.standings = null;
    game.winnerIds = null;
    game.scoresApplied = false;
    game.startedAt = null;
    const countdownEndsAt = Date.now() + TYPE_RACE_COUNTDOWN_MS;
    game.countdownEndsAt = countdownEndsAt;
    game.status = "countdown";
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleTypeRaceTimer(sessionId, countdownEndsAt, () => this.typeRaceTransitionToRacing(sessionId));
  }

  public async typeRaceFinish(sessionId: string, participantId: string, rawText: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "typeRace" || game.status !== "racing" || !game.prompt || !game.startedAt) {
      throw new Error("Type Race is not in progress.");
    }
    const player = game.players[participantId];
    if (!player) {
      throw new Error("You are not in this Type Race.");
    }
    if (player.status !== "racing") {
      throw new Error("You have already finished this race.");
    }
    if (typeof rawText !== "string") {
      throw new Error("Submission text is required.");
    }
    if (rawText.length > TYPE_RACE_SUBMISSION_MAX_CHARS) {
      throw new Error(`Submission must be at most ${TYPE_RACE_SUBMISSION_MAX_CHARS} characters.`);
    }
    player.status = "finished";
    player.finishedAt = Date.now();
    player.submittedText = rawText;
    this.typeRaceMaybeFinalizeRound(session, game);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async typeRaceEndRace(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const isHost = session.participants.some((p) => p.id === hostParticipantId && p.isHost);
    if (!isHost) {
      throw new Error("Only the host can end a Type Race.");
    }
    assertParticipantActiveForGameplay(session, hostParticipantId);
    const game = session.games[0];
    if (game?.type !== "typeRace" || game.status !== "racing") {
      throw new Error("Type Race is not in progress.");
    }
    this.typeRaceFinalizeRound(session, game, true);
    session.updatedAt = Date.now();
    await this.persist();
  }

  private scheduleMemoryMismatchResolve(sessionId: string): void {
    this.clearMemoryTimer(sessionId);
    const timer = setTimeout(() => {
      void this.memoryResolveMismatchAfterDelay(sessionId).catch(() => {});
    }, MEMORY_MISMATCH_DELAY_MS);
    this.memoryResolveTimers.set(sessionId, timer);
  }

  private async memoryResolveMismatchAfterDelay(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      this.memoryResolveTimers.delete(sessionId);
      return;
    }
    const game = session.games[0];
    if (!game || game.type !== "memory" || game.phase !== "resolving") {
      this.clearMemoryTimer(sessionId);
      return;
    }
    this.clearMemoryTimer(sessionId);
    game.phase = "playing";
    game.flippedCardIds = [];
    game.resolveEndsAtMs = null;
    const n = game.playerOrder.length;
    if (n > 0) {
      game.currentPlayerIndex = (game.currentPlayerIndex + 1) % n;
    }
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  public async memoryFlipCard(sessionId: string, participantId: string, cardId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (!game || game.type !== "memory") {
      throw new Error("Memory is not active.");
    }
    if (game.phase !== "playing") {
      throw new Error("Memory cannot flip a card right now.");
    }
    const currentPlayerId = game.playerOrder[game.currentPlayerIndex % game.playerOrder.length];
    if (!currentPlayerId || currentPlayerId !== participantId) {
      throw new Error("Not your turn.");
    }
    const card = game.cards.find((c) => c.id === cardId);
    if (!card || card.matched) {
      throw new Error("Invalid card.");
    }
    if (game.flippedCardIds.includes(cardId)) {
      throw new Error("That card is already face up.");
    }
    if (game.flippedCardIds.length >= 2) {
      throw new Error("Wait for the next turn.");
    }
    game.flippedCardIds.push(cardId);
    session.updatedAt = Date.now();
    await this.persist();

    if (game.flippedCardIds.length < 2) {
      return;
    }

    const [id1, id2] = game.flippedCardIds;
    const c1 = game.cards.find((c) => c.id === id1);
    const c2 = game.cards.find((c) => c.id === id2);
    if (!c1 || !c2) {
      game.flippedCardIds = [];
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    if (c1.symbolId === c2.symbolId) {
      c1.matched = true;
      c2.matched = true;
      game.flippedCardIds = [];
      game.scores[participantId] = (game.scores[participantId] ?? 0) + 1;
      const participant = session.participants.find((p) => p.id === participantId);
      if (participant) {
        participant.score += 1;
      }
      const allMatched = game.cards.every((c) => c.matched);
      if (allMatched) {
        game.phase = "finished";
        game.finalScores = { ...game.scores };
        game.resolveEndsAtMs = null;
        this.clearMemoryTimer(sessionId);
      }
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }

    game.phase = "resolving";
    game.resolveEndsAtMs = Date.now() + MEMORY_MISMATCH_DELAY_MS;
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleMemoryMismatchResolve(sessionId);
  }

  private scheduleScattergoriesTimer(sessionId: string, deadlineMs: number, onFire: () => Promise<void>): void {
    this.clearScattergoriesTimer(sessionId);
    const delay = Math.max(0, deadlineMs - Date.now());
    const timer = setTimeout(() => {
      void onFire().catch(() => {});
    }, delay);
    this.scattergoriesResolveTimers.set(sessionId, timer);
  }

  private async scattergoriesTransitionToAnswering(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "scattergories" || game.status !== "countdown" || !game.letter) {
      return;
    }
    this.clearScattergoriesTimer(sessionId);
    const now = Date.now();
    game.status = "answering";
    game.countdownEndsAt = null;
    game.roundEndsAt = now + game.answerDurationMs;
    this.scattergoriesInitAnswersForRoster(session, game);
    session.updatedAt = now;
    await this.persist();
    this.onSessionUpdated?.(sessionId);
    this.scheduleScattergoriesTimer(sessionId, game.roundEndsAt, () =>
      this.scattergoriesTransitionToReviewing(sessionId)
    );
  }

  private async scattergoriesTransitionToReviewing(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "scattergories" || game.status !== "answering" || !game.letter) {
      return;
    }
    this.clearScattergoriesTimer(sessionId);
    game.status = "reviewing";
    game.roundEndsAt = null;
    game.currentPromptIndex = 0;
    game.verdictsByPrompt = {};
    game.awardedPointsByPrompt = {};
    this.scattergoriesApplyAutoVerdictsForPrompt(session, game, 0);
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
  }

  private scattergoriesAdjustScore(
    session: SessionInternal,
    participantId: string,
    delta: number,
    game: ScattergoriesGameInternal
  ): void {
    if (delta === 0) {
      return;
    }
    const participant = session.participants.find((p) => p.id === participantId);
    if (!participant) {
      return;
    }
    participant.score += delta;
    game.roundScoreDelta[participantId] = (game.roundScoreDelta[participantId] ?? 0) + delta;
  }

  private scattergoriesApplyAutoVerdictsForPrompt(
    session: SessionInternal,
    game: ScattergoriesGameInternal,
    promptIndex: number
  ): void {
    if (!game.verdictsByPrompt[promptIndex]) {
      game.verdictsByPrompt[promptIndex] = {};
    }
    const verdicts = game.verdictsByPrompt[promptIndex]!;
    for (const participant of activeParticipants(session)) {
      const text = game.answers[participant.id]?.[promptIndex] ?? "";
      if (text.trim().length === 0) {
        verdicts[participant.id] = "invalid";
      }
    }
  }

  private scattergoriesIsDuplicateAnswer(
    game: ScattergoriesGameInternal,
    participantId: string,
    promptIndex: number
  ): boolean {
    const answers = game.answers[participantId] ?? [];
    return participantHasDuplicateForPrompt(answers, promptIndex);
  }

  private scattergoriesRevokeVerdictPoints(
    session: SessionInternal,
    game: ScattergoriesGameInternal,
    promptIndex: number,
    participantId: string
  ): void {
    const prior = game.verdictsByPrompt[promptIndex]?.[participantId];
    if (prior !== "valid" || !game.letter) {
      return;
    }
    const stored = game.awardedPointsByPrompt[promptIndex]?.[participantId];
    const text = game.answers[participantId]?.[promptIndex] ?? "";
    const points =
      typeof stored === "number" ? stored : countLetterWords(text, game.letter);
    this.scattergoriesAdjustScore(session, participantId, -points, game);
    if (game.awardedPointsByPrompt[promptIndex]) {
      delete game.awardedPointsByPrompt[promptIndex]![participantId];
    }
  }

  public async scattergoriesSelectList(
    sessionId: string,
    hostParticipantId: string,
    listId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "idle" && game.status !== "roundComplete") {
      throw new Error("Lists can only be changed before a round starts.");
    }
    const list = getScattergoriesListById(listId);
    if (!list) {
      throw new Error("Unknown Scattergories list.");
    }
    this.applyScattergoriesList(game, list);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async scattergoriesRandomList(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "idle" && game.status !== "roundComplete") {
      throw new Error("Lists can only be changed before a round starts.");
    }
    const list = pickScattergoriesList(new Set(game.usedListIds));
    this.applyScattergoriesList(game, list);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async scattergoriesDrawLetter(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "idle" && game.status !== "roundComplete") {
      throw new Error("Letters can only be drawn before a round starts.");
    }
    const letter = pickScattergoriesLetter(new Set(game.usedLetters));
    game.letter = letter;
    if (!game.usedLetters.includes(letter)) {
      game.usedLetters.push(letter);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async scattergoriesSetDuration(
    sessionId: string,
    hostParticipantId: string,
    answerDurationMs: number
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "idle" && game.status !== "roundComplete") {
      throw new Error("Duration can only be changed before a round starts.");
    }
    if (![60_000, 90_000, 120_000, 180_000].includes(answerDurationMs)) {
      throw new Error("Invalid answer duration.");
    }
    game.answerDurationMs = answerDurationMs;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async scattergoriesStartRound(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "idle" && game.status !== "roundComplete") {
      throw new Error("A round is already in progress.");
    }
    if (!game.letter) {
      throw new Error("Draw a letter before starting the round.");
    }
    if (game.prompts.length === 0) {
      throw new Error("Select a list before starting the round.");
    }
    this.clearScattergoriesTimer(sessionId);
    game.status = "countdown";
    game.answers = {};
    game.currentPromptIndex = 0;
    game.verdictsByPrompt = {};
    game.awardedPointsByPrompt = {};
    game.roundScoreDelta = {};
    game.roundEndsAt = null;
    const countdownEndsAt = Date.now() + SCATTERGORIES_COUNTDOWN_MS;
    game.countdownEndsAt = countdownEndsAt;
    session.updatedAt = Date.now();
    await this.persist();
    this.scheduleScattergoriesTimer(sessionId, countdownEndsAt, () =>
      this.scattergoriesTransitionToAnswering(sessionId)
    );
  }

  public async scattergoriesUpdateAnswers(
    sessionId: string,
    participantId: string,
    answers: string[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "answering") {
      throw new Error("Scattergories is not accepting answers.");
    }
    if (answers.length !== game.prompts.length) {
      throw new Error("Answer count does not match prompts.");
    }
    const sanitized = answers.map((a) => a.slice(0, SCATTERGORIES_ANSWER_MAX_CHARS));
    game.answers[participantId] = sanitized;
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async scattergoriesMarkAnswer(
    sessionId: string,
    hostParticipantId: string,
    promptIndex: number,
    targetParticipantId: string,
    valid: boolean,
    pointsOverride?: number
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "reviewing" || !game.letter) {
      throw new Error("Scattergories is not in the review phase.");
    }
    if (promptIndex !== game.currentPromptIndex) {
      throw new Error("That prompt is not being reviewed.");
    }
    if (promptIndex < 0 || promptIndex >= game.prompts.length) {
      throw new Error("Invalid prompt index.");
    }
    if (!activeParticipants(session).some((p) => p.id === targetParticipantId)) {
      throw new Error("Participant is not active in this session.");
    }
    const answerText = game.answers[targetParticipantId]?.[promptIndex] ?? "";
    if (answerText.trim().length === 0) {
      throw new Error("Blank answers are scored automatically.");
    }
    if (valid && this.scattergoriesIsDuplicateAnswer(game, targetParticipantId, promptIndex)) {
      throw new Error("Duplicate answers cannot be accepted.");
    }
    const detected = countLetterWords(answerText, game.letter);
    let pointsToAward = detected;
    if (valid && pointsOverride !== undefined) {
      if (
        !Number.isInteger(pointsOverride) ||
        pointsOverride < 1 ||
        pointsOverride > detected
      ) {
        throw new Error(
          detected > 0
            ? `Points must be an integer from 1 to ${detected}.`
            : "Points cannot be awarded for an answer with no qualifying words."
        );
      }
      pointsToAward = pointsOverride;
    }
    this.scattergoriesRevokeVerdictPoints(session, game, promptIndex, targetParticipantId);
    if (!game.verdictsByPrompt[promptIndex]) {
      game.verdictsByPrompt[promptIndex] = {};
    }
    if (!game.awardedPointsByPrompt[promptIndex]) {
      game.awardedPointsByPrompt[promptIndex] = {};
    }
    game.verdictsByPrompt[promptIndex]![targetParticipantId] = valid ? "valid" : "invalid";
    if (valid) {
      game.awardedPointsByPrompt[promptIndex]![targetParticipantId] = pointsToAward;
      this.scattergoriesAdjustScore(session, targetParticipantId, pointsToAward, game);
    } else {
      delete game.awardedPointsByPrompt[promptIndex]![targetParticipantId];
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async scattergoriesNextPrompt(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "reviewing" || !game.letter) {
      throw new Error("Scattergories is not in the review phase.");
    }
    const roster = activeParticipants(session);
    const verdicts = game.verdictsByPrompt[game.currentPromptIndex] ?? {};
    const allMarked = roster.every((p) => verdicts[p.id] === "valid" || verdicts[p.id] === "invalid");
    if (!allMarked) {
      throw new Error("Mark every answer before moving on.");
    }
    const lastIndex = game.prompts.length - 1;
    if (game.currentPromptIndex >= lastIndex) {
      game.status = "roundComplete";
      session.updatedAt = Date.now();
      await this.persist();
      return;
    }
    game.currentPromptIndex += 1;
    this.scattergoriesApplyAutoVerdictsForPrompt(session, game, game.currentPromptIndex);
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async scattergoriesNewRound(sessionId: string, hostParticipantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    this.scattergoriesAssertHost(session, hostParticipantId);
    const game = this.scattergoriesGameOrThrow(session);
    if (game.status !== "roundComplete") {
      throw new Error("Finish reviewing the current round first.");
    }
    this.clearScattergoriesTimer(sessionId);
    game.status = "idle";
    game.letter = null;
    game.countdownEndsAt = null;
    game.roundEndsAt = null;
    game.answers = {};
    game.currentPromptIndex = 0;
    game.verdictsByPrompt = {};
    game.awardedPointsByPrompt = {};
    game.roundScoreDelta = {};
    session.updatedAt = Date.now();
    await this.persist();
  }

  private clearPictionaryTimer(sessionId: string): void {
    const existing = this.pictionaryResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.pictionaryResolveTimers.delete(sessionId);
    }
  }

  private schedulePictionaryDrawingDeadline(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (game?.type !== "pictionary" || game.status !== "drawing" || game.roundEndsAt === null) {
      return;
    }
    this.clearPictionaryTimer(sessionId);
    const delay = Math.max(0, game.roundEndsAt - Date.now());
    const timer = setTimeout(() => {
      void this.pictionaryDrawingTimedOut(sessionId).catch(() => {});
    }, delay);
    this.pictionaryResolveTimers.set(sessionId, timer);
  }

  private schedulePictionaryRoundBreakEnd(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (game?.type !== "pictionary" || game.status !== "roundBreak" || game.roundBreakEndsAt === null) {
      return;
    }
    this.clearPictionaryTimer(sessionId);
    const delay = Math.max(0, game.roundBreakEndsAt - Date.now());
    const timer = setTimeout(() => {
      void this.pictionaryRoundBreakEnded(sessionId).catch(() => {});
    }, delay);
    this.pictionaryResolveTimers.set(sessionId, timer);
  }

  private async pictionaryDrawingTimedOut(sessionId: string): Promise<void> {
    let session: SessionInternal;
    try {
      session = this.getSessionOrThrow(sessionId);
    } catch {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "drawing") {
      return;
    }
    await this.pictionaryEnterRoundBreak(session, game, "timeout");
  }

  private async pictionaryRoundBreakEnded(sessionId: string): Promise<void> {
    let session: SessionInternal;
    try {
      session = this.getSessionOrThrow(sessionId);
    } catch {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "roundBreak") {
      return;
    }
    const nextTeam = game.roundBreakNextTeam;
    if (!nextTeam) {
      session.games = [];
      session.updatedAt = Date.now();
      await this.persist();
      this.onSessionUpdated?.(sessionId);
      return;
    }
    this.pictionaryStartDrawingPhase(session, game, nextTeam);
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(sessionId);
    this.schedulePictionaryDrawingDeadline(sessionId);
  }

  private pictionaryStartDrawingPhase(
    session: SessionInternal,
    game: PictionaryGameInternal,
    team: "A" | "B"
  ): void {
    const members = team === "A" ? game.teamAIds : game.teamBIds;
    const drawer = pickPictionaryDrawer(members, game.drawCounts);
    const clue = pickPictionaryClue(game.usedClueIds);
    if (!clue) {
      throw new Error("No clues available.");
    }
    if (game.usedClueIds.includes(clue.id)) {
      game.usedClueIds = [];
    }
    game.usedClueIds.push(clue.id);

    game.status = "drawing";
    game.activeTeam = team;
    game.drawerId = drawer;
    game.currentPrompt = clue.text;
    game.currentClueId = clue.id;
    game.strokes = [];
    const now = Date.now();
    game.roundStartedAt = now;
    game.roundEndsAt = now + game.roundDurationMs;
    game.roundBreakEndsAt = null;
    game.revealedPrompt = null;
    game.lastRoundResult = null;
    game.roundBreakNextTeam = null;
  }

  private async pictionaryEnterRoundBreak(
    session: SessionInternal,
    game: PictionaryGameInternal,
    result: "correct" | "timeout"
  ): Promise<void> {
    if (game.type !== "pictionary" || game.status !== "drawing") {
      return;
    }
    this.clearPictionaryTimer(session.sessionId);

    const drawerId = game.drawerId;
    const prompt = game.currentPrompt ?? "";
    const activeTeam = game.activeTeam;
    if (!activeTeam || !drawerId) {
      return;
    }

    if (result === "correct") {
      const teamIds = activeTeam === "A" ? game.teamAIds : game.teamBIds;
      for (const pid of teamIds) {
        const p = session.participants.find((x) => x.id === pid);
        if (p) {
          p.score += 1;
        }
      }
    }

    game.drawCounts[drawerId] = (game.drawCounts[drawerId] ?? 0) + 1;

    const nextTeam = otherPictionaryTeam(activeTeam);
    const now = Date.now();
    game.status = "roundBreak";
    game.revealedPrompt = prompt;
    game.lastRoundResult = result;
    game.roundBreakNextTeam = nextTeam;
    game.roundBreakEndsAt = now + PICTORY_ROUND_BREAK_MS;
    game.currentPrompt = null;
    game.currentClueId = null;
    game.drawerId = null;
    game.activeTeam = null;
    game.roundStartedAt = null;
    game.roundEndsAt = null;
    game.strokes = [];

    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(session.sessionId);
    this.schedulePictionaryRoundBreakEnd(session.sessionId);
  }

  public async pictionarySetTeams(
    sessionId: string,
    participantId: string,
    teamAIds: string[],
    teamBIds: string[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can set teams.");
    }
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "teamSetup") {
      throw new Error("Teams can only be edited during setup.");
    }
    validatePictionaryTeamRoster(session, teamAIds, teamBIds);
    game.teamAIds = [...teamAIds];
    game.teamBIds = [...teamBIds];
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async pictionaryBeginPlay(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can start play.");
    }
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "teamSetup") {
      throw new Error("Pictionary is not waiting for team setup.");
    }
    validatePictionaryTeamRoster(session, game.teamAIds, game.teamBIds);
    for (const pid of [...game.teamAIds, ...game.teamBIds]) {
      if (game.drawCounts[pid] === undefined) {
        game.drawCounts[pid] = 0;
      }
    }
    this.clearPictionaryTimer(sessionId);
    const firstTeam: "A" | "B" = Math.random() < 0.5 ? "A" : "B";
    this.pictionaryStartDrawingPhase(session, game, firstTeam);
    session.updatedAt = Date.now();
    await this.persist();
    this.schedulePictionaryDrawingDeadline(sessionId);
  }

  public async pictionaryAppendStroke(
    sessionId: string,
    participantId: string,
    stroke: PictionaryStrokePayload
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "drawing") {
      throw new Error("Drawing is not active.");
    }
    if (game.drawerId !== participantId) {
      throw new Error("Only the drawer can add strokes.");
    }
    if (stroke.points.length > PICTORY_STROKE_MAX_POINTS) {
      throw new Error("Stroke has too many points.");
    }
    if (game.strokes.length >= PICTORY_MAX_STROKES_PER_ROUND) {
      throw new Error("Stroke limit reached for this round.");
    }
    const width = Math.min(48, Math.max(1, Math.round(stroke.width)));
    game.strokes.push({
      id: nanoid(8),
      tool: stroke.tool,
      width,
      points: stroke.points.map((pt) => ({ x: pt.x, y: pt.y }))
    });
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async pictionaryClearCanvas(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "drawing") {
      throw new Error("Drawing is not active.");
    }
    if (game.drawerId !== participantId) {
      throw new Error("Only the drawer can clear the canvas.");
    }
    game.strokes = [];
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async pictionaryTeamGuessed(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "drawing") {
      throw new Error("Drawing is not active.");
    }
    if (game.drawerId !== participantId) {
      throw new Error("Only the drawer can confirm a correct guess.");
    }
    await this.pictionaryEnterRoundBreak(session, game, "correct");
  }

  public async pictionaryHostSkipRound(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can skip a round.");
    }
    const game = session.games[0];
    if (game?.type !== "pictionary" || game.status !== "drawing") {
      throw new Error("Nothing to skip right now.");
    }
    await this.pictionaryEnterRoundBreak(session, game, "timeout");
  }

  private toPublicState(session: SessionInternal, viewerParticipantId?: string): SessionState {
    const game = session.games[0];
    const base = {
      sessionId: session.sessionId,
      sessionName: session.sessionName,
      joinCode: session.joinCode,
      participants: session.participants.map((p) => {
        const avatar = p.profileUsername ? this.profileService?.getAvatarViewByUsername(p.profileUsername) ?? null : null;
        return {
          id: p.id,
          displayName: p.displayName,
          score: p.score,
          isHost: p.isHost,
          isActive: participantIsActive(p),
          hasProfile: Boolean(p.profileUsername),
          ...(avatar ? { avatar } : {})
        };
      }),
      ...(session.scoreEditingParticipantId
        ? { scoreEditingParticipantId: session.scoreEditingParticipantId }
        : {}),
      ...(() => {
        const sessionGameQueue = sessionGameQueueForPublicState(session);
        return sessionGameQueue ? { sessionGameQueue } : {};
      })()
    };

    if (!game) {
      return { ...base, activeGame: null, gameState: null };
    }

    if (game.type === "hangman") {
      return {
        ...base,
        activeGame: "hangman",
        gameState: {
          type: "hangman",
          state: {
            puzzleCreatorId: game.puzzleCreatorId,
            maskedWord: game.maskedWord,
            guessedLetters: game.guessedLetters,
            wrongGuessCount: game.wrongGuessCount,
            maxWrongGuesses: game.maxWrongGuesses,
            status: game.status,
            revealedWord: game.status === "won" || game.status === "lost" ? game.secretWord : null,
            mode: game.mode,
            currentTurnId: game.currentTurnId,
            activeSolverId: game.activeSolverId,
            activityLog: game.activityLog
          }
        }
      };
    }

    if (game.type === "twoTruthsLie") {
      return {
        ...base,
        activeGame: "twoTruthsLie",
        gameState: {
          type: "twoTruthsLie",
          state: {
            submissions: game.submissions,
            currentPresenterId: game.currentPresenterId,
            votes: game.votes,
            status: game.status
          }
        }
      };
    }

    if (game.type === "trivia") {
      return {
        ...base,
        activeGame: "trivia",
        gameState: {
          type: "trivia",
          state: this.toPublicTriviaState(game, viewerParticipantId)
        }
      };
    }

    if (game.type === "wouldYouRather") {
      const hostView = Boolean(
        viewerParticipantId && session.participants.some((participant) => participant.id === viewerParticipantId && participant.isHost)
      );
      const answeredParticipantIds = activeParticipants(session)
        .filter((participant) => typeof game.responses[participant.id] === "string")
        .map((participant) => participant.id);
      const optionASelectedParticipantIds = activeParticipants(session)
        .filter((participant) => game.responses[participant.id] === "optionA")
        .map((participant) => participant.id);
      const optionBSelectedParticipantIds = activeParticipants(session)
        .filter((participant) => game.responses[participant.id] === "optionB")
        .map((participant) => participant.id);
      const selectedChoice = viewerParticipantId ? game.responses[viewerParticipantId] ?? null : null;
      const approvedSubmissions = game.submissions.filter((submission) => submission.status === "approved");
      const pendingSubmissions = game.submissions.filter((submission) => submission.status === "pending");
      const approvedSubmissionsRemaining = game.inSubmittedRound
        ? Math.max(0, game.totalQuestions - game.questionIndex)
        : approvedSubmissions.length;
      return {
        ...base,
        activeGame: "wouldYouRather",
        gameState: {
          type: "wouldYouRather",
          state: {
            status: game.status,
            totalQuestions: game.totalQuestions,
            questionIndex: game.questionIndex,
            inSubmittedRound: game.inSubmittedRound,
            allowParticipantSubmissions: game.allowParticipantSubmissions,
            activePrompt: game.activePrompt,
            answeredParticipantIds,
            hasAnswered: Boolean(selectedChoice),
            selectedChoice,
            optionASelectedParticipantIds,
            optionBSelectedParticipantIds,
            results: game.results,
            pendingSubmissionsCount: pendingSubmissions.length,
            approvedSubmissionsRemaining,
            hostPendingSubmissions: hostView
              ? pendingSubmissions.map((submission) => ({
                id: submission.id,
                optionA: submission.optionA,
                optionB: submission.optionB,
                submittedByParticipantId: submission.submittedByParticipantId
              }))
              : [],
            hostApprovedSubmissions: hostView
              ? approvedSubmissions.map((submission) => ({
                id: submission.id,
                optionA: submission.optionA,
                optionB: submission.optionB,
                submittedByParticipantId: submission.submittedByParticipantId
              }))
              : []
          }
        }
      };
    }

    if (game.type === "icebreaker") {
      const submittedParticipantIds =
        game.status === "idle" || game.status === "finished" || game.status === "gatheringPrompts"
          ? []
          : session.participants
            .filter((p) => {
              const s = game.privateSubmissions[p.id];
              return Boolean(s && (s.text.trim().length > 0 || s.imageFileId));
            })
            .map((p) => p.id);
      const revealed =
        game.status === "collecting"
          ? []
          : game.revealed.map((r) => ({
            participantId: r.participantId,
            text: r.text,
            imageUrl: r.imageFileId
              ? `/api/sessions/${session.sessionId}/icebreaker/file/${encodeURIComponent(r.imageFileId)}`
              : null
          }));
      const scaffold = {
        questionIndex: game.questionIndex,
        totalQuestions: game.totalQuestions,
        activeQuestion: game.activeQuestion,
        submittedParticipantIds,
        revealed,
        usedQuestionIds: game.usedQuestionIds
      };
      if (game.status === "idle") {
        return {
          ...base,
          activeGame: "icebreaker",
          gameState: {
            type: "icebreaker",
            state: {
              ...scaffold,
              status: "idle" as const
            }
          }
        };
      }
      if (game.status === "gatheringPrompts") {
        const ppp = game.promptsPerParticipant ?? 1;
        const submittedPromptParticipantIds = session.participants
          .filter((p) => {
            const d = game.promptDraftsByParticipant[p.id];
            return (
              d
              && d.length === ppp
              && d.every(
                (t) => t.trim().length > 0 && t.trim().length <= ICEBREAKER_PROMPT_MAX_CHARS
              )
            );
          })
          .map((p) => p.id);
        return {
          ...base,
          activeGame: "icebreaker",
          gameState: {
            type: "icebreaker",
            state: {
              ...scaffold,
              status: "gatheringPrompts" as const,
              promptsPerParticipant: ppp,
              submittedPromptParticipantIds
            }
          }
        };
      }
      return {
        ...base,
        activeGame: "icebreaker",
        gameState: {
          type: "icebreaker",
          state: {
            ...scaffold,
            status: game.status
          }
        }
      };
    }

    if (game.type === "guessWhoSaidIt") {
      const gwsFile = (fileId: string | null): string | null =>
        fileId
          ? `/api/sessions/${session.sessionId}/guess-who-said-it/file/${encodeURIComponent(fileId)}`
          : null;
      const roundFields = {
        questionIndex: game.questionIndex,
        totalQuestions: game.totalQuestions,
        activeQuestion: game.activeQuestion,
        submittedParticipantIds:
          game.status === "idle"
            ? []
            : activeParticipants(session)
                .filter((p) => {
                  const s = game.privateSubmissions[p.id];
                  return Boolean(s && (s.text.trim().length > 0 || s.imageFileId));
                })
                .map((p) => p.id),
        usedQuestionIds: game.usedQuestionIds
      };
      if (game.status === "idle") {
        return {
          ...base,
          activeGame: "guessWhoSaidIt",
          gameState: {
            type: "guessWhoSaidIt",
            state: {
              ...roundFields,
              status: "idle" as const
            }
          }
        };
      }
      if (game.status === "collecting") {
        return {
          ...base,
          activeGame: "guessWhoSaidIt",
          gameState: {
            type: "guessWhoSaidIt",
            state: {
              ...roundFields,
              status: "collecting" as const
            }
          }
        };
      }
      if (game.status === "votingReady") {
        return {
          ...base,
          activeGame: "guessWhoSaidIt",
          gameState: {
            type: "guessWhoSaidIt",
            state: {
              ...roundFields,
              status: "votingReady" as const
            }
          }
        };
      }
      if (game.status === "voting" && game.votingPrompt) {
        const votedParticipantIds = Object.keys(game.votes);
        const allVotesIn = this.guessWhoAllVotesIn(session, game);
        const hasVoted = Boolean(
          viewerParticipantId && game.votes[viewerParticipantId] !== undefined
        );
        const filterViewer =
          viewerParticipantId && session.participants.some((x) => x.id === viewerParticipantId)
            ? viewerParticipantId
            : null;
        const pr = game.votingPrompt;
        const visibleSlots =
          filterViewer === null
            ? []
            : pr.slots.filter((sl) => sl.authorId !== filterViewer);
        return {
          ...base,
          activeGame: "guessWhoSaidIt",
          gameState: {
            type: "guessWhoSaidIt",
            state: {
              status: "voting" as const,
              usedQuestionIds: game.usedQuestionIds,
              currentQuestionIndex: game.votingQuestionIndex,
              totalQuestions: game.totalQuestions,
              prompt: {
                question: pr.question,
                slots: visibleSlots.map((sl) => ({
                  slotId: sl.slotId,
                  text: sl.text,
                  imageUrl: gwsFile(sl.imageFileId)
                }))
              },
              votedParticipantIds,
              allVotesIn,
              hasVoted
            }
          }
        };
      }
      if (game.status === "promptReveal" && game.promptRevealSnapshot) {
        const snap = game.promptRevealSnapshot;
        const reveal = {
          question: snap.question,
          revealedAnswers: snap.slots.map((sl) => ({
            slotId: sl.slotId,
            authorId: sl.authorId,
            text: sl.text,
            imageUrl: gwsFile(sl.imageFileId)
          })),
          byVoter: snap.byVoter.map((bv) => ({
            voterId: bv.voterId,
            rows: bv.rows.map((r) => ({
              slotId: r.slotId,
              guessedParticipantId: r.guessedParticipantId,
              actualAuthorId: r.actualAuthorId,
              correct: r.correct,
              pointsEarned: r.pointsEarned
            })),
            pointsThisPrompt: bv.pointsThisPrompt
          }))
        };
        return {
          ...base,
          activeGame: "guessWhoSaidIt",
          gameState: {
            type: "guessWhoSaidIt",
            state: {
              status: "promptReveal" as const,
              usedQuestionIds: game.usedQuestionIds,
              currentQuestionIndex: game.votingQuestionIndex,
              totalQuestions: game.totalQuestions,
              reveal
            }
          }
        };
      }
      if (game.status === "roundSummary") {
        const standings = session.participants
          .map((p) => ({
            participantId: p.id,
            correctGuesses: game.cumulativeCorrectByParticipant[p.id] ?? 0
          }))
          .sort((a, b) => b.correctGuesses - a.correctGuesses || a.participantId.localeCompare(b.participantId));
        return {
          ...base,
          activeGame: "guessWhoSaidIt",
          gameState: {
            type: "guessWhoSaidIt",
            state: {
              status: "roundSummary" as const,
              usedQuestionIds: game.usedQuestionIds,
              totalQuestions: game.totalQuestions,
              standings
            }
          }
        };
      }
      throw new Error(`Guess Who Said It could not be projected (status=${game.status}).`);
    }

    if (game.type === "guessTheImage") {
      const imageUrl =
        game.imageFileId
          ? `/api/sessions/${session.sessionId}/guess-the-image/file/${encodeURIComponent(game.imageFileId)}`
          : null;
      if (game.status === "setup") {
        const everyonePeers = activeParticipants(session).map((p) => ({
          participantId: p.id,
          configured: Boolean(game.participantSetups[p.id]?.configured)
        }));
        const everyoneAllConfigured = guessImageEveryoneAllConfigured(session, game);
        let everyoneMySetup: {
          imageUrl: string | null;
          descriptions: [string, string, string, string];
          correctIndex: number;
          revealDurationMs: number;
          configured: boolean;
        } | null = null;
        if (
          viewerParticipantId
          && session.participants.some((participant) => participant.id === viewerParticipantId)
        ) {
          const mine =
            game.participantSetups[viewerParticipantId] ?? freshGuessImageParticipantSlot();
          everyoneMySetup = {
            imageUrl: mine.imageFileId
              ? `/api/sessions/${session.sessionId}/guess-the-image/file/${encodeURIComponent(mine.imageFileId)}`
              : null,
            descriptions: [...mine.canonicalDescriptions],
            correctIndex: mine.canonicalCorrectIndex,
            revealDurationMs: mine.revealDurationMs,
            configured: mine.configured
          };
        }
        if (game.setupMode === "everyone") {
          return {
            ...base,
            activeGame: "guessTheImage",
            gameState: {
              type: "guessTheImage",
              state: {
                status: "setup",
                setupMode: "everyone",
                setupParticipantId: game.setupParticipantId,
                selectedRoundParticipantId: game.selectedRoundParticipantId,
                everyoneBetweenRounds: game.everyoneBetweenRounds === true,
                everyonePeers,
                everyoneMySetup,
                everyoneAllConfigured,
                imageUrl: null,
                descriptions: ["", "", "", ""] as [string, string, string, string],
                correctIndex: 0,
                revealDurationMs: game.revealDurationMs,
                configured: false
              }
            }
          };
        }
        return {
          ...base,
          activeGame: "guessTheImage",
          gameState: {
            type: "guessTheImage",
            state: {
              status: "setup",
              setupMode: "single",
              setupParticipantId: game.setupParticipantId,
              selectedRoundParticipantId: null,
              everyoneBetweenRounds: false,
              everyonePeers: [],
              everyoneMySetup: null,
              everyoneAllConfigured: false,
              imageUrl,
              descriptions: [...game.canonicalDescriptions],
              correctIndex: game.canonicalCorrectIndex,
              revealDurationMs: game.revealDurationMs,
              configured: game.configured
            }
          }
        };
      }
      if (game.status === "playing") {
        const options = this.guessTheImageOptionsFrom(game);
        const guesserIds = this.guessTheImageGuesserIds(session, game);
        const submittedParticipantIds = Object.keys(game.locks).filter((id) => guesserIds.includes(id));
        return {
          ...base,
          activeGame: "guessTheImage",
          gameState: {
            type: "guessTheImage",
            state: {
              status: "playing",
              setupParticipantId: game.setupParticipantId,
              imageUrl: imageUrl ?? "",
              options: [...options],
              roundStartedAt: game.roundStartedAt ?? 0,
              revealDurationMs: game.revealDurationMs,
              submittedParticipantIds
            }
          }
        };
      }
      const options = this.guessTheImageOptionsFrom(game);
      const correctDisplayIndex = this.guessTheImageCorrectDisplayIndex(game);
      const everyoneFinished = game.setupMode === "everyone";
      const finishedResults = (game.results ?? []).map((r) => ({
        participantId: r.participantId,
        choiceDisplayIndex: r.choiceDisplayIndex,
        correct: r.correct,
        elapsedMs: r.elapsedMs,
        pointsAwarded: r.pointsAwarded
      }));
      const finishedBase = {
        status: "finished" as const,
        setupMode: everyoneFinished ? ("everyone" as const) : ("single" as const),
        setupParticipantId: game.setupParticipantId,
        imageUrl,
        options: [...options],
        correctDisplayIndex,
        results: finishedResults,
        revealDurationMs: game.revealDurationMs,
        roundStartedAt: game.roundStartedAt ?? 0
      };
      if (!everyoneFinished) {
        return {
          ...base,
          activeGame: "guessTheImage",
          gameState: {
            type: "guessTheImage",
            state: finishedBase
          }
        };
      }
      const everyonePeers = activeParticipants(session).map((p) => ({
        participantId: p.id,
        configured: Boolean(game.participantSetups[p.id]?.configured)
      }));
      const everyoneAllConfigured = guessImageEveryoneAllConfigured(session, game);
      let everyoneMySetup: {
        imageUrl: string | null;
        descriptions: [string, string, string, string];
        correctIndex: number;
        revealDurationMs: number;
        configured: boolean;
      } | null = null;
      if (
        viewerParticipantId
        && session.participants.some((participant) => participant.id === viewerParticipantId)
      ) {
        const mine =
          game.participantSetups[viewerParticipantId] ?? freshGuessImageParticipantSlot();
        everyoneMySetup = {
          imageUrl: mine.imageFileId
            ? `/api/sessions/${session.sessionId}/guess-the-image/file/${encodeURIComponent(mine.imageFileId)}`
            : null,
          descriptions: [...mine.canonicalDescriptions],
          correctIndex: mine.canonicalCorrectIndex,
          revealDurationMs: mine.revealDurationMs,
          configured: mine.configured
        };
      }
      return {
        ...base,
        activeGame: "guessTheImage",
        gameState: {
          type: "guessTheImage",
          state: {
            ...finishedBase,
            everyoneBetweenRounds: game.everyoneBetweenRounds === true,
            selectedRoundParticipantId: game.selectedRoundParticipantId ?? null,
            everyonePeers,
            everyoneMySetup,
            everyoneAllConfigured
          }
        }
      };
    }

    if (game.type === "twentyQuestions") {
      if (game.status === "waitingForItem") {
        return {
          ...base,
          activeGame: "twentyQuestions",
          gameState: {
            type: "twentyQuestions",
            state: {
              status: "waitingForItem",
              itemSelectorId: game.itemSelectorId,
              maxQuestions: game.maxQuestions
            }
          }
        };
      }
      if (game.status === "playing") {
        return {
          ...base,
          activeGame: "twentyQuestions",
          gameState: {
            type: "twentyQuestions",
            state: {
              status: "playing",
              itemSelectorId: game.itemSelectorId,
              maxQuestions: game.maxQuestions,
              questionsUsed: game.questionsUsed,
              currentAskerId: game.currentAskerId ?? "",
              questionLog: game.questionLog.map((e) => ({
                id: e.id,
                participantId: e.participantId,
                text: e.text,
                askedAt: e.askedAt,
                answer: e.answer
              })),
              questionDraft: game.questionDraft
            }
          }
        };
      }
      const revealedItem = game.secretItem ?? "";
      return {
        ...base,
        activeGame: "twentyQuestions",
        gameState: {
          type: "twentyQuestions",
          state: {
            status: "finished",
            itemSelectorId: game.itemSelectorId,
            maxQuestions: game.maxQuestions,
            questionsUsed: game.questionsUsed,
            outcome: game.outcome ?? "selector",
            revealedItem,
            questionLog: game.questionLog.map((e) => ({
              id: e.id,
              participantId: e.participantId,
              text: e.text,
              askedAt: e.askedAt,
              answer: e.answer === "yes" || e.answer === "no" ? e.answer : "no"
            }))
          }
        }
      };
    }

    if (game.type === "captionThis") {
      const capImageUrl = (fileId: string | null): string | null =>
        fileId
          ? `/api/sessions/${session.sessionId}/caption-this/file/${encodeURIComponent(fileId)}`
          : null;

      if (game.status === "waitingForImage") {
        return {
          ...base,
          activeGame: "captionThis",
          gameState: {
            type: "captionThis",
            state: {
              status: "waitingForImage",
              imageProviderId: game.imageProviderId,
              roundNumber: game.roundNumber
            }
          }
        };
      }

      if (game.status === "collectingCaptions") {
        const submittedCaptionParticipantIds = activeParticipants(session)
          .filter((p) => {
            const c = game.captions[p.id];
            return typeof c === "string" && c.trim().length > 0;
          })
          .map((p) => p.id);
        const allCaptionsIn = activeParticipants(session).every((p) => {
          const c = game.captions[p.id];
          return typeof c === "string" && c.trim().length > 0;
        });
        return {
          ...base,
          activeGame: "captionThis",
          gameState: {
            type: "captionThis",
            state: {
              status: "collectingCaptions",
              imageProviderId: game.imageProviderId,
              imageUrl: capImageUrl(game.imageFileId) ?? "",
              roundNumber: game.roundNumber,
              submittedCaptionParticipantIds,
              allCaptionsIn
            }
          }
        };
      }

      if (game.status === "voting") {
        const byId = new Map(game.entries.map((e) => [e.id, e] as const));
        const displayEntries = game.displayOrder
          .map((id) => byId.get(id))
          .filter((e): e is CaptionThisEntryInternal => Boolean(e))
          .map((e) => ({ entryId: e.id, text: e.text }));
        const myEntry =
          viewerParticipantId && session.participants.some((p) => p.id === viewerParticipantId)
            ? game.entries.find((e) => e.authorId === viewerParticipantId)?.id ?? null
            : null;
        const votedParticipantIds = Object.keys(game.votes);
        const hasVoted = Boolean(viewerParticipantId && game.votes[viewerParticipantId] !== undefined);
        const allVotesIn = activeParticipants(session).every((p) => game.votes[p.id] !== undefined);
        return {
          ...base,
          activeGame: "captionThis",
          gameState: {
            type: "captionThis",
            state: {
              status: "voting",
              imageProviderId: game.imageProviderId,
              imageUrl: capImageUrl(game.imageFileId) ?? "",
              roundNumber: game.roundNumber,
              displayEntries,
              myEntryId: myEntry,
              votedParticipantIds,
              hasVoted,
              allVotesIn
            }
          }
        };
      }

      const tallyMap = new Map<string, number>();
      for (const e of game.entries) {
        tallyMap.set(e.id, 0);
      }
      for (const eid of Object.values(game.votes)) {
        tallyMap.set(eid, (tallyMap.get(eid) ?? 0) + 1);
      }
      const tallies = game.entries.map((e) => ({
        entryId: e.id,
        authorId: e.authorId,
        text: e.text,
        voteCount: tallyMap.get(e.id) ?? 0
      }));
      const maxVotes = tallies.length === 0 ? 0 : Math.max(...tallies.map((t) => t.voteCount));
      const winnerEntryIds = tallies.filter((t) => t.voteCount === maxVotes).map((t) => t.entryId);
      return {
        ...base,
        activeGame: "captionThis",
        gameState: {
          type: "captionThis",
          state: {
            status: "results",
            imageProviderId: game.imageProviderId,
            imageUrl: capImageUrl(game.imageFileId) ?? "",
            roundNumber: game.roundNumber,
            tallies,
            winnerEntryIds
          }
        }
      };
    }

    if (game.type === "pictionary") {
      if (game.status === "teamSetup") {
        return {
          ...base,
          activeGame: "pictionary",
          gameState: {
            type: "pictionary",
            state: {
              status: "teamSetup",
              roundDurationMs: game.roundDurationMs,
              teamAIds: [...game.teamAIds],
              teamBIds: [...game.teamBIds]
            }
          }
        };
      }
      if (game.status === "drawing") {
        const showPrompt = Boolean(
          viewerParticipantId && game.drawerId && viewerParticipantId === game.drawerId
        );
        return {
          ...base,
          activeGame: "pictionary",
          gameState: {
            type: "pictionary",
            state: {
              status: "drawing",
              roundDurationMs: game.roundDurationMs,
              teamAIds: [...game.teamAIds],
              teamBIds: [...game.teamBIds],
              activeTeam: game.activeTeam!,
              drawerId: game.drawerId!,
              roundStartedAt: game.roundStartedAt!,
              roundEndsAt: game.roundEndsAt!,
              strokes: game.strokes.map((s) => ({
                id: s.id,
                tool: s.tool,
                width: s.width,
                points: s.points.map((p) => ({ x: p.x, y: p.y }))
              })),
              myPrompt: showPrompt ? game.currentPrompt : null
            }
          }
        };
      }
      const lastResult = game.lastRoundResult === "correct" ? "correct" : "timeout";
      return {
        ...base,
        activeGame: "pictionary",
        gameState: {
          type: "pictionary",
          state: {
            status: "roundBreak",
            roundDurationMs: game.roundDurationMs,
            teamAIds: [...game.teamAIds],
            teamBIds: [...game.teamBIds],
            revealedPrompt: game.revealedPrompt ?? "",
            lastResult,
            nextRoundStartsAt: game.roundBreakEndsAt ?? Date.now(),
            nextTeam: game.roundBreakNextTeam!
          }
        }
      };
    }

    if (game.type === "catchPhrase") {
      if (game.status === "teamSetup") {
        return {
          ...base,
          activeGame: "catchPhrase",
          gameState: {
            type: "catchPhrase",
            state: {
              status: "teamSetup",
              teamAIds: [...game.teamAIds],
              teamBIds: [...game.teamBIds]
            }
          }
        };
      }

      if (game.status === "playing") {
        const holderId = this.catchPhraseCurrentHolderId(game) ?? "";
        if (game.roundPhase === "awaitingRoundStart") {
          return {
            ...base,
            activeGame: "catchPhrase",
            gameState: {
              type: "catchPhrase",
              state: {
                status: "playing",
                roundPhase: "awaitingRoundStart",
                teamAIds: [...game.teamAIds],
                teamBIds: [...game.teamBIds],
                teamScores: { ...game.teamScores },
                holderId,
                passOrder: [...game.passOrder]
              }
            }
          };
        }

        const showPhrase = Boolean(viewerParticipantId && holderId && viewerParticipantId === holderId);
        const roundStartedAt = game.roundStartedAt ?? Date.now();
        const roundEndsAt = game.roundEndsAt ?? roundStartedAt;
        let slowPhaseEndsAt = game.slowPhaseEndsAt;
        let mediumPhaseEndsAt = game.mediumPhaseEndsAt;
        if (
          slowPhaseEndsAt === null
          || mediumPhaseEndsAt === null
          || !(roundStartedAt < roundEndsAt)
        ) {
          const span = Math.max(1, roundEndsAt - roundStartedAt);
          slowPhaseEndsAt = roundStartedAt + Math.floor(span / 3);
          mediumPhaseEndsAt = roundStartedAt + Math.floor((2 * span) / 3);
        }
        return {
          ...base,
          activeGame: "catchPhrase",
          gameState: {
            type: "catchPhrase",
            state: {
              status: "playing",
              roundPhase: "live",
              teamAIds: [...game.teamAIds],
              teamBIds: [...game.teamBIds],
              teamScores: { ...game.teamScores },
              holderId,
              passOrder: [...game.passOrder],
              roundStartedAt,
              slowPhaseEndsAt,
              mediumPhaseEndsAt,
              roundEndsAt,
              myPhrase: showPhrase ? game.currentPhrase : null,
              clueSkipsRemaining: game.clueSkipUsedThisHold ? 0 : 1
            }
          }
        };
      }

      return {
        ...base,
        activeGame: "catchPhrase",
        gameState: {
          type: "catchPhrase",
          state: {
            status: "finished",
            teamAIds: [...game.teamAIds],
            teamBIds: [...game.teamBIds],
            teamScores: { ...game.teamScores },
            winnerTeam: game.winnerTeam ?? (game.teamScores.A >= game.teamScores.B ? "A" : "B")
          }
        }
      };
    }

    if (game.type === "applesToApples") {
      const judgeId = applesJudgeId(game);
      const viewerId = viewerParticipantId ?? "";

      if (game.status === "finished") {
        return {
          ...base,
          activeGame: "applesToApples",
          gameState: {
            type: "applesToApples",
            state: {
              status: "finished",
              mode: game.mode
            }
          }
        };
      }

      if (game.status === "roundResult") {
        const canContinue = !(
          game.mode === "finite" && game.roundNumber >= APPLES_TO_APPLES_FINITE_ROUNDS
        );
        const revealedSubmissions = (game.roundResultReveal ?? []).map((row) => ({
          entryId: row.entryId,
          participantId: row.authorId,
          text: row.text
        }));
        return {
          ...base,
          activeGame: "applesToApples",
          gameState: {
            type: "applesToApples",
            state: {
              status: "roundResult",
              mode: game.mode,
              topicText: game.topicText,
              judgeId,
              winningEntryId: game.roundWinnerEntryId ?? "",
              winnerParticipantId: game.roundWinnerParticipantId ?? "",
              winningText: game.roundWinningText ?? "",
              roundNumber: game.roundNumber,
              seatOrder: [...game.judgeOrder],
              revealedSubmissions,
              canContinue
            }
          }
        };
      }

      if (game.status === "judging") {
        const isJudge = viewerId === judgeId;
        const byEntryId = new Map(game.entries.map((e) => [e.entryId, e] as const));
        const options = game.displayOrder
          .map((id) => byEntryId.get(id))
          .filter((e): e is ApplesToApplesEntryInternal => Boolean(e))
          .map((e) => ({
            entryId: e.entryId,
            text: getApplesResponseText(e.cardId) ?? ""
          }));
        return {
          ...base,
          activeGame: "applesToApples",
          gameState: {
            type: "applesToApples",
            state: {
              status: "judging",
              mode: game.mode,
              topicText: game.topicText,
              topicId: game.topicId,
              judgeId,
              roundNumber: game.roundNumber,
              isJudge,
              seatOrder: [...game.judgeOrder],
              anonymousOptions: options,
              setAsideEntryIds: [...game.setAsideEntryIds],
              waitingForJudge: !isJudge,
              myHand: applesViewerHand(game, viewerId, isJudge),
              handCounts: applesHandCounts(game)
            }
          }
        };
      }

      const nonJudges = applesNonJudgeIds(session, game);
      const submitted = nonJudges.filter((id) => game.submissions[id] !== undefined);
      const isJudge = viewerId === judgeId;

      return {
        ...base,
        activeGame: "applesToApples",
        gameState: {
          type: "applesToApples",
          state: {
            status: "collecting",
            mode: game.mode,
            topicText: game.topicText,
            topicId: game.topicId,
            judgeId,
            roundNumber: game.roundNumber,
            isJudge,
            seatOrder: [...game.judgeOrder],
            submittedNonJudgeIds: submitted,
            allSubmissionsIn: submitted.length === nonJudges.length && nonJudges.length > 0,
            myHand: applesViewerHand(game, viewerId, isJudge),
            handCounts: applesHandCounts(game)
          }
        }
      };
    }

    if (game.type === "madlibs") {
      const prompts = madlibsBlankPrompts(game.template);
      if (game.status === "filling") {
        const currentPrompt = prompts[game.currentBlankIndex];
        const currentFillerId = game.fillerParticipantIds[game.currentBlankIndex];
        return {
          ...base,
          activeGame: "madlibs",
          gameState: {
            type: "madlibs",
            state: {
              status: "filling",
              templateId: game.template.id,
              templateTitle: game.template.title,
              blankCount: prompts.length,
              currentBlankIndex: game.currentBlankIndex,
              currentPrompt: currentPrompt ?? "noun",
              currentFillerId: currentFillerId ?? "",
              filledCount: game.words.filter((word) => typeof word === "string" && word.trim().length > 0).length
            }
          }
        };
      }

      const filledWords = game.words.map((word) => word ?? "");
      const submissions = prompts.map((prompt, index) => ({
        participantId: game.fillerParticipantIds[index] ?? "",
        prompt,
        word: filledWords[index] ?? ""
      }));
      const activeIds = activeParticipants(session).map((participant) => participant.id);
      const readerParticipantId = game.readerParticipantId ?? activeIds[0] ?? "";
      const canViewStory = Boolean(viewerParticipantId && viewerParticipantId === readerParticipantId);
      return {
        ...base,
        activeGame: "madlibs",
        gameState: {
          type: "madlibs",
          state: {
            status: "reading",
            templateId: game.template.id,
            templateTitle: game.template.title,
            filledStory: canViewStory ? fillMadlibTemplate(game.template, filledWords) : null,
            readerParticipantId,
            submissions: canViewStory ? submissions : []
          }
        }
      };
    }

    if (game.type === "bs") {
      const viewerId = viewerParticipantId ?? "";
      if (game.status === "finished") {
        return {
          ...base,
          activeGame: "bs",
          gameState: {
            type: "bs",
            state: {
              status: "finished",
              scores: game.finalScores
            }
          }
        };
      }
      const currentPlayerId = game.playerOrder[game.currentPlayerIndex] ?? "";
      const handCounts: Record<string, number> = {};
      for (const pid of game.playerOrder) {
        handCounts[pid] = (game.hands[pid] ?? []).length;
      }
      const commonState = {
        currentPlayerId,
        currentRank: bsCurrentRank(game),
        handCounts,
        myHand: viewerId ? [...(game.hands[viewerId] ?? [])] : [],
        discardCount: game.discardPile.length,
        finishedPlayerIds: [...game.finishedPlayerIds]
      };
      if (game.status === "playing") {
        return {
          ...base,
          activeGame: "bs",
          gameState: {
            type: "bs",
            state: {
              status: "playing",
              ...commonState
            }
          }
        };
      }
      if (game.status === "challenging") {
        return {
          ...base,
          activeGame: "bs",
          gameState: {
            type: "bs",
            state: {
              status: "challenging",
              ...commonState,
              playedCount: game.pendingPlayedCards.length,
              believedParticipantIds: [...game.believedParticipantIds],
              calledBsParticipantId: null
            }
          }
        };
      }
      return {
        ...base,
        activeGame: "bs",
        gameState: {
          type: "bs",
          state: {
            status: "challenged",
            ...commonState,
            playedCount: game.pendingPlayedCards.length,
            believedParticipantIds: [...game.believedParticipantIds],
            calledBsParticipantId: game.calledBsParticipantId ?? "",
            revealedCards: [...game.pendingPlayedCards]
          }
        }
      };
    }

    if (game.type === "yahtzee") {
      if (game.status === "finished") {
        const sheets: Record<string, YahtzeeSheetRow[]> = {};
        for (const pid of game.playerOrder) {
          sheets[pid] = [...(game.sheetsByParticipant[pid] ?? [])];
        }
        return {
          ...base,
          activeGame: "yahtzee",
          gameState: {
            type: "yahtzee",
            state: {
              status: "finished",
              mode: game.mode,
              playerOrder: [...game.playerOrder],
              sheetsByParticipant: sheets,
              yahtzeeGrandTotals: { ...(game.yahtzeeGrandTotals ?? {}) },
              placementAwards: { ...(game.placementAwards ?? {}) },
              winnerParticipantId: game.winnerParticipantId ?? ""
            }
          }
        };
      }
      const currentPlayerId = game.playerOrder[game.currentPlayerIndex] ?? "";
      const sheetsClone: Record<string, YahtzeeSheetRow[]> = {};
      for (const pid of game.playerOrder) {
        sheetsClone[pid] = [...(game.sheetsByParticipant[pid] ?? [])];
      }
      const latestYahtzee =
        game.latestYahtzee
        && Date.now() - game.latestYahtzee.createdAtMs <= 3_000
        && game.playerOrder.includes(game.latestYahtzee.participantId)
          ? { ...game.latestYahtzee }
          : null;
      if (game.mode === "simultaneous") {
        const viewerId = viewerParticipantId ?? game.playerOrder[0] ?? "";
        const dice = game.diceByParticipant?.[viewerId] ?? game.dice;
        const held = game.heldByParticipant?.[viewerId] ?? [false, false, false, false, false];
        const rollsUsed = game.rollsUsedByParticipant?.[viewerId] ?? 1;
        const pendingCategory = game.pendingCategoryByParticipant?.[viewerId] ?? null;
        return {
          ...base,
          activeGame: "yahtzee",
          gameState: {
            type: "yahtzee",
            state: {
              status: "playing",
              mode: "simultaneous",
              playerOrder: [...game.playerOrder],
              dice: [...dice] as [number, number, number, number, number],
              held: [...held] as [boolean, boolean, boolean, boolean, boolean],
              rollsUsed,
              pendingCategory,
              sheetsByParticipant: sheetsClone,
              latestYahtzee
            }
          }
        };
      }
      return {
        ...base,
        activeGame: "yahtzee",
        gameState: {
          type: "yahtzee",
          state: {
            status: "playing",
            mode: "turns",
            playerOrder: [...game.playerOrder],
            currentPlayerId,
            dice: [...game.dice] as [number, number, number, number, number],
            held: [...game.held] as [boolean, boolean, boolean, boolean, boolean],
            rollsUsed: game.rollsUsed,
            pendingCategory: game.pendingCategory,
            sheetsByParticipant: sheetsClone,
            latestYahtzee
          }
        }
      };
    }

    if (game.type === "scattergories") {
      const setupFields = {
        listId: game.listId,
        listTitle: game.listTitle,
        prompts: [...game.prompts],
        letter: game.letter,
        answerDurationMs: game.answerDurationMs,
        usedListIds: [...game.usedListIds],
        usedLetters: [...game.usedLetters]
      };
      if (game.status === "idle") {
        return {
          ...base,
          activeGame: "scattergories",
          gameState: {
            type: "scattergories",
            state: {
              ...setupFields,
              status: "idle" as const
            }
          }
        };
      }
      if (game.status === "countdown" && game.letter && game.countdownEndsAt !== null) {
        return {
          ...base,
          activeGame: "scattergories",
          gameState: {
            type: "scattergories",
            state: {
              ...setupFields,
              letter: game.letter,
              status: "countdown" as const,
              countdownEndsAt: game.countdownEndsAt
            }
          }
        };
      }
      if (game.status === "answering" && game.letter && game.roundEndsAt !== null) {
        const maskedAnswers: Record<string, string[]> = {};
        if (viewerParticipantId) {
          maskedAnswers[viewerParticipantId] =
            game.answers[viewerParticipantId] ?? this.scattergoriesEmptyAnswers(game.prompts.length);
        }
        return {
          ...base,
          activeGame: "scattergories",
          gameState: {
            type: "scattergories",
            state: {
              ...setupFields,
              letter: game.letter,
              status: "answering" as const,
              roundEndsAt: game.roundEndsAt,
              answers: maskedAnswers
            }
          }
        };
      }
      if (game.status === "reviewing" && game.letter) {
        const roster = activeParticipants(session);
        const revealedAnswers = roster.map((p) => ({
          participantId: p.id,
          text: game.answers[p.id]?.[game.currentPromptIndex] ?? "",
          isDuplicate: this.scattergoriesIsDuplicateAnswer(game, p.id, game.currentPromptIndex)
        }));
        const promptVerdicts = game.verdictsByPrompt[game.currentPromptIndex] ?? {};
        const promptAwards = game.awardedPointsByPrompt[game.currentPromptIndex] ?? {};
        const verdicts: Record<string, "valid" | "invalid" | null> = {};
        const awardedPoints: Record<string, number> = {};
        for (const p of roster) {
          const v = promptVerdicts[p.id];
          verdicts[p.id] = v === "valid" || v === "invalid" ? v : null;
          const awarded = promptAwards[p.id];
          if (typeof awarded === "number") {
            awardedPoints[p.id] = awarded;
          }
        }
        return {
          ...base,
          activeGame: "scattergories",
          gameState: {
            type: "scattergories",
            state: {
              ...setupFields,
              letter: game.letter,
              status: "reviewing" as const,
              currentPromptIndex: game.currentPromptIndex,
              revealedAnswers,
              verdicts,
              awardedPoints
            }
          }
        };
      }
      if (game.status === "roundComplete" && game.letter) {
        const roundScores = activeParticipants(session).map((p) => ({
          participantId: p.id,
          pointsThisRound: game.roundScoreDelta[p.id] ?? 0
        }));
        roundScores.sort((a, b) => b.pointsThisRound - a.pointsThisRound);
        return {
          ...base,
          activeGame: "scattergories",
          gameState: {
            type: "scattergories",
            state: {
              ...setupFields,
              letter: game.letter,
              status: "roundComplete" as const,
              roundScores
            }
          }
        };
      }
      throw new Error(`Invalid scattergories phase: ${game.status}`);
    }

    if (game.type === "storyBuilder") {
      const g = game as StoryBuilderGameInternal;
      if (g.status === "complete") {
        const sentences = g.sentences.map((row) => ({
          participantId: row.participantId,
          text: row.text
        }));
        return {
          ...base,
          activeGame: "storyBuilder",
          gameState: {
            type: "storyBuilder",
            state: {
              status: "complete",
              mode: g.mode,
              firstTurnParticipantId: g.firstTurnParticipantId,
              fullStory: storyBuilderJoinFullStory(g.sentences),
              sentences
            }
          }
        };
      }
      const currentTurnParticipantId =
        g.turnOrder.length > 0 ? g.turnOrder[g.currentTurnIndex % g.turnOrder.length]! : "";
      const isCurrentWriter = Boolean(viewerParticipantId && viewerParticipantId === currentTurnParticipantId);
      let lastSentence: string | null = null;
      let isFirstSentence = false;
      if (isCurrentWriter) {
        if (g.sentences.length === 0) {
          lastSentence = null;
          isFirstSentence = g.mode === "scratch";
        } else {
          lastSentence = g.sentences[g.sentences.length - 1]!.text;
        }
      }
      return {
        ...base,
        activeGame: "storyBuilder",
        gameState: {
          type: "storyBuilder",
            state: {
              status: "building",
              mode: g.mode,
              firstTurnParticipantId: g.firstTurnParticipantId,
              currentTurnParticipantId,
              lastSentence,
              sentenceCount: g.sentences.length,
              isFirstSentence
            }
        }
      };
    }

    if (game.type === "memory") {
      const g = game as MemoryGameInternal;
      const cards = g.cards.map((c) => memoryCardToPublic(c, g));
      const scores: Record<string, number> = { ...g.scores };
      for (const p of session.participants) {
        if (scores[p.id] === undefined) {
          scores[p.id] = 0;
        }
      }
      const currentPlayerId = g.playerOrder[g.currentPlayerIndex % g.playerOrder.length] ?? "";
      if (g.phase === "finished") {
        const finalScores = g.finalScores ? { ...g.finalScores } : { ...scores };
        return {
          ...base,
          activeGame: "memory",
          gameState: {
            type: "memory",
            state: {
              phase: "finished",
              boardSize: g.boardSize,
              cols: g.cols,
              rows: g.rows,
              cards,
              scores,
              finalScores
            }
          }
        };
      }
      if (g.phase === "resolving") {
        return {
          ...base,
          activeGame: "memory",
          gameState: {
            type: "memory",
            state: {
              phase: "resolving",
              boardSize: g.boardSize,
              cols: g.cols,
              rows: g.rows,
              cards,
              currentPlayerId,
              flippedCardIds: [...g.flippedCardIds],
              scores,
              resolveEndsAtMs: g.resolveEndsAtMs ?? Date.now() + MEMORY_MISMATCH_DELAY_MS
            }
          }
        };
      }
      return {
        ...base,
        activeGame: "memory",
        gameState: {
          type: "memory",
          state: {
            phase: "playing",
            boardSize: g.boardSize,
            cols: g.cols,
            rows: g.rows,
            cards,
            currentPlayerId,
            flippedCardIds: [...g.flippedCardIds],
            scores
          }
        }
      };
    }

    if (game.type === "wordle") {
      const g = game as WordleGameInternal;
      const players = this.wordlePublicPlayers(g);
      const myGuesses =
        viewerParticipantId && g.players[viewerParticipantId]
          ? [...g.players[viewerParticipantId]!.guesses]
          : undefined;
      const shared = {
        players,
        myGuesses,
        usedAnswers: [...g.usedAnswers]
      };
      if (g.status === "idle") {
        return {
          ...base,
          activeGame: "wordle",
          gameState: {
            type: "wordle",
            state: { status: "idle" as const, ...shared }
          }
        };
      }
      if (g.status === "countdown" && g.countdownEndsAt !== null) {
        return {
          ...base,
          activeGame: "wordle",
          gameState: {
            type: "wordle",
            state: {
              status: "countdown" as const,
              countdownEndsAt: g.countdownEndsAt,
              ...shared
            }
          }
        };
      }
      if (g.status === "racing" && g.startedAt !== null) {
        return {
          ...base,
          activeGame: "wordle",
          gameState: {
            type: "wordle",
            state: {
              status: "racing" as const,
              startedAt: g.startedAt,
              ...shared
            }
          }
        };
      }
      if (g.status === "roundComplete" && g.startedAt !== null && g.answer && g.standings && g.placementAwards) {
        return {
          ...base,
          activeGame: "wordle",
          gameState: {
            type: "wordle",
            state: {
              status: "roundComplete" as const,
              startedAt: g.startedAt,
              answer: g.answer,
              standings: g.standings.map((row) => ({ ...row })),
              placementAwards: { ...g.placementAwards },
              ...shared
            }
          }
        };
      }
      return {
        ...base,
        activeGame: "wordle",
        gameState: {
          type: "wordle",
          state: { status: "idle" as const, ...shared }
        }
      };
    }

    if (game.type === "typeRace") {
      const g = game as TypeRaceGameInternal;
      const players = this.typeRacePublicPlayers(g);
      const shared = {
        players,
        usedPromptIds: [...g.usedPromptIds]
      };
      if (g.status === "idle") {
        return {
          ...base,
          activeGame: "typeRace",
          gameState: {
            type: "typeRace",
            state: { status: "idle" as const, ...shared }
          }
        };
      }
      if (g.status === "countdown" && g.countdownEndsAt !== null && g.prompt) {
        return {
          ...base,
          activeGame: "typeRace",
          gameState: {
            type: "typeRace",
            state: {
              status: "countdown" as const,
              prompt: { ...g.prompt },
              countdownEndsAt: g.countdownEndsAt,
              ...shared
            }
          }
        };
      }
      if (g.status === "racing" && g.startedAt !== null && g.prompt) {
        return {
          ...base,
          activeGame: "typeRace",
          gameState: {
            type: "typeRace",
            state: {
              status: "racing" as const,
              prompt: { ...g.prompt },
              startedAt: g.startedAt,
              ...shared
            }
          }
        };
      }
      if (g.status === "results" && g.startedAt !== null && g.prompt && g.standings && g.winnerIds) {
        return {
          ...base,
          activeGame: "typeRace",
          gameState: {
            type: "typeRace",
            state: {
              status: "results" as const,
              prompt: { ...g.prompt },
              startedAt: g.startedAt,
              standings: g.standings.map((row) => ({ ...row })),
              winnerIds: [...g.winnerIds],
              ...shared
            }
          }
        };
      }
      return {
        ...base,
        activeGame: "typeRace",
        gameState: {
          type: "typeRace",
          state: { status: "idle" as const, ...shared }
        }
      };
    }

    if (game.type === "uno") {
      const viewerId = viewerParticipantId ?? "";
      const unoMode = game.mode === "noMercy" ? "noMercy" : "classic";
      if (game.status === "finished") {
        return {
          ...base,
          activeGame: "uno",
          gameState: {
            type: "uno",
            state: {
              status: "finished",
              mode: unoMode,
              winnerParticipantId: game.winnerParticipantId ?? ""
            }
          }
        };
      }
      const topDiscard = game.discardPile[game.discardPile.length - 1]!;
      const currentPlayerId = game.playerOrder[game.currentPlayerIndex] ?? "";
      const handCounts: Record<string, number> = {};
      for (const pid of game.playerOrder) {
        handCounts[pid] = (game.hands[pid] ?? []).length;
      }
      const myHand = viewerId ? [...(game.hands[viewerId] ?? [])] : [];
      return {
        ...base,
        activeGame: "uno",
        gameState: {
          type: "uno",
          state: {
            status: "playing",
            mode: unoMode,
            currentPlayerId,
            playerOrder: [...game.playerOrder],
            direction: game.direction,
            activeColor: game.activeColor,
            topDiscard,
            handCounts,
            myHand,
            drawPileCount: game.drawPile.length,
            unoCatchOpenFor: game.unoCatchOpenFor,
            unoCatchAllowedAfterMs: game.unoCatchAllowedAfterMs,
            unoAnnouncedParticipantId: game.unoAnnouncedParticipantId,
            currentHasDrawn: game.pendingDrawnCardId !== null,
            pendingDrawnCardId: game.pendingDrawnCardId ?? null,
            pendingDrawAmount: game.pendingDrawAmount ?? 0,
            pendingDrawMinValue: game.pendingDrawMinValue ?? 0,
            eliminatedParticipantIds: [...(game.eliminatedParticipantIds ?? [])],
            pendingAction: game.pendingAction ?? null
          }
        }
      };
    }

    if (game.type === "monopolyDeal") {
      this.monopolyDealMaybeApplyScores(session, game);
      return {
        ...base,
        activeGame: "monopolyDeal",
        gameState: {
          type: "monopolyDeal",
          state: projectMonopolyDealState(game, viewerParticipantId ?? "")
        }
      };
    }

    if (game.type === "splendor") {
      this.splendorMaybeApplyScores(session, game);
      return {
        ...base,
        activeGame: "splendor",
        gameState: {
          type: "splendor",
          state: projectSplendorState(game, viewerParticipantId ?? "")
        }
      };
    }

    if (game.type === "friendlyFeud") {
      this.applyFriendlyFeudRoundScores(session, game);
      return {
        ...base,
        activeGame: "friendlyFeud",
        gameState: {
          type: "friendlyFeud",
          state: toPublicFriendlyFeudState(game)
        }
      };
    }

    if (game.type === "badAdvice") {
      this.applyBadAdviceRoundScores(session, game);
      const prompt = game.prompts[game.roundIndex] ?? game.prompts[game.prompts.length - 1] ?? null;
      const roundNumber = Math.min(game.roundIndex + 1, game.totalRounds);

      if (game.status === "collecting") {
        if (!prompt) {
          throw new Error("Bad Advice prompt is missing.");
        }
        const submittedParticipantIds = activeParticipants(session)
          .filter((p) => {
            const advice = game.advice[p.id];
            return typeof advice === "string" && advice.trim().length > 0;
          })
          .map((p) => p.id);
        const allAdviceIn = activeParticipants(session).every((p) => {
          const advice = game.advice[p.id];
          return typeof advice === "string" && advice.trim().length > 0;
        });
        const myAdvice =
          viewerParticipantId && typeof game.advice[viewerParticipantId] === "string"
            ? game.advice[viewerParticipantId]!
            : null;
        return {
          ...base,
          activeGame: "badAdvice",
          gameState: {
            type: "badAdvice",
            state: {
              status: "collecting",
              roundNumber,
              totalRounds: game.totalRounds,
              prompt,
              submittedParticipantIds,
              allAdviceIn,
              myAdvice
            }
          }
        };
      }

      if (game.status === "voting") {
        if (!prompt) {
          throw new Error("Bad Advice prompt is missing.");
        }
        const byId = new Map(game.entries.map((e) => [e.id, e] as const));
        const displayEntries = game.displayOrder
          .map((id) => byId.get(id))
          .filter((e): e is BadAdviceEntryInternal => Boolean(e))
          .map((e) => ({ entryId: e.id, text: e.text }));
        const myEntry =
          viewerParticipantId && session.participants.some((p) => p.id === viewerParticipantId)
            ? game.entries.find((e) => e.authorId === viewerParticipantId)?.id ?? null
            : null;
        const votedParticipantIds = Object.keys(game.votes);
        const hasVoted = Boolean(viewerParticipantId && game.votes[viewerParticipantId] !== undefined);
        const eligibleVoters = activeParticipants(session).filter((p) =>
          game.entries.some((e) => e.authorId !== p.id)
        );
        const allVotesIn =
          eligibleVoters.length > 0 && eligibleVoters.every((p) => game.votes[p.id] !== undefined);
        return {
          ...base,
          activeGame: "badAdvice",
          gameState: {
            type: "badAdvice",
            state: {
              status: "voting",
              roundNumber,
              totalRounds: game.totalRounds,
              prompt,
              displayEntries,
              myEntryId: myEntry,
              votedParticipantIds,
              hasVoted,
              allVotesIn
            }
          }
        };
      }

      const { tallies, winnerEntryIds } = this.badAdviceComputeTallies(game);
      if (game.status === "finished") {
        return {
          ...base,
          activeGame: "badAdvice",
          gameState: {
            type: "badAdvice",
            state: {
              status: "finished",
              totalRounds: game.totalRounds,
              lastPrompt: prompt,
              tallies,
              winnerEntryIds
            }
          }
        };
      }

      if (!prompt) {
        throw new Error("Bad Advice prompt is missing.");
      }
      return {
        ...base,
        activeGame: "badAdvice",
        gameState: {
          type: "badAdvice",
          state: {
            status: "results",
            roundNumber,
            totalRounds: game.totalRounds,
            prompt,
            tallies,
            winnerEntryIds
          }
        }
      };
    }

    if (game.type === "wheelOfFortune") {
      this.applyWheelOfFortuneSessionScores(session, game);
      return {
        ...base,
        activeGame: "wheelOfFortune",
        gameState: {
          type: "wheelOfFortune",
          state: toPublicWheelOfFortuneState(game)
        }
      };
    }

    if (game.type === "trivialPursuit") {
      this.applyTrivialPursuitSessionScores(session, game);
      return {
        ...base,
        activeGame: "trivialPursuit",
        gameState: {
          type: "trivialPursuit",
          state: toPublicTrivialPursuitState(game, viewerParticipantId ?? "")
        }
      };
    }

    if (game.type === "codenames") {
      this.applyCodenamesScores(session, game);
      return {
        ...base,
        activeGame: "codenames",
        gameState: {
          type: "codenames",
          state: toPublicCodenamesState(game, viewerParticipantId ?? null)
        }
      };
    }

    if (game.type === "taboo") {
      if (game.status === "teamSetup") {
        return {
          ...base,
          activeGame: "taboo",
          gameState: {
            type: "taboo",
            state: {
              status: "teamSetup",
              turnDurationMs: game.turnDurationMs,
              targetScore: game.targetScore,
              teamAIds: [...game.teamAIds],
              teamBIds: [...game.teamBIds]
            }
          }
        };
      }
      if (game.status === "finished") {
        return {
          ...base,
          activeGame: "taboo",
          gameState: {
            type: "taboo",
            state: {
              status: "finished",
              turnDurationMs: game.turnDurationMs,
              targetScore: game.targetScore,
              teamAIds: [...game.teamAIds],
              teamBIds: [...game.teamBIds],
              teamScores: { ...game.teamScores },
              winnerTeam: game.winnerTeam ?? (game.teamScores.A >= game.teamScores.B ? "A" : "B"),
              lastResult: game.lastResult ? { ...game.lastResult } : null
            }
          }
        };
      }
      const clueGiverId = this.tabooGiverId(game) ?? "";
      const buzzerId = this.tabooBuzzerId(game) ?? "";
      const myRole = this.tabooRole(game, viewerParticipantId);
      const shared = {
        turnDurationMs: game.turnDurationMs,
        targetScore: game.targetScore,
        teamAIds: [...game.teamAIds],
        teamBIds: [...game.teamBIds],
        teamScores: { ...game.teamScores },
        clueGiverId,
        buzzerId,
        myRole,
        lastResult: game.lastResult ? { ...game.lastResult } : null
      };
      if (game.roundPhase !== "live") {
        return {
          ...base,
          activeGame: "taboo",
          gameState: {
            type: "taboo",
            state: {
              status: "playing",
              roundPhase: "awaitingTurnStart",
              ...shared
            }
          }
        };
      }
      const showCard = myRole === "clueGiver" || myRole === "buzzer";
      return {
        ...base,
        activeGame: "taboo",
        gameState: {
          type: "taboo",
          state: {
            status: "playing",
            roundPhase: "live",
            ...shared,
            turnStartedAt: game.turnStartedAt ?? Date.now(),
            turnEndsAt: game.turnEndsAt ?? Date.now(),
            myCard: showCard && game.currentCard
              ? { target: game.currentCard.target, forbidden: [...game.currentCard.forbidden] }
              : null
          }
        }
      };
    }

    const _never: never = game;
    throw new Error(`Unknown game type: ${(_never as GameInternal).type}`);
  }
  private monopolyDealMaybeApplyScores(session: SessionInternal, game: MonopolyDealGameInternal): void {
    if (game.status !== "finished" || game.scoresApplied || !game.winnerParticipantId) {
      return;
    }
    const winner = session.participants.find((p) => p.id === game.winnerParticipantId);
    if (winner) {
      winner.score += game.pot;
    }
    game.scoresApplied = true;
  }

  private getMonopolyDealGame(session: SessionInternal): MonopolyDealGameInternal {
    const g = session.games[0];
    if (g?.type !== "monopolyDeal") {
      throw new Error("Monopoly Deal is not active.");
    }
    return g;
  }

  private async monopolyDealPersist(session: SessionInternal): Promise<void> {
    const game = this.getMonopolyDealGame(session);
    this.monopolyDealMaybeApplyScores(session, game);
    await this.persist();
  }

  public async monopolyDealSetWager(sessionId: string, participantId: string, amount: number): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    const participant = session.participants.find((p) => p.id === participantId);
    const maxWager = Math.max(1, participant?.score ?? 0);
    monopolyDealSetWager(game, participantId, amount, maxWager);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealStartAfterWagers(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const participant = session.participants.find((p) => p.id === participantId);
    if (!participant?.isHost) {
      throw new Error("Only the host can start the game.");
    }
    const game = this.getMonopolyDealGame(session);
    monopolyDealStartAfterWagers(game);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealBankCard(sessionId: string, participantId: string, cardId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealBankCard(game, participantId, cardId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealUndoBank(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealUndoBank(game, participantId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealLayProperty(
    sessionId: string,
    participantId: string,
    cardId: string,
    color?: import("../../shared/monopolyDealData").PropertyColor
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    if (color) {
      monopolyDealLayProperty(game, participantId, cardId, color);
    } else {
      monopolyDealLayPropertyWithResolution(game, participantId, cardId);
    }
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealPlayAction(
    sessionId: string,
    participantId: string,
    cardId: string,
    options?: {
      doubleRentCardId?: string;
      targetId?: string;
      rentColor?: import("../../shared/monopolyDealData").PropertyColor;
      propertyColor?: import("../../shared/monopolyDealData").PropertyColor;
      cardInstanceId?: string;
    }
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealPlayAction(game, participantId, cardId, options);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealFlipWild(
    sessionId: string,
    participantId: string,
    instanceId: string,
    propertyColor: import("../../shared/monopolyDealData").PropertyColor,
    newColor: import("../../shared/monopolyDealData").PropertyColor
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealFlipWild(game, participantId, instanceId, propertyColor, newColor);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealMoveWild(
    sessionId: string,
    participantId: string,
    instanceId: string,
    fromColor: import("../../shared/monopolyDealData").PropertyColor,
    toColor: import("../../shared/monopolyDealData").PropertyColor
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealMoveWild(game, participantId, instanceId, fromColor, toColor);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealRespondJustSayNo(
    sessionId: string,
    participantId: string,
    useCardId: string | null
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealRespondJustSayNo(game, participantId, useCardId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealExtendJustSayNo(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealExtendJustSayNo(game, participantId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealExpireJustSayNo(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealExpireJustSayNo(game, participantId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealSubmitPayment(
    sessionId: string,
    participantId: string,
    cards: import("../../shared/monopolyDealLogic").PaymentCardRef[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealSubmitPayment(game, participantId, cards);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealSelectTarget(
    sessionId: string,
    participantId: string,
    payload: {
      targetId?: string;
      propertyColor?: import("../../shared/monopolyDealData").PropertyColor;
      cardInstanceId?: string;
    }
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealSelectTarget(game, participantId, payload);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealCancelResolution(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealCancelResolution(game, participantId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealSelectRentColor(
    sessionId: string,
    participantId: string,
    color: import("../../shared/monopolyDealData").PropertyColor,
    targetId?: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealSelectRentColor(game, participantId, color, targetId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealSelectWildColor(
    sessionId: string,
    participantId: string,
    color: import("../../shared/monopolyDealData").PropertyColor
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealSelectWildColor(game, participantId, color);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealForcedDealPickMine(
    sessionId: string,
    participantId: string,
    cardInstanceId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealForcedDealPickMine(game, participantId, cardInstanceId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealDiscard(sessionId: string, participantId: string, cardIds: string[]): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealDiscard(game, participantId, cardIds);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealEndTurn(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getMonopolyDealGame(session);
    monopolyDealEndTurn(game, participantId);
    await this.monopolyDealPersist(session);
  }

  public async monopolyDealForceEndTurn(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    const participant = session.participants.find((p) => p.id === participantId);
    if (!participant?.isHost) {
      throw new Error("Only the host can end the current turn.");
    }
    const game = this.getMonopolyDealGame(session);
    monopolyDealForceEndTurn(game);
    await this.monopolyDealPersist(session);
  }

  private splendorMaybeApplyScores(session: SessionInternal, game: SplendorGameInternal): void {
    if (game.status !== "finished" || game.scoresApplied || !game.winnerParticipantIds?.length) {
      return;
    }
    const pts = Math.max(0, activeParticipants(session).length - 1);
    for (const winnerId of game.winnerParticipantIds) {
      const winner = session.participants.find((p) => p.id === winnerId);
      if (winner) {
        winner.score += pts;
      }
    }
    game.scoresApplied = true;
  }

  private getSplendorGame(session: SessionInternal): SplendorGameInternal {
    const g = session.games[0];
    if (g?.type !== "splendor") {
      throw new Error("Splendor is not active.");
    }
    return g;
  }

  private async splendorPersist(session: SessionInternal): Promise<void> {
    const game = this.getSplendorGame(session);
    this.splendorMaybeApplyScores(session, game);
    await this.persist();
  }

  public async splendorTakeDifferentGems(
    sessionId: string,
    participantId: string,
    colors: import("../../shared/splendorData").SplendorGemColor[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getSplendorGame(session);
    splendorTakeDifferentGems(game, participantId, colors);
    await this.splendorPersist(session);
  }

  public async splendorTakeSameGems(
    sessionId: string,
    participantId: string,
    color: import("../../shared/splendorData").SplendorGemColor
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getSplendorGame(session);
    splendorTakeSameGems(game, participantId, color);
    await this.splendorPersist(session);
  }

  public async splendorReserveCard(
    sessionId: string,
    participantId: string,
    source: "market" | "deck",
    tier: import("../../shared/splendorData").SplendorTier,
    cardId?: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getSplendorGame(session);
    splendorReserveCard(game, participantId, source, tier, cardId);
    await this.splendorPersist(session);
  }

  public async splendorBuyCard(
    sessionId: string,
    participantId: string,
    source: "market" | "reserved",
    cardId: string,
    tier?: import("../../shared/splendorData").SplendorTier,
    payment?: import("../../shared/splendorLogic").SplendorTokenCounts
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getSplendorGame(session);
    splendorBuyCard(game, participantId, source, cardId, tier, payment);
    await this.splendorPersist(session);
  }

  public async splendorReturnTokens(
    sessionId: string,
    participantId: string,
    tokens: import("../../shared/splendorLogic").SplendorTokenCounts
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getSplendorGame(session);
    splendorReturnTokens(game, participantId, tokens);
    await this.splendorPersist(session);
  }

  public async splendorChooseNoble(
    sessionId: string,
    participantId: string,
    nobleId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = this.getSplendorGame(session);
    splendorChooseNoble(game, participantId, nobleId);
    await this.splendorPersist(session);
  }

  private clearFriendlyFeudTimer(sessionId: string): void {
    const existing = this.friendlyFeudResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.friendlyFeudResolveTimers.delete(sessionId);
    }
  }

  private scheduleFriendlyFeudAnswerDeadline(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (
      game?.type !== "friendlyFeud"
      || game.status !== "faceOff"
      || !game.answeringParticipantId
      || typeof game.answerEndsAt !== "number"
    ) {
      return;
    }
    this.clearFriendlyFeudTimer(sessionId);
    const delay = Math.max(0, game.answerEndsAt - Date.now());
    const timer = setTimeout(() => {
      void this.friendlyFeudAnswerTimedOut(sessionId).catch(() => {});
    }, delay);
    this.friendlyFeudResolveTimers.set(sessionId, timer);
  }

  private syncFriendlyFeudTimers(session: SessionInternal): void {
    const game = session.games[0];
    this.clearFriendlyFeudTimer(session.sessionId);
    if (
      game?.type === "friendlyFeud"
      && game.status === "faceOff"
      && game.answeringParticipantId
      && typeof game.answerEndsAt === "number"
    ) {
      this.scheduleFriendlyFeudAnswerDeadline(session.sessionId);
    }
  }

  private async friendlyFeudAnswerTimedOut(sessionId: string): Promise<void> {
    let session: SessionInternal;
    try {
      session = this.getSessionOrThrow(sessionId);
    } catch {
      return;
    }
    const game = session.games[0];
    if (game?.type !== "friendlyFeud" || game.status !== "faceOff" || !game.answeringParticipantId) {
      return;
    }
    if (typeof game.answerEndsAt === "number" && Date.now() + 25 < game.answerEndsAt) {
      this.scheduleFriendlyFeudAnswerDeadline(sessionId);
      return;
    }
    friendlyFeudFaceOffTimeout(game);
    await this.friendlyFeudPersist(session);
    this.onSessionUpdated?.(sessionId);
  }

  /** Friday Fusion points: +1 each to the round-winning team (Family Feud board points stay on teamScores). */
  private applyFriendlyFeudRoundScores(session: SessionInternal, game: FriendlyFeudGameInternal): void {
    if (game.status !== "roundReveal" || game.roundScoresApplied || !game.awardedTeam) {
      return;
    }
    const teamIds = game.awardedTeam === "A" ? game.teamAIds : game.teamBIds;
    for (const pid of teamIds) {
      const participant = session.participants.find((p) => p.id === pid);
      if (participant) {
        participant.score += FRIENDLY_FEUD_ROUND_WIN_FF_POINTS;
      }
    }
    game.roundScoresApplied = true;
  }

  /** Friday Fusion points: +2 each to members of the game-winning team(s). */
  private applyFriendlyFeudGameScores(session: SessionInternal, game: FriendlyFeudGameInternal): void {
    if (game.status !== "finished" || game.gameScoresApplied) {
      return;
    }
    const winners = game.winnerTeams && game.winnerTeams.length > 0
      ? game.winnerTeams
      : pickFriendlyFeudWinners(game.teamScores);
    for (const team of winners) {
      const teamIds = team === "A" ? game.teamAIds : game.teamBIds;
      for (const pid of teamIds) {
        const participant = session.participants.find((p) => p.id === pid);
        if (participant) {
          participant.score += FRIENDLY_FEUD_GAME_WIN_FF_POINTS;
        }
      }
    }
    game.gameScoresApplied = true;
  }

  private async friendlyFeudPersist(session: SessionInternal): Promise<void> {
    const game = session.games[0];
    if (game?.type === "friendlyFeud") {
      this.applyFriendlyFeudRoundScores(session, game);
      this.applyFriendlyFeudGameScores(session, game);
      this.syncFriendlyFeudTimers(session);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async friendlyFeudSetTeams(
    sessionId: string,
    participantId: string,
    teamAIds: string[],
    teamBIds: string[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "friendlyFeud" || game.status !== "teamSetup") {
      throw new Error("Teams can only be set during Friendly Feud setup.");
    }
    validateFriendlyFeudTeamRoster(session, teamAIds, teamBIds);
    game.teamAIds = [...teamAIds];
    game.teamBIds = [...teamBIds];
    await this.friendlyFeudPersist(session);
  }

  public async friendlyFeudBeginPlay(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "friendlyFeud" || game.status !== "teamSetup") {
      throw new Error("Friendly Feud can only begin from team setup.");
    }
    validateFriendlyFeudTeamRoster(session, game.teamAIds, game.teamBIds);
    beginFriendlyFeudPlay(game);
    await this.friendlyFeudPersist(session);
  }

  public async friendlyFeudBuzz(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "friendlyFeud") {
      throw new Error("Friendly Feud is not active.");
    }
    friendlyFeudBuzz(game, participantId);
    await this.friendlyFeudPersist(session);
  }

  public async friendlyFeudSubmitGuess(
    sessionId: string,
    participantId: string,
    guess: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "friendlyFeud") {
      throw new Error("Friendly Feud is not active.");
    }
    friendlyFeudSubmitGuess(game, participantId, guess);
    await this.friendlyFeudPersist(session);
  }

  public async friendlyFeudContinue(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "friendlyFeud" || game.status !== "roundReveal") {
      throw new Error("Continue is only available after a Friendly Feud round ends.");
    }
    advanceFriendlyFeudAfterReveal(game);
    await this.friendlyFeudPersist(session);
  }

  private applyWheelOfFortuneSessionScores(session: SessionInternal, game: WheelOfFortuneGameInternal): void {
    if (game.status !== "finished") {
      return;
    }
    applyWheelOfFortuneScores(
      game,
      (participantId, points) => {
        const participant = session.participants.find((p) => p.id === participantId);
        if (participant) {
          participant.score += points;
        }
      },
      activeParticipants(session).length
    );
  }

  private clearWheelOfFortuneTimer(sessionId: string): void {
    const existing = this.wheelOfFortuneResolveTimers.get(sessionId);
    if (existing) {
      clearTimeout(existing);
      this.wheelOfFortuneResolveTimers.delete(sessionId);
    }
  }

  private scheduleWheelOfFortuneSpinSettle(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (!session || game?.type !== "wheelOfFortune" || game.status !== "spinning" || !game.spinEndsAt) {
      return;
    }
    this.clearWheelOfFortuneTimer(sessionId);
    const delay = Math.max(0, game.spinEndsAt - Date.now());
    const timer = setTimeout(() => {
      void this.wheelOfFortuneSpinTimedOut(sessionId).catch(() => {});
    }, delay);
    this.wheelOfFortuneResolveTimers.set(sessionId, timer);
  }

  private scheduleWheelOfFortuneBonusDeadline(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (!session || game?.type !== "wheelOfFortune" || game.status !== "bonusSolve" || !game.bonusEndsAt) {
      return;
    }
    this.clearWheelOfFortuneTimer(sessionId);
    const delay = Math.max(0, game.bonusEndsAt - Date.now());
    const timer = setTimeout(() => {
      void this.wheelOfFortuneBonusTimedOut(sessionId).catch(() => {});
    }, delay);
    this.wheelOfFortuneResolveTimers.set(sessionId, timer);
  }

  private async wheelOfFortuneSpinTimedOut(sessionId: string): Promise<void> {
    this.clearWheelOfFortuneTimer(sessionId);
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (!session || game?.type !== "wheelOfFortune" || game.status !== "spinning") {
      return;
    }
    settleWheelSpin(game);
    await this.wheelOfFortunePersist(session);
  }

  private async wheelOfFortuneBonusTimedOut(sessionId: string): Promise<void> {
    this.clearWheelOfFortuneTimer(sessionId);
    const session = this.sessions.get(sessionId);
    const game = session?.games[0];
    if (!session || game?.type !== "wheelOfFortune" || game.status !== "bonusSolve") {
      return;
    }
    bonusTimedOut(game);
    this.applyWheelOfFortuneSessionScores(session, game);
    await this.wheelOfFortunePersist(session);
  }

  private async wheelOfFortunePersist(session: SessionInternal): Promise<void> {
    const game = session.games[0];
    if (game?.type === "wheelOfFortune") {
      this.applyWheelOfFortuneSessionScores(session, game);
      if (game.status === "spinning") {
        this.scheduleWheelOfFortuneSpinSettle(session.sessionId);
      } else if (game.status === "bonusSolve") {
        this.scheduleWheelOfFortuneBonusDeadline(session.sessionId);
      } else {
        this.clearWheelOfFortuneTimer(session.sessionId);
      }
    }
    session.updatedAt = Date.now();
    await this.persist();
    this.onSessionUpdated?.(session.sessionId);
  }

  public async wheelOfFortuneSetPuzzles(
    sessionId: string,
    participantId: string,
    puzzles: { category: string; answer: string }[]
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune" || game.status !== "setup") {
      throw new Error("Custom puzzles can only be set during Wheel of Fortune setup.");
    }
    setWheelOfFortunePuzzles(game, normalizeCustomPuzzles(puzzles));
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneSpin(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    startWheelSpin(game, participantId);
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneCallConsonant(
    sessionId: string,
    participantId: string,
    letter: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    callConsonant(game, participantId, letter);
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneBuyVowel(
    sessionId: string,
    participantId: string,
    letter: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    buyVowel(game, participantId, letter);
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneSolve(sessionId: string, participantId: string, guess: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    solvePuzzle(game, participantId, guess);
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneUseFreeSpin(
    sessionId: string,
    participantId: string,
    use: boolean
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    respondFreeSpin(game, participantId, use);
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneBonusPickLetters(
    sessionId: string,
    participantId: string,
    consonants: string[],
    vowel: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    bonusPickLetters(game, participantId, consonants, vowel);
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneBonusSolve(
    sessionId: string,
    participantId: string,
    guess: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    bonusSolve(game, participantId, guess);
    await this.wheelOfFortunePersist(session);
  }

  public async wheelOfFortuneContinue(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "wheelOfFortune") {
      throw new Error("Wheel of Fortune is not active.");
    }
    if (game.status === "playing" && game.phase === "roundSolved") {
      // Any active player (or host) can advance after a solve.
      continueAfterRound(game);
      await this.wheelOfFortunePersist(session);
      return;
    }
    throw new Error("Nothing to continue.");
  }

  private applyTrivialPursuitSessionScores(
    session: SessionInternal,
    game: TrivialPursuitGameInternal
  ): void {
    if (game.status !== "finished") {
      return;
    }
    applyTrivialPursuitScores(
      game,
      (participantId, points) => {
        const participant = session.participants.find((p) => p.id === participantId);
        if (participant) {
          participant.score += points;
        }
      },
      activeParticipants(session).length
    );
  }

  private async trivialPursuitPersist(session: SessionInternal): Promise<void> {
    const game = session.games[0];
    if (game?.type === "trivialPursuit") {
      this.applyTrivialPursuitSessionScores(session, game);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async trivialPursuitRoll(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpRoll(game, participantId);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitMove(
    sessionId: string,
    participantId: string,
    spaceId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpMove(game, participantId, spaceId);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitShowQuestion(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpShowQuestion(game, participantId);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitRequestChoices(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpRequestChoices(game, participantId);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitStartClock(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpStartClock(game, participantId);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitReveal(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpReveal(game, participantId);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitJudge(
    sessionId: string,
    participantId: string,
    correct: boolean
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpJudge(game, participantId, correct);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitChooseFinalCategory(
    sessionId: string,
    participantId: string,
    category: TrivialPursuitCategory
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpChooseFinalCategory(game, participantId, category);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitRelaxExactCenterRoll(
    sessionId: string,
    participantId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    if (!session.participants.some((p) => p.id === participantId && p.isHost)) {
      throw new Error("Only the host can change the center roll rule.");
    }
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpRelaxExactCenterRoll(game);
    await this.trivialPursuitPersist(session);
  }

  public async trivialPursuitRetryQuestion(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "trivialPursuit") {
      throw new Error("Trivial Pursuit is not active.");
    }
    tpRetryQuestion(game, participantId);
    await this.trivialPursuitPersist(session);
  }

  private applyCodenamesScores(session: SessionInternal, game: CodenamesGameInternal): void {
    if (game.status !== "finished" || game.scoresApplied || !game.winner) {
      return;
    }
    const teamIds = game.winner === "red" ? game.redIds : game.blueIds;
    for (const pid of teamIds) {
      const participant = session.participants.find((p) => p.id === pid);
      if (participant) {
        participant.score += game.winnerPoints;
      }
    }
    game.scoresApplied = true;
  }

  private async codenamesPersist(session: SessionInternal): Promise<void> {
    const game = session.games[0];
    if (game?.type === "codenames") {
      this.applyCodenamesScores(session, game);
    }
    session.updatedAt = Date.now();
    await this.persist();
  }

  public async codenamesSetRoster(
    sessionId: string,
    participantId: string,
    redIds: string[],
    blueIds: string[],
    redCodeMasterId: string,
    blueCodeMasterId: string
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "codenames" || game.status !== "teamSetup") {
      throw new Error("Teams can only be set during Codenames setup.");
    }
    codenamesSetRoster(game, {
      activeIds: activeParticipants(session).map((p) => p.id),
      redIds,
      blueIds,
      redCodeMasterId,
      blueCodeMasterId
    });
    await this.codenamesPersist(session);
  }

  public async codenamesBeginPlay(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "codenames" || game.status !== "teamSetup") {
      throw new Error("Codenames can only be started from team setup.");
    }
    codenamesBeginPlay(
      game,
      activeParticipants(session).map((p) => p.id)
    );
    await this.codenamesPersist(session);
  }

  public async codenamesGiveClue(
    sessionId: string,
    participantId: string,
    word: string,
    count: number | "unlimited"
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "codenames") {
      throw new Error("Codenames is not active.");
    }
    codenamesGiveClue(game, participantId, word, count);
    await this.codenamesPersist(session);
  }

  public async codenamesSelect(
    sessionId: string,
    participantId: string,
    cardId: string | null
  ): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "codenames") {
      throw new Error("Codenames is not active.");
    }
    codenamesSelect(game, participantId, cardId);
    await this.codenamesPersist(session);
  }

  public async codenamesGuess(sessionId: string, participantId: string, cardId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "codenames") {
      throw new Error("Codenames is not active.");
    }
    codenamesGuess(game, participantId, cardId);
    await this.codenamesPersist(session);
  }

  public async codenamesEndTurn(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "codenames") {
      throw new Error("Codenames is not active.");
    }
    codenamesEndTurn(game, participantId);
    await this.codenamesPersist(session);
  }

  public async codenamesNewBoard(sessionId: string, participantId: string): Promise<void> {
    const session = this.getSessionOrThrow(sessionId);
    assertHost(session, participantId);
    assertParticipantActiveForGameplay(session, participantId);
    const game = session.games[0];
    if (game?.type !== "codenames") {
      throw new Error("Codenames is not active.");
    }
    this.applyCodenamesScores(session, game);
    codenamesNewBoard(game);
    await this.codenamesPersist(session);
  }
}

export const createSessionService = (): SessionService => {
  const dataDir = process.env.DATA_DIR ?? "./data";
  const store = new FileStore<PersistedState>(`${dataDir}/sessions.json`);
  return new SessionService(store, createTriviaQuestionLoader(), dataDir);
};
