import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { ClientEvent, ClueState, SessionState } from "../../../shared/contracts";
import {
  CLUE_ROOMS,
  CLUE_SUSPECTS,
  CLUE_WEAPONS,
  clueCardLabel,
  clueDisproveAskOrder,
  clueRoomName,
  clueSuspectName,
  clueTurnOptions,
  clueWeaponName,
  occupiedHallSquares,
  roomCard,
  suspectCard,
  weaponCard,
  type ClueCardId,
  type ClueRoomId,
  type ClueSuspectId,
  type ClueWeaponId
} from "../../../shared/clueLogic";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { PlayerName } from "../components/PlayerName";
import { ClueTable } from "./clue/ClueTable";
import "./clue/clue.css";

const RULES: { title: string; body: string }[] = [
  {
    title: "The case",
    body: "Mr. Boddy has been found dead in his mansion. One suspect, one weapon, and one room are hidden in the case file. Figure out all three. Everyone else is holding the cards that are not the solution."
  },
  {
    title: "Setup",
    body: "Three to six detectives. Each player claims a suspect. Unused suspects still stand on their starting squares and can be suggested. Six weapons start in six different rooms. Miss Scarlet goes first, then Colonel Mustard, Mrs. White, Mr. Green, Mrs. Peacock, and Professor Plum, skipping anyone nobody is playing."
  },
  {
    title: "On your turn",
    body: "Roll one die and move, or take a secret passage if you start in a corner room. You may accuse on your turn from a hallway or a room. A suggestion is optional, and only about the room you are in."
  },
  {
    title: "Moving",
    body: "Move that many hallway squares, forward, back, or turning, but not diagonally and not onto a square you already used this turn. You cannot land on or pass through another suspect. A doorway is not a square. Entering a room ends the move, even if the roll was higher. You cannot leave a room and re-enter it on the same turn. If every door is blocked, you wait."
  },
  {
    title: "Secret passages",
    body: "Study connects to Kitchen, and Lounge connects to Conservatory. From one of those rooms, at the start of your turn, you may take the passage instead of rolling. You have entered the room on the other side and may suggest there."
  },
  {
    title: "Suggestions",
    body: "Name any suspect and any weapon, plus the room you are standing in. Those two pieces move into the room. You may suggest when you enter a room, including by a secret passage, or at the start of a turn if someone else's suggestion moved you there. You cannot suggest again in that room until you leave and come back. Suggesting a card you already hold is allowed; it just won't be the solution."
  },
  {
    title: "Showing a card",
    body: "Starting with the next player in turn order (Miss Scarlet → Mustard → White → Green → Peacock → Plum), each detective is asked until someone holds one of the three cards. That player must show exactly one matching card, and they choose which if they have more than one. Only the suggester sees the card. Everyone else learns who showed a card, or that someone could not. Players with nothing to show are skipped."
  },
  {
    title: "Accusations",
    body: "An accusation names any suspect, any weapon, and any room. It does not move pieces and it does not ask anyone to show a card. If all three match the case file, you win and the solution is revealed. If any one is wrong, you are out for good: you cannot move, suggest, or accuse again, and you cannot win the game—but you still show cards when asked. You are not told which card was wrong."
  },
  {
    title: "Winning",
    body: "The detective who accuses correctly solves the case and earns Friday Fusion points equal to the number of players. If every detective accuses wrongly, or too few players remain, the case goes unsolved and the file is opened. Check cards off in your notebook. Cards in your hand, and cards shown to you, are marked for you."
  }
];

function playerName(session: SessionState, participantId: string | null): string {
  if (!participantId) return "Someone";
  return session.participants.find((participant) => participant.id === participantId)?.displayName ?? "Someone";
}

function clueLogActorLabel(
  session: SessionState,
  entry: { participantId?: string | null; suspectId?: ClueSuspectId | null }
): string | null {
  const suspect = entry.suspectId ? clueSuspectName(entry.suspectId) : null;
  const person = entry.participantId ? playerName(session, entry.participantId) : null;
  if (suspect && person && person !== "Someone") return `${suspect} (${person})`;
  if (suspect) return suspect;
  if (person && person !== "Someone") return person;
  return null;
}

function CaseLog({ session, state }: { session: SessionState; state: ClueState }): JSX.Element {
  return (
    <section className="clue-log" aria-label="Case log">
      <h3>Case log</h3>
      {state.log.length === 0 ? <p>No suggestions yet.</p> : null}
      <ol>
        {state.log.map((entry) => {
          const actor = clueLogActorLabel(session, entry);
          const participant = entry.participantId
            ? session.participants.find((item) => item.id === entry.participantId)
            : null;
          return (
            <li key={entry.id} className="clue-log-item">
              {actor ? (
                <span className="clue-log-actor">
                  {participant ? <PlayerAvatar avatar={participant.avatar} size="xs" /> : null}
                  <span className="clue-log-actor-name">{actor}</span>
                </span>
              ) : null}
              <span className="clue-log-text">{entry.text}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function RulesDialog({ onClose }: { onClose: () => void }): JSX.Element {
  return createPortal(
    <div className="confirm-modal-backdrop confirm-modal-backdrop--front" role="presentation" onClick={onClose}>
      <div
        className="confirm-modal clue-rules-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="clue-rules-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="clue-rules-title">How to play Clue</h3>
        {RULES.map((section) => (
          <section key={section.title}>
            <h4>{section.title}</h4>
            <p>{section.body}</p>
          </section>
        ))}
        <div className="confirm-modal-actions">
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function NotebookDialog({
  state,
  onClose,
  onToggle
}: {
  state: ClueState;
  onClose: () => void;
  onToggle: (cardId: ClueCardId, checked: boolean) => void;
}): JSX.Element {
  const groups: { title: string; cards: ClueCardId[] }[] = [
    { title: "Suspects", cards: CLUE_SUSPECTS.map((suspect) => suspectCard(suspect.id)) },
    { title: "Weapons", cards: CLUE_WEAPONS.map((weapon) => weaponCard(weapon.id)) },
    { title: "Rooms", cards: CLUE_ROOMS.map((room) => roomCard(room.id)) }
  ];
  return createPortal(
    <div className="confirm-modal-backdrop confirm-modal-backdrop--front" role="presentation" onClick={onClose}>
      <div
        className="confirm-modal clue-notebook-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="clue-notebook-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="clue-notebook-title">Detective notebook</h3>
        <p>Checked cards cannot be in the case file. Cards from your hand and cards shown to you stay checked.</p>
        <div className="clue-notebook">
          {groups.map((group) => (
            <div key={group.title}>
              <h4>{group.title}</h4>
              {group.cards.map((card) => {
                const known = state.myKnown.includes(card);
                const checked = known || state.myNotes.includes(card);
                return (
                  <label key={card}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={known}
                      onChange={(event) => onToggle(card, event.target.checked)}
                    />
                    <span>{clueCardLabel(card)}</span>
                  </label>
                );
              })}
            </div>
          ))}
        </div>
        <div className="confirm-modal-actions">
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function AccusationDialog({
  suspect,
  weapon,
  room,
  onSuspect,
  onWeapon,
  onRoom,
  onConfirm,
  onClose
}: {
  suspect: ClueSuspectId;
  weapon: ClueWeaponId;
  room: ClueRoomId;
  onSuspect: (id: ClueSuspectId) => void;
  onWeapon: (id: ClueWeaponId) => void;
  onRoom: (id: ClueRoomId) => void;
  onConfirm: () => void;
  onClose: () => void;
}): JSX.Element {
  return createPortal(
    <div className="confirm-modal-backdrop confirm-modal-backdrop--front" role="presentation" onClick={onClose}>
      <div
        className="confirm-modal clue-accuse-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="clue-accuse-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="clue-accuse-title">Make an accusation</h3>
        <p className="clue-accuse-warning">
          If you are wrong, you are out of the investigation for good and cannot win this game. You will still show
          cards when someone suggests them.
        </p>
        <div className="clue-selects clue-selects--stack">
          <label>
            Suspect
            <select value={suspect} onChange={(event) => onSuspect(event.target.value as ClueSuspectId)}>
              {CLUE_SUSPECTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Weapon
            <select value={weapon} onChange={(event) => onWeapon(event.target.value as ClueWeaponId)}>
              {CLUE_WEAPONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Room
            <select value={room} onChange={(event) => onRoom(event.target.value as ClueRoomId)}>
              {CLUE_ROOMS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="confirm-modal-actions">
          <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-sm clue-accuse-confirm" onClick={onConfirm}>
            Accuse
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function EndScreen({
  session,
  state
}: {
  session: SessionState;
  state: ClueState;
}): JSX.Element {
  const solution = state.solution;
  const winner = state.winnerId
    ? session.participants.find((participant) => participant.id === state.winnerId)
    : null;
  const title = state.abandoned
    ? "Case closed early"
    : state.unsolved
      ? "Unsolved"
      : "Case solved";
  return (
    <section className="clue-end" data-testid="clue-end-screen" aria-live="polite">
      <p className="clue-end-eyebrow">Friday Fusion · Clue</p>
      <h2 className="clue-end-title">{title}</h2>
      {winner ? (
        <div className="clue-end-winner">
          <PlayerName participant={winner} size="lg" emphasis />
          <p className="clue-end-points">+{state.winnerPoints} Friday Fusion points</p>
        </div>
      ) : (
        <p className="clue-end-none">
          {state.abandoned
            ? "Too few detectives remained to finish the case. No winner."
            : "Every accusation was wrong. No winner."}
        </p>
      )}
      {solution ? (
        <div className="clue-end-solution">
          <h3>The solution</h3>
          <p>
            <strong>{clueSuspectName(solution.suspect)}</strong> with the{" "}
            <strong>{clueWeaponName(solution.weapon)}</strong> in the{" "}
            <strong>{clueRoomName(solution.room)}</strong>.
          </p>
        </div>
      ) : null}
      <ol className="clue-end-players">
        {state.playerOrder.map((participantId) => {
          const isWinner = participantId === state.winnerId;
          const out = state.eliminatedParticipantIds.includes(participantId);
          return (
            <li key={participantId} className={isWinner ? "clue-end-players--winner" : out ? "clue-end-players--out" : ""}>
              <PlayerName
                participantId={participantId}
                participants={session.participants}
                size="sm"
                inline
                emphasis={isWinner}
              />
              {isWinner ? <span>Winner</span> : null}
              {out && !isWinner ? <span>Out</span> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function ClueGame({
  session,
  currentParticipantId,
  isHost,
  send
}: {
  session: SessionState;
  currentParticipantId: string;
  isHost: boolean;
  send: (event: ClientEvent) => void;
}): JSX.Element | null {
  const state = session.gameState?.type === "clue" ? session.gameState.state : null;
  const [rulesOpen, setRulesOpen] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [accuseOpen, setAccuseOpen] = useState(false);
  const [suggestSuspect, setSuggestSuspect] = useState<ClueSuspectId>("scarlet");
  const [suggestWeapon, setSuggestWeapon] = useState<ClueWeaponId>("knife");
  const [accuseSuspect, setAccuseSuspect] = useState<ClueSuspectId>("scarlet");
  const [accuseWeapon, setAccuseWeapon] = useState<ClueWeaponId>("knife");
  const [accuseRoom, setAccuseRoom] = useState<ClueRoomId>("study");

  useEffect(() => {
    if (!rulesOpen && !notebookOpen && !accuseOpen) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      setRulesOpen(false);
      setNotebookOpen(false);
      setAccuseOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rulesOpen, notebookOpen, accuseOpen]);

  useEffect(() => {
    if (state?.status === "finished" || state?.phase === "disprove") {
      setAccuseOpen(false);
    }
  }, [state?.status, state?.phase]);

  if (!state) return null;

  const me = state.suspects.find((suspect) => suspect.participantId === currentParticipantId) ?? null;
  const current = state.suspects.find((suspect) => suspect.participantId === state.currentParticipantId) ?? null;
  const occupied = occupiedHallSquares(
    Object.fromEntries(state.suspects.map((suspect) => [suspect.id, suspect.location])),
    current?.id
  );
  const mine = state.currentParticipantId === currentParticipantId;
  const options =
    state.status === "playing" && state.phase && current
      ? clueTurnOptions({
          phase: state.phase,
          location: current.location,
          occupied,
          maySuggest: current.maySuggest,
          eliminated: state.eliminatedParticipantIds.includes(state.currentParticipantId ?? ""),
          isCurrent: mine,
          dieRoll: state.dieRoll
        })
      : null;
  const eliminated = state.eliminatedParticipantIds.includes(currentParticipantId);
  const currentLabel = current
    ? `${playerName(session, current.participantId)} (${clueSuspectName(current.id)})`
    : "Nobody";

  const disproveAsk = state.suggestion
    ? clueDisproveAskOrder(state.playerOrder, state.suggestion.suggesterId)
    : [];
  const disproveLine =
    state.phase === "disprove" && state.disproverId
      ? `${playerName(session, state.disproverId)} must show a card (asked in turn order after ${playerName(
          session,
          state.suggestion?.suggesterId ?? null
        )}).`
      : null;

  const turnLine =
    state.status === "claiming"
      ? "Claim a suspect. Unused suspects stay on the board."
      : state.status === "finished"
        ? state.abandoned
          ? "Too few detectives remain."
          : state.unsolved
            ? "The case goes unsolved."
            : `${playerName(session, state.winnerId)} solved it.`
        : disproveLine
          ? disproveLine
          : mine
            ? "Your turn."
            : `${currentLabel}'s turn.`;

  if (state.status === "finished") {
    return (
      <div className="clue-layout clue-layout--end">
        <div className="clue-toolbar">
          <p className="clue-turn">{turnLine}</p>
          <button type="button" className="btn btn-sm" onClick={() => setRulesOpen(true)}>
            Rules
          </button>
        </div>
        <EndScreen session={session} state={state} />
        <CaseLog session={session} state={state} />
        {rulesOpen ? <RulesDialog onClose={() => setRulesOpen(false)} /> : null}
      </div>
    );
  }

  return (
    <div className="clue-layout">
      <div>
        <div className="clue-toolbar">
          <p className="clue-turn">{turnLine}</p>
          <button type="button" className="btn btn-sm" onClick={() => setRulesOpen(true)}>
            Rules
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setNotebookOpen(true)}>
            Notebook
          </button>
          {state.dieRoll ? <span className="clue-die">{state.dieRoll}</span> : null}
        </div>
        {state.phase === "disprove" && state.suggestion ? (
          <div className="clue-disprove-order" data-testid="clue-disprove-order">
            <span className="clue-disprove-order-label">Showing order</span>
            <ol className="clue-disprove-order-list">
              {disproveAsk.map((id, index) => {
                const showing = id === state.disproverId;
                return (
                  <li key={id}>
                    {index > 0 ? <span className="clue-disprove-arrow" aria-hidden>→</span> : null}
                    <span className={showing ? "clue-disprove-pill clue-disprove-pill--now" : "clue-disprove-pill"}>
                      <span>{playerName(session, id)}</span>
                      {showing ? <span className="clue-disprove-now">showing now</span> : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <p className="clue-reminder">
            A suggestion asks about the room you are in. An accusation can win the game—or knock you out for good.
          </p>
        )}
        <ClueTable
          session={session}
          state={state}
          currentParticipantId={currentParticipantId}
          legalMoves={mine ? state.legalMoves : []}
          onMove={
            mine && state.phase === "moving"
              ? (location) => send({ type: "clue:move", payload: { location } })
              : undefined
          }
        />
      </div>
      <div className="clue-panel">
        {state.status === "claiming" ? (
          <section className="clue-card">
            <h3>Choose a suspect</h3>
            <div className="clue-actions">
              {state.suspects.map((suspect) => {
                const taken = suspect.participantId;
                const mineClaim = taken === currentParticipantId;
                return (
                  <button
                    key={suspect.id}
                    type="button"
                    className="btn btn-sm"
                    disabled={Boolean(taken) || Boolean(me)}
                    onClick={() => send({ type: "clue:claim", payload: { suspectId: suspect.id } })}
                  >
                    {mineClaim
                      ? `You are ${clueSuspectName(suspect.id)}`
                      : taken
                        ? `${clueSuspectName(suspect.id)} — ${playerName(session, taken)}`
                        : `Claim ${clueSuspectName(suspect.id)}`}
                  </button>
                );
              })}
            </div>
            {isHost ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => send({ type: "clue:deal", payload: {} })}
              >
                Assign the rest and start
              </button>
            ) : null}
          </section>
        ) : null}

        {state.status === "playing" && mine && options ? (
          <section className="clue-card">
            <h3>{eliminated ? "You are out" : "Your turn"}</h3>
            {eliminated ? (
              <p>You still show cards when someone suggests them. You cannot move, suggest, or accuse—and you cannot win.</p>
            ) : null}
            {!eliminated && options.canRoll ? (
              <button type="button" className="btn btn-sm" onClick={() => send({ type: "clue:roll", payload: {} })}>
                Roll
              </button>
            ) : null}
            {options.canPassage && options.passageTo ? (
              <button type="button" className="btn btn-sm" onClick={() => send({ type: "clue:passage", payload: {} })}>
                Secret passage to the {clueRoomName(options.passageTo)}
              </button>
            ) : null}
            {state.phase === "moving" && state.legalMoves.length > 0 ? (
              <p>Click a highlighted square or room.</p>
            ) : null}
            {state.phase === "moving" && state.legalMoves.length === 0 ? (
              <p>That roll has nowhere to go.</p>
            ) : null}
            {state.phase === "choose" && !options.canRoll && !options.canPassage && !options.canSuggest ? (
              <p>Every door is blocked.</p>
            ) : null}
            {options.canSuggest && current?.location.kind === "room" ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  send({ type: "clue:suggest", payload: { suspectId: suggestSuspect, weaponId: suggestWeapon } });
                }}
              >
                <p>Suggest in the {clueRoomName(current.location.room)}.</p>
                <div className="clue-selects">
                  <select value={suggestSuspect} onChange={(event) => setSuggestSuspect(event.target.value as ClueSuspectId)}>
                    {CLUE_SUSPECTS.map((suspect) => (
                      <option key={suspect.id} value={suspect.id}>
                        {suspect.name}
                      </option>
                    ))}
                  </select>
                  <select value={suggestWeapon} onChange={(event) => setSuggestWeapon(event.target.value as ClueWeaponId)}>
                    {CLUE_WEAPONS.map((weapon) => (
                      <option key={weapon.id} value={weapon.id}>
                        {weapon.name}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn btn-sm">
                    Suggest
                  </button>
                </div>
              </form>
            ) : null}
            {options.canAccuse ? (
              <div className="clue-accuse-launch">
                <button type="button" className="btn btn-sm" onClick={() => setAccuseOpen(true)}>
                  Make An Accusation
                </button>
                <p className="clue-accuse-hint">Wrong guesses knock you out permanently.</p>
              </div>
            ) : null}
            {options.canEnd ? (
              <button type="button" className="btn btn-sm" onClick={() => send({ type: "clue:endTurn", payload: {} })}>
                End turn
              </button>
            ) : null}
            {state.shownCard && mine ? <p className="clue-shown">Shown to you: {clueCardLabel(state.shownCard)}</p> : null}
          </section>
        ) : null}

        {state.status === "playing" && state.phase === "disprove" && state.disproverId === currentParticipantId ? (
          <section className="clue-card clue-card--show">
            <h3>Show a card</h3>
            <p>
              {playerName(session, state.suggestion?.suggesterId ?? null)} suggested{" "}
              {state.suggestion ? clueSuspectName(state.suggestion.suspect) : "someone"} with the{" "}
              {state.suggestion ? clueWeaponName(state.suggestion.weapon) : "weapon"} in the{" "}
              {state.suggestion ? clueRoomName(state.suggestion.room) : "room"}. Show one matching card. Only they will
              see it.
            </p>
            <div className="clue-actions">
              {state.matchingCards.map((card) => (
                <button
                  key={card}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => send({ type: "clue:show", payload: { cardId: card } })}
                >
                  Show {clueCardLabel(card)}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {state.status === "playing" &&
        state.phase === "disprove" &&
        state.disproverId &&
        state.disproverId !== currentParticipantId ? (
          <section className="clue-card">
            <h3>Waiting for a card</h3>
            <p>
              {playerName(session, state.disproverId)} is showing a card to{" "}
              {playerName(session, state.suggestion?.suggesterId ?? null)}.
            </p>
          </section>
        ) : null}

        <section className="clue-hand" data-testid="clue-hand">
          <h3>Your cards</h3>
          {state.myHand.length === 0 ? <p>No cards yet.</p> : null}
          <ul>
            {state.myHand.map((card) => (
              <li key={card}>{clueCardLabel(card)}</li>
            ))}
          </ul>
        </section>

        <CaseLog session={session} state={state} />
      </div>
      {rulesOpen ? <RulesDialog onClose={() => setRulesOpen(false)} /> : null}
      {notebookOpen ? (
        <NotebookDialog
          state={state}
          onClose={() => setNotebookOpen(false)}
          onToggle={(cardId, checked) => send({ type: "clue:note", payload: { cardId, checked } })}
        />
      ) : null}
      {accuseOpen && options?.canAccuse ? (
        <AccusationDialog
          suspect={accuseSuspect}
          weapon={accuseWeapon}
          room={accuseRoom}
          onSuspect={setAccuseSuspect}
          onWeapon={setAccuseWeapon}
          onRoom={setAccuseRoom}
          onClose={() => setAccuseOpen(false)}
          onConfirm={() => {
            send({
              type: "clue:accuse",
              payload: { suspectId: accuseSuspect, weaponId: accuseWeapon, roomId: accuseRoom }
            });
            setAccuseOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
