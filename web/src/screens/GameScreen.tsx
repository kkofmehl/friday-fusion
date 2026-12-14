import { useState } from "react";
import { createPortal } from "react-dom";
import type { ClientEvent, GameType, SessionState } from "../../../shared/contracts";
import { PlayerList } from "../components/PlayerList";
import { SessionQueuePanel } from "../components/SessionQueuePanel";
import { MyProfilePanel, type ProfileAuth } from "../components/MyProfilePanel";
import { ProfileViewModal } from "../components/ProfileViewModal";
import { HangmanGame } from "../games/HangmanGame";
import { activeParticipants } from "../utils/participants";
import { IcebreakerGame } from "../games/IcebreakerGame";
import { GuessWhoSaidItGame } from "../games/GuessWhoSaidItGame";
import { TwoTruthsGame } from "../games/TwoTruthsGame";
import { TriviaGame } from "../games/TriviaGame";
import { WouldYouRatherGame } from "../games/WouldYouRatherGame";
import { GuessTheImageGame } from "../games/GuessTheImageGame";
import { TwentyQuestionsGame } from "../games/TwentyQuestionsGame";
import { CaptionThisGame } from "../games/CaptionThisGame";
import { PictionaryGame } from "../games/PictionaryGame";
import { ApplesToApplesGame } from "../games/ApplesToApplesGame";
import { UnoGame } from "../games/UnoGame";
import { BsGame } from "../games/BsGame";
import { MadlibsGame } from "../games/MadlibsGame";
import { CatchPhraseGame } from "../games/CatchPhraseGame";
import { TabooGame } from "../games/TabooGame";
import { YahtzeeGame } from "../games/YahtzeeGame";
import { ScattergoriesGame } from "../games/ScattergoriesGame";
import { StoryBuilderGame } from "../games/StoryBuilderGame";
import { MemoryGame } from "../games/MemoryGame";
import { WordleGame } from "../games/WordleGame";
import { TypeRaceGame } from "../games/TypeRaceGame";
import { MonopolyDealGame } from "../games/MonopolyDealGame";
import { MonopolyDealActionFeed } from "../games/monopolyDeal/ActionFeed";
import { SplendorGame } from "../games/SplendorGame";
import "../games/playStage.css";
import { FriendlyFeudGame } from "../games/FriendlyFeudGame";
import { BadAdviceGame } from "../games/BadAdviceGame";
import { WheelOfFortuneGame } from "../games/WheelOfFortuneGame";
import { TrivialPursuitGame } from "../games/TrivialPursuitGame";
import { CodenamesGame } from "../games/CodenamesGame";
import { ClueGame } from "../games/ClueGame";

const GAME_ICON_BY_ID: Record<string, string> = {
  hangman: "/game_icons/hangman.png",
  twoTruthsLie: "/game_icons/two_truths_and_one_lie.png",
  trivia: "/game_icons/trivia.png",
  wouldYouRather: "/game_icons/would_you_rather.png",
  icebreaker: "/game_icons/ice_breaker_questions.png",
  guessWhoSaidIt: "/game_icons/guess_who_said_it.png",
  guessTheImage: "/game_icons/guess_the_image.png",
  twentyQuestions: "/game_icons/20_questions.png",
  captionThis: "/game_icons/caption_this.png",
  badAdvice: "/game_icons/bad_advice.png",
  pictionary: "/game_icons/pictionary.png",
  applesToApples: "/game_icons/apples_to_apples.png",
  uno: "/game_icons/uno.png",
  bs: "/game_icons/bs.png",
  madlibs: "/game_icons/madlibs.png",
  catchPhrase: "/game_icons/catchphrase.png",
  taboo: "/game_icons/taboo.png",
  yahtzee: "/game_icons/yahtzee.png",
  scattergories: "/game_icons/scattegories.png",
  storyBuilder: "/game_icons/story_builder.png",
  memory: "/game_icons/memory.png",
  wordle: "/game_icons/wordle.png",
  typeRace: "/game_icons/type_race.png",
  monopolyDeal: "/game_icons/monopoly_deal.png",
  splendor: "/game_icons/splendor.png",
  friendlyFeud: "/game_icons/friendly_feud.png",
  wheelOfFortune: "/game_icons/wheel_of_fortune.png",
  trivialPursuit: "/game_icons/trivial_pursuit.png",
  codenames: "/game_icons/codenames.png",
  clue: "/game_icons/clue.png"
};

const GAME_TITLES_BY_ID: Record<GameType, string> = {
  hangman: "Hangman",
  twoTruthsLie: "Two Truths and a Lie",
  trivia: "Trivia",
  wouldYouRather: "Would You Rather",
  icebreaker: "Icebreaker Questions",
  guessWhoSaidIt: "Guess Who Said It?",
  guessTheImage: "Guess the image",
  twentyQuestions: "20 Questions",
  captionThis: "Caption This",
  badAdvice: "Bad Advice",
  pictionary: "Pictionary",
  applesToApples: "Apples to Apples",
  uno: "UNO",
  bs: "BS",
  madlibs: "Madlibs",
  catchPhrase: "Catch Phrase",
  taboo: "Taboo",
  yahtzee: "Yahtzee",
  scattergories: "Scattergories",
  storyBuilder: "Story Builder",
  memory: "Memory",
  wordle: "Wordle Race",
  typeRace: "Type Race",
  monopolyDeal: "Monopoly Deal",
  splendor: "Splendor",
  friendlyFeud: "Friendly Feud",
  wheelOfFortune: "Wheel of Fortune",
  trivialPursuit: "Trivial Pursuit",
  codenames: "Codenames",
  clue: "Clue"
};

export function GameScreen({
  session,
  currentParticipantId,
  isHost,
  canPlay,
  send,
  apiBase,
  profileAuth = null,
  onProfileAuthChange = () => {}
}: {
  session: SessionState;
  currentParticipantId: string;
  isHost: boolean;
  /** When false, the current user is benched and cannot interact with the game surface. */
  canPlay: boolean;
  send: (event: ClientEvent) => void;
  apiBase: string;
  profileAuth?: ProfileAuth | null;
  onProfileAuthChange?: (auth: ProfileAuth | null) => void;
}): JSX.Element {
  const [profileModalParticipantId, setProfileModalParticipantId] = useState<string | null>(null);
  const [showMyProfile, setShowMyProfile] = useState(false);
  const [showEndGameConfirm, setShowEndGameConfirm] = useState(false);
  const queueLength = session.sessionGameQueue?.length ?? 0;
  const hangmanState = session.gameState?.type === "hangman" ? session.gameState.state : null;
  const hangmanRoster = hangmanState ? activeParticipants(session.participants) : [];
  const rotatedCreatorId = hangmanState
    ? (
      hangmanRoster.length > 0
        ? hangmanRoster[
          (hangmanRoster.findIndex((participant) => participant.id === hangmanState.puzzleCreatorId) + 1)
          % hangmanRoster.length
        ]?.id ?? hangmanState.puzzleCreatorId
        : hangmanState.puzzleCreatorId
    )
    : null;

  const restartPayload: ClientEvent = session.gameState?.type === "hangman"
    ? {
      type: "game:start",
      payload: {
        game: "hangman",
        options: {
          hangmanMode: session.gameState.state.mode,
          hangmanCreatorId: rotatedCreatorId ?? session.gameState.state.puzzleCreatorId
        }
      }
    }
    : session.gameState?.type === "twentyQuestions"
    ? {
        type: "game:start",
        payload: {
          game: "twentyQuestions",
          options: {
            twentyQuestionsItemSelectorId: session.gameState.state.itemSelectorId,
            twentyQuestionsMaxQuestions: session.gameState.state.maxQuestions
          }
        }
      }
    : session.gameState?.type === "wouldYouRather"
    ? {
        type: "game:start",
        payload: {
          game: "wouldYouRather",
          options: {
            wouldYouRatherTotalQuestions: session.gameState.state.totalQuestions,
            wouldYouRatherAllowParticipantSubmissions: session.gameState.state.allowParticipantSubmissions
          }
        }
      }
    : session.gameState?.type === "captionThis"
    ? {
        type: "game:start",
        payload: {
          game: "captionThis",
          options: { captionThisImageProviderId: session.gameState.state.imageProviderId }
        }
      }
    : session.gameState?.type === "pictionary"
    ? {
        type: "game:start",
        payload: {
          game: "pictionary",
          options: { pictionaryRoundDurationMs: session.gameState.state.roundDurationMs }
        }
      }
    : session.gameState?.type === "applesToApples"
    ? {
        type: "game:start",
        payload: {
          game: "applesToApples",
          options: { applesToApplesMode: session.gameState.state.mode }
        }
      }
    : session.gameState?.type === "uno"
    ? { type: "game:start", payload: { game: "uno" } }
    : session.gameState?.type === "bs"
    ? { type: "game:start", payload: { game: "bs" } }
    : session.gameState?.type === "madlibs"
    ? { type: "game:start", payload: { game: "madlibs" } }
    : session.gameState?.type === "yahtzee"
    ? {
        type: "game:start",
        payload: { game: "yahtzee", options: { yahtzeeMode: session.gameState.state.mode } }
      }
    : session.gameState?.type === "scattergories"
    ? { type: "game:start", payload: { game: "scattergories" } }
    : session.gameState?.type === "storyBuilder"
    ? {
        type: "game:start",
        payload: {
          game: "storyBuilder",
          options: {
            storyBuilderMode: session.gameState.state.mode,
            storyBuilderFirstTurnParticipantId: session.gameState.state.firstTurnParticipantId
          }
        }
      }
    : session.gameState?.type === "memory"
    ? {
        type: "game:start",
        payload: {
          game: "memory",
          options: { memoryBoardSize: session.gameState.state.boardSize }
        }
      }
    : session.gameState?.type === "wheelOfFortune"
    ? {
        type: "game:start",
        payload: {
          game: "wheelOfFortune",
          options: {
            wheelOfFortunePuzzleSource:
              session.gameState.state.status === "setup"
                ? session.gameState.state.puzzleSource
                : "bank"
          }
        }
      }
    : session.gameState?.type === "trivialPursuit"
    ? {
        type: "game:start",
        payload: {
          game: "trivialPursuit",
          options: { trivialPursuitWedgeMode: session.gameState.state.wedgeMode }
        }
      }
    : session.gameState?.type === "taboo"
    ? {
        type: "game:start",
        payload: {
          game: "taboo",
          options: {
            tabooTurnDurationMs: session.gameState.state.turnDurationMs,
            tabooTargetScore: session.gameState.state.targetScore
          }
        }
      }
    : { type: "game:start", payload: { game: session.activeGame ?? "hangman" } };
  const currentGameId = session.gameState?.type ?? session.activeGame;
  const currentGameIcon = currentGameId ? GAME_ICON_BY_ID[currentGameId] : null;
  const monopolyDealActionLog =
    session.gameState?.type === "monopolyDeal" && session.gameState.state.status !== "wagering"
      ? session.gameState.state.actionLog ?? []
      : null;

  const renderGame = () => {
    if (session.gameState?.type === "hangman") {
      return <HangmanGame session={session} currentParticipantId={currentParticipantId} isHost={isHost} send={send} />;
    }
    if (session.gameState?.type === "twoTruthsLie") {
      return <TwoTruthsGame session={session} currentParticipantId={currentParticipantId} isHost={isHost} send={send} />;
    }
    if (session.gameState?.type === "trivia") {
      return (
        <TriviaGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
          apiBase={apiBase}
        />
      );
    }
    if (session.gameState?.type === "wouldYouRather") {
      return (
        <WouldYouRatherGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "icebreaker") {
      return (
        <IcebreakerGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
          apiBase={apiBase}
        />
      );
    }
    if (session.gameState?.type === "guessWhoSaidIt") {
      return (
        <GuessWhoSaidItGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
          apiBase={apiBase}
        />
      );
    }
    if (session.gameState?.type === "guessTheImage") {
      return (
        <GuessTheImageGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
          apiBase={apiBase}
        />
      );
    }
    if (session.gameState?.type === "twentyQuestions") {
      return (
        <TwentyQuestionsGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "captionThis") {
      return (
        <CaptionThisGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
          apiBase={apiBase}
        />
      );
    }
    if (session.gameState?.type === "pictionary") {
      return (
        <PictionaryGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "applesToApples") {
      return (
        <ApplesToApplesGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "uno") {
      return (
        <UnoGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "bs") {
      return (
        <BsGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "madlibs") {
      return (
        <MadlibsGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "catchPhrase") {
      return (
        <CatchPhraseGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "taboo") {
      return (
        <TabooGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "yahtzee") {
      return (
        <YahtzeeGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "scattergories") {
      return (
        <ScattergoriesGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
          apiBase={apiBase}
        />
      );
    }
    if (session.gameState?.type === "storyBuilder") {
      return (
        <StoryBuilderGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "memory") {
      return (
        <MemoryGame
          session={session}
          currentParticipantId={currentParticipantId}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "wordle") {
      return (
        <WordleGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "typeRace") {
      return (
        <TypeRaceGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "monopolyDeal") {
      return (
        <MonopolyDealGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "splendor") {
      return (
        <SplendorGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "friendlyFeud") {
      return (
        <FriendlyFeudGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "badAdvice") {
      return (
        <BadAdviceGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "wheelOfFortune") {
      return (
        <WheelOfFortuneGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "trivialPursuit") {
      return (
        <TrivialPursuitGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "codenames") {
      return (
        <CodenamesGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          canPlay={canPlay}
          send={send}
        />
      );
    }
    if (session.gameState?.type === "clue") {
      return (
        <ClueGame
          session={session}
          currentParticipantId={currentParticipantId}
          isHost={isHost}
          send={send}
        />
      );
    }
    return null;
  };

  return (
    <div className="lobby-grid">
      <div className="game-side-rail">
        <aside className="card card-players">
          <header className="card-head">
            <h2>Players</h2>
            <span className="count-pill">{session.participants.length}</span>
          </header>
          <PlayerList
            session={session}
            currentParticipantId={currentParticipantId}
            isHost={isHost}
            send={send}
            allowActivate={false}
            allowBench={false}
            onViewProfile={setProfileModalParticipantId}
          />
          <SessionQueuePanel
            session={session}
            isHost={isHost}
            send={send}
            mode="inGame"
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
            {isHost && (
              <>
              {queueLength > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => send({ type: "queue:next", payload: {} })}
                  title="End the current game and start the next queued game"
                >
                  Next in queue
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => send(restartPayload)}
                title="Restart the current game"
              >
                Restart game
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowEndGameConfirm(true)}
                title="End the current game and return to the lobby"
              >
                End game
              </button>
              </>
            )}
          </div>
        </aside>
        {showEndGameConfirm
          ? createPortal(
              <div
                className="confirm-modal-backdrop confirm-modal-backdrop--front"
                role="presentation"
                onClick={() => setShowEndGameConfirm(false)}
              >
                <div
                  className="confirm-modal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="end-game-confirm-title"
                  onClick={(event) => event.stopPropagation()}
                >
                  <h3 id="end-game-confirm-title">End game?</h3>
                  <p>This ends the current game and returns everyone to the lobby.</p>
                  <div className="confirm-modal-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowEndGameConfirm(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setShowEndGameConfirm(false);
                        send({ type: "game:end", payload: {} });
                      }}
                    >
                      End game
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )
          : null}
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
        {currentGameIcon && (
          <div className="card game-side-icon-card" aria-label="Current game icon">
            <img src={currentGameIcon} alt="" className="game-side-icon-image" loading="lazy" />
          </div>
        )}
        {monopolyDealActionLog ? (
          <MonopolyDealActionFeed entries={monopolyDealActionLog} participants={session.participants} />
        ) : null}
      </div>

      <div className={`game-stage${canPlay ? "" : " game-stage--readonly"}`}>{renderGame()}</div>
      <ProfileViewModal
        apiBase={apiBase}
        sessionId={session.sessionId}
        participantId={profileModalParticipantId}
        onClose={() => setProfileModalParticipantId(null)}
      />
    </div>
  );
}
