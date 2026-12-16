import { useEffect, useState } from "react";
import {
  type ApplesToApplesMode,
  MAX_LOBBY_GAME_PREFERENCES,
  PICTORY_ROUND_DURATION_DEFAULT_MS,
  PICTORY_ROUND_DURATION_MAX_MS,
  PICTORY_ROUND_DURATION_MIN_MS,
  TABOO_TARGET_DEFAULT,
  TABOO_TARGET_MAX,
  TABOO_TARGET_MIN,
  TABOO_TURN_DEFAULT_MS,
  TABOO_TURN_MAX_MS,
  TABOO_TURN_MIN_MS,
  type ClientEvent,
  type GameType,
  type HangmanMode,
  type TrivialPursuitWedgeMode,
  type UnoMode,
  type WheelOfFortunePuzzleSource,
  type YahtzeeMode,
  type SessionState
} from "../../../shared/contracts";
import { AccentPicker } from "../components/AccentPicker";
import { GameAttributeBadge, GameAttributeIcon, GameAttributeLegend } from "../components/GameAttributeBadge";
import { GameBetaBadge, LobbyGameInfoTooltip } from "../components/LobbyGameInfoTooltip";
import { PlayerList } from "../components/PlayerList";
import { SessionQueuePanel } from "../components/SessionQueuePanel";
import { MyProfilePanel, type ProfileAuth } from "../components/MyProfilePanel";
import { ProfileViewModal } from "../components/ProfileViewModal";
import { GAME_ATTRIBUTE_DEFINITIONS, getGameAttributes, type GameAttribute } from "../../../shared/gameAttributes";
import { buildGameStartPayload, GUESS_IMAGE_LOBBY_EVERYONE } from "../utils/buildGameStartPayload";
import { filterGamesByAttributes, sortGamesByTitle } from "../utils/lobbyGameDisplay";

type GameOption = {
  id: GameType;
  title: string;
  description: string;
  iconSrc: string;
  beta?: boolean;
};

const GAMES: GameOption[] = [
  {
    id: "hangman",
    title: "Hangman",
    description: "Host picks a word, everyone else guesses letter by letter.",
    iconSrc: "/game_icons/hangman.png"
  },
  {
    id: "twoTruthsLie",
    title: "Two Truths and a Lie",
    description: "Share three statements. Others vote on which is the lie.",
    iconSrc: "/game_icons/two_truths_and_one_lie.png"
  },
  {
    id: "trivia",
    title: "Trivia",
    description: "Answer a series of questions across mixed categories.",
    iconSrc: "/game_icons/trivia.png"
  },
  {
    id: "wouldYouRather",
    title: "Would You Rather",
    description: "Pick option A, option B, or pass—then compare room results.",
    iconSrc: "/game_icons/would_you_rather.png"
  },
  {
    id: "icebreaker",
    title: "Icebreaker Questions",
    description: "Fun prompts—share answers (and optional photos), then reveal together.",
    iconSrc: "/game_icons/ice_breaker_questions.png"
  },
  {
    id: "guessWhoSaidIt",
    title: "Guess Who Said It?",
    description: "Stock prompts, anonymous answers, then guess who said what—earn points for correct matches.",
    iconSrc: "/game_icons/guess_who_said_it.png"
  },
  {
    id: "guessTheImage",
    title: "Guess the image",
    description: "Image fades in; pick the right caption as fast as you can.",
    iconSrc: "/game_icons/guess_the_image.png"
  },
  {
    id: "twentyQuestions",
    title: "20 Questions",
    description: "One person picks something; others ask yes/no questions until they guess or run out.",
    iconSrc: "/game_icons/20_questions.png"
  },
  {
    id: "captionThis",
    title: "Caption This",
    description: "One player supplies an image; everyone captions it, then votes for their favorite.",
    iconSrc: "/game_icons/caption_this.png"
  },
  {
    id: "badAdvice",
    title: "Bad Advice",
    description:
      "Everyone gets the same advice-seeking prompt, submits their worst advice, then votes for a favorite—winner earns a Friday Fusion point.",
    iconSrc: "/game_icons/bad_advice.png"
  },
  {
    id: "pictionary",
    title: "Pictionary",
    description: "Two teams take turns drawing clues on a shared canvas—guess aloud with your team.",
    iconSrc: "/game_icons/pictionary.png"
  },
  {
    id: "applesToApples",
    title: "Apples to Apples",
    description:
      "Rotating judge, topic card, and hidden responses—stock phrases in JSON (original content, easy to expand).",
    iconSrc: "/game_icons/apples_to_apples.png"
  },
  {
    id: "uno",
    title: "UNO",
    description: "Classic color and number matching—skip, reverse, wilds, declare UNO, and catch missed calls.",
    iconSrc: "/game_icons/uno.png"
  },
  {
    id: "bs",
    title: "BS",
    description: "Bluff your way through A-to-K declarations—others can believe you or call BS.",
    iconSrc: "/game_icons/bs.png"
  },
  {
    id: "monopolyDeal",
    title: "Monopoly Deal",
    description:
      "Collect three property sets—bank money, charge rent, steal deals, and wager Friday Fusion points for the pot.",
    iconSrc: "/game_icons/monopoly_deal.png"
  },
  {
    id: "splendor",
    title: "Splendor",
    description:
      "Collect gems, buy development cards, attract nobles, and race to prestige in this classic engine-builder (2–6 players).",
    iconSrc: "/game_icons/splendor.png",
    beta: true
  },
  {
    id: "friendlyFeud",
    title: "Friendly Feud",
    description:
      "Two teams face off on survey questions—buzz, type answers, play the board, and steal. Needs at least six players.",
    iconSrc: "/game_icons/friendly_feud.png",
    beta: true
  },
  {
    id: "wheelOfFortune",
    title: "Wheel of Fortune",
    description:
      "Spin the wheel, buy vowels, and solve four puzzles—then the money leader plays a bonus round. 2+ players.",
    iconSrc: "/game_icons/wheel_of_fortune.png"
  },
  {
    id: "trivialPursuit",
    title: "Trivial Pursuit",
    description:
      "Roll, move, and collect wedges while another player reads questions aloud from The Trivia API. Fast mode awards wedges on any correct answer. 2–6 players.",
    iconSrc: "/game_icons/trivial_pursuit.png",
    beta: true
  },
  {
    id: "madlibs",
    title: "Madlibs",
    description: "Take turns filling prompts, then reveal a ridiculous story for a random reader.",
    iconSrc: "/game_icons/madlibs.png"
  },
  {
    id: "catchPhrase",
    title: "Catch Phrase",
    description: "Two teams pass the device around with a hidden timer racing in the background.",
    iconSrc: "/game_icons/catchphrase.png"
  },
  {
    id: "taboo",
    title: "Taboo",
    description:
      "Two teams. Get your team to say the word without saying any forbidden word. One opponent holds the buzzer. Needs at least four players.",
    iconSrc: "/game_icons/taboo.png"
  },
  {
    id: "codenames",
    title: "Codenames",
    description:
      "Two teams each have a code master and at least one guesser. Give a one-word clue, then open the matching words. Needs at least four players.",
    iconSrc: "/game_icons/codenames.png",
    beta: true
  },
  {
    id: "yahtzee",
    title: "Yahtzee",
    description:
      "Take turns rolling five dice, holding what you like, then score a row—Friday Fusion adds placement points when the game ends.",
    iconSrc: "/game_icons/yahtzee.png"
  },
  {
    id: "scattergories",
    title: "Scattergories",
    description:
      "Race the clock to fill categories for a random letter—then the host scores each answer together.",
    iconSrc: "/game_icons/scattegories.png"
  },
  {
    id: "storyBuilder",
    title: "Story Builder",
    description:
      "Build a story one sentence at a time—each player only sees the line before theirs, then everyone reads the full tale together.",
    iconSrc: "/game_icons/story_builder.png"
  },
  {
    id: "memory",
    title: "Memory",
    description:
      "Classic matching pairs using Friday Fusion game icons. Match to score and go again; miss and the turn passes after a short reveal.",
    iconSrc: "/game_icons/memory.png"
  },
  {
    id: "wordle",
    title: "Wordle Race",
    description:
      "Everyone races the same 5-letter word after a 3-2-1 countdown. Watch live mini boards, then earn inverse placement Friday Fusion points.",
    iconSrc: "/game_icons/wordle.png"
  },
  {
    id: "typeRace",
    title: "Type Race",
    description:
      "Same paragraph for everyone after a countdown—type it out, click Finished, and the fastest adjusted time (0.5s per error) wins a Friday Fusion point.",
    iconSrc: "/game_icons/type_race.png"
  }
];

const GAMES_BY_TITLE = sortGamesByTitle(GAMES);

const GAME_TITLES_BY_ID = Object.fromEntries(GAMES.map((game) => [game.id, game.title])) as Record<GameType, string>;

export function LobbyScreen({
  session,
  currentParticipantId,
  isHost,
  send,
  apiBase = "",
  profileAuth = null,
  onProfileAuthChange = () => {}
}: {
  session: SessionState;
  currentParticipantId: string;
  isHost: boolean;
  send: (event: ClientEvent) => void;
  apiBase?: string;
  profileAuth?: ProfileAuth | null;
  onProfileAuthChange?: (auth: ProfileAuth | null) => void;
}): JSX.Element {
  const activeRoster = session.participants.filter((p) => p.isActive !== false);
  const me = session.participants.find((p) => p.id === currentParticipantId);
  const canInteractAsGuest = me?.isActive !== false;
  const waitingOnBenchDuringGame = Boolean(session.activeGame && !canInteractAsGuest);
  const [selectedAttributes, setSelectedAttributes] = useState<GameAttribute[]>([]);
  const [hangmanMode, setHangmanMode] = useState<HangmanMode>("team");
  const [hangmanCreatorId, setHangmanCreatorId] = useState(currentParticipantId);
  const [guessImagePreparer, setGuessImagePreparer] = useState(() => {
    const host = session.participants.find((p) => p.isHost);
    return host?.id ?? session.participants[0]?.id ?? currentParticipantId;
  });
  const [twentyQSelectorId, setTwentyQSelectorId] = useState(() => {
    const host = session.participants.find((p) => p.isHost);
    return host?.id ?? session.participants[0]?.id ?? currentParticipantId;
  });
  const [captionThisProviderId, setCaptionThisProviderId] = useState(() => {
    const host = session.participants.find((p) => p.isHost);
    return host?.id ?? session.participants[0]?.id ?? currentParticipantId;
  });
  const [twentyQMaxQuestions, setTwentyQMaxQuestions] = useState(20);
  const [pictionaryDrawSecs, setPictionaryDrawSecs] = useState(PICTORY_ROUND_DURATION_DEFAULT_MS / 1000);
  const [tabooTurnSecs, setTabooTurnSecs] = useState(TABOO_TURN_DEFAULT_MS / 1000);
  const [tabooTargetScore, setTabooTargetScore] = useState(TABOO_TARGET_DEFAULT);
  const [applesMode, setApplesMode] = useState<ApplesToApplesMode>("standard");
  const [yahtzeeMode, setYahtzeeMode] = useState<YahtzeeMode>("turns");
  const [wouldYouRatherQuestions, setWouldYouRatherQuestions] = useState(10);
  const [wouldYouRatherAllowSubmissions, setWouldYouRatherAllowSubmissions] = useState(true);
  const [badAdviceRounds, setBadAdviceRounds] = useState(5);
  const [wheelOfFortunePuzzleSource, setWheelOfFortunePuzzleSource] =
    useState<WheelOfFortunePuzzleSource>("bank");
  const [trivialPursuitWedgeMode, setTrivialPursuitWedgeMode] =
    useState<TrivialPursuitWedgeMode>("fast");
  const [unoMode, setUnoMode] = useState<UnoMode>("classic");
  const [storyBuilderMode, setStoryBuilderMode] = useState<"stock" | "scratch">("stock");
  const [storyBuilderFirstTurnId, setStoryBuilderFirstTurnId] = useState(() => {
    const host = session.participants.find((p) => p.isHost);
    return host?.id ?? session.participants[0]?.id ?? currentParticipantId;
  });
  const [memoryBoardSize, setMemoryBoardSize] = useState<"30" | "36">("30");
  const [profileModalParticipantId, setProfileModalParticipantId] = useState<string | null>(null);
  const [showMyProfile, setShowMyProfile] = useState(false);

  useEffect(() => {
    if (activeRoster.some((participant) => participant.id === hangmanCreatorId)) {
      return;
    }
    setHangmanCreatorId(activeRoster[0]?.id ?? currentParticipantId);
  }, [currentParticipantId, hangmanCreatorId, activeRoster]);

  useEffect(() => {
    if (guessImagePreparer === GUESS_IMAGE_LOBBY_EVERYONE) {
      return;
    }
    if (activeRoster.some((p) => p.id === guessImagePreparer)) {
      return;
    }
    setGuessImagePreparer(
      activeRoster.find((p) => p.isHost)?.id ?? activeRoster[0]?.id ?? currentParticipantId
    );
  }, [currentParticipantId, guessImagePreparer, activeRoster]);

  useEffect(() => {
    if (activeRoster.some((p) => p.id === twentyQSelectorId)) {
      return;
    }
    setTwentyQSelectorId(
      activeRoster.find((p) => p.isHost)?.id ?? activeRoster[0]?.id ?? currentParticipantId
    );
  }, [currentParticipantId, activeRoster, twentyQSelectorId]);

  useEffect(() => {
    if (activeRoster.some((p) => p.id === captionThisProviderId)) {
      return;
    }
    setCaptionThisProviderId(
      activeRoster.find((p) => p.isHost)?.id ?? activeRoster[0]?.id ?? currentParticipantId
    );
  }, [captionThisProviderId, currentParticipantId, activeRoster]);

  useEffect(() => {
    if (activeRoster.some((p) => p.id === storyBuilderFirstTurnId)) {
      return;
    }
    setStoryBuilderFirstTurnId(
      activeRoster.find((p) => p.isHost)?.id ?? activeRoster[0]?.id ?? currentParticipantId
    );
  }, [currentParticipantId, activeRoster, storyBuilderFirstTurnId]);

  const lobbyGameOptions = {
    hangmanMode,
    hangmanCreatorId,
    guessImagePreparer,
    twentyQSelectorId,
    twentyQMaxQuestions,
    captionThisProviderId,
    pictionaryDrawSecs,
    tabooTurnSecs,
    tabooTargetScore,
    applesMode,
    yahtzeeMode,
    wouldYouRatherQuestions,
    wouldYouRatherAllowSubmissions,
    badAdviceRounds,
    wheelOfFortunePuzzleSource,
    trivialPursuitWedgeMode,
    unoMode,
    storyBuilderMode,
    storyBuilderFirstTurnId,
    memoryBoardSize
  };

  const startGame = (game: GameType) => {
    send({ type: "game:start", payload: buildGameStartPayload(game, lobbyGameOptions) });
  };

  const queueGame = (game: GameType) => {
    send({ type: "queue:add", payload: buildGameStartPayload(game, lobbyGameOptions) });
  };

  const lobbyPrefs = session.lobbyGamePreferences ?? {};
  const prefsFor = (participantId: string): GameType[] => {
    const value = lobbyPrefs[participantId];
    return Array.isArray(value) ? value : [];
  };
  const myPrefs = prefsFor(currentParticipantId);
  const visibleGames = filterGamesByAttributes(GAMES_BY_TITLE, (game) => getGameAttributes(game.id), selectedAttributes);
  const toggleAttributeFilter = (attribute: GameAttribute) => {
    setSelectedAttributes((current) =>
      current.includes(attribute) ? current.filter((item) => item !== attribute) : [...current, attribute]
    );
  };
  const preferenceRows = [...session.participants]
    .filter((p) => prefsFor(p.id).length > 0)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));

  const formatPreferredGameTitles = (gameIds: GameType[]): string => {
    const titles = gameIds.map((gid) => GAMES.find((g) => g.id === gid)?.title ?? gid);
    if (titles.length <= 1) return titles[0] ?? "";
    if (titles.length === 2) return `${titles[0]} and ${titles[1]}`;
    return `${titles.slice(0, -1).join(", ")}, and ${titles[titles.length - 1]}`;
  };

  return (
    <div className="lobby-grid">
      <div className="lobby-side-rail">
        <AccentPicker />
        <section className="card card-players">
          <header className="card-head">
            <h2>Players</h2>
            <span className="count-pill">{session.participants.length}</span>
          </header>
          <PlayerList
            session={session}
            currentParticipantId={currentParticipantId}
            isHost={isHost}
            send={send}
            allowActivate
            onViewProfile={setProfileModalParticipantId}
          />
          {isHost && preferenceRows.length > 0 && (
            <ul className="lobby-next-game-votes" aria-label="What guests want to play next">
              {preferenceRows.map((p) => {
                const games = prefsFor(p.id);
                return (
                  <li key={p.id}>
                    <strong>{p.displayName}</strong> wants to play {formatPreferredGameTitles(games)}
                  </li>
                );
              })}
            </ul>
          )}
          <SessionQueuePanel
            session={session}
            isHost={isHost}
            send={send}
            mode="lobby"
            gameTitlesById={GAME_TITLES_BY_ID}
          />
          <div className="card-footer card-footer-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowMyProfile((open) => !open)}
            >
              {showMyProfile ? "Hide Profile" : "Create/Load Profile"}
            </button>
          </div>
        </section>
        {showMyProfile && (
          <MyProfilePanel
            apiBase={apiBase}
            sessionId={session.sessionId}
            send={send}
            hasLinkedProfile={Boolean(session.participants.find((participant) => participant.id === currentParticipantId)?.hasProfile)}
            profileAuth={profileAuth}
            onProfileAuthChange={onProfileAuthChange}
          />
        )}
      </div>

      {waitingOnBenchDuringGame ? (
        <section className="card card-games" aria-label="Game in progress">
          <header className="card-head">
            <h2>Game in progress</h2>
          </header>
          <p>You are on the bench for this round, so you stay here until the game ends.</p>
          <p className="mode-option-hint">The host can activate you in the player list after returning to the lobby.</p>
        </section>
      ) : (
        <section className="card card-games">
          <header className="card-head">
            <h2>Choose a game</h2>
            {!isHost && <span className="pill pill-muted">Host picks</span>}
          </header>
          <div className="game-attribute-filters" role="group" aria-label="Filter games">
            {GAME_ATTRIBUTE_DEFINITIONS.map((definition) => {
              const selected = selectedAttributes.includes(definition.id);
              return (
                <button
                  key={definition.id}
                  type="button"
                  className={`game-filter-chip${selected ? ` is-active game-attribute-${definition.id}` : ""}`}
                  aria-pressed={selected}
                  title={definition.description}
                  onClick={() => toggleAttributeFilter(definition.id)}
                >
                  <span className="game-attribute-icon" aria-hidden>
                    <GameAttributeIcon attribute={definition.id} />
                  </span>
                  {definition.label}
                </button>
              );
            })}
            {selectedAttributes.length > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedAttributes([])}>
                Clear filters
              </button>
            )}
            <p className="game-filter-hint">Game or Activity, and Shorter or Longer, match either one.</p>
            <p className="game-filter-count" aria-live="polite">
              {selectedAttributes.length === 0
                ? `${GAMES_BY_TITLE.length} games`
                : `${visibleGames.length} of ${GAMES_BY_TITLE.length} games`}
            </p>
          </div>
          {isHost ? (
            <>
              <GameAttributeLegend />
              {visibleGames.length === 0 ? (
                <p className="game-filter-empty">No games match these filters.</p>
              ) : (
              <div className="game-grid">
                {visibleGames.map((game) => (
                  <article key={game.id} className="game-card">
                    <div className="game-card-emoji" aria-hidden="true">
                      <img className="game-card-icon" src={game.iconSrc} alt="" loading="lazy" />
                    </div>
                    <h3>
                      {game.title}
                      {game.beta ? (
                        <>
                          {" "}
                          <GameBetaBadge />
                        </>
                      ) : null}
                    </h3>
                    <ul className="game-card-attributes" aria-label={`${game.title} attributes`}>
                      {getGameAttributes(game.id).map((attr) => (
                        <li key={attr}>
                          <GameAttributeBadge attribute={attr} />
                        </li>
                      ))}
                    </ul>
                    <p>{game.description}</p>
              {game.id === "hangman" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Mode & creator</legend>
                  <label className={`mode-option${hangmanMode === "team" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="hangman-mode"
                      value="team"
                      checked={hangmanMode === "team"}
                      onChange={() => setHangmanMode("team")}
                    />
                    <span className="mode-option-title">Team vs host</span>
                    <span className="mode-option-hint">Anyone guesses. +1 guessers on win, +1 host on loss.</span>
                  </label>
                  <label className={`mode-option${hangmanMode === "turns" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="hangman-mode"
                      value="turns"
                      checked={hangmanMode === "turns"}
                      onChange={() => setHangmanMode("turns")}
                    />
                    <span className="mode-option-title">Take turns</span>
                    <span className="mode-option-hint">+1 per correct letter, +3 to the solver, -5 for the final miss.</span>
                  </label>
                  <label className="mode-picker-label" htmlFor="hangman-creator-select">
                    Puzzle creator
                  </label>
                  <select
                    id="hangman-creator-select"
                    value={hangmanCreatorId}
                    onChange={(event) => setHangmanCreatorId(event.target.value)}
                  >
                    {activeRoster.map((participant) => (
                      <option key={participant.id} value={participant.id}>
                        {participant.displayName}
                      </option>
                    ))}
                  </select>
                </fieldset>
              )}
              {game.id === "guessTheImage" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">First-round setup</legend>
                  <label className="mode-picker-label" htmlFor="guess-image-lobby-setup-select">
                    Who prepares the image?
                  </label>
                  <select
                    id="guess-image-lobby-setup-select"
                    value={guessImagePreparer}
                    onChange={(event) => setGuessImagePreparer(event.target.value)}
                  >
                    <option value={GUESS_IMAGE_LOBBY_EVERYONE}>
                      Everyone — each prepares; host picks whose image to guess
                    </option>
                    {activeRoster.map((participant) => (
                      <option key={participant.id} value={participant.id}>
                        {participant.displayName}
                        {participant.isHost ? " (host)" : ""}
                      </option>
                    ))}
                  </select>
                </fieldset>
              )}
              {game.id === "twentyQuestions" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Round setup</legend>
                  <label className="mode-picker-label" htmlFor="twenty-q-selector-select">
                    Item selector (answers yes / no)
                  </label>
                  <select
                    id="twenty-q-selector-select"
                    value={twentyQSelectorId}
                    onChange={(event) => setTwentyQSelectorId(event.target.value)}
                  >
                    {activeRoster.map((participant) => (
                      <option key={participant.id} value={participant.id}>
                        {participant.displayName}
                        {participant.isHost ? " (host)" : ""}
                      </option>
                    ))}
                  </select>
                  <label className="mode-picker-label" htmlFor="twenty-q-max-questions">
                    Question budget
                  </label>
                  <input
                    id="twenty-q-max-questions"
                    type="number"
                    min={1}
                    max={50}
                    value={twentyQMaxQuestions}
                    onChange={(event) => setTwentyQMaxQuestions(Number(event.target.value))}
                  />
                  <p className="mode-option-hint">1–50 questions (default 20). Guessers take turns asking.</p>
                </fieldset>
              )}
              {game.id === "wouldYouRather" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Round setup</legend>
                  <label className="mode-picker-label" htmlFor="would-you-rather-count">
                    How many prompts?
                  </label>
                  <input
                    id="would-you-rather-count"
                    type="number"
                    min={1}
                    max={200}
                    value={wouldYouRatherQuestions}
                    onChange={(event) => setWouldYouRatherQuestions(Number(event.target.value))}
                  />
                  <label className={`mode-option${wouldYouRatherAllowSubmissions ? " is-active" : ""}`}>
                    <input
                      type="checkbox"
                      checked={wouldYouRatherAllowSubmissions}
                      onChange={(event) => setWouldYouRatherAllowSubmissions(event.target.checked)}
                    />
                    <span className="mode-option-title">Allow player-submitted prompts during the round</span>
                    <span className="mode-option-hint">Host can approve or reject submissions before running them.</span>
                  </label>
                </fieldset>
              )}
              {game.id === "badAdvice" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Round setup</legend>
                  <label className="mode-picker-label" htmlFor="bad-advice-rounds">
                    How many rounds?
                  </label>
                  <input
                    id="bad-advice-rounds"
                    type="number"
                    min={1}
                    max={50}
                    value={badAdviceRounds}
                    onChange={(event) => setBadAdviceRounds(Number(event.target.value))}
                  />
                  <p className="mode-option-hint">1–50 rounds (default 5). Needs at least two players.</p>
                </fieldset>
              )}
              {game.id === "wheelOfFortune" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Puzzle source</legend>
                  <label className={`mode-option${wheelOfFortunePuzzleSource === "bank" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="wof-puzzle-source"
                      checked={wheelOfFortunePuzzleSource === "bank"}
                      onChange={() => setWheelOfFortunePuzzleSource("bank")}
                    />
                    <span className="mode-option-title">Puzzle bank</span>
                    <span className="mode-option-hint">Auto-pick four rounds + a bonus from the curated bank.</span>
                  </label>
                  <label className={`mode-option${wheelOfFortunePuzzleSource === "custom" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="wof-puzzle-source"
                      checked={wheelOfFortunePuzzleSource === "custom"}
                      onChange={() => setWheelOfFortunePuzzleSource("custom")}
                    />
                    <span className="mode-option-title">Custom puzzles</span>
                    <span className="mode-option-hint">Host enters four round puzzles and one bonus after start.</span>
                  </label>
                </fieldset>
              )}
              {game.id === "trivialPursuit" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Wedge rules</legend>
                  <label className={`mode-option${trivialPursuitWedgeMode === "fast" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="tp-wedge-mode"
                      checked={trivialPursuitWedgeMode === "fast"}
                      onChange={() => setTrivialPursuitWedgeMode("fast")}
                    />
                    <span className="mode-option-title">Fast</span>
                    <span className="mode-option-hint">
                      Earn a wedge on any correct answer for a category you do not have yet. Correct answers after that
                      still grant another roll.
                    </span>
                  </label>
                  <label className={`mode-option${trivialPursuitWedgeMode === "classic" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="tp-wedge-mode"
                      checked={trivialPursuitWedgeMode === "classic"}
                      onChange={() => setTrivialPursuitWedgeMode("classic")}
                    />
                    <span className="mode-option-title">Classic</span>
                    <span className="mode-option-hint">
                      Wedges only from the six headquarters spots at the end of each spoke.
                    </span>
                  </label>
                </fieldset>
              )}
              {game.id === "uno" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Rules</legend>
                  <label className={`mode-option${unoMode === "classic" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="uno-mode"
                      checked={unoMode === "classic"}
                      onChange={() => setUnoMode("classic")}
                    />
                    <span className="mode-option-title">Classic</span>
                    <span className="mode-option-hint">Standard 108-card UNO with draw one and pass.</span>
                  </label>
                  <label className={`mode-option${unoMode === "noMercy" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="uno-mode"
                      checked={unoMode === "noMercy"}
                      onChange={() => setUnoMode("noMercy")}
                    />
                    <span className="mode-option-title">No Mercy</span>
                    <span className="mode-option-hint">
                      Official Show &rsquo;Em No Mercy: stacking, 25-card knockout, 0/7 rules, and the 168-card deck.
                    </span>
                  </label>
                </fieldset>
              )}
              {game.id === "captionThis" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Round setup</legend>
                  <label className="mode-picker-label" htmlFor="caption-this-provider-select">
                    First image provider
                  </label>
                  <select
                    id="caption-this-provider-select"
                    value={captionThisProviderId}
                    onChange={(event) => setCaptionThisProviderId(event.target.value)}
                  >
                    {activeRoster.map((participant) => (
                      <option key={participant.id} value={participant.id}>
                        {participant.displayName}
                        {participant.isHost ? " (host)" : ""}
                      </option>
                    ))}
                  </select>
                  <p className="mode-option-hint">They upload the photo for the first round (needs at least two players).</p>
                </fieldset>
              )}
              {game.id === "taboo" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Turn</legend>
                  <label className="mode-picker-label" htmlFor="taboo-turn-seconds">
                    Seconds per turn
                  </label>
                  <input
                    id="taboo-turn-seconds"
                    type="number"
                    min={TABOO_TURN_MIN_MS / 1000}
                    max={TABOO_TURN_MAX_MS / 1000}
                    step={15}
                    value={tabooTurnSecs}
                    onChange={(event) => setTabooTurnSecs(Number(event.target.value))}
                  />
                  <label className="mode-picker-label" htmlFor="taboo-target-score">
                    Points to win
                  </label>
                  <input
                    id="taboo-target-score"
                    type="number"
                    min={TABOO_TARGET_MIN}
                    max={TABOO_TARGET_MAX}
                    step={1}
                    value={tabooTargetScore}
                    onChange={(event) => setTabooTargetScore(Number(event.target.value))}
                  />
                  <p className="mode-option-hint">
                    {TABOO_TURN_MIN_MS / 1000}–{TABOO_TURN_MAX_MS / 1000} seconds, first team to {TABOO_TARGET_MIN}–
                    {TABOO_TARGET_MAX}. Host assigns teams after starting.
                  </p>
                </fieldset>
              )}
              {game.id === "pictionary" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Drawing timer</legend>
                  <label className="mode-picker-label" htmlFor="pictionary-draw-seconds">
                    Seconds per drawing turn
                  </label>
                  <input
                    id="pictionary-draw-seconds"
                    type="number"
                    min={PICTORY_ROUND_DURATION_MIN_MS / 1000}
                    max={PICTORY_ROUND_DURATION_MAX_MS / 1000}
                    step={15}
                    value={pictionaryDrawSecs}
                    onChange={(event) => setPictionaryDrawSecs(Number(event.target.value))}
                  />
                  <p className="mode-option-hint">
                    {PICTORY_ROUND_DURATION_MIN_MS / 1000}–{PICTORY_ROUND_DURATION_MAX_MS / 1000} seconds (default{" "}
                    {PICTORY_ROUND_DURATION_DEFAULT_MS / 1000}). Host assigns teams after starting.
                  </p>
                </fieldset>
              )}
              {game.id === "applesToApples" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Mode</legend>
                  <label className={`mode-option${applesMode === "standard" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="apples-mode"
                      value="standard"
                      checked={applesMode === "standard"}
                      onChange={() => setApplesMode("standard")}
                    />
                    <span className="mode-option-title">Standard</span>
                    <span className="mode-option-hint">
                      After each round everyone redraws to six response cards.
                    </span>
                  </label>
                  <label className={`mode-option${applesMode === "finite" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="apples-mode"
                      value="finite"
                      checked={applesMode === "finite"}
                      onChange={() => setApplesMode("finite")}
                    />
                    <span className="mode-option-title">Finite</span>
                    <span className="mode-option-hint">
                      No redraws—exactly six table rounds, then the game ends (leftover cards are fine).
                    </span>
                  </label>
                  <p className="mode-option-hint">Needs at least three active players.</p>
                </fieldset>
              )}
              {game.id === "yahtzee" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Mode</legend>
                  <label className={`mode-option${yahtzeeMode === "turns" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="yahtzee-mode"
                      value="turns"
                      checked={yahtzeeMode === "turns"}
                      onChange={() => setYahtzeeMode("turns")}
                    />
                    <span className="mode-option-title">Classic turns</span>
                    <span className="mode-option-hint">One active roller at a time, passing after selecting a row.</span>
                  </label>
                  <label className={`mode-option${yahtzeeMode === "simultaneous" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="yahtzee-mode"
                      value="simultaneous"
                      checked={yahtzeeMode === "simultaneous"}
                      onChange={() => setYahtzeeMode("simultaneous")}
                    />
                    <span className="mode-option-title">Simultaneous</span>
                    <span className="mode-option-hint">
                      Everyone plays their own board at once; live progress tracks totals and rounds left.
                    </span>
                  </label>
                </fieldset>
              )}
              {game.id === "memory" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Board size</legend>
                  <label className={`mode-option${memoryBoardSize === "30" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="memory-board"
                      value="30"
                      checked={memoryBoardSize === "30"}
                      onChange={() => setMemoryBoardSize("30")}
                    />
                    <span className="mode-option-title">30 cards</span>
                    <span className="mode-option-hint">15 pairs in a 6×5 grid.</span>
                  </label>
                  <label className={`mode-option${memoryBoardSize === "36" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="memory-board"
                      value="36"
                      checked={memoryBoardSize === "36"}
                      onChange={() => setMemoryBoardSize("36")}
                    />
                    <span className="mode-option-title">36 cards</span>
                    <span className="mode-option-hint">18 pairs in a 6×6 grid (more game icons).</span>
                  </label>
                  <p className="mode-option-hint">Needs at least two active players.</p>
                </fieldset>
              )}
              {game.id === "storyBuilder" && (
                <fieldset className="mode-picker">
                  <legend className="mode-picker-label">Story setup</legend>
                  <label className={`mode-option${storyBuilderMode === "stock" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="story-builder-mode"
                      value="stock"
                      checked={storyBuilderMode === "stock"}
                      onChange={() => setStoryBuilderMode("stock")}
                    />
                    <span className="mode-option-title">Use a story starter</span>
                    <span className="mode-option-hint">Everyone builds on a random opening line from the library.</span>
                  </label>
                  <label className={`mode-option${storyBuilderMode === "scratch" ? " is-active" : ""}`}>
                    <input
                      type="radio"
                      name="story-builder-mode"
                      value="scratch"
                      checked={storyBuilderMode === "scratch"}
                      onChange={() => setStoryBuilderMode("scratch")}
                    />
                    <span className="mode-option-title">Start from scratch</span>
                    <span className="mode-option-hint">The first writer opens the story with no prior context.</span>
                  </label>
                  <label className="mode-picker-label" htmlFor="story-builder-first-turn">
                    Who goes first
                  </label>
                  <select
                    id="story-builder-first-turn"
                    value={storyBuilderFirstTurnId}
                    onChange={(event) => setStoryBuilderFirstTurnId(event.target.value)}
                  >
                    {activeRoster.map((participant) => (
                      <option key={participant.id} value={participant.id}>
                        {participant.displayName}
                        {participant.isHost ? " (host)" : ""}
                      </option>
                    ))}
                  </select>
                  <p className="mode-option-hint">Needs at least two active players.</p>
                </fieldset>
              )}
                    <div className="game-card-actions">
                      <button type="button" className="btn btn-primary" onClick={() => startGame(game.id)}>
                        Start
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => queueGame(game.id)}>
                        Queue
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              )}
            </>
          ) : visibleGames.length === 0 ? (
            <p className="game-filter-empty">No games match these filters.</p>
          ) : (
            <div className="game-grid-compact">
              {visibleGames.map((game) => {
                const isSelected = myPrefs.includes(game.id);
                const atPreferenceLimit = !isSelected && myPrefs.length >= MAX_LOBBY_GAME_PREFERENCES;
                const preferenceDisabled = !canInteractAsGuest || atPreferenceLimit;
                const preferenceTitle = !canInteractAsGuest
                  ? "You are benched and cannot vote from the lobby."
                  : atPreferenceLimit
                    ? `You can pick up to ${MAX_LOBBY_GAME_PREFERENCES} games.`
                    : undefined;
                return (
                  <article key={game.id} className="game-tile-compact">
                    <LobbyGameInfoTooltip
                      gameTitle={game.title}
                      description={game.description}
                      attributes={getGameAttributes(game.id)}
                      beta={game.beta}
                    />
                    <div className="game-tile-compact-body">
                      <div className="game-tile-compact-icon" aria-hidden="true">
                        <img className="game-tile-compact-icon-img" src={game.iconSrc} alt="" loading="lazy" />
                      </div>
                      <div className="game-tile-compact-main">
                        <h3 className="game-tile-compact-title">
                          {game.title}
                          {game.beta ? (
                            <>
                              {" "}
                              <GameBetaBadge />
                            </>
                          ) : null}
                        </h3>
                        <button
                          type="button"
                          className={`btn btn-secondary btn-sm lobby-want-game${
                            isSelected ? " is-selected" : ""
                          }`}
                          disabled={preferenceDisabled}
                          title={preferenceTitle}
                          onClick={() => send({ type: "lobby:setGamePreference", payload: { game: game.id } })}
                        >
                          Play this!
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
      <ProfileViewModal
        apiBase={apiBase}
        sessionId={session.sessionId}
        participantId={profileModalParticipantId}
        onClose={() => setProfileModalParticipantId(null)}
      />
    </div>
  );
}
