import { useEffect, useState } from "react";
import type {
  ClientEvent,
  CodenamesCardPublic,
  CodenamesClueCount,
  CodenamesColor,
  CodenamesState,
  SessionState
} from "../../../shared/contracts";
import { activeParticipants } from "../utils/participants";
import { PlayerName } from "../components/PlayerName";
import { CodenamesActivityFeed } from "./codenames/ActivityFeed";
import { CodenamesBoard } from "./codenames/Board";
import "./codenames/codenames.css";

const teamLabel = (team: "red" | "blue"): string => (team === "red" ? "Red" : "Blue");

function relatedCaption(count: CodenamesClueCount): string {
  if (count === "unlimited") {
    return "Related cards";
  }
  return count === 1 ? "Related card" : "Related cards";
}

function ClueBanner({
  word,
  count,
  guessesRemaining
}: {
  word: string;
  count: CodenamesClueCount;
  guessesRemaining: number | "unlimited" | null;
}): JSX.Element {
  const related = count === "unlimited" ? "Any" : String(count);
  const guesses = guessesRemaining === "unlimited" || guessesRemaining === null ? "Any" : String(guessesRemaining);
  return (
    <div className="codenames-clue-banner">
      <p className="codenames-clue-kicker">Clue</p>
      <p className="codenames-clue-word">{word}</p>
      <div className="codenames-clue-stats">
        <div className="codenames-clue-stat">
          <span className="codenames-clue-stat-value">{related}</span>
          <span className="codenames-clue-stat-caption">{relatedCaption(count)}</span>
        </div>
        <div className="codenames-clue-stat">
          <span className="codenames-clue-stat-value">{guesses}</span>
          <span className="codenames-clue-stat-caption">Guesses left</span>
        </div>
      </div>
    </div>
  );
}

function countCards(cards: CodenamesCardPublic[], color: CodenamesColor, revealed: boolean): number {
  return cards.filter((card) => card.color === color && card.revealed === revealed).length;
}

export function CodenamesGame({
  session,
  currentParticipantId,
  isHost,
  canPlay = true,
  send
}: {
  session: SessionState;
  currentParticipantId: string;
  isHost: boolean;
  canPlay?: boolean;
  send: (event: ClientEvent) => void;
}): JSX.Element | null {
  const game = session.gameState?.type === "codenames" ? session.gameState.state : null;
  if (!game) {
    return null;
  }
  if (game.status === "teamSetup") {
    return (
      <CodenamesSetup
        session={session}
        state={game}
        isHost={isHost}
        send={send}
      />
    );
  }
  return (
    <CodenamesPlay
      session={session}
      state={game}
      currentParticipantId={currentParticipantId}
      isHost={isHost}
      canPlay={canPlay}
      send={send}
    />
  );
}

function CodenamesSetup({
  session,
  state,
  isHost,
  send
}: {
  session: SessionState;
  state: Extract<CodenamesState, { status: "teamSetup" }>;
  isHost: boolean;
  send: (event: ClientEvent) => void;
}): JSX.Element {
  const roster = activeParticipants(session.participants);
  const [redIds, setRedIds] = useState<string[]>(state.redIds);
  const [blueIds, setBlueIds] = useState<string[]>(state.blueIds);
  const [redMaster, setRedMaster] = useState<string | null>(state.redCodeMasterId);
  const [blueMaster, setBlueMaster] = useState<string | null>(state.blueCodeMasterId);

  const assign = (participantId: string, team: "red" | "blue" | "none"): void => {
    setRedIds((ids) => ids.filter((id) => id !== participantId));
    setBlueIds((ids) => ids.filter((id) => id !== participantId));
    if (redMaster === participantId && team !== "red") {
      setRedMaster(null);
    }
    if (blueMaster === participantId && team !== "blue") {
      setBlueMaster(null);
    }
    if (team === "red") {
      setRedIds((ids) => [...ids, participantId]);
    } else if (team === "blue") {
      setBlueIds((ids) => [...ids, participantId]);
    }
  };

  const toggleMaster = (participantId: string, team: "red" | "blue"): void => {
    if (team === "red") {
      setRedMaster((current) => (current === participantId ? null : participantId));
      return;
    }
    setBlueMaster((current) => (current === participantId ? null : participantId));
  };

  const rosterIds = new Set(roster.map((participant) => participant.id));
  const assigned = new Set([...redIds, ...blueIds]);
  const everyoneAssigned = roster.every((participant) => assigned.has(participant.id)) && assigned.size === rosterIds.size;
  const redGuessers = redIds.filter((id) => id !== redMaster).length;
  const blueGuessers = blueIds.filter((id) => id !== blueMaster).length;
  const ready =
    everyoneAssigned &&
    redIds.length >= 2 &&
    blueIds.length >= 2 &&
    redMaster !== null &&
    redIds.includes(redMaster) &&
    blueMaster !== null &&
    blueIds.includes(blueMaster) &&
    redGuessers >= 1 &&
    blueGuessers >= 1;

  if (!isHost) {
    return (
      <section className="card">
        <header className="card-head">
          <h2>Codenames</h2>
        </header>
        <p>Only the host can assign teams and code masters. Stay on this screen until the board is dealt.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <header className="card-head">
        <h2>Codenames</h2>
      </header>
      <p>
        Put every active player on Red or Blue. Each team needs one code master and at least one guesser.
      </p>
      <ul className="pictionary-team-picks">
        {roster.map((participant) => {
          const onRed = redIds.includes(participant.id);
          const onBlue = blueIds.includes(participant.id);
          const isMaster = redMaster === participant.id || blueMaster === participant.id;
          return (
            <li key={participant.id} className="pictionary-team-pick-row">
              <span className="pictionary-team-pick-name">
                <PlayerName participant={participant} size="xs" inline />
              </span>
              <div className="pictionary-team-pick-actions">
                <label className="pictionary-team-radio">
                  <input
                    type="radio"
                    name={`codenames-team-${participant.id}`}
                    checked={onRed}
                    onChange={() => assign(participant.id, "red")}
                  />
                  Red
                </label>
                <label className="pictionary-team-radio">
                  <input
                    type="radio"
                    name={`codenames-team-${participant.id}`}
                    checked={onBlue}
                    onChange={() => assign(participant.id, "blue")}
                  />
                  Blue
                </label>
                <label className="pictionary-team-radio">
                  <input
                    type="checkbox"
                    checked={isMaster}
                    disabled={!onRed && !onBlue}
                    onChange={() => toggleMaster(participant.id, onRed ? "red" : "blue")}
                  />
                  Code master
                </label>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="pictionary-setup-actions">
        <button
          type="button"
          className="btn"
          disabled={!ready}
          onClick={() => {
            if (!redMaster || !blueMaster) {
              return;
            }
            send({
              type: "codenames:setRoster",
              payload: {
                redIds,
                blueIds,
                redCodeMasterId: redMaster,
                blueCodeMasterId: blueMaster
              }
            });
            send({ type: "codenames:beginPlay", payload: {} });
          }}
        >
          Start Codenames
        </button>
      </div>
    </section>
  );
}

function CodenamesPlay({
  session,
  state,
  currentParticipantId,
  isHost,
  canPlay,
  send
}: {
  session: SessionState;
  state: Exclude<CodenamesState, { status: "teamSetup" }>;
  currentParticipantId: string;
  isHost: boolean;
  canPlay: boolean;
  send: (event: ClientEvent) => void;
}): JSX.Element {
  const [clueWord, setClueWord] = useState("");
  const [clueCount, setClueCount] = useState("1");
  const onRed = state.redIds.includes(currentParticipantId);
  const onBlue = state.blueIds.includes(currentParticipantId);
  const myTeam = onRed ? "red" : onBlue ? "blue" : null;
  const isCodeMaster =
    currentParticipantId === state.redCodeMasterId || currentParticipantId === state.blueCodeMasterId;
  const playing = state.status === "givingClue" || state.status === "guessing";
  const activeTeam = playing ? state.activeTeam : null;
  const myTurn = myTeam !== null && activeTeam === myTeam;
  const canGiveClue = canPlay && state.status === "givingClue" && myTurn && isCodeMaster;
  const canGuess = canPlay && state.status === "guessing" && myTurn && !isCodeMaster;
  const canEndTurn = canGuess && state.status === "guessing" && state.guessesMade >= 1;
  const suggestEndTurn =
    state.status === "guessing" &&
    canEndTurn &&
    state.currentClue !== null &&
    state.currentClue.count !== "unlimited" &&
    state.guessesMade >= state.currentClue.count;
  const cards = state.cards;

  if (state.status === "finished") {
    return <FinishedView state={state} session={session} isHost={isHost} send={send} />;
  }

  const role = isCodeMaster
    ? `You are the ${teamLabel(myTeam === "blue" ? "blue" : "red")} code master.`
    : myTeam
      ? `You are a ${teamLabel(myTeam)} guesser.`
      : "You are watching this board.";

  const turn =
    state.status === "givingClue"
      ? `${teamLabel(state.activeTeam)} code master, give a one-word clue.`
      : `${teamLabel(state.activeTeam)} guessers, highlight a card, then confirm it.`;

  const submitClue = (): void => {
    const count: CodenamesClueCount = clueCount === "unlimited" ? "unlimited" : Number(clueCount);
    send({ type: "codenames:giveClue", payload: { word: clueWord, count } });
    setClueWord("");
  };

  const myAction = canGiveClue ? "codeMaster" : canGuess ? "guesser" : null;

  return (
    <div className="codenames-play">
      {myAction && myTeam ? (
        <ActionBanner role={myAction} team={myTeam} />
      ) : null}
      <div className="codenames-layout">
      <section className="card">
        <header className="card-head">
          <h2>Codenames</h2>
        </header>
        <div className="codenames-banner">
          <p className="codenames-role">{role}</p>
          <p className="codenames-turn">{turn}</p>
          {state.status === "guessing" && state.currentClue ? (
            <ClueBanner
              word={state.currentClue.word}
              count={state.currentClue.count}
              guessesRemaining={state.guessesRemaining}
            />
          ) : null}
          <p className="codenames-counts">
            Found — Red {countCards(cards, "red", true)}, Blue {countCards(cards, "blue", true)}
            {isCodeMaster
              ? ` · Left — Red ${countCards(cards, "red", false)}, Blue ${countCards(cards, "blue", false)}`
              : ""}
          </p>
        </div>
        <CodenamesBoard
          cards={cards}
          selectedCardId={state.status === "guessing" ? state.selectedCardId : null}
          canGuess={canGuess}
          onSelect={(cardId) => send({ type: "codenames:select", payload: { cardId } })}
          onConfirm={(cardId) => send({ type: "codenames:guess", payload: { cardId } })}
          onUnselect={() => send({ type: "codenames:select", payload: { cardId: null } })}
        />
        {canGiveClue ? (
          <form
            className="codenames-actions"
            onSubmit={(event) => {
              event.preventDefault();
              submitClue();
            }}
          >
            <label>
              Clue
              <input
                value={clueWord}
                onChange={(event) => setClueWord(event.target.value)}
                maxLength={40}
                autoComplete="off"
              />
            </label>
            <label>
              Number
              <select value={clueCount} onChange={(event) => setClueCount(event.target.value)}>
                {Array.from({ length: 10 }, (_, number) => (
                  <option key={number} value={String(number)}>
                    {number}
                  </option>
                ))}
                <option value="unlimited">Unlimited</option>
              </select>
            </label>
            <button type="submit" className="btn" disabled={clueWord.trim().length === 0}>
              Give clue
            </button>
          </form>
        ) : null}
        {canGuess ? (
          <div className="codenames-actions">
            <button
              type="button"
              className={`btn btn-secondary${suggestEndTurn ? " codenames-end-turn-pulse" : ""}`}
              disabled={!canEndTurn}
              onClick={() => send({ type: "codenames:endTurn", payload: {} })}
            >
              End turn
            </button>
          </div>
        ) : null}
      </section>
      <CodenamesActivityFeed entries={state.activityLog} participants={session.participants} />
      </div>
    </div>
  );
}

function FinishedView({
  state,
  session,
  isHost,
  send
}: {
  state: Extract<CodenamesState, { status: "finished" }>;
  session: SessionState;
  isHost: boolean;
  send: (event: ClientEvent) => void;
}): JSX.Element {
  const winnerName = teamLabel(state.winner);
  const pointLabel = state.winnerPoints === 1 ? "point" : "points";
  const assassinGuess = [...state.activityLog]
    .reverse()
    .find((entry): entry is Extract<typeof entry, { kind: "guess" }> => entry.kind === "guess" && entry.color === "assassin");
  return (
    <div className="codenames-play">
      <section className={`codenames-result codenames-result--${state.winner}`} aria-label="Game result">
        <p className="codenames-result-kicker">Game over</p>
        <h2 className="codenames-result-winner">{winnerName} wins</h2>
        <p className="codenames-result-points">
          <span className="codenames-result-points-value">{state.winnerPoints}</span>
          <span>
            Friday Fusion {pointLabel} for each {winnerName} player
          </span>
        </p>
        {state.winReason === "assassin" ? (
          <div className="codenames-result-assassin" role="note">
            <p className="codenames-result-assassin-title">The assassin was opened</p>
            <p>
              {assassinGuess ? (
                <>
                  <PlayerName participantId={assassinGuess.participantId} participants={session.participants} size="xs" inline />
                  {" contacted the assassin. "}
                </>
              ) : (
                "The guessing team contacted the assassin. "
              )}
              That ends the game, and {winnerName} wins.
            </p>
          </div>
        ) : (
          <p className="codenames-result-reason">{winnerName} found every one of their agents.</p>
        )}
        {isHost ? (
          <button type="button" className="btn" onClick={() => send({ type: "codenames:newBoard", payload: {} })}>
            New board
          </button>
        ) : null}
      </section>
      <div className="codenames-layout">
        <section className="card">
          <header className="card-head">
            <h2>The key</h2>
          </header>
          <CodenamesBoard
            cards={state.cards}
            selectedCardId={null}
            canGuess={false}
            onSelect={() => {}}
            onConfirm={() => {}}
            onUnselect={() => {}}
          />
        </section>
        <CodenamesActivityFeed entries={state.activityLog} participants={session.participants} />
      </div>
    </div>
  );
}

function ActionBanner({ role, team }: { role: "codeMaster" | "guesser"; team: "red" | "blue" }): JSX.Element {
  const [helpOpen, setHelpOpen] = useState(false);
  useEffect(() => {
    if (!helpOpen) {
      return;
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [helpOpen]);

  const tone = role === "codeMaster" ? team : "neutral";
  const message =
    role === "codeMaster"
      ? `Your turn. Give a one-word ${teamLabel(team)} clue.`
      : `Your turn. Choose a card for ${teamLabel(team)}.`;

  return (
    <>
      <div className={`codenames-action-banner codenames-action-banner--${tone}`} role="status">
        <p>{message}</p>
        <button type="button" className="btn btn-sm" onClick={() => setHelpOpen(true)}>
          Help
        </button>
      </div>
      {helpOpen ? <RoleHelp role={role} onClose={() => setHelpOpen(false)} /> : null}
    </>
  );
}

function RoleHelp({ role, onClose }: { role: "codeMaster" | "guesser"; onClose: () => void }): JSX.Element {
  const title = role === "codeMaster" ? "Code master advice" : "Guesser advice";
  const tips =
    role === "codeMaster"
      ? [
          "Point your team only at your color. The other team's words, the tan neutrals, and the black assassin are traps.",
          "Give one word and a number. The number is how many of your own words you mean.",
          "Don't say a word that's on the board, or part of one.",
          "Choose a connection that fits your words and not the other team's.",
          "A smaller number is safer. Your team is allowed one extra guess after the number you give.",
          "After the clue, let them decide. Don't add hints."
        ]
      : [
          "The number is how many of your team's words the code master thinks fit this clue.",
          "Talk it over, highlight a card so everyone can see what you're considering, then confirm with the check or back out with the X.",
          "You can always take one extra guess beyond that number. Use it if an earlier clue still fits, or if you just want to try your luck.",
          "Stop when the remaining words feel risky. End turn pulses once you've matched the related-card count.",
          "Opening the assassin loses the game immediately. When you're unsure, ending the turn is the safer play."
        ];
  return (
    <div className="confirm-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="confirm-modal codenames-help-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="codenames-help-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="codenames-help-title">{title}</h3>
        <ul>
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <div className="confirm-modal-actions">
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
