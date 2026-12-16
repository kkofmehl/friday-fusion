import { z } from "zod";

export const gameTypeSchema = z.enum([
  "hangman",
  "twoTruthsLie",
  "trivia",
  "wouldYouRather",
  "icebreaker",
  "guessWhoSaidIt",
  "guessTheImage",
  "twentyQuestions",
  "captionThis",
  "pictionary",
  "applesToApples",
  "uno",
  "bs",
  "madlibs",
  "catchPhrase",
  "taboo",
  "yahtzee",
  "scattergories",
  "storyBuilder",
  "memory",
  "wordle",
  "monopolyDeal",
  "splendor",
  "friendlyFeud",
  "badAdvice",
  "wheelOfFortune",
  "trivialPursuit",
  "typeRace",
  "codenames",
  "clue"
]);
export type GameType = z.infer<typeof gameTypeSchema>;

/** Max games a non-host guest can mark as wanting to play in the lobby. */
export const MAX_LOBBY_GAME_PREFERENCES = 3;

export const participantSchema = z.object({
  id: z.string(),
  displayName: z.string().min(1),
  score: z.number().int(),
  isHost: z.boolean(),
  /** When false, the player stays in the session but cannot take part in games. */
  isActive: z.boolean().optional().default(true),
  hasProfile: z.boolean().optional(),
  avatar: z.lazy(() => profileAvatarViewSchema).optional()
});
export type Participant = z.infer<typeof participantSchema>;

export const hangmanModeSchema = z.enum(["team", "turns"]);
export type HangmanMode = z.infer<typeof hangmanModeSchema>;

export const hangmanActivitySchema = z.object({
  kind: z.enum(["letterCorrect", "letterWrong", "solveAttempt", "solveCancelled"]),
  participantId: z.string(),
  letter: z.string().length(1).nullable(),
  createdAt: z.number().int()
});
export type HangmanActivity = z.infer<typeof hangmanActivitySchema>;

export const hangmanStateSchema = z.object({
  puzzleCreatorId: z.string(),
  maskedWord: z.string(),
  guessedLetters: z.array(z.string()),
  wrongGuessCount: z.number().int().nonnegative(),
  maxWrongGuesses: z.number().int().positive(),
  status: z.enum(["waitingForWord", "inProgress", "won", "lost"]),
  revealedWord: z.string().nullable().optional(),
  mode: hangmanModeSchema,
  currentTurnId: z.string().nullable(),
  activeSolverId: z.string().nullable(),
  activityLog: z.array(hangmanActivitySchema)
});
export type HangmanState = z.infer<typeof hangmanStateSchema>;

export const ttlPromptSchema = z.object({
  presenterId: z.string(),
  statements: z.array(z.string()),
  revealed: z.boolean()
});

export const twoTruthsStateSchema = z.object({
  submissions: z.record(
    z.string(),
    z.object({
      statements: z.array(z.string()).length(3),
      lieIndex: z.number().int().min(0).max(2)
    })
  ),
  currentPresenterId: z.string().nullable(),
  votes: z.record(z.string(), z.number().int().min(0).max(2)),
  status: z.enum(["collecting", "voting", "revealed", "finished"])
});
export type TwoTruthsState = z.infer<typeof twoTruthsStateSchema>;

export const triviaQuestionSchema = z.object({
  id: z.string(),
  category: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  question: z.string(),
  options: z.array(z.string()).length(4),
  correctAnswer: z.string()
});
export type TriviaQuestion = z.infer<typeof triviaQuestionSchema>;

export const triviaDifficultySchema = z.enum(["easy", "medium", "hard"]);
export type TriviaDifficulty = z.infer<typeof triviaDifficultySchema>;

export const triviaCategoryModeSchema = z.enum(["all", "single"]);
export type TriviaCategoryMode = z.infer<typeof triviaCategoryModeSchema>;

export const triviaPowerUpKindSchema = z.enum([
  "google",
  "fiftyFifty",
  "swap",
  "block",
  "poison",
  "plusOne"
]);
export type TriviaPowerUpKind = z.infer<typeof triviaPowerUpKindSchema>;

export const triviaUsePowerUpPayloadSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("google") }),
  z.object({ kind: z.literal("fiftyFifty") }),
  z.object({ kind: z.literal("swap"), categoryId: z.number().int().positive() }),
  z.object({ kind: z.literal("block"), targetParticipantId: z.string().min(1) }),
  z.object({ kind: z.literal("poison") }),
  z.object({ kind: z.literal("plusOne") })
]);
export type TriviaUsePowerUpPayload = z.infer<typeof triviaUsePowerUpPayloadSchema>;

export const triviaGoogleCardSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("result"),
    title: z.string(),
    link: z.string(),
    snippet: z.string()
  }),
  z.object({
    kind: z.literal("browser"),
    message: z.string(),
    searchUrl: z.string()
  })
]);
export type TriviaGoogleCard = z.infer<typeof triviaGoogleCardSchema>;

export const triviaScoreEffectSchema = z.object({
  kind: z.enum(["plus", "minus", "blocked", "none", "lostTriviaPoints"]),
  points: z.number().int().nonnegative()
});
export type TriviaScoreEffect = z.infer<typeof triviaScoreEffectSchema>;

export const triviaMyPowerUpsSchema = z.object({
  usesRemaining: z.number().int().min(0).max(3),
  usedKinds: z.array(triviaPowerUpKindSchema),
  usedOnThisQuestion: z.boolean(),
  hiddenOptions: z.array(z.string()),
  googleCard: triviaGoogleCardSchema.nullable(),
  plusOneActive: z.boolean()
});
export type TriviaMyPowerUps = z.infer<typeof triviaMyPowerUpsSchema>;

export const triviaBlockSchema = z.object({
  blockerId: z.string(),
  targetId: z.string()
});
export type TriviaBlock = z.infer<typeof triviaBlockSchema>;

export const triviaPoisonRevealSchema = z.object({
  poisonerId: z.string()
});
export type TriviaPoisonReveal = z.infer<typeof triviaPoisonRevealSchema>;

export const triviaRoundConfigSchema = z
  .object({
    totalQuestions: z.number().int().positive(),
    categoryMode: triviaCategoryModeSchema,
    categoryId: z.number().int().positive().optional(),
    difficulties: z.array(triviaDifficultySchema).min(1),
    powerUpsEnabled: z.boolean().default(false)
  })
  .superRefine((value, ctx) => {
    if (value.categoryMode === "single" && typeof value.categoryId !== "number") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["categoryId"],
        message: "categoryId is required when categoryMode is single."
      });
    }
  });
export type TriviaRoundConfig = z.infer<typeof triviaRoundConfigSchema>;

export const triviaLoadingSchema = z.object({
  totalCalls: z.number().int().positive(),
  completedCalls: z.number().int().nonnegative(),
  message: z.string()
});
export type TriviaLoadingState = z.infer<typeof triviaLoadingSchema>;

export const triviaCategorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string()
});
export type TriviaCategory = z.infer<typeof triviaCategorySchema>;

export const triviaStateSchema = z.object({
  questionIndex: z.number().int().nonnegative(),
  totalQuestions: z.number().int().positive(),
  activeQuestion: triviaQuestionSchema.nullable(),
  answers: z.record(z.string(), z.string()),
  loading: triviaLoadingSchema.nullable(),
  status: z.enum(["idle", "loading", "questionOpen", "questionClosed", "finished"]),
  powerUpsEnabled: z.boolean(),
  myPowerUps: triviaMyPowerUpsSchema.nullable(),
  blocks: z.array(triviaBlockSchema),
  poison: triviaPoisonRevealSchema.nullable(),
  scoreEffects: z.record(z.string(), triviaScoreEffectSchema)
});
export type TriviaState = z.infer<typeof triviaStateSchema>;

export const WOULD_YOU_RATHER_OPTION_MAX_CHARS = 180;

export const wouldYouRatherRoundConfigSchema = z.object({
  totalQuestions: z.number().int().positive(),
  allowParticipantSubmissions: z.boolean().default(false)
});
export type WouldYouRatherRoundConfig = z.infer<typeof wouldYouRatherRoundConfigSchema>;

export const wouldYouRatherChoiceSchema = z.enum(["optionA", "optionB", "pass"]);
export type WouldYouRatherChoice = z.infer<typeof wouldYouRatherChoiceSchema>;

export const wouldYouRatherPromptSchema = z.object({
  id: z.string(),
  optionA: z.string(),
  optionB: z.string(),
  source: z.enum(["library", "submitted"]).default("library"),
  submittedByParticipantId: z.string().nullable().default(null)
});
export type WouldYouRatherPrompt = z.infer<typeof wouldYouRatherPromptSchema>;

export const wouldYouRatherSubmissionSchema = z.object({
  id: z.string(),
  optionA: z.string(),
  optionB: z.string(),
  submittedByParticipantId: z.string()
});
export type WouldYouRatherSubmission = z.infer<typeof wouldYouRatherSubmissionSchema>;

export const wouldYouRatherResultsSchema = z.object({
  optionACount: z.number().int().nonnegative(),
  optionBCount: z.number().int().nonnegative(),
  passCount: z.number().int().nonnegative(),
  totalResponses: z.number().int().nonnegative()
});
export type WouldYouRatherResults = z.infer<typeof wouldYouRatherResultsSchema>;

export const wouldYouRatherStateSchema = z.object({
  status: z.enum(["questionOpen", "results", "finished"]),
  totalQuestions: z.number().int().positive(),
  questionIndex: z.number().int().nonnegative(),
  inSubmittedRound: z.boolean(),
  allowParticipantSubmissions: z.boolean(),
  activePrompt: wouldYouRatherPromptSchema.nullable(),
  answeredParticipantIds: z.array(z.string()),
  hasAnswered: z.boolean(),
  selectedChoice: wouldYouRatherChoiceSchema.nullable(),
  optionASelectedParticipantIds: z.array(z.string()),
  optionBSelectedParticipantIds: z.array(z.string()),
  results: wouldYouRatherResultsSchema.nullable(),
  pendingSubmissionsCount: z.number().int().nonnegative(),
  approvedSubmissionsRemaining: z.number().int().nonnegative(),
  hostPendingSubmissions: z.array(wouldYouRatherSubmissionSchema),
  hostApprovedSubmissions: z.array(wouldYouRatherSubmissionSchema)
});
export type WouldYouRatherState = z.infer<typeof wouldYouRatherStateSchema>;

export const icebreakerQuestionSchema = z.object({
  id: z.string(),
  text: z.string()
});
export type IcebreakerQuestion = z.infer<typeof icebreakerQuestionSchema>;

export const icebreakerRevealedEntrySchema = z.object({
  participantId: z.string(),
  text: z.string(),
  imageUrl: z.string().nullable()
});
export type IcebreakerRevealedEntry = z.infer<typeof icebreakerRevealedEntrySchema>;

/** Max length per line when players submit custom icebreaker questions. */
export const ICEBREAKER_PROMPT_MAX_CHARS = 400;

const icebreakerScaffoldSchema = z.object({
  questionIndex: z.number().int().nonnegative(),
  totalQuestions: z.number().int().positive(),
  activeQuestion: icebreakerQuestionSchema.nullable(),
  submittedParticipantIds: z.array(z.string()),
  revealed: z.array(icebreakerRevealedEntrySchema),
  usedQuestionIds: z.array(z.string())
});

export const icebreakerStateSchema = z.discriminatedUnion("status", [
  icebreakerScaffoldSchema.extend({
    status: z.literal("idle")
  }),
  icebreakerScaffoldSchema.extend({
    status: z.literal("gatheringPrompts"),
    promptsPerParticipant: z.number().int().min(1).max(5),
    submittedPromptParticipantIds: z.array(z.string())
  }),
  icebreakerScaffoldSchema.extend({
    status: z.literal("collecting")
  }),
  icebreakerScaffoldSchema.extend({
    status: z.literal("revealing")
  }),
  icebreakerScaffoldSchema.extend({
    status: z.literal("finished")
  })
]);
export type IcebreakerState = z.infer<typeof icebreakerStateSchema>;

export const icebreakerRoundConfigSchema = z.object({
  totalQuestions: z.number().int().positive()
});
export type IcebreakerRoundConfig = z.infer<typeof icebreakerRoundConfigSchema>;

/** Same shape as icebreaker: host picks how many stock prompts to play. */
export const guessWhoSaidItRoundConfigSchema = icebreakerRoundConfigSchema;
export type GuessWhoSaidItRoundConfig = z.infer<typeof guessWhoSaidItRoundConfigSchema>;

export const guessWhoSaidItAnswerSlotSchema = z.object({
  slotId: z.string(),
  text: z.string(),
  imageUrl: z.string().nullable()
});
export type GuessWhoSaidItAnswerSlot = z.infer<typeof guessWhoSaidItAnswerSlotSchema>;

export const guessWhoSaidItVotingPromptSchema = z.object({
  question: icebreakerQuestionSchema,
  slots: z.array(guessWhoSaidItAnswerSlotSchema)
});
export type GuessWhoSaidItVotingPrompt = z.infer<typeof guessWhoSaidItVotingPromptSchema>;

/** One voter's outcome row for a single answer slot (prompt reveal phase). */
export const guessWhoSaidItRevealRowSchema = z.object({
  slotId: z.string(),
  guessedParticipantId: z.string(),
  actualAuthorId: z.string(),
  correct: z.boolean(),
  pointsEarned: z.number().int().nonnegative()
});
export type GuessWhoSaidItRevealRow = z.infer<typeof guessWhoSaidItRevealRowSchema>;

export const guessWhoSaidItPromptRevealSchema = z.object({
  question: icebreakerQuestionSchema,
  revealedAnswers: z.array(
    z.object({
      slotId: z.string(),
      authorId: z.string(),
      text: z.string(),
      imageUrl: z.string().nullable()
    })
  ),
  byVoter: z.array(
    z.object({
      voterId: z.string(),
      rows: z.array(guessWhoSaidItRevealRowSchema),
      pointsThisPrompt: z.number().int().nonnegative()
    })
  )
});
export type GuessWhoSaidItPromptReveal = z.infer<typeof guessWhoSaidItPromptRevealSchema>;

const guessWhoSaidItRoundFieldsSchema = z.object({
  questionIndex: z.number().int().nonnegative(),
  totalQuestions: z.number().int().positive(),
  activeQuestion: icebreakerQuestionSchema.nullable(),
  submittedParticipantIds: z.array(z.string()),
  usedQuestionIds: z.array(z.string())
});

export const guessWhoSaidItStateSchema = z.discriminatedUnion("status", [
  guessWhoSaidItRoundFieldsSchema.extend({
    status: z.literal("idle")
  }),
  guessWhoSaidItRoundFieldsSchema.extend({
    status: z.literal("collecting")
  }),
  guessWhoSaidItRoundFieldsSchema.extend({
    status: z.literal("votingReady")
  }),
  z.object({
    status: z.literal("voting"),
    usedQuestionIds: z.array(z.string()),
    currentQuestionIndex: z.number().int().nonnegative(),
    totalQuestions: z.number().int().positive(),
    prompt: guessWhoSaidItVotingPromptSchema,
    votedParticipantIds: z.array(z.string()),
    allVotesIn: z.boolean(),
    hasVoted: z.boolean()
  }),
  z.object({
    status: z.literal("promptReveal"),
    usedQuestionIds: z.array(z.string()),
    currentQuestionIndex: z.number().int().nonnegative(),
    totalQuestions: z.number().int().positive(),
    reveal: guessWhoSaidItPromptRevealSchema
  }),
  z.object({
    status: z.literal("roundSummary"),
    usedQuestionIds: z.array(z.string()),
    totalQuestions: z.number().int().positive(),
    standings: z.array(
      z.object({
        participantId: z.string(),
        correctGuesses: z.number().int().nonnegative()
      })
    )
  })
]);
export type GuessWhoSaidItState = z.infer<typeof guessWhoSaidItStateSchema>;

export const guessTheImageResultEntrySchema = z.object({
  participantId: z.string(),
  choiceDisplayIndex: z.number().int().min(0).max(3).nullable(),
  correct: z.boolean(),
  elapsedMs: z.number().int().nullable(),
  pointsAwarded: z.number().int()
});
export type GuessTheImageResultEntry = z.infer<typeof guessTheImageResultEntrySchema>;

const guessTheImageEveryonePeerSchema = z.object({
  participantId: z.string(),
  configured: z.boolean()
});

const guessTheImageEveryoneMySetupSchema = z.object({
  imageUrl: z.string().nullable(),
  descriptions: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  revealDurationMs: z.number().int().positive(),
  configured: z.boolean()
});

export const guessTheImageStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("setup"),
    /** `single`: one designated player prepares. `everyone`: each player saves their own setup; host picks whose image to play. */
    setupMode: z.enum(["single", "everyone"]),
    setupParticipantId: z.string(),
    /** Everyone mode: after a finished round, host chose "next image" — saved setups are reused without a full prep wave. */
    everyoneBetweenRounds: z.boolean(),
    /** Everyone mode: host chooses which saved setup becomes the round (required before start). */
    selectedRoundParticipantId: z.string().nullable(),
    everyonePeers: z.array(guessTheImageEveryonePeerSchema),
    /** Per-viewer: only the socket recipient's own draft (null on HTTP snapshot). */
    everyoneMySetup: guessTheImageEveryoneMySetupSchema.nullable(),
    everyoneAllConfigured: z.boolean(),
    /** Single mode: shared draft. In everyone mode, placeholders — use everyoneMySetup for your own. */
    imageUrl: z.string().nullable(),
    descriptions: z.array(z.string()).length(4),
    correctIndex: z.number().int().min(0).max(3),
    revealDurationMs: z.number().int().positive(),
    configured: z.boolean()
  }),
  z.object({
    status: z.literal("playing"),
    setupParticipantId: z.string(),
    imageUrl: z.string(),
    options: z.array(z.string()).length(4),
    roundStartedAt: z.number().int(),
    revealDurationMs: z.number().int().positive(),
    submittedParticipantIds: z.array(z.string())
  }),
  z.object({
    status: z.literal("finished"),
    /** Present for Guess the image finished state (distinguishes everyone vs single post-round actions). */
    setupMode: z.enum(["single", "everyone"]),
    setupParticipantId: z.string(),
    /** Present while the results screen is shown; cleared when the host starts the next setup flow. */
    imageUrl: z.string().nullable(),
    options: z.array(z.string()).length(4),
    correctDisplayIndex: z.number().int().min(0).max(3),
    results: z.array(guessTheImageResultEntrySchema),
    revealDurationMs: z.number().int().positive(),
    roundStartedAt: z.number().int(),
    /** Everyone mode only: lets players save the next setup while the host still shows this round’s summary image. */
    everyoneBetweenRounds: z.boolean().optional(),
    selectedRoundParticipantId: z.string().nullable().optional(),
    everyonePeers: z.array(guessTheImageEveryonePeerSchema).optional(),
    everyoneMySetup: guessTheImageEveryoneMySetupSchema.nullable().optional(),
    everyoneAllConfigured: z.boolean().optional()
  })
]);
export type GuessTheImageState = z.infer<typeof guessTheImageStateSchema>;

/** Max length for the secret person/place/thing. */
export const TWENTY_QUESTIONS_ITEM_MAX_CHARS = 200;
/** Max length for a submitted question line. */
export const TWENTY_QUESTIONS_QUESTION_MAX_CHARS = 500;

export const twentyQuestionsLogEntrySchema = z.object({
  id: z.string(),
  participantId: z.string(),
  text: z.string(),
  askedAt: z.number().int(),
  /** `null` means the selector has not answered yet (only one such entry at a time). */
  answer: z.enum(["yes", "no"]).nullable()
});
export type TwentyQuestionsLogEntry = z.infer<typeof twentyQuestionsLogEntrySchema>;

export const twentyQuestionsFinishedLogEntrySchema = twentyQuestionsLogEntrySchema.extend({
  answer: z.enum(["yes", "no"])
});
export type TwentyQuestionsFinishedLogEntry = z.infer<typeof twentyQuestionsFinishedLogEntrySchema>;

export const twentyQuestionsStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("waitingForItem"),
    itemSelectorId: z.string(),
    maxQuestions: z.number().int().min(1).max(50)
  }),
  z.object({
    status: z.literal("playing"),
    itemSelectorId: z.string(),
    maxQuestions: z.number().int().min(1).max(50),
    questionsUsed: z.number().int().nonnegative(),
    currentAskerId: z.string(),
    questionLog: z.array(twentyQuestionsLogEntrySchema),
    questionDraft: z
      .object({
        participantId: z.string(),
        text: z.string()
      })
      .nullable()
  }),
  z.object({
    status: z.literal("finished"),
    itemSelectorId: z.string(),
    maxQuestions: z.number().int().min(1).max(50),
    questionsUsed: z.number().int().nonnegative(),
    outcome: z.enum(["team", "selector"]),
    revealedItem: z.string(),
    questionLog: z.array(twentyQuestionsFinishedLogEntrySchema)
  })
]);
export type TwentyQuestionsState = z.infer<typeof twentyQuestionsStateSchema>;

/** Max length for a submitted caption line. */
export const CAPTION_THIS_MAX_CHARS = 500;

export const captionThisCaptionEntrySchema = z.object({
  id: z.string(),
  authorId: z.string(),
  text: z.string()
});
export type CaptionThisCaptionEntry = z.infer<typeof captionThisCaptionEntrySchema>;

export const captionThisVoteTallySchema = z.object({
  entryId: z.string(),
  authorId: z.string(),
  text: z.string(),
  voteCount: z.number().int().nonnegative()
});
export type CaptionThisVoteTally = z.infer<typeof captionThisVoteTallySchema>;

export const captionThisStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("waitingForImage"),
    imageProviderId: z.string(),
    roundNumber: z.number().int().positive()
  }),
  z.object({
    status: z.literal("collectingCaptions"),
    imageProviderId: z.string(),
    imageUrl: z.string(),
    roundNumber: z.number().int().positive(),
    submittedCaptionParticipantIds: z.array(z.string()),
    allCaptionsIn: z.boolean()
  }),
  z.object({
    status: z.literal("voting"),
    imageProviderId: z.string(),
    imageUrl: z.string(),
    roundNumber: z.number().int().positive(),
    /** Shuffled; text only — use `myEntryId` to disable voting on your caption. */
    displayEntries: z.array(
      z.object({
        entryId: z.string(),
        text: z.string()
      })
    ),
    /** The caption entry authored by the viewing participant, if any. */
    myEntryId: z.string().nullable(),
    /** Who has cast a vote (choices hidden until results). */
    votedParticipantIds: z.array(z.string()),
    /** Whether the current viewer has voted yet. */
    hasVoted: z.boolean(),
    /** All participants have submitted a vote. */
    allVotesIn: z.boolean()
  }),
  z.object({
    status: z.literal("results"),
    imageProviderId: z.string(),
    imageUrl: z.string(),
    roundNumber: z.number().int().positive(),
    tallies: z.array(captionThisVoteTallySchema),
    winnerEntryIds: z.array(z.string())
  })
]);
export type CaptionThisState = z.infer<typeof captionThisStateSchema>;

export const BAD_ADVICE_MAX_CHARS = 500;
export const BAD_ADVICE_DEFAULT_ROUNDS = 5;
export const BAD_ADVICE_MAX_ROUNDS = 50;

export const badAdvicePromptSchema = z.object({
  id: z.string(),
  text: z.string()
});
export type BadAdvicePrompt = z.infer<typeof badAdvicePromptSchema>;

export const badAdviceVoteTallySchema = z.object({
  entryId: z.string(),
  authorId: z.string(),
  text: z.string(),
  voteCount: z.number().int().nonnegative()
});
export type BadAdviceVoteTally = z.infer<typeof badAdviceVoteTallySchema>;

export const badAdviceStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("collecting"),
    roundNumber: z.number().int().positive(),
    totalRounds: z.number().int().positive(),
    prompt: badAdvicePromptSchema,
    submittedParticipantIds: z.array(z.string()),
    allAdviceIn: z.boolean(),
    /** Viewer's submitted advice text, if any. */
    myAdvice: z.string().nullable()
  }),
  z.object({
    status: z.literal("voting"),
    roundNumber: z.number().int().positive(),
    totalRounds: z.number().int().positive(),
    prompt: badAdvicePromptSchema,
    displayEntries: z.array(
      z.object({
        entryId: z.string(),
        text: z.string()
      })
    ),
    myEntryId: z.string().nullable(),
    votedParticipantIds: z.array(z.string()),
    hasVoted: z.boolean(),
    allVotesIn: z.boolean()
  }),
  z.object({
    status: z.literal("results"),
    roundNumber: z.number().int().positive(),
    totalRounds: z.number().int().positive(),
    prompt: badAdvicePromptSchema,
    tallies: z.array(badAdviceVoteTallySchema),
    winnerEntryIds: z.array(z.string())
  }),
  z.object({
    status: z.literal("finished"),
    totalRounds: z.number().int().positive(),
    /** Last round's results for a closing summary. */
    lastPrompt: badAdvicePromptSchema.nullable(),
    tallies: z.array(badAdviceVoteTallySchema),
    winnerEntryIds: z.array(z.string())
  })
]);
export type BadAdviceState = z.infer<typeof badAdviceStateSchema>;

export const WHEEL_OF_FORTUNE_MIN_PLAYERS = 2;
export const WHEEL_OF_FORTUNE_ROUNDS = 4;
export const WHEEL_OF_FORTUNE_VOWEL_COST = 250;
export const WHEEL_OF_FORTUNE_BANK_FLOOR = 1_000;
export const WHEEL_OF_FORTUNE_BONUS_SOLVE_MS = 30_000;
export const WHEEL_OF_FORTUNE_BONUS_GIVEN_LETTERS = ["R", "S", "T", "L", "N", "E"] as const;

export const wheelOfFortunePuzzleSourceSchema = z.enum(["bank", "custom"]);
export type WheelOfFortunePuzzleSource = z.infer<typeof wheelOfFortunePuzzleSourceSchema>;

export const wheelOfFortunePuzzleInputSchema = z.object({
  category: z.string().min(1).max(40),
  answer: z.string().min(1).max(80)
});
export type WheelOfFortunePuzzleInput = z.infer<typeof wheelOfFortunePuzzleInputSchema>;

export const wheelOfFortunePhaseSchema = z.enum([
  "awaitingAction",
  "awaitingLetter",
  "freeSpinPrompt",
  "roundSolved"
]);
export type WheelOfFortunePhase = z.infer<typeof wheelOfFortunePhaseSchema>;

const wheelOfFortuneMoneyMaps = {
  playerOrder: z.array(z.string()),
  roundMoney: z.record(z.string(), z.number().int().nonnegative()),
  bankedMoney: z.record(z.string(), z.number().int().nonnegative()),
  freeSpinTokens: z.record(z.string(), z.number().int().nonnegative())
};

const wheelOfFortuneBoardFields = {
  roundIndex: z.number().int().min(1).max(WHEEL_OF_FORTUNE_ROUNDS),
  category: z.string(),
  maskedBoard: z.string(),
  usedLetters: z.array(z.string()),
  currentTurnId: z.string().nullable(),
  phase: wheelOfFortunePhaseSchema,
  pendingWedgeIndex: z.number().int().min(0).max(23).nullable(),
  lastOutcome: z.string().nullable(),
  ...wheelOfFortuneMoneyMaps
};

export const wheelOfFortuneStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("setup"),
    puzzleSource: wheelOfFortunePuzzleSourceSchema,
    playerOrder: z.array(z.string())
  }),
  z.object({
    status: z.literal("playing"),
    ...wheelOfFortuneBoardFields
  }),
  z.object({
    status: z.literal("spinning"),
    ...wheelOfFortuneBoardFields,
    spinStartedAt: z.number().int(),
    spinEndsAt: z.number().int(),
    targetWedgeIndex: z.number().int().min(0).max(23),
    finalRotationDeg: z.number()
  }),
  z.object({
    status: z.literal("bonusLetterPick"),
    category: z.string(),
    maskedBoard: z.string(),
    usedLetters: z.array(z.string()),
    bonusPlayerId: z.string(),
    ...wheelOfFortuneMoneyMaps,
    lastOutcome: z.string().nullable()
  }),
  z.object({
    status: z.literal("bonusSolve"),
    category: z.string(),
    maskedBoard: z.string(),
    usedLetters: z.array(z.string()),
    bonusPlayerId: z.string(),
    bonusEndsAt: z.number().int(),
    ...wheelOfFortuneMoneyMaps,
    lastOutcome: z.string().nullable()
  }),
  z.object({
    status: z.literal("finished"),
    category: z.string().nullable(),
    revealedBoard: z.string().nullable(),
    bonusPlayerId: z.string().nullable(),
    bonusSolved: z.boolean(),
    ...wheelOfFortuneMoneyMaps,
    lastOutcome: z.string().nullable()
  })
]);
export type WheelOfFortuneState = z.infer<typeof wheelOfFortuneStateSchema>;

export const trivialPursuitCategorySchema = z.enum([
  "geography",
  "history",
  "artsAndLiterature",
  "entertainment",
  "sportsAndLeisure",
  "scienceAndNature"
]);
export type TrivialPursuitCategoryContract = z.infer<typeof trivialPursuitCategorySchema>;

export const trivialPursuitPhaseSchema = z.enum([
  "rolling",
  "choosingMove",
  "reading",
  "judging",
  "choosingFinalCategory",
  "finished"
]);
export type TrivialPursuitPhase = z.infer<typeof trivialPursuitPhaseSchema>;

/** Classic: wedge only at HQ. Fast: any correct answer for a missing category. */
export const trivialPursuitWedgeModeSchema = z.enum(["classic", "fast"]);
export type TrivialPursuitWedgeMode = z.infer<typeof trivialPursuitWedgeModeSchema>;

export const trivialPursuitWedgesSchema = z.object({
  geography: z.boolean(),
  history: z.boolean(),
  artsAndLiterature: z.boolean(),
  entertainment: z.boolean(),
  sportsAndLeisure: z.boolean(),
  scienceAndNature: z.boolean()
});
export type TrivialPursuitWedges = z.infer<typeof trivialPursuitWedgesSchema>;

export const trivialPursuitPlayerPublicSchema = z.object({
  participantId: z.string(),
  spaceId: z.string(),
  wedges: trivialPursuitWedgesSchema,
  /** Remaining times this player may request multiple-choice options (game-wide). */
  choiceHelpsRemaining: z.number().int().min(0).default(5)
});
export type TrivialPursuitPlayerPublic = z.infer<typeof trivialPursuitPlayerPublicSchema>;

export const trivialPursuitQuestionPublicSchema = z.object({
  id: z.string(),
  category: trivialPursuitCategorySchema,
  /** Present for the reader always; for the answerer after show-question; for everyone after reveal. */
  text: z.string().nullable(),
  /** Present for everyone only after the reader reveals the answer. */
  correctAnswer: z.string().nullable(),
  /**
   * Shuffled choices (correct + incorrect). Visible to the reader while reading
   * (so they can decide whether to read them aloud), to the answerer after they
   * spend a choice help, and to everyone after reveal.
   */
  choices: z.array(z.string()).nullable()
});
export type TrivialPursuitQuestionPublic = z.infer<typeof trivialPursuitQuestionPublicSchema>;

export const trivialPursuitStateSchema = z.object({
  status: z.enum(["playing", "finished"]),
  phase: trivialPursuitPhaseSchema,
  /** Default keeps older in-flight games broadcastable if wedgeMode was missing. */
  wedgeMode: trivialPursuitWedgeModeSchema.default("fast"),
  /**
   * When true, entering the center takes an exact roll. The host may set this
   * to false for the rest of the game; older games default to exact.
   */
  requireExactCenterRoll: z.boolean().default(true),
  playerOrder: z.array(z.string()),
  players: z.array(trivialPursuitPlayerPublicSchema),
  currentTurnId: z.string().nullable(),
  readerId: z.string().nullable(),
  lastDieRoll: z.number().int().min(1).max(6).nullable(),
  legalMoveSpaceIds: z.array(z.string()),
  activeCategory: trivialPursuitCategorySchema.nullable(),
  activeQuestion: trivialPursuitQuestionPublicSchema.nullable(),
  questionShownAt: z.number().int().nullable(),
  /** When set, the answerer spent a choice help and can see MC options (unmarked until answer reveal). */
  choicesShownAt: z.number().int().nullable(),
  clockEndsAt: z.number().int().nullable(),
  answerRevealed: z.boolean(),
  finalCategoryChooserId: z.string().nullable(),
  awaitingHubReturn: z.boolean(),
  winnerParticipantId: z.string().nullable(),
  lastOutcome: z.string().nullable(),
  questionError: z.string().nullable()
});
export type TrivialPursuitState = z.infer<typeof trivialPursuitStateSchema>;

/** Per-draw timer bounds (ms) for Pictionary; server clamps `game:start` options to this range. */
export const PICTORY_ROUND_DURATION_MIN_MS = 30_000;
export const PICTORY_ROUND_DURATION_MAX_MS = 300_000;
export const PICTORY_ROUND_DURATION_DEFAULT_MS = 90_000;
/** Max points per stroke segment (normalized 0–1 coords). */
export const PICTORY_STROKE_MAX_POINTS = 400;
/** Max saved strokes per drawing round (server-enforced). */
export const PICTORY_MAX_STROKES_PER_ROUND = 250;

export const pictionaryPointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1)
});
export type PictionaryPoint = z.infer<typeof pictionaryPointSchema>;

export const pictionaryStrokePayloadSchema = z.object({
  tool: z.enum(["pen", "eraser"]),
  width: z.number().min(1).max(48),
  points: z.array(pictionaryPointSchema).min(1).max(PICTORY_STROKE_MAX_POINTS)
});
export type PictionaryStrokePayload = z.infer<typeof pictionaryStrokePayloadSchema>;

export const pictionarySavedStrokeSchema = pictionaryStrokePayloadSchema.extend({
  id: z.string().min(1)
});
export type PictionarySavedStroke = z.infer<typeof pictionarySavedStrokeSchema>;

export const pictionaryTeamIdSchema = z.enum(["A", "B"]);
export type PictionaryTeamId = z.infer<typeof pictionaryTeamIdSchema>;

export const catchPhraseTeamIdSchema = z.enum(["A", "B"]);
export type CatchPhraseTeamId = z.infer<typeof catchPhraseTeamIdSchema>;

export const friendlyFeudTeamIdSchema = z.enum(["A", "B"]);
export type FriendlyFeudTeamId = z.infer<typeof friendlyFeudTeamIdSchema>;

export const FRIENDLY_FEUD_MIN_PLAYERS = 6;
export const FRIENDLY_FEUD_ROUNDS_PER_GAME = 3;
export const FRIENDLY_FEUD_MAX_STRIKES = 3;
/** Delay after face-off starts before Buzz is available (anti button-mash). */
export const FRIENDLY_FEUD_BUZZ_DELAY_MS = 3_000;
/** Time to answer after buzzing in (or after being prompted for the second face-off answer). */
export const FRIENDLY_FEUD_ANSWER_MS = 7_000;
/** Friday Fusion session points awarded to each member of a round-winning team. */
export const FRIENDLY_FEUD_ROUND_WIN_FF_POINTS = 1;
/** Friday Fusion session points awarded to each member of the game-winning team. */
export const FRIENDLY_FEUD_GAME_WIN_FF_POINTS = 2;

export const friendlyFeudBoardSlotSchema = z.discriminatedUnion("revealed", [
  z.object({ revealed: z.literal(false) }),
  z.object({
    revealed: z.literal(true),
    ans: z.string(),
    pnt: z.number().int().nonnegative()
  })
]);
export type FriendlyFeudBoardSlot = z.infer<typeof friendlyFeudBoardSlotSchema>;

const friendlyFeudTeamScoresSchema = z.object({
  A: z.number().int().nonnegative(),
  B: z.number().int().nonnegative()
});

export const friendlyFeudRoundResultSchema = z.object({
  roundIndex: z.number().int().min(0).max(FRIENDLY_FEUD_ROUNDS_PER_GAME - 1),
  question: z.string(),
  awardedTeam: friendlyFeudTeamIdSchema,
  awardedPoints: z.number().int().nonnegative()
});
export type FriendlyFeudRoundResult = z.infer<typeof friendlyFeudRoundResultSchema>;

const friendlyFeudCommonPlayFields = {
  teamAIds: z.array(z.string()),
  teamBIds: z.array(z.string()),
  teamScores: friendlyFeudTeamScoresSchema,
  roundIndex: z.number().int().min(0).max(FRIENDLY_FEUD_ROUNDS_PER_GAME - 1),
  multiply: z.number().int().positive(),
  question: z.string(),
  board: z.array(friendlyFeudBoardSlotSchema).min(1),
  pot: z.number().int().nonnegative(),
  strikes: z.number().int().min(0).max(FRIENDLY_FEUD_MAX_STRIKES),
  lastGuess: z
    .object({
      participantId: z.string(),
      text: z.string(),
      correct: z.boolean()
    })
    .nullable()
};

export const friendlyFeudStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("teamSetup"),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string())
  }),
  z.object({
    status: z.literal("faceOff"),
    ...friendlyFeudCommonPlayFields,
    faceOffPlayerAId: z.string(),
    faceOffPlayerBId: z.string(),
    buzzedParticipantId: z.string().nullable(),
    answeringParticipantId: z.string().nullable(),
    awaitingSecondAnswer: z.boolean(),
    /** Epoch ms when Buzz unlocks; clients hide the button until then. */
    buzzOpensAt: z.number().int(),
    /** Epoch ms when the current answerer's window ends; null while waiting to buzz. */
    answerEndsAt: z.number().int().nullable()
  }),
  z.object({
    status: z.literal("playBoard"),
    ...friendlyFeudCommonPlayFields,
    controllingTeam: friendlyFeudTeamIdSchema,
    currentGuesserId: z.string()
  }),
  z.object({
    status: z.literal("steal"),
    ...friendlyFeudCommonPlayFields,
    controllingTeam: friendlyFeudTeamIdSchema,
    stealingTeam: friendlyFeudTeamIdSchema,
    currentGuesserId: z.string()
  }),
  z.object({
    status: z.literal("roundReveal"),
    ...friendlyFeudCommonPlayFields,
    awardedTeam: friendlyFeudTeamIdSchema,
    awardedPoints: z.number().int().nonnegative()
  }),
  z.object({
    status: z.literal("finished"),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string()),
    teamScores: friendlyFeudTeamScoresSchema,
    winnerTeams: z.array(friendlyFeudTeamIdSchema).min(1),
    roundResults: z.array(friendlyFeudRoundResultSchema)
  })
]);
export type FriendlyFeudState = z.infer<typeof friendlyFeudStateSchema>;

/** Phase 1: slow beeps — random length (ms). */
export const CATCH_PHRASE_PHASE1_MIN_MS = 25_000;
export const CATCH_PHRASE_PHASE1_MAX_MS = 30_000;
/** Phase 2: medium beeps — random length (ms). */
export const CATCH_PHRASE_PHASE2_MIN_MS = 15_000;
export const CATCH_PHRASE_PHASE2_MAX_MS = 25_000;
/** Phase 3: fast beeps until buzz — random length (ms). */
export const CATCH_PHRASE_PHASE3_MIN_MS = 8_000;
export const CATCH_PHRASE_PHASE3_MAX_MS = 15_000;
export const CATCH_PHRASE_WIN_SCORE = 5;
export const CATCH_PHRASE_MIN_PLAYERS = 4;

const catchPhraseTeamSetupSchema = z.object({
  status: z.literal("teamSetup"),
  teamAIds: z.array(z.string()),
  teamBIds: z.array(z.string())
});

const catchPhraseTeamScoresSchema = z.object({
  A: z.number().int().nonnegative(),
  B: z.number().int().nonnegative()
});

const catchPhrasePlayingSchema = z.discriminatedUnion("roundPhase", [
  z.object({
    status: z.literal("playing"),
    roundPhase: z.literal("awaitingRoundStart"),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string()),
    teamScores: catchPhraseTeamScoresSchema,
    holderId: z.string(),
    passOrder: z.array(z.string())
  }),
  z.object({
    status: z.literal("playing"),
    roundPhase: z.literal("live"),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string()),
    teamScores: catchPhraseTeamScoresSchema,
    holderId: z.string(),
    passOrder: z.array(z.string()),
    roundStartedAt: z.number().int(),
    /** End of phase 1 (slow beeps); exclusive upper bound for slow vs medium. */
    slowPhaseEndsAt: z.number().int(),
    /** End of phase 2 (medium beeps); exclusive upper bound for medium vs fast. */
    mediumPhaseEndsAt: z.number().int(),
    /** Buzz when this instant is reached (end of phase 3). */
    roundEndsAt: z.number().int(),
    /** Only visible to the current holder. */
    myPhrase: z.string().nullable(),
    /** Holder may skip once per hold for a new clue without passing. */
    clueSkipsRemaining: z.union([z.literal(0), z.literal(1)])
  })
]);

export const catchPhraseStateSchema = z.discriminatedUnion("status", [
  catchPhraseTeamSetupSchema,
  catchPhrasePlayingSchema,
  z.object({
    status: z.literal("finished"),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string()),
    teamScores: catchPhraseTeamScoresSchema,
    winnerTeam: catchPhraseTeamIdSchema
  })
]);
export type CatchPhraseState = z.infer<typeof catchPhraseStateSchema>;

export const TABOO_MIN_PLAYERS = 4;
export const TABOO_TURN_MIN_MS = 30_000;
export const TABOO_TURN_MAX_MS = 120_000;
export const TABOO_TURN_DEFAULT_MS = 60_000;
export const TABOO_TARGET_MIN = 5;
export const TABOO_TARGET_MAX = 25;
export const TABOO_TARGET_DEFAULT = 10;

export const tabooTeamIdSchema = z.enum(["A", "B"]);
export type TabooTeamId = z.infer<typeof tabooTeamIdSchema>;

export const tabooRoleSchema = z.enum(["clueGiver", "guesser", "buzzer", "sideline"]);
export type TabooRole = z.infer<typeof tabooRoleSchema>;

export const tabooCardViewSchema = z.object({
  target: z.string(),
  forbidden: z.array(z.string()).length(5)
});
export type TabooCardView = z.infer<typeof tabooCardViewSchema>;

export const tabooLastResultSchema = z.object({
  target: z.string(),
  reason: z.enum(["guessed", "buzz", "skip", "time"]),
  scoringTeam: tabooTeamIdSchema.nullable()
});
export type TabooLastResult = z.infer<typeof tabooLastResultSchema>;

const tabooTeamScoresSchema = z.object({
  A: z.number().int().nonnegative(),
  B: z.number().int().nonnegative()
});

const tabooPlayingShared = {
  status: z.literal("playing"),
  turnDurationMs: z.number().int(),
  targetScore: z.number().int(),
  teamAIds: z.array(z.string()),
  teamBIds: z.array(z.string()),
  teamScores: tabooTeamScoresSchema,
  clueGiverId: z.string(),
  buzzerId: z.string(),
  myRole: tabooRoleSchema,
  lastResult: tabooLastResultSchema.nullable()
};

export const tabooStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("teamSetup"),
    turnDurationMs: z.number().int(),
    targetScore: z.number().int(),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string())
  }),
  z.discriminatedUnion("roundPhase", [
    z.object({
      ...tabooPlayingShared,
      roundPhase: z.literal("awaitingTurnStart")
    }),
    z.object({
      ...tabooPlayingShared,
      roundPhase: z.literal("live"),
      turnStartedAt: z.number().int(),
      turnEndsAt: z.number().int(),
      /** Only the clue giver and the single buzzer receive the card. */
      myCard: tabooCardViewSchema.nullable()
    })
  ]),
  z.object({
    status: z.literal("finished"),
    turnDurationMs: z.number().int(),
    targetScore: z.number().int(),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string()),
    teamScores: tabooTeamScoresSchema,
    winnerTeam: tabooTeamIdSchema,
    lastResult: tabooLastResultSchema.nullable()
  })
]);
export type TabooState = z.infer<typeof tabooStateSchema>;

export const pictionaryStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("teamSetup"),
    roundDurationMs: z.number().int().min(PICTORY_ROUND_DURATION_MIN_MS).max(PICTORY_ROUND_DURATION_MAX_MS),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string())
  }),
  z.object({
    status: z.literal("drawing"),
    roundDurationMs: z.number().int().min(PICTORY_ROUND_DURATION_MIN_MS).max(PICTORY_ROUND_DURATION_MAX_MS),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string()),
    activeTeam: pictionaryTeamIdSchema,
    drawerId: z.string(),
    roundStartedAt: z.number().int(),
    roundEndsAt: z.number().int(),
    strokes: z.array(pictionarySavedStrokeSchema),
    /** Only the current drawer receives the prompt over the socket; always null for HTTP snapshot and other viewers. */
    myPrompt: z.string().nullable()
  }),
  z.object({
    status: z.literal("roundBreak"),
    roundDurationMs: z.number().int().min(PICTORY_ROUND_DURATION_MIN_MS).max(PICTORY_ROUND_DURATION_MAX_MS),
    teamAIds: z.array(z.string()),
    teamBIds: z.array(z.string()),
    revealedPrompt: z.string(),
    lastResult: z.enum(["correct", "timeout"]),
    nextRoundStartsAt: z.number().int(),
    /** Which team draws after the break ends. */
    nextTeam: pictionaryTeamIdSchema
  })
]);
export type PictionaryState = z.infer<typeof pictionaryStateSchema>;

/** Hand size and finite-mode table rounds (no redraw). */
export const APPLES_TO_APPLES_HAND_SIZE = 6;
export const APPLES_TO_APPLES_FINITE_ROUNDS = 6;
export const APPLES_TO_APPLES_CARD_TEXT_MAX_CHARS = 200;

export const applesToApplesModeSchema = z.enum(["standard", "finite"]);
export type ApplesToApplesMode = z.infer<typeof applesToApplesModeSchema>;

export const applesToApplesHandCardSchema = z.object({
  id: z.string(),
  text: z.string()
});
export type ApplesToApplesHandCard = z.infer<typeof applesToApplesHandCardSchema>;

/** Stock topic/response rows loaded from JSON. */
export const applesToApplesLibraryCardSchema = z.object({
  id: z.string(),
  text: z.string().min(1).max(APPLES_TO_APPLES_CARD_TEXT_MAX_CHARS)
});
export type ApplesToApplesLibraryCard = z.infer<typeof applesToApplesLibraryCardSchema>;

const applesToApplesRoundBaseSchema = z.object({
  mode: applesToApplesModeSchema,
  topicText: z.string(),
  topicId: z.string(),
  judgeId: z.string(),
  roundNumber: z.number().int().min(1),
  isJudge: z.boolean(),
  /** Judge rotation order, used to seat players around the table. */
  seatOrder: z.array(z.string())
});

const applesHandCountsSchema = z.record(z.string(), z.number().int().nonnegative());

export const applesToApplesStateSchema = z.discriminatedUnion("status", [
  applesToApplesRoundBaseSchema.extend({
    status: z.literal("collecting"),
    submittedNonJudgeIds: z.array(z.string()),
    allSubmissionsIn: z.boolean(),
    /** Viewer's unplayed cards. Null for the judge. Omits a card already on the table. */
    myHand: z.array(applesToApplesHandCardSchema).nullable(),
    /** Cards still in each seat's hand, not counting a submission on the table. */
    handCounts: applesHandCountsSchema
  }),
  applesToApplesRoundBaseSchema.extend({
    status: z.literal("judging"),
    /** Shuffled submissions; everyone can read text while only the judge can pick a winner. */
    anonymousOptions: z.array(
      z.object({
        entryId: z.string(),
        text: z.string()
      })
    ),
    /** Entry ids the judge has moved from the center to the row in front of their seat. */
    setAsideEntryIds: z.array(z.string()),
    waitingForJudge: z.boolean(),
    /** Remaining hand for non-judges so the rail stays up while the judge decides. */
    myHand: z.array(applesToApplesHandCardSchema).nullable(),
    handCounts: applesHandCountsSchema
  }),
  z.object({
    status: z.literal("roundResult"),
    mode: applesToApplesModeSchema,
    topicText: z.string(),
    judgeId: z.string(),
    winningEntryId: z.string(),
    winnerParticipantId: z.string(),
    winningText: z.string(),
    roundNumber: z.number().int().min(1),
    seatOrder: z.array(z.string()),
    /** Same shuffle order as judging; includes author ids for the reveal. */
    revealedSubmissions: z.array(
      z.object({
        entryId: z.string(),
        participantId: z.string(),
        text: z.string()
      })
    ),
    /** When false (finite mode after round 6), host `beginNextRound` ends the game. */
    canContinue: z.boolean()
  }),
  z.object({
    status: z.literal("finished"),
    mode: applesToApplesModeSchema
  })
]);
export type ApplesToApplesState = z.infer<typeof applesToApplesStateSchema>;

export const UNO_HAND_SIZE = 7;
export const UNO_DECK_SIZE = 108;

export const bsSuitSchema = z.enum(["clubs", "diamonds", "hearts", "spades"]);
export type BsSuit = z.infer<typeof bsSuitSchema>;

export const bsRankSchema = z.enum(["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]);
export type BsRank = z.infer<typeof bsRankSchema>;

export const bsCardSchema = z.object({
  id: z.string().min(1),
  suit: bsSuitSchema,
  rank: bsRankSchema
});
export type BsCard = z.infer<typeof bsCardSchema>;

const bsPlayingBaseSchema = z.object({
  currentPlayerId: z.string(),
  currentRank: bsRankSchema,
  handCounts: z.record(z.string(), z.number().int().nonnegative()),
  myHand: z.array(bsCardSchema),
  discardCount: z.number().int().nonnegative(),
  finishedPlayerIds: z.array(z.string())
});

export const bsStateSchema = z.discriminatedUnion("status", [
  bsPlayingBaseSchema.extend({
    status: z.literal("playing")
  }),
  bsPlayingBaseSchema.extend({
    status: z.literal("challenging"),
    playedCount: z.number().int().min(1).max(4),
    believedParticipantIds: z.array(z.string()),
    calledBsParticipantId: z.null()
  }),
  bsPlayingBaseSchema.extend({
    status: z.literal("challenged"),
    playedCount: z.number().int().min(1).max(4),
    believedParticipantIds: z.array(z.string()),
    calledBsParticipantId: z.string(),
    revealedCards: z.array(bsCardSchema).min(1).max(4)
  }),
  z.object({
    status: z.literal("finished"),
    scores: z.record(z.string(), z.number().int())
  })
]);
export type BsState = z.infer<typeof bsStateSchema>;

export const monopolyDealPropertyColorSchema = z.enum([
  "brown",
  "lightBlue",
  "pink",
  "orange",
  "red",
  "yellow",
  "green",
  "darkBlue",
  "railroad",
  "utility"
]);
export type MonopolyDealPropertyColor = z.infer<typeof monopolyDealPropertyColorSchema>;

export const monopolyDealCardInstanceSchema = z.object({
  id: z.string().min(1),
  defId: z.string().min(1)
});
export type MonopolyDealCardInstance = z.infer<typeof monopolyDealCardInstanceSchema>;

export const monopolyDealPlacedPropertySchema = z.object({
  instanceId: z.string().min(1),
  defId: z.string().min(1),
  activeColor: monopolyDealPropertyColorSchema
});
export type MonopolyDealPlacedProperty = z.infer<typeof monopolyDealPlacedPropertySchema>;

export const monopolyDealPropertySetSchema = z.object({
  cards: z.array(monopolyDealPlacedPropertySchema),
  house: z.boolean(),
  hotel: z.boolean()
});
export type MonopolyDealPropertySet = z.infer<typeof monopolyDealPropertySetSchema>;

export const monopolyDealPropertySetsSchema = z.record(
  z.string(),
  z.union([monopolyDealPropertySetSchema, z.array(monopolyDealPropertySetSchema)])
);

export const monopolyDealPlayerBoardSchema = z.object({
  participantId: z.string(),
  bank: z.array(monopolyDealCardInstanceSchema),
  propertySets: monopolyDealPropertySetsSchema,
  handCount: z.number().int().nonnegative()
});
export type MonopolyDealPlayerBoard = z.infer<typeof monopolyDealPlayerBoardSchema>;

export const monopolyDealPaymentRefSchema = z.object({
  zone: z.enum(["bank", "property"]),
  instanceId: z.string().min(1),
  propertyColor: monopolyDealPropertyColorSchema.optional()
});
export type MonopolyDealPaymentRef = z.infer<typeof monopolyDealPaymentRefSchema>;

export const monopolyDealPendingActionSchema = z.object({
  type: z.enum([
    "dealBreaker",
    "slyDeal",
    "forcedDeal",
    "debtCollector",
    "itsMyBirthday",
    "rent",
    "house",
    "hotel",
    "passGo",
    "doubleTheRent"
  ]),
  actorId: z.string(),
  cardInstanceId: z.string().optional(),
  rentColor: monopolyDealPropertyColorSchema.optional(),
  amount: z.number().int().nonnegative().optional(),
  targetId: z.string().optional(),
  doubleRent: z.boolean().optional(),
  propertyColor: monopolyDealPropertyColorSchema.optional(),
  myCardInstanceId: z.string().optional(),
  theirCardInstanceId: z.string().optional(),
  reason: z.string().optional(),
  queueRemaining: z.array(z.string()).optional(),
  chargeAll: z.boolean().optional()
});
export type MonopolyDealPendingAction = z.infer<typeof monopolyDealPendingActionSchema>;

export const monopolyDealRecentEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("steal"),
    actorId: z.string(),
    targetId: z.string(),
    actionName: z.string(),
    card: monopolyDealPlacedPropertySchema
  }),
  z.object({
    type: z.literal("swap"),
    actorId: z.string(),
    targetId: z.string(),
    takenCard: monopolyDealPlacedPropertySchema,
    givenCard: monopolyDealPlacedPropertySchema
  }),
  z.object({
    type: z.literal("setComplete"),
    playerId: z.string(),
    color: monopolyDealPropertyColorSchema
  }),
  z.object({
    type: z.literal("payment"),
    payerId: z.string(),
    payeeId: z.string(),
    amount: z.number().int().nonnegative(),
    reason: z.string()
  }),
  z.object({
    type: z.literal("setStolen"),
    actorId: z.string(),
    targetId: z.string(),
    color: monopolyDealPropertyColorSchema
  }),
  z.object({
    type: z.literal("justSayNo"),
    playerId: z.string(),
    actorId: z.string(),
    targetId: z.string().optional(),
    actionLabel: z.string()
  })
]);
export type MonopolyDealRecentEvent = z.infer<typeof monopolyDealRecentEventSchema>;

export const monopolyDealActionLogEntrySchema = z.object({
  id: z.string().min(1),
  actorId: z.string().min(1),
  summary: z.string().min(1),
  targetId: z.string().min(1).optional(),
  suffix: z.string().min(1).optional()
});
export type MonopolyDealActionLogEntry = z.infer<typeof monopolyDealActionLogEntrySchema>;

export const monopolyDealPendingResolutionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("justSayNo"),
    action: monopolyDealPendingActionSchema,
    eligiblePlayerIds: z.array(z.string()),
    primaryTargetId: z.string().optional(),
    affectedPlayerIds: z.array(z.string()).optional(),
    canCounter: z.boolean(),
    thinkingExtended: z.boolean().optional(),
    expiresAt: z.number()
  }),
  z.object({
    kind: z.literal("collectPayment"),
    payerId: z.string(),
    payeeId: z.string(),
    amountDue: z.number().int().nonnegative(),
    reason: z.string(),
    queueRemaining: z.array(z.string()),
    /** When set, these players may pay at the same time. Absent for one-at-a-time charges. */
    openPayerIds: z.array(z.string()).optional()
  }),
  z.object({
    kind: z.literal("selectTarget"),
    actorId: z.string(),
    actionType: z.enum(["slyDeal", "forcedDeal", "dealBreaker", "debtCollector", "rent", "house", "hotel"]),
    targetId: z.string().optional(),
    cardInstanceId: z.string().optional(),
    rentColors: z.array(monopolyDealPropertyColorSchema).optional(),
    doubleRentCardId: z.string().optional(),
    doubleRent: z.boolean().optional(),
    discardedCardId: z.string().optional()
  }),
  z.object({
    kind: z.literal("selectRentColor"),
    actorId: z.string(),
    colors: z.array(monopolyDealPropertyColorSchema).min(1),
    cardInstanceId: z.string(),
    doubleRentCardId: z.string().optional()
  }),
  z.object({
    kind: z.literal("selectWildColor"),
    actorId: z.string(),
    cardInstanceId: z.string(),
    allowedColors: z.array(monopolyDealPropertyColorSchema),
    fromPropertyColor: monopolyDealPropertyColorSchema.optional()
  }),
  z.object({
    kind: z.literal("forcedDealPickMine"),
    actorId: z.string(),
    targetId: z.string(),
    targetCard: monopolyDealPlacedPropertySchema
  }),
  z.object({
    kind: z.literal("forcedDealPickTheirs"),
    actorId: z.string(),
    targetId: z.string(),
    myCard: monopolyDealPlacedPropertySchema
  })
]);
export type MonopolyDealPendingResolution = z.infer<typeof monopolyDealPendingResolutionSchema>;

const monopolyDealPlayingBaseSchema = z.object({
  currentPlayerId: z.string(),
  playsRemaining: z.number().int().min(0).max(3),
  drawPileCount: z.number().int().nonnegative(),
  discardCount: z.number().int().nonnegative(),
  boards: z.array(monopolyDealPlayerBoardSchema),
  myHand: z.array(monopolyDealCardInstanceSchema),
  pot: z.number().int().nonnegative(),
  wagers: z.record(z.string(), z.number().int().positive()),
  pendingResolution: monopolyDealPendingResolutionSchema.nullable(),
  phase: z.enum(["playing", "discarding"]),
  recentEvent: monopolyDealRecentEventSchema.nullable(),
  recentEvents: z.array(monopolyDealRecentEventSchema),
  eventSeq: z.number().int().nonnegative(),
  canCancelPendingAction: z.boolean(),
  undoableBankCardId: z.string().nullable(),
  actionLog: z.array(monopolyDealActionLogEntrySchema),
  justSayNoLate: z
    .object({
      action: monopolyDealPendingActionSchema,
      eligiblePlayerIds: z.array(z.string()),
      primaryTargetId: z.string().optional(),
      affectedPlayerIds: z.array(z.string()).optional(),
      effect: z.enum(["undo", "apply"]).optional()
    })
    .nullable()
});

export const monopolyDealStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("wagering"),
    wagers: z.record(z.string(), z.number().int().positive()),
    submittedWagerIds: z.array(z.string()),
    pot: z.number().int().nonnegative()
  }),
  monopolyDealPlayingBaseSchema.extend({
    status: z.literal("playing")
  }),
  z.object({
    status: z.literal("finished"),
    winnerParticipantId: z.string(),
    winnerHand: z.array(monopolyDealCardInstanceSchema),
    winnerBoard: monopolyDealPlayerBoardSchema,
    pot: z.number().int().nonnegative(),
    wagers: z.record(z.string(), z.number().int().positive()),
    actionLog: z.array(monopolyDealActionLogEntrySchema)
  })
]);
export type MonopolyDealState = z.infer<typeof monopolyDealStateSchema>;

export const madlibsBlankPromptSchema = z.enum([
  "noun",
  "plural noun",
  "adjective",
  "verb",
  "past tense verb",
  "adverb",
  "place",
  "animal",
  "person",
  "body part",
  "food",
  "number",
  "emotion",
  "silly word",
  "occupation",
  "color"
]);
export type MadlibsBlankPrompt = z.infer<typeof madlibsBlankPromptSchema>;

export const madlibsSubmissionSchema = z.object({
  participantId: z.string(),
  prompt: madlibsBlankPromptSchema,
  word: z.string().min(1)
});
export type MadlibsSubmission = z.infer<typeof madlibsSubmissionSchema>;

export const madlibsStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("filling"),
    templateId: z.string(),
    templateTitle: z.string(),
    blankCount: z.number().int().positive(),
    currentBlankIndex: z.number().int().nonnegative(),
    currentPrompt: madlibsBlankPromptSchema,
    currentFillerId: z.string(),
    filledCount: z.number().int().nonnegative()
  }),
  z.object({
    status: z.literal("reading"),
    templateId: z.string(),
    templateTitle: z.string(),
    /** Only visible to the current reader. */
    filledStory: z.string().min(1).nullable(),
    readerParticipantId: z.string(),
    /** Only populated for the current reader. */
    submissions: z.array(madlibsSubmissionSchema)
  })
]);
export type MadlibsState = z.infer<typeof madlibsStateSchema>;

export const STORY_BUILDER_SENTENCE_MAX_CHARS = 240;

export const storyBuilderModeSchema = z.enum(["stock", "scratch"]);
export type StoryBuilderMode = z.infer<typeof storyBuilderModeSchema>;

export const storyBuilderSentenceEntrySchema = z.object({
  participantId: z.string().nullable(),
  text: z.string().min(1)
});
export type StoryBuilderSentenceEntry = z.infer<typeof storyBuilderSentenceEntrySchema>;

export const storyBuilderStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("building"),
    mode: storyBuilderModeSchema,
    firstTurnParticipantId: z.string(),
    currentTurnParticipantId: z.string(),
    /** Only the active writer receives the previous line; others see null. */
    lastSentence: z.string().nullable(),
    sentenceCount: z.number().int().nonnegative(),
    /** True when scratch mode has no sentences yet and it is the opener's turn. */
    isFirstSentence: z.boolean()
  }),
  z.object({
    status: z.literal("complete"),
    mode: storyBuilderModeSchema,
    firstTurnParticipantId: z.string(),
    fullStory: z.string().min(1),
    sentences: z.array(storyBuilderSentenceEntrySchema)
  })
]);
export type StoryBuilderState = z.infer<typeof storyBuilderStateSchema>;

export const memoryBoardSizeSchema = z.enum(["30", "36"]);
export type MemoryBoardSize = z.infer<typeof memoryBoardSizeSchema>;

export const memoryCardStatusSchema = z.enum(["hidden", "shown", "matched"]);
export type MemoryCardStatus = z.infer<typeof memoryCardStatusSchema>;

export const memoryCardPublicSchema = z.object({
  id: z.string().min(1),
  status: memoryCardStatusSchema,
  symbolId: z.string().optional(),
  iconSrc: z.string().optional()
});
export type MemoryCardPublic = z.infer<typeof memoryCardPublicSchema>;

const memoryStatePlayingFieldsSchema = z.object({
  boardSize: memoryBoardSizeSchema,
  cols: z.number().int().positive(),
  rows: z.number().int().positive(),
  cards: z.array(memoryCardPublicSchema),
  currentPlayerId: z.string(),
  flippedCardIds: z.array(z.string()),
  scores: z.record(z.string(), z.number().int().nonnegative())
});

export const memoryStateSchema = z.discriminatedUnion("phase", [
  memoryStatePlayingFieldsSchema.extend({
    phase: z.literal("playing")
  }),
  memoryStatePlayingFieldsSchema.extend({
    phase: z.literal("resolving"),
    resolveEndsAtMs: z.number().int()
  }),
  z.object({
    phase: z.literal("finished"),
    boardSize: memoryBoardSizeSchema,
    cols: z.number().int().positive(),
    rows: z.number().int().positive(),
    cards: z.array(memoryCardPublicSchema),
    scores: z.record(z.string(), z.number().int().nonnegative()),
    finalScores: z.record(z.string(), z.number().int().nonnegative())
  })
]);
export type MemoryState = z.infer<typeof memoryStateSchema>;

export const unoColorSchema = z.enum(["red", "yellow", "green", "blue", "wild"]);
export type UnoColor = z.infer<typeof unoColorSchema>;

export const unoActiveColorSchema = z.enum(["red", "yellow", "green", "blue"]);
export type UnoActiveColor = z.infer<typeof unoActiveColorSchema>;

export const unoRankSchema = z.union([
  z.number().int().min(0).max(9),
  z.literal("skip"),
  z.literal("reverse"),
  z.literal("drawTwo"),
  z.literal("wild"),
  z.literal("wildDrawFour")
]);
export type UnoRank = z.infer<typeof unoRankSchema>;

export const unoCardSchema = z.object({
  id: z.string().min(1),
  color: unoColorSchema,
  rank: unoRankSchema
});
export type UnoCard = z.infer<typeof unoCardSchema>;

export const unoStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("playing"),
    currentPlayerId: z.string(),
    /** Seating order around the table. Index increases clockwise; `direction` chooses which way play travels. */
    playerOrder: z.array(z.string().min(1)),
    direction: z.union([z.literal(1), z.literal(-1)]),
    activeColor: unoActiveColorSchema,
    topDiscard: unoCardSchema,
    /** Opponent hand sizes only (includes viewer for consistency). */
    handCounts: z.record(z.string(), z.number().int().nonnegative()),
    myHand: z.array(unoCardSchema),
    drawPileCount: z.number().int().nonnegative(),
    /** Player who played down to one card without declaring UNO yet; catch window open until next player's first action. */
    unoCatchOpenFor: z.string().nullable(),
    /** Epoch ms (server clock) after which other players may call missed UNO; null when no catch window. */
    unoCatchAllowedAfterMs: z.number().int().nullable(),
    /** Last player who pressed UNO; shown in UI until they win or hold more than one card. */
    unoAnnouncedParticipantId: z.string().nullable(),
    currentHasDrawn: z.boolean()
  }),
  z.object({
    status: z.literal("finished"),
    winnerParticipantId: z.string()
  })
]);
export type UnoState = z.infer<typeof unoStateSchema>;

export const yahtzeeCategorySchema = z.enum([
  "ones",
  "twos",
  "threes",
  "fours",
  "fives",
  "sixes",
  "threeOfAKind",
  "fourOfAKind",
  "fullHouse",
  "smallStraight",
  "largeStraight",
  "yahtzee",
  "chance"
]);
export type YahtzeeCategory = z.infer<typeof yahtzeeCategorySchema>;

const yahtzeeDieSchema = z.number().int().min(1).max(6);
export const yahtzeeDiceTupleSchema = z.tuple([
  yahtzeeDieSchema,
  yahtzeeDieSchema,
  yahtzeeDieSchema,
  yahtzeeDieSchema,
  yahtzeeDieSchema
]);
export type YahtzeeDiceTuple = z.infer<typeof yahtzeeDiceTupleSchema>;

export const yahtzeeHeldTupleSchema = z.tuple([
  z.boolean(),
  z.boolean(),
  z.boolean(),
  z.boolean(),
  z.boolean()
]);

export const yahtzeeSheetRowSchema = z.object({
  category: yahtzeeCategorySchema,
  points: z.number().int()
});
export type YahtzeeSheetRow = z.infer<typeof yahtzeeSheetRowSchema>;

export const yahtzeeSheetsByParticipantSchema = z.record(z.string(), z.array(yahtzeeSheetRowSchema));

export const yahtzeeModeSchema = z.enum(["turns", "simultaneous"]);
export type YahtzeeMode = z.infer<typeof yahtzeeModeSchema>;

export const yahtzeeAnnouncementSchema = z.object({
  participantId: z.string(),
  createdAtMs: z.number().int()
});
export type YahtzeeAnnouncement = z.infer<typeof yahtzeeAnnouncementSchema>;

const yahtzeePlayingSharedSchema = z.object({
  status: z.literal("playing"),
  playerOrder: z.array(z.string()),
  dice: yahtzeeDiceTupleSchema,
  held: yahtzeeHeldTupleSchema,
  rollsUsed: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  pendingCategory: yahtzeeCategorySchema.nullable(),
  sheetsByParticipant: yahtzeeSheetsByParticipantSchema,
  latestYahtzee: yahtzeeAnnouncementSchema.nullable()
});

export const yahtzeeStateSchema = z.union([
  yahtzeePlayingSharedSchema.extend({
    mode: z.literal("turns"),
    currentPlayerId: z.string()
  }),
  yahtzeePlayingSharedSchema.extend({
    mode: z.literal("simultaneous")
  }),
  z.object({
    status: z.literal("finished"),
    mode: yahtzeeModeSchema,
    playerOrder: z.array(z.string()),
    sheetsByParticipant: yahtzeeSheetsByParticipantSchema,
    yahtzeeGrandTotals: z.record(z.string(), z.number().int()),
    placementAwards: z.record(z.string(), z.number().int()),
    winnerParticipantId: z.string()
  })
]);
export type YahtzeeState = z.infer<typeof yahtzeeStateSchema>;

export const SCATTERGORIES_COUNTDOWN_MS = 3_000;
export const SCATTERGORIES_ANSWER_DURATIONS_MS = [60_000, 90_000, 120_000, 180_000] as const;
export const SCATTERGORIES_ANSWER_MAX_CHARS = 80;

export const scattergoriesListSummarySchema = z.object({
  id: z.string(),
  title: z.string()
});
export type ScattergoriesListSummary = z.infer<typeof scattergoriesListSummarySchema>;

export const scattergoriesVerdictSchema = z.enum(["valid", "invalid"]);
export type ScattergoriesVerdict = z.infer<typeof scattergoriesVerdictSchema>;

const scattergoriesSetupFieldsSchema = z.object({
  listId: z.string(),
  listTitle: z.string(),
  prompts: z.array(z.string()),
  letter: z.string().length(1).nullable(),
  answerDurationMs: z.number().int(),
  usedListIds: z.array(z.string()),
  usedLetters: z.array(z.string())
});

export const scattergoriesStateSchema = z.discriminatedUnion("status", [
  scattergoriesSetupFieldsSchema.extend({
    status: z.literal("idle")
  }),
  scattergoriesSetupFieldsSchema.extend({
    status: z.literal("countdown"),
    letter: z.string().length(1),
    countdownEndsAt: z.number().int()
  }),
  scattergoriesSetupFieldsSchema.extend({
    status: z.literal("answering"),
    letter: z.string().length(1),
    roundEndsAt: z.number().int(),
    answers: z.record(z.string(), z.array(z.string()))
  }),
  scattergoriesSetupFieldsSchema.extend({
    status: z.literal("reviewing"),
    letter: z.string().length(1),
    currentPromptIndex: z.number().int().nonnegative(),
    revealedAnswers: z.array(
      z.object({
        participantId: z.string(),
        text: z.string(),
        isDuplicate: z.boolean()
      })
    ),
    verdicts: z.record(z.string(), scattergoriesVerdictSchema.nullable()),
    awardedPoints: z.record(z.string(), z.number().int().nonnegative())
  }),
  scattergoriesSetupFieldsSchema.extend({
    status: z.literal("roundComplete"),
    letter: z.string().length(1),
    roundScores: z.array(
      z.object({
        participantId: z.string(),
        pointsThisRound: z.number().int().nonnegative()
      })
    )
  })
]);
export type ScattergoriesState = z.infer<typeof scattergoriesStateSchema>;

export const WORDLE_COUNTDOWN_MS = 3_000;
export const WORDLE_MAX_GUESSES = 6;
export const WORDLE_WORD_LENGTH = 5;

export const TYPE_RACE_COUNTDOWN_MS = 3_000;
export const TYPE_RACE_SUBMISSION_MAX_CHARS = 2_000;

export const typeRacePromptSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).max(TYPE_RACE_SUBMISSION_MAX_CHARS)
});
export type TypeRacePrompt = z.infer<typeof typeRacePromptSchema>;

export const typeRacePlayerStatusSchema = z.enum(["racing", "finished", "dnf"]);
export type TypeRacePlayerStatus = z.infer<typeof typeRacePlayerStatusSchema>;

export const typeRacePlayerPublicSchema = z.object({
  status: typeRacePlayerStatusSchema,
  finishedAt: z.number().int().nullable()
});
export type TypeRacePlayerPublic = z.infer<typeof typeRacePlayerPublicSchema>;

export const typeRaceStandingSchema = z.object({
  participantId: z.string(),
  place: z.number().int().positive(),
  finished: z.boolean(),
  elapsedMs: z.number().int().nonnegative(),
  errors: z.number().int().nonnegative(),
  correct: z.number().int().nonnegative(),
  accuracy: z.number().nonnegative(),
  penaltyMs: z.number().int().nonnegative(),
  adjustedMs: z.number().nonnegative(),
  wordsPerMinute: z.number().nonnegative(),
  submittedText: z.string(),
  ffPoints: z.number().int().nonnegative()
});
export type TypeRaceStanding = z.infer<typeof typeRaceStandingSchema>;

const typeRaceSharedFieldsSchema = z.object({
  players: z.record(z.string(), typeRacePlayerPublicSchema),
  usedPromptIds: z.array(z.string())
});

export const typeRaceStateSchema = z.discriminatedUnion("status", [
  typeRaceSharedFieldsSchema.extend({
    status: z.literal("idle")
  }),
  typeRaceSharedFieldsSchema.extend({
    status: z.literal("countdown"),
    prompt: typeRacePromptSchema,
    countdownEndsAt: z.number().int()
  }),
  typeRaceSharedFieldsSchema.extend({
    status: z.literal("racing"),
    prompt: typeRacePromptSchema,
    startedAt: z.number().int()
  }),
  typeRaceSharedFieldsSchema.extend({
    status: z.literal("results"),
    prompt: typeRacePromptSchema,
    startedAt: z.number().int(),
    standings: z.array(typeRaceStandingSchema),
    winnerIds: z.array(z.string())
  })
]);
export type TypeRaceState = z.infer<typeof typeRaceStateSchema>;

export const wordleTileSchema = z.enum(["absent", "present", "correct"]);
export type WordleTile = z.infer<typeof wordleTileSchema>;

export const wordlePlayerStatusSchema = z.enum(["racing", "solved", "failed"]);
export type WordlePlayerStatus = z.infer<typeof wordlePlayerStatusSchema>;

export const wordlePlayerPublicSchema = z.object({
  evaluations: z.array(z.array(wordleTileSchema).length(WORDLE_WORD_LENGTH)).max(WORDLE_MAX_GUESSES),
  status: wordlePlayerStatusSchema,
  guessCount: z.number().int().nonnegative().max(WORDLE_MAX_GUESSES),
  finishedAt: z.number().int().nullable()
});
export type WordlePlayerPublic = z.infer<typeof wordlePlayerPublicSchema>;

export const wordleStandingSchema = z.object({
  participantId: z.string(),
  place: z.number().int().positive(),
  solved: z.boolean(),
  guessCount: z.number().int().nonnegative(),
  elapsedMs: z.number().int().nonnegative(),
  ffPoints: z.number().int().nonnegative()
});
export type WordleStanding = z.infer<typeof wordleStandingSchema>;

const wordleSharedFieldsSchema = z.object({
  players: z.record(z.string(), wordlePlayerPublicSchema),
  /** Own committed guesses only; omitted/empty for other viewers. */
  myGuesses: z.array(z.string().length(WORDLE_WORD_LENGTH)).max(WORDLE_MAX_GUESSES).optional(),
  usedAnswers: z.array(z.string())
});

export const wordleStateSchema = z.discriminatedUnion("status", [
  wordleSharedFieldsSchema.extend({
    status: z.literal("idle")
  }),
  wordleSharedFieldsSchema.extend({
    status: z.literal("countdown"),
    countdownEndsAt: z.number().int()
  }),
  wordleSharedFieldsSchema.extend({
    status: z.literal("racing"),
    startedAt: z.number().int()
  }),
  wordleSharedFieldsSchema.extend({
    status: z.literal("roundComplete"),
    startedAt: z.number().int(),
    answer: z.string().length(WORDLE_WORD_LENGTH),
    standings: z.array(wordleStandingSchema),
    placementAwards: z.record(z.string(), z.number().int())
  })
]);
export type WordleState = z.infer<typeof wordleStateSchema>;

export const splendorGemColorSchema = z.enum(["white", "blue", "green", "red", "black"]);
export type SplendorGemColorContract = z.infer<typeof splendorGemColorSchema>;

export const splendorTokenColorSchema = z.enum(["white", "blue", "green", "red", "black", "gold"]);
export type SplendorTokenColorContract = z.infer<typeof splendorTokenColorSchema>;

export const splendorTierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type SplendorTierContract = z.infer<typeof splendorTierSchema>;

export const splendorGemCostSchema = z
  .object({
    white: z.number().int().nonnegative().optional(),
    blue: z.number().int().nonnegative().optional(),
    green: z.number().int().nonnegative().optional(),
    red: z.number().int().nonnegative().optional(),
    black: z.number().int().nonnegative().optional()
  })
  .strict();

export const splendorCardViewSchema = z.object({
  id: z.string(),
  tier: splendorTierSchema,
  bonus: splendorGemColorSchema,
  prestige: z.number().int().nonnegative(),
  cost: splendorGemCostSchema
});
export type SplendorCardView = z.infer<typeof splendorCardViewSchema>;

export const splendorNobleViewSchema = z.object({
  id: z.string(),
  name: z.string(),
  prestige: z.literal(3),
  requirements: splendorGemCostSchema
});
export type SplendorNobleView = z.infer<typeof splendorNobleViewSchema>;

export const splendorTokenCountsSchema = z.object({
  white: z.number().int().nonnegative(),
  blue: z.number().int().nonnegative(),
  green: z.number().int().nonnegative(),
  red: z.number().int().nonnegative(),
  black: z.number().int().nonnegative(),
  gold: z.number().int().nonnegative()
});
export type SplendorTokenCountsView = z.infer<typeof splendorTokenCountsSchema>;

export const splendorBonusCountsSchema = z.object({
  white: z.number().int().nonnegative(),
  blue: z.number().int().nonnegative(),
  green: z.number().int().nonnegative(),
  red: z.number().int().nonnegative(),
  black: z.number().int().nonnegative()
});
export type SplendorBonusCountsView = z.infer<typeof splendorBonusCountsSchema>;

export const splendorPlayerPublicSchema = z.object({
  participantId: z.string(),
  tokens: splendorTokenCountsSchema,
  bonuses: splendorBonusCountsSchema,
  prestige: z.number().int().nonnegative(),
  purchasedCardCount: z.number().int().nonnegative(),
  reservedCount: z.number().int().nonnegative(),
  nobles: z.array(splendorNobleViewSchema),
  /** Purchased cards grouped by bonus color for board display. */
  purchasedByBonus: z.record(splendorGemColorSchema, z.array(splendorCardViewSchema))
});
export type SplendorPlayerPublic = z.infer<typeof splendorPlayerPublicSchema>;

export const splendorPendingSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("returnTokens"),
    participantId: z.string(),
    mustReturn: z.number().int().positive()
  }),
  z.object({
    type: z.literal("chooseNoble"),
    participantId: z.string(),
    nobleIds: z.array(z.string()).min(2)
  })
]);
export type SplendorPending = z.infer<typeof splendorPendingSchema>;

export const splendorStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("playing"),
    playerOrder: z.array(z.string()).min(2).max(6),
    currentPlayerId: z.string(),
    bank: splendorTokenCountsSchema,
    market: z.object({
      1: z.array(splendorCardViewSchema.nullable()).min(4).max(5),
      2: z.array(splendorCardViewSchema.nullable()).min(4).max(5),
      3: z.array(splendorCardViewSchema.nullable()).min(4).max(5)
    }),
    deckCounts: z.object({
      1: z.number().int().nonnegative(),
      2: z.number().int().nonnegative(),
      3: z.number().int().nonnegative()
    }),
    nobles: z.array(splendorNobleViewSchema),
    players: z.array(splendorPlayerPublicSchema),
    myReserved: z.array(splendorCardViewSchema),
    pending: splendorPendingSchema.nullable(),
    prestigeToEnd: z.number().int().positive(),
    /** Set when a player first reaches the prestige threshold; remaining players finish the round. */
    finalRoundAnchorPlayerId: z.string().nullable()
  }),
  z.object({
    status: z.literal("finished"),
    winnerParticipantIds: z.array(z.string()).min(1),
    players: z.array(splendorPlayerPublicSchema),
    prestigeByParticipant: z.record(z.string(), z.number().int().nonnegative())
  })
]);
export type SplendorState = z.infer<typeof splendorStateSchema>;

export const codenamesTeamSchema = z.enum(["red", "blue"]);
export type CodenamesTeam = z.infer<typeof codenamesTeamSchema>;

export const codenamesColorSchema = z.enum(["red", "blue", "neutral", "assassin"]);
export type CodenamesColor = z.infer<typeof codenamesColorSchema>;

export const codenamesClueCountSchema = z.union([z.number().int().min(0).max(9), z.literal("unlimited")]);
export type CodenamesClueCount = z.infer<typeof codenamesClueCountSchema>;

export const codenamesCardSchema = z.object({
  id: z.string(),
  word: z.string(),
  revealed: z.boolean(),
  /** Null while the card is covered and the viewer is not a code master. */
  color: codenamesColorSchema.nullable()
});
export type CodenamesCardPublic = z.infer<typeof codenamesCardSchema>;

export const codenamesActivitySchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string(),
    kind: z.literal("clue"),
    team: codenamesTeamSchema,
    participantId: z.string(),
    word: z.string(),
    count: codenamesClueCountSchema,
    createdAt: z.number().int()
  }),
  z.object({
    id: z.string(),
    kind: z.literal("guess"),
    team: codenamesTeamSchema,
    participantId: z.string(),
    word: z.string(),
    color: codenamesColorSchema,
    createdAt: z.number().int()
  }),
  z.object({
    id: z.string(),
    kind: z.literal("turnEnd"),
    team: codenamesTeamSchema,
    reason: z.enum(["pass", "limit", "miss"]),
    createdAt: z.number().int()
  }),
  z.object({
    id: z.string(),
    kind: z.literal("gameOver"),
    winner: codenamesTeamSchema,
    reason: z.enum(["agents", "assassin"]),
    createdAt: z.number().int()
  })
]);
export type CodenamesActivity = z.infer<typeof codenamesActivitySchema>;

const codenamesRosterFields = {
  redIds: z.array(z.string()),
  blueIds: z.array(z.string()),
  redCodeMasterId: z.string().nullable(),
  blueCodeMasterId: z.string().nullable()
};

const codenamesPlayFields = {
  ...codenamesRosterFields,
  cards: z.array(codenamesCardSchema),
  startingTeam: codenamesTeamSchema,
  activeTeam: codenamesTeamSchema,
  currentClue: z
    .object({
      word: z.string(),
      count: codenamesClueCountSchema
    })
    .nullable(),
  guessesRemaining: z.union([z.number().int().nonnegative(), z.literal("unlimited")]).nullable(),
  guessesMade: z.number().int().nonnegative(),
  /** Card the guessing team is considering. Visible to every player. */
  selectedCardId: z.string().nullable(),
  activityLog: z.array(codenamesActivitySchema)
};

export const codenamesStateSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("teamSetup"),
    ...codenamesRosterFields
  }),
  z.object({
    status: z.literal("givingClue"),
    ...codenamesPlayFields
  }),
  z.object({
    status: z.literal("guessing"),
    ...codenamesPlayFields
  }),
  z.object({
    status: z.literal("finished"),
    ...codenamesRosterFields,
    cards: z.array(codenamesCardSchema),
    startingTeam: codenamesTeamSchema,
    winner: codenamesTeamSchema,
    winReason: z.enum(["agents", "assassin"]),
    /** Friday Fusion points for each player on the winning team. */
    winnerPoints: z.number().int().nonnegative(),
    activityLog: z.array(codenamesActivitySchema)
  })
]);
export type CodenamesState = z.infer<typeof codenamesStateSchema>;

export const clueSuspectIdSchema = z.enum(["scarlet", "mustard", "white", "green", "peacock", "plum"]);
export type ClueSuspectId = z.infer<typeof clueSuspectIdSchema>;

export const clueWeaponIdSchema = z.enum(["knife", "candlestick", "revolver", "rope", "pipe", "wrench"]);
export type ClueWeaponId = z.infer<typeof clueWeaponIdSchema>;

export const clueRoomIdSchema = z.enum([
  "study",
  "hall",
  "lounge",
  "library",
  "billiard",
  "dining",
  "conservatory",
  "ballroom",
  "kitchen"
]);
export type ClueRoomId = z.infer<typeof clueRoomIdSchema>;

export const clueCardIdSchema = z.string().regex(
  /^(suspect:(scarlet|mustard|white|green|peacock|plum)|weapon:(knife|candlestick|revolver|rope|pipe|wrench)|room:(study|hall|lounge|library|billiard|dining|conservatory|ballroom|kitchen))$/
);
export type ClueCardId = z.infer<typeof clueCardIdSchema>;

export const cluePlayPhaseSchema = z.enum([
  "choose",
  "moving",
  "room",
  "disprove",
  "settled",
  "afterSuggestion"
]);
export type CluePlayPhase = z.infer<typeof cluePlayPhaseSchema>;

export const clueLocationSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("hall"), square: z.string().regex(/^\d+,\d+$/) }),
  z.object({ kind: z.literal("room"), room: clueRoomIdSchema })
]);
export type ClueLocation = z.infer<typeof clueLocationSchema>;

export const clueLogEntrySchema = z.object({
  id: z.string(),
  text: z.string(),
  /** Detective who performed the action, when the row should show their avatar. */
  participantId: z.string().nullable().optional(),
  /** Suspect token for that detective, for "Colonel Mustard (George)" labels. */
  suspectId: clueSuspectIdSchema.nullable().optional()
});
export type ClueLogEntry = z.infer<typeof clueLogEntrySchema>;

export const clueSolutionSchema = z.object({
  suspect: clueSuspectIdSchema,
  weapon: clueWeaponIdSchema,
  room: clueRoomIdSchema
});
export type ClueSolution = z.infer<typeof clueSolutionSchema>;

const clueSuspectPublicSchema = z.object({
  id: clueSuspectIdSchema,
  participantId: z.string().nullable(),
  location: clueLocationSchema,
  maySuggest: z.boolean()
});

const clueWeaponPublicSchema = z.object({
  id: clueWeaponIdSchema,
  room: clueRoomIdSchema
});

const clueSuggestionPublicSchema = z.object({
  suspect: clueSuspectIdSchema,
  weapon: clueWeaponIdSchema,
  room: clueRoomIdSchema,
  suggesterId: z.string()
});

export const clueStateSchema = z.object({
  status: z.enum(["claiming", "playing", "finished"]),
  phase: cluePlayPhaseSchema.nullable(),
  suspects: z.array(clueSuspectPublicSchema),
  weapons: z.array(clueWeaponPublicSchema),
  mySuspectId: clueSuspectIdSchema.nullable(),
  myHand: z.array(clueCardIdSchema),
  myKnown: z.array(clueCardIdSchema),
  myNotes: z.array(clueCardIdSchema),
  handCounts: z.record(z.string(), z.number().int().nonnegative()),
  log: z.array(clueLogEntrySchema),
  currentParticipantId: z.string().nullable(),
  dieRoll: z.number().int().min(1).max(6).nullable(),
  legalMoves: z.array(clueLocationSchema),
  suggestion: clueSuggestionPublicSchema.nullable(),
  disproverId: z.string().nullable(),
  matchingCards: z.array(clueCardIdSchema),
  shownCard: clueCardIdSchema.nullable(),
  eliminatedParticipantIds: z.array(z.string()),
  solution: clueSolutionSchema.nullable(),
  winnerId: z.string().nullable(),
  unsolved: z.boolean(),
  /** True when the case ended because too few detectives remained. */
  abandoned: z.boolean(),
  winnerPoints: z.number().int().nonnegative(),
  /** Suspect turn order of seated detectives (Miss Scarlet first, then clockwise). */
  playerOrder: z.array(z.string())
});
export type ClueState = z.infer<typeof clueStateSchema>;

export const gameStateSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hangman"),
    state: hangmanStateSchema
  }),
  z.object({
    type: z.literal("twoTruthsLie"),
    state: twoTruthsStateSchema
  }),
  z.object({
    type: z.literal("trivia"),
    state: triviaStateSchema
  }),
  z.object({
    type: z.literal("wouldYouRather"),
    state: wouldYouRatherStateSchema
  }),
  z.object({
    type: z.literal("icebreaker"),
    state: icebreakerStateSchema
  }),
  z.object({
    type: z.literal("guessTheImage"),
    state: guessTheImageStateSchema
  }),
  z.object({
    type: z.literal("twentyQuestions"),
    state: twentyQuestionsStateSchema
  }),
  z.object({
    type: z.literal("captionThis"),
    state: captionThisStateSchema
  }),
  z.object({
    type: z.literal("pictionary"),
    state: pictionaryStateSchema
  }),
  z.object({
    type: z.literal("guessWhoSaidIt"),
    state: guessWhoSaidItStateSchema
  }),
  z.object({
    type: z.literal("applesToApples"),
    state: applesToApplesStateSchema
  }),
  z.object({
    type: z.literal("uno"),
    state: unoStateSchema
  }),
  z.object({
    type: z.literal("bs"),
    state: bsStateSchema
  }),
  z.object({
    type: z.literal("madlibs"),
    state: madlibsStateSchema
  }),
  z.object({
    type: z.literal("catchPhrase"),
    state: catchPhraseStateSchema
  }),
  z.object({
    type: z.literal("taboo"),
    state: tabooStateSchema
  }),
  z.object({
    type: z.literal("yahtzee"),
    state: yahtzeeStateSchema
  }),
  z.object({
    type: z.literal("scattergories"),
    state: scattergoriesStateSchema
  }),
  z.object({
    type: z.literal("storyBuilder"),
    state: storyBuilderStateSchema
  }),
  z.object({
    type: z.literal("memory"),
    state: memoryStateSchema
  }),
  z.object({
    type: z.literal("wordle"),
    state: wordleStateSchema
  }),
  z.object({
    type: z.literal("monopolyDeal"),
    state: monopolyDealStateSchema
  }),
  z.object({
    type: z.literal("splendor"),
    state: splendorStateSchema
  }),
  z.object({
    type: z.literal("friendlyFeud"),
    state: friendlyFeudStateSchema
  }),
  z.object({
    type: z.literal("badAdvice"),
    state: badAdviceStateSchema
  }),
  z.object({
    type: z.literal("wheelOfFortune"),
    state: wheelOfFortuneStateSchema
  }),
  z.object({
    type: z.literal("trivialPursuit"),
    state: trivialPursuitStateSchema
  }),
  z.object({
    type: z.literal("typeRace"),
    state: typeRaceStateSchema
  }),
  z.object({
    type: z.literal("codenames"),
    state: codenamesStateSchema
  }),
  z.object({
    type: z.literal("clue"),
    state: clueStateSchema
  })
]);
export type GameState = z.infer<typeof gameStateSchema>;

export const gameStartOptionsSchema = z.object({
  hangmanMode: hangmanModeSchema.optional(),
  hangmanCreatorId: z.string().optional(),
  yahtzeeMode: yahtzeeModeSchema.optional(),
  /** Guess the image: who uploads the image and enters descriptions for the first round (defaults to host). */
  guessImageSetupParticipantId: z.string().optional(),
  /** Guess the image: when `everyone`, each player prepares their own image; host then picks which one to play. */
  guessImageSetupMode: z.enum(["single", "everyone"]).optional(),
  /** 20 Questions: who picks the secret item and answers yes/no (defaults to host if omitted). */
  twentyQuestionsItemSelectorId: z.string().optional(),
  /** 20 Questions: question budget for the round (default 20, clamped server-side to 1–50). */
  twentyQuestionsMaxQuestions: z.number().int().min(1).max(50).optional(),
  /** Caption This: who uploads the image for the first round (defaults to host). */
  captionThisImageProviderId: z.string().optional(),
  /** Pictionary: ms per drawing turn (server clamps to PICTORY_ROUND_DURATION_*). */
  pictionaryRoundDurationMs: z.number().int().positive().optional(),
  /** Taboo: ms for each clue-giver turn (server clamps to TABOO_TURN_*). */
  tabooTurnDurationMs: z.number().int().positive().optional(),
  /** Taboo: team points needed to win (server clamps to TABOO_TARGET_*). */
  tabooTargetScore: z.number().int().positive().optional(),
  /** Apples to Apples: standard (redraw to hand size) or finite (6 rounds, no redraw). */
  applesToApplesMode: applesToApplesModeSchema.optional(),
  /** Would You Rather: number of stock prompts to run before submitted prompts. */
  wouldYouRatherTotalQuestions: z.number().int().positive().optional(),
  /** Would You Rather: players can submit prompts during round if enabled. */
  wouldYouRatherAllowParticipantSubmissions: z.boolean().optional(),
  /** Story Builder: stock starters vs blank opening. */
  storyBuilderMode: storyBuilderModeSchema.optional(),
  /** Story Builder: who writes the first player sentence (stock: after starter; scratch: opening line). */
  storyBuilderFirstTurnParticipantId: z.string().optional(),
  /** Memory: 30 cards (15 pairs, 6×5) or 36 cards (18 pairs, 6×6). */
  memoryBoardSize: memoryBoardSizeSchema.optional(),
  /** Bad Advice: number of rounds / prompts (default 5, clamped server-side to 1–50). */
  badAdviceTotalRounds: z.number().int().positive().optional(),
  /** Wheel of Fortune: curated bank vs host-entered puzzles. */
  wheelOfFortunePuzzleSource: wheelOfFortunePuzzleSourceSchema.optional(),
  /** Trivial Pursuit: classic HQ-only wedges vs any-correct for missing categories. */
  trivialPursuitWedgeMode: trivialPursuitWedgeModeSchema.optional()
});
export type GameStartOptions = z.infer<typeof gameStartOptionsSchema>;

export const queuedGameSchema = z.object({
  id: z.string(),
  game: gameTypeSchema,
  options: gameStartOptionsSchema.optional()
});
export type QueuedGame = z.infer<typeof queuedGameSchema>;

export const sessionStateSchema = z.object({
  sessionId: z.string(),
  sessionName: z.string(),
  joinCode: z.string(),
  participants: z.array(participantSchema),
  activeGame: gameTypeSchema.nullable(),
  gameState: gameStateSchema.nullable(),
  /** Non-host lobby votes for which games to play next (participantId -> up to 3 games); absent or empty when unavailable. */
  lobbyGamePreferences: z.record(z.string(), z.array(gameTypeSchema).max(MAX_LOBBY_GAME_PREFERENCES)).optional(),
  /** Host-planned upcoming games for the session; absent when empty. */
  sessionGameQueue: z.array(queuedGameSchema).optional(),
  /** When set, the host is editing this participant's score (broadcast to all clients). */
  scoreEditingParticipantId: z.string().nullable().optional()
});
export type SessionState = z.infer<typeof sessionStateSchema>;

/** Row returned by `GET /api/active-sessions` and `activeSessions:updated` websocket payloads. */
export const activeSessionSummarySchema = z.object({
  sessionId: z.string(),
  sessionName: z.string(),
  joinCode: z.string(),
  participantCount: z.number().int()
});
export type ActiveSessionSummary = z.infer<typeof activeSessionSummarySchema>;

export const SESSION_CHAT_MESSAGE_MAX_CHARS = 400;
export const SESSION_CHAT_EMOJI_MAX_CHARS = 16;
export const EMOJI_STORM_TRIGGER = "emojistorm";

export const isEmojiStormTrigger = (text: string): boolean =>
  text.trim().toLowerCase() === EMOJI_STORM_TRIGGER;
export const PROFILE_USERNAME_MIN_CHARS = 3;
export const PROFILE_USERNAME_MAX_CHARS = 32;
export const PROFILE_NAME_MAX_CHARS = 64;
export const PROFILE_ABOUT_ME_MAX_CHARS = 1000;
export const PROFILE_FAVORITE_MAX_CHARS = 120;
export const PROFILE_FAVORITES_MAX_COUNT = 20;
export const PROFILE_DREAM_JOB_MAX_CHARS = 240;
export const PROFILE_STOCK_AVATAR_IDS = ["avatar-astronaut", "avatar-lightbulb", "avatar-mountain"] as const;
export type ProfileStockAvatarId = (typeof PROFILE_STOCK_AVATAR_IDS)[number];

export const profileUsernameSchema = z
  .string()
  .trim()
  .min(PROFILE_USERNAME_MIN_CHARS)
  .max(PROFILE_USERNAME_MAX_CHARS)
  .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, and underscore.");
export const profileStockAvatarIdSchema = z.enum(PROFILE_STOCK_AVATAR_IDS);
export const profileAvatarCropSchema = z.object({
  x: z.number().min(0).max(1).default(0.5),
  y: z.number().min(0).max(1).default(0.5),
  zoom: z.number().min(0.5).max(3).default(0.85)
});
export type ProfileAvatarCrop = z.infer<typeof profileAvatarCropSchema>;
export const profileAvatarSelectionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("none") }),
  z.object({
    type: z.literal("upload"),
    fileId: z.string().min(1),
    crop: profileAvatarCropSchema.optional().default({ x: 0.5, y: 0.5, zoom: 0.85 })
  }),
  z.object({ type: z.literal("stock"), id: profileStockAvatarIdSchema })
]);
export type ProfileAvatarSelection = z.infer<typeof profileAvatarSelectionSchema>;

export const profileAvatarViewSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("none"), avatarUrl: z.null() }),
  z.object({
    type: z.literal("upload"),
    avatarUrl: z.string(),
    fileId: z.string().optional(),
    crop: profileAvatarCropSchema.optional().default({ x: 0.5, y: 0.5, zoom: 0.85 })
  }),
  z.object({ type: z.literal("stock"), id: profileStockAvatarIdSchema, avatarUrl: z.string() })
]);
export type ProfileAvatarView = z.infer<typeof profileAvatarViewSchema>;

export const publicProfileSchema = z.object({
  name: z.string().max(PROFILE_NAME_MAX_CHARS),
  aboutMe: z.string().max(PROFILE_ABOUT_ME_MAX_CHARS),
  favorites: z.array(z.string().max(PROFILE_FAVORITE_MAX_CHARS)).max(PROFILE_FAVORITES_MAX_COUNT),
  dreamJob: z.string().max(PROFILE_DREAM_JOB_MAX_CHARS),
  avatar: profileAvatarViewSchema
});
export type PublicProfile = z.infer<typeof publicProfileSchema>;

const profileEditableFieldsSchema = z.object({
  name: z.string().max(PROFILE_NAME_MAX_CHARS).optional(),
  aboutMe: z.string().max(PROFILE_ABOUT_ME_MAX_CHARS).optional(),
  favorites: z.array(z.string().max(PROFILE_FAVORITE_MAX_CHARS)).max(PROFILE_FAVORITES_MAX_COUNT).optional(),
  dreamJob: z.string().max(PROFILE_DREAM_JOB_MAX_CHARS).optional(),
  avatar: profileAvatarSelectionSchema.optional()
});

export const profileCheckUsernameQuerySchema = z.object({
  username: z.string().optional().default("")
});
export const profileCreateRequestSchema = z
  .object({
    username: profileUsernameSchema
  })
  .merge(profileEditableFieldsSchema);
export const profileUpdateRequestSchema = z
  .object({
    username: profileUsernameSchema
  })
  .merge(profileEditableFieldsSchema);
export const profileUsernameRequestSchema = z.object({ username: profileUsernameSchema });
export const profileUsernameAvailabilitySchema = z.object({
  available: z.boolean()
});
export const profileAvatarUploadResponseSchema = z.object({
  fileId: z.string(),
  avatarUrl: z.string()
});

export const sessionChatMessageSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  participantId: z.string(),
  displayName: z.string().min(1),
  text: z.string().min(1).max(SESSION_CHAT_MESSAGE_MAX_CHARS),
  createdAt: z.number().int()
});
export type SessionChatMessage = z.infer<typeof sessionChatMessageSchema>;

export const sessionEmojiReactionSchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  participantId: z.string(),
  displayName: z.string().min(1),
  emoji: z.string().min(1).max(SESSION_CHAT_EMOJI_MAX_CHARS),
  createdAt: z.number().int()
});
export type SessionEmojiReaction = z.infer<typeof sessionEmojiReactionSchema>;

export const sessionEmojiStormSchema = z.object({
  sessionId: z.string(),
  participantId: z.string(),
  displayName: z.string().min(1)
});
export type SessionEmojiStorm = z.infer<typeof sessionEmojiStormSchema>;

export const serverEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("session:state"), payload: sessionStateSchema }),
  z.object({
    type: z.literal("session:closed"),
    payload: z.object({
      sessionId: z.string(),
      reason: z.enum(["host_closed", "empty", "booted"])
    })
  }),
  z.object({
    type: z.literal("activeSessions:updated"),
    payload: z.object({ sessions: z.array(activeSessionSummarySchema) })
  }),
  z.object({
    type: z.literal("chat:history"),
    payload: z.object({
      sessionId: z.string(),
      messages: z.array(sessionChatMessageSchema)
    })
  }),
  z.object({
    type: z.literal("chat:message"),
    payload: z.object({
      sessionId: z.string(),
      message: sessionChatMessageSchema
    })
  }),
  z.object({
    type: z.literal("chat:emojiReaction"),
    payload: z.object({
      sessionId: z.string(),
      reaction: sessionEmojiReactionSchema
    })
  }),
  z.object({
    type: z.literal("chat:emojiStorm"),
    payload: z.object({
      sessionId: z.string(),
      storm: sessionEmojiStormSchema
    })
  }),
  z.object({ type: z.literal("error"), payload: z.object({ message: z.string() }) }),
  z.object({ type: z.literal("game:message"), payload: z.object({ message: z.string() }) }),
  z.object({ type: z.literal("pong"), payload: z.object({ ts: z.number() }) })
]);
export type ServerEvent = z.infer<typeof serverEventSchema>;

export const clientEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("session:hello"), payload: z.object({ sessionId: z.string(), participantId: z.string() }) }),
  z.object({ type: z.literal("lobby:subscribe"), payload: z.object({}) }),
  z.object({
    type: z.literal("session:linkProfile"),
    payload: z.object({
      username: profileUsernameSchema
    })
  }),
  z.object({
    type: z.literal("chat:sendMessage"),
    payload: z.object({
      text: z.string().trim().min(1).max(SESSION_CHAT_MESSAGE_MAX_CHARS)
    })
  }),
  z.object({
    type: z.literal("chat:sendReaction"),
    payload: z.object({
      emoji: z.string().min(1).max(SESSION_CHAT_EMOJI_MAX_CHARS)
    })
  }),
  z.object({
    type: z.literal("lobby:setGamePreference"),
    payload: z.object({ game: gameTypeSchema })
  }),
  z.object({ type: z.literal("session:leave"), payload: z.object({}) }),
  z.object({
    type: z.literal("session:setParticipantActive"),
    payload: z.object({ participantId: z.string().min(1), isActive: z.boolean() })
  }),
  z.object({
    type: z.literal("session:beginScoreEdit"),
    payload: z.object({ participantId: z.string().min(1) })
  }),
  z.object({ type: z.literal("session:cancelScoreEdit"), payload: z.object({}) }),
  z.object({
    type: z.literal("session:setScore"),
    payload: z.object({ participantId: z.string().min(1), score: z.number().int().min(0) })
  }),
  z.object({
    type: z.literal("session:boot"),
    payload: z.object({ participantId: z.string().min(1) })
  }),
  z.object({ type: z.literal("session:close"), payload: z.object({}) }),
  z.object({ type: z.literal("game:end"), payload: z.object({}) }),
  z.object({ type: z.literal("ping"), payload: z.object({ ts: z.number() }) }),
  z.object({
    type: z.literal("game:start"),
    payload: z.object({ game: gameTypeSchema, options: gameStartOptionsSchema.optional() })
  }),
  z.object({
    type: z.literal("queue:add"),
    payload: z.object({ game: gameTypeSchema, options: gameStartOptionsSchema.optional() })
  }),
  z.object({
    type: z.literal("queue:remove"),
    payload: z.object({ queueItemId: z.string().min(1) })
  }),
  z.object({ type: z.literal("queue:start"), payload: z.object({}) }),
  z.object({ type: z.literal("queue:next"), payload: z.object({}) }),
  z.object({ type: z.literal("hangman:setWord"), payload: z.object({ word: z.string().min(1) }) }),
  z.object({ type: z.literal("hangman:guessLetter"), payload: z.object({ letter: z.string().length(1) }) }),
  z.object({ type: z.literal("hangman:solveOpen"), payload: z.object({}) }),
  z.object({ type: z.literal("hangman:solveCancel"), payload: z.object({}) }),
  z.object({ type: z.literal("hangman:solve"), payload: z.object({ guess: z.string().min(1) }) }),
  z.object({ type: z.literal("hangman:setTurn"), payload: z.object({ participantId: z.string() }) }),
  z.object({
    type: z.literal("session:reorderParticipants"),
    payload: z.object({ participantIds: z.array(z.string()) })
  }),
  z.object({
    type: z.literal("truths:submit"),
    payload: z.object({
      statements: z.array(z.string().min(1)).length(3),
      lieIndex: z.number().int().min(0).max(2)
    })
  }),
  z.object({ type: z.literal("truths:beginVoting"), payload: z.object({ presenterId: z.string() }) }),
  z.object({ type: z.literal("truths:vote"), payload: z.object({ lieIndex: z.number().int().min(0).max(2) }) }),
  z.object({ type: z.literal("truths:reveal"), payload: z.object({}) }),
  z.object({ type: z.literal("trivia:start"), payload: triviaRoundConfigSchema }),
  z.object({ type: z.literal("trivia:answer"), payload: z.object({ answer: z.string() }) }),
  z.object({ type: z.literal("trivia:closeQuestion"), payload: z.object({}) }),
  z.object({ type: z.literal("trivia:nextQuestion"), payload: z.object({}) }),
  z.object({ type: z.literal("trivia:usePowerUp"), payload: triviaUsePowerUpPayloadSchema }),
  z.object({
    type: z.literal("wouldYouRather:answer"),
    payload: z.object({ choice: wouldYouRatherChoiceSchema })
  }),
  z.object({
    type: z.literal("wouldYouRather:submitPrompt"),
    payload: z.object({
      optionA: z.string().trim().min(1).max(WOULD_YOU_RATHER_OPTION_MAX_CHARS),
      optionB: z.string().trim().min(1).max(WOULD_YOU_RATHER_OPTION_MAX_CHARS)
    })
  }),
  z.object({
    type: z.literal("wouldYouRather:reviewSubmission"),
    payload: z.object({
      submissionId: z.string().min(1),
      decision: z.enum(["approve", "reject"])
    })
  }),
  z.object({ type: z.literal("wouldYouRather:nextPrompt"), payload: z.object({}) }),
  z.object({ type: z.literal("wouldYouRather:startSubmittedRound"), payload: z.object({}) }),
  z.object({ type: z.literal("icebreaker:startRound"), payload: icebreakerRoundConfigSchema }),
  z.object({
    type: z.literal("icebreaker:beginPromptGathering"),
    payload: z.object({ promptsPerParticipant: z.number().int().min(1).max(5) })
  }),
  z.object({
    type: z.literal("icebreaker:submitPrompts"),
    payload: z.object({ texts: z.array(z.string()) })
  }),
  z.object({ type: z.literal("icebreaker:startCustomRound"), payload: z.object({}) }),
  z.object({ type: z.literal("icebreaker:returnToSetup"), payload: z.object({}) }),
  z.object({
    type: z.literal("icebreaker:submit"),
    payload: z.object({
      text: z.string(),
      imageFileId: z.string().nullable()
    })
  }),
  z.object({ type: z.literal("icebreaker:beginReveals"), payload: z.object({}) }),
  z.object({ type: z.literal("icebreaker:reveal"), payload: z.object({ participantId: z.string() }) }),
  z.object({ type: z.literal("icebreaker:nextQuestion"), payload: z.object({}) }),
  z.object({ type: z.literal("guessWhoSaidIt:startRound"), payload: guessWhoSaidItRoundConfigSchema }),
  z.object({
    type: z.literal("guessWhoSaidIt:submitAnswer"),
    payload: z.object({
      text: z.string(),
      imageFileId: z.string().nullable()
    })
  }),
  z.object({ type: z.literal("guessWhoSaidIt:beginVoting"), payload: z.object({}) }),
  z.object({
    type: z.literal("guessWhoSaidIt:setVotes"),
    payload: z.object({
      votes: z.record(z.string(), z.string())
    })
  }),
  z.object({ type: z.literal("guessWhoSaidIt:advancePrompt"), payload: z.object({}) }),
  z.object({ type: z.literal("guessWhoSaidIt:returnToSetup"), payload: z.object({}) }),
  z.object({
    type: z.literal("guessImage:configure"),
    payload: z.object({
      imageFileId: z.string().min(1),
      descriptions: z.array(z.string().min(1)).length(4),
      correctIndex: z.number().int().min(0).max(3),
      revealDurationMs: z.number().int().min(10_000).max(120_000)
    })
  }),
  z.object({ type: z.literal("guessImage:startRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("guessImage:setRoundPresenter"),
    payload: z.object({ participantId: z.string().nullable() })
  }),
  z.object({
    type: z.literal("guessImage:setSetupParticipant"),
    payload: z.object({ participantId: z.string().min(1) })
  }),
  z.object({ type: z.literal("guessImage:backToSetup"), payload: z.object({}) }),
  z.object({ type: z.literal("guessImage:beginNextRoundSelection"), payload: z.object({}) }),
  z.object({
    type: z.literal("guessImage:lock"),
    payload: z.object({ choiceIndex: z.number().int().min(0).max(3) })
  }),
  z.object({
    type: z.literal("twentyQuestions:setItem"),
    payload: z.object({ text: z.string().min(1).max(TWENTY_QUESTIONS_ITEM_MAX_CHARS) })
  }),
  z.object({
    type: z.literal("twentyQuestions:questionDraft"),
    payload: z.object({ text: z.string().max(TWENTY_QUESTIONS_QUESTION_MAX_CHARS) })
  }),
  z.object({
    type: z.literal("twentyQuestions:submitQuestion"),
    payload: z.object({ text: z.string().min(1).max(TWENTY_QUESTIONS_QUESTION_MAX_CHARS) })
  }),
  z.object({
    type: z.literal("twentyQuestions:answer"),
    payload: z.object({
      questionId: z.string().min(1),
      answer: z.enum(["yes", "no"])
    })
  }),
  z.object({ type: z.literal("twentyQuestions:teamSolved"), payload: z.object({}) }),
  z.object({
    type: z.literal("captionThis:setImageProvider"),
    payload: z.object({ participantId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("captionThis:submitImage"),
    payload: z.object({ imageFileId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("captionThis:submitCaption"),
    payload: z.object({ text: z.string().min(1).max(CAPTION_THIS_MAX_CHARS) })
  }),
  z.object({ type: z.literal("captionThis:beginVoting"), payload: z.object({}) }),
  z.object({
    type: z.literal("captionThis:vote"),
    payload: z.object({ entryId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("captionThis:beginNextRound"),
    payload: z.object({ imageProviderId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("pictionary:setTeams"),
    payload: z.object({
      teamAIds: z.array(z.string()),
      teamBIds: z.array(z.string())
    })
  }),
  z.object({ type: z.literal("pictionary:beginPlay"), payload: z.object({}) }),
  z.object({
    type: z.literal("pictionary:appendStroke"),
    payload: pictionaryStrokePayloadSchema
  }),
  z.object({ type: z.literal("pictionary:clearCanvas"), payload: z.object({}) }),
  z.object({ type: z.literal("pictionary:teamGuessed"), payload: z.object({}) }),
  z.object({ type: z.literal("pictionary:hostSkipRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("applesToApples:submitCard"),
    payload: z.object({ cardId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("applesToApples:judgePick"),
    payload: z.object({ entryId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("applesToApples:setAside"),
    payload: z.object({ entryId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("applesToApples:restore"),
    payload: z.object({ entryId: z.string().min(1) })
  }),
  z.object({ type: z.literal("applesToApples:beginNextRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("uno:playCard"),
    payload: z.object({
      cardId: z.string().min(1),
      /** Required when playing Wild or Wild Draw Four. */
      chosenColor: unoActiveColorSchema.optional()
    })
  }),
  z.object({ type: z.literal("uno:draw"), payload: z.object({}) }),
  z.object({
    type: z.literal("uno:passAfterDraw"),
    payload: z.object({})
  }),
  z.object({ type: z.literal("uno:declareUno"), payload: z.object({}) }),
  z.object({
    type: z.literal("uno:catchPlayer"),
    payload: z.object({ targetParticipantId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("bs:playCards"),
    payload: z.object({
      cardIds: z.array(z.string().min(1)).min(1).max(4)
    })
  }),
  z.object({ type: z.literal("bs:believe"), payload: z.object({}) }),
  z.object({ type: z.literal("bs:callBS"), payload: z.object({}) }),
  z.object({
    type: z.literal("bs:resolveChallenge"),
    payload: z.object({ truth: z.boolean() })
  }),
  z.object({
    type: z.literal("madlibs:submitWord"),
    payload: z.object({ word: z.string().trim().min(1).max(60) })
  }),
  z.object({ type: z.literal("madlibs:passRead"), payload: z.object({}) }),
  z.object({ type: z.literal("madlibs:nextRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("catchPhrase:setTeams"),
    payload: z.object({
      teamAIds: z.array(z.string()),
      teamBIds: z.array(z.string())
    })
  }),
  z.object({ type: z.literal("catchPhrase:beginPlay"), payload: z.object({}) }),
  z.object({ type: z.literal("catchPhrase:startRound"), payload: z.object({}) }),
  z.object({ type: z.literal("catchPhrase:guessed"), payload: z.object({}) }),
  z.object({ type: z.literal("catchPhrase:skipClue"), payload: z.object({}) }),
  z.object({
    type: z.literal("taboo:setTeams"),
    payload: z.object({
      teamAIds: z.array(z.string()),
      teamBIds: z.array(z.string())
    })
  }),
  z.object({ type: z.literal("taboo:beginPlay"), payload: z.object({}) }),
  z.object({ type: z.literal("taboo:startTurn"), payload: z.object({}) }),
  z.object({ type: z.literal("taboo:guessed"), payload: z.object({}) }),
  z.object({ type: z.literal("taboo:skip"), payload: z.object({}) }),
  z.object({ type: z.literal("taboo:buzz"), payload: z.object({}) }),
  z.object({
    type: z.literal("yahtzee:toggleHold"),
    payload: z.object({ dieIndex: z.number().int().min(0).max(4) })
  }),
  z.object({ type: z.literal("yahtzee:roll"), payload: z.object({}) }),
  z.object({
    type: z.literal("yahtzee:setPendingCategory"),
    payload: z.object({ category: yahtzeeCategorySchema })
  }),
  z.object({ type: z.literal("yahtzee:passTurn"), payload: z.object({}) }),
  z.object({
    type: z.literal("scattergories:selectList"),
    payload: z.object({ listId: z.string().min(1) })
  }),
  z.object({ type: z.literal("scattergories:randomList"), payload: z.object({}) }),
  z.object({ type: z.literal("scattergories:drawLetter"), payload: z.object({}) }),
  z.object({
    type: z.literal("scattergories:setDuration"),
    payload: z.object({
      answerDurationMs: z.union([
        z.literal(60_000),
        z.literal(90_000),
        z.literal(120_000),
        z.literal(180_000)
      ])
    })
  }),
  z.object({ type: z.literal("scattergories:startRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("scattergories:updateAnswers"),
    payload: z.object({ answers: z.array(z.string().max(SCATTERGORIES_ANSWER_MAX_CHARS)) })
  }),
  z.object({
    type: z.literal("scattergories:markAnswer"),
    payload: z.object({
      promptIndex: z.number().int().nonnegative(),
      participantId: z.string().min(1),
      valid: z.boolean(),
      points: z.number().int().positive().optional()
    })
  }),
  z.object({ type: z.literal("scattergories:nextPrompt"), payload: z.object({}) }),
  z.object({ type: z.literal("scattergories:newRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("storyBuilder:submitSentence"),
    payload: z.object({ sentence: z.string().trim().min(1).max(STORY_BUILDER_SENTENCE_MAX_CHARS) })
  }),
  z.object({ type: z.literal("storyBuilder:complete"), payload: z.object({}) }),
  z.object({ type: z.literal("storyBuilder:newStory"), payload: z.object({}) }),
  z.object({
    type: z.literal("memory:flipCard"),
    payload: z.object({ cardId: z.string().min(1) })
  }),
  z.object({ type: z.literal("wordle:startRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("wordle:submitGuess"),
    payload: z.object({ guess: z.string().min(1).max(WORDLE_WORD_LENGTH) })
  }),
  z.object({
    type: z.literal("monopolyDeal:setWager"),
    payload: z.object({ amount: z.number().int().min(1) })
  }),
  z.object({ type: z.literal("monopolyDeal:startAfterWagers"), payload: z.object({}) }),
  z.object({
    type: z.literal("monopolyDeal:bankCard"),
    payload: z.object({ cardId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("monopolyDeal:layProperty"),
    payload: z.object({
      cardId: z.string().min(1),
      color: monopolyDealPropertyColorSchema
    })
  }),
  z.object({
    type: z.literal("monopolyDeal:playAction"),
    payload: z.object({
      cardId: z.string().min(1),
      doubleRentCardId: z.string().min(1).optional(),
      targetId: z.string().min(1).optional(),
      rentColor: monopolyDealPropertyColorSchema.optional(),
      propertyColor: monopolyDealPropertyColorSchema.optional()
    })
  }),
  z.object({
    type: z.literal("monopolyDeal:flipWild"),
    payload: z.object({
      instanceId: z.string().min(1),
      propertyColor: monopolyDealPropertyColorSchema,
      newColor: monopolyDealPropertyColorSchema
    })
  }),
  z.object({
    type: z.literal("monopolyDeal:moveWild"),
    payload: z.object({
      instanceId: z.string().min(1),
      fromColor: monopolyDealPropertyColorSchema,
      toColor: monopolyDealPropertyColorSchema
    })
  }),
  z.object({
    type: z.literal("monopolyDeal:respondJustSayNo"),
    payload: z.object({ useCardId: z.string().min(1).nullable() })
  }),
  z.object({
    type: z.literal("monopolyDeal:extendJustSayNo"),
    payload: z.object({})
  }),
  z.object({
    type: z.literal("monopolyDeal:expireJustSayNo"),
    payload: z.object({})
  }),
  z.object({
    type: z.literal("monopolyDeal:submitPayment"),
    payload: z.object({ cards: z.array(monopolyDealPaymentRefSchema) })
  }),
  z.object({
    type: z.literal("monopolyDeal:selectTarget"),
    payload: z.object({
      targetId: z.string().min(1).optional(),
      propertyColor: monopolyDealPropertyColorSchema.optional(),
      cardInstanceId: z.string().min(1).optional()
    })
  }),
  z.object({ type: z.literal("monopolyDeal:cancelResolution"), payload: z.object({}) }),
  z.object({ type: z.literal("monopolyDeal:undoBank"), payload: z.object({}) }),
  z.object({
    type: z.literal("monopolyDeal:discard"),
    payload: z.object({ cardIds: z.array(z.string().min(1)).min(1) })
  }),
  z.object({ type: z.literal("monopolyDeal:endTurn"), payload: z.object({}) }),
  z.object({ type: z.literal("monopolyDeal:forceEndTurn"), payload: z.object({}) }),
  z.object({
    type: z.literal("splendor:takeDifferentGems"),
    payload: z.object({
      colors: z.array(splendorGemColorSchema).min(1).max(3)
    })
  }),
  z.object({
    type: z.literal("splendor:takeSameGems"),
    payload: z.object({ color: splendorGemColorSchema })
  }),
  z.object({
    type: z.literal("splendor:reserveCard"),
    payload: z.object({
      source: z.enum(["market", "deck"]),
      tier: splendorTierSchema,
      cardId: z.string().min(1).optional()
    })
  }),
  z.object({
    type: z.literal("splendor:buyCard"),
    payload: z.object({
      source: z.enum(["market", "reserved"]),
      tier: splendorTierSchema.optional(),
      cardId: z.string().min(1),
      payment: splendorTokenCountsSchema.optional()
    })
  }),
  z.object({
    type: z.literal("splendor:returnTokens"),
    payload: z.object({ tokens: splendorTokenCountsSchema })
  }),
  z.object({
    type: z.literal("splendor:chooseNoble"),
    payload: z.object({ nobleId: z.string().min(1) })
  }),
  z.object({
    type: z.literal("friendlyFeud:setTeams"),
    payload: z.object({
      teamAIds: z.array(z.string()),
      teamBIds: z.array(z.string())
    })
  }),
  z.object({ type: z.literal("friendlyFeud:beginPlay"), payload: z.object({}) }),
  z.object({ type: z.literal("friendlyFeud:buzz"), payload: z.object({}) }),
  z.object({
    type: z.literal("friendlyFeud:submitGuess"),
    payload: z.object({ guess: z.string().min(1).max(120) })
  }),
  z.object({ type: z.literal("friendlyFeud:continue"), payload: z.object({}) }),
  z.object({
    type: z.literal("badAdvice:submitAdvice"),
    payload: z.object({ text: z.string().min(1).max(BAD_ADVICE_MAX_CHARS) })
  }),
  z.object({ type: z.literal("badAdvice:beginVoting"), payload: z.object({}) }),
  z.object({
    type: z.literal("badAdvice:vote"),
    payload: z.object({ entryId: z.string().min(1) })
  }),
  z.object({ type: z.literal("badAdvice:beginNextRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("wheelOfFortune:setPuzzles"),
    payload: z.object({
      puzzles: z.array(wheelOfFortunePuzzleInputSchema).length(WHEEL_OF_FORTUNE_ROUNDS + 1)
    })
  }),
  z.object({ type: z.literal("wheelOfFortune:spin"), payload: z.object({}) }),
  z.object({
    type: z.literal("wheelOfFortune:callConsonant"),
    payload: z.object({ letter: z.string().min(1).max(1) })
  }),
  z.object({
    type: z.literal("wheelOfFortune:buyVowel"),
    payload: z.object({ letter: z.string().min(1).max(1) })
  }),
  z.object({
    type: z.literal("wheelOfFortune:solve"),
    payload: z.object({ guess: z.string().min(1).max(80) })
  }),
  z.object({
    type: z.literal("wheelOfFortune:useFreeSpin"),
    payload: z.object({ use: z.boolean() })
  }),
  z.object({
    type: z.literal("wheelOfFortune:bonusPickLetters"),
    payload: z.object({
      consonants: z.array(z.string().min(1).max(1)).length(3),
      vowel: z.string().min(1).max(1)
    })
  }),
  z.object({
    type: z.literal("wheelOfFortune:bonusSolve"),
    payload: z.object({ guess: z.string().min(1).max(80) })
  }),
  z.object({ type: z.literal("wheelOfFortune:continue"), payload: z.object({}) }),
  z.object({ type: z.literal("trivialPursuit:roll"), payload: z.object({}) }),
  z.object({
    type: z.literal("trivialPursuit:move"),
    payload: z.object({ spaceId: z.string().min(1) })
  }),
  z.object({ type: z.literal("trivialPursuit:showQuestion"), payload: z.object({}) }),
  z.object({ type: z.literal("trivialPursuit:requestChoices"), payload: z.object({}) }),
  z.object({ type: z.literal("trivialPursuit:startClock"), payload: z.object({}) }),
  z.object({ type: z.literal("trivialPursuit:reveal"), payload: z.object({}) }),
  z.object({
    type: z.literal("trivialPursuit:judge"),
    payload: z.object({ correct: z.boolean() })
  }),
  z.object({
    type: z.literal("trivialPursuit:chooseFinalCategory"),
    payload: z.object({ category: trivialPursuitCategorySchema })
  }),
  z.object({ type: z.literal("trivialPursuit:retryQuestion"), payload: z.object({}) }),
  z.object({ type: z.literal("trivialPursuit:relaxExactCenterRoll"), payload: z.object({}) }),
  z.object({ type: z.literal("typeRace:startRound"), payload: z.object({}) }),
  z.object({
    type: z.literal("typeRace:finish"),
    payload: z.object({ text: z.string().max(TYPE_RACE_SUBMISSION_MAX_CHARS) })
  }),
  z.object({ type: z.literal("typeRace:endRace"), payload: z.object({}) }),
  z.object({
    type: z.literal("codenames:setRoster"),
    payload: z.object({
      redIds: z.array(z.string()),
      blueIds: z.array(z.string()),
      redCodeMasterId: z.string().min(1),
      blueCodeMasterId: z.string().min(1)
    })
  }),
  z.object({ type: z.literal("codenames:beginPlay"), payload: z.object({}) }),
  z.object({
    type: z.literal("codenames:giveClue"),
    payload: z.object({
      word: z.string().min(1).max(40),
      count: codenamesClueCountSchema
    })
  }),
  z.object({
    type: z.literal("codenames:select"),
    payload: z.object({ cardId: z.string().min(1).nullable() })
  }),
  z.object({
    type: z.literal("codenames:guess"),
    payload: z.object({ cardId: z.string().min(1) })
  }),
  z.object({ type: z.literal("codenames:endTurn"), payload: z.object({}) }),
  z.object({ type: z.literal("codenames:newBoard"), payload: z.object({}) }),
  z.object({
    type: z.literal("clue:claim"),
    payload: z.object({ suspectId: clueSuspectIdSchema })
  }),
  z.object({ type: z.literal("clue:deal"), payload: z.object({}) }),
  z.object({ type: z.literal("clue:roll"), payload: z.object({}) }),
  z.object({
    type: z.literal("clue:move"),
    payload: z.object({ location: clueLocationSchema })
  }),
  z.object({ type: z.literal("clue:passage"), payload: z.object({}) }),
  z.object({
    type: z.literal("clue:suggest"),
    payload: z.object({ suspectId: clueSuspectIdSchema, weaponId: clueWeaponIdSchema })
  }),
  z.object({
    type: z.literal("clue:show"),
    payload: z.object({ cardId: clueCardIdSchema })
  }),
  z.object({
    type: z.literal("clue:accuse"),
    payload: z.object({
      suspectId: clueSuspectIdSchema,
      weaponId: clueWeaponIdSchema,
      roomId: clueRoomIdSchema
    })
  }),
  z.object({
    type: z.literal("clue:note"),
    payload: z.object({ cardId: clueCardIdSchema, checked: z.boolean() })
  }),
  z.object({ type: z.literal("clue:endTurn"), payload: z.object({}) })
]);
export type ClientEvent = z.infer<typeof clientEventSchema>;

export const createSessionRequestSchema = z.object({
  displayName: z.string().min(1),
  sessionName: z.string().min(2).max(60).optional()
});
export const joinSessionRequestSchema = z.object({
  joinCode: z.string().min(4),
  displayName: z.string().min(1)
});
