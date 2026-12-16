import type { ClueState, SessionState } from "../../../../shared/contracts";
import { CLUE_SUSPECTS, clueSuspectName, type ClueLocation, type ClueSuspectId } from "../../../../shared/clueLogic";
import { PlayerName } from "../../components/PlayerName";
import { ClueBoard } from "./Board";

/** Seat ring on the outer table frame (around the felt, not on the mansion). */
const SEAT_RX = 48;
const SEAT_RY = 47;

function clueSeatRing(playerOrder: string[], viewerId: string): {
  participantId: string;
  left: number;
  top: number;
}[] {
  const count = playerOrder.length;
  if (count === 0) return [];
  const viewerAt = playerOrder.indexOf(viewerId);
  const origin = viewerAt >= 0 ? viewerAt : 0;
  return Array.from({ length: count }, (_, index) => {
    const participantId = playerOrder[(origin + index) % count]!;
    const angle = Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      participantId,
      left: 50 + Math.cos(angle) * SEAT_RX,
      top: 50 + Math.sin(angle) * SEAT_RY
    };
  });
}

function suspectColor(id: ClueSuspectId | null): string {
  return CLUE_SUSPECTS.find((suspect) => suspect.id === id)?.color ?? "#6d4c41";
}

function suspectForParticipant(state: ClueState, participantId: string): ClueSuspectId | null {
  return state.suspects.find((suspect) => suspect.participantId === participantId)?.id ?? null;
}

export function ClueTable({
  session,
  state,
  currentParticipantId,
  legalMoves,
  onMove
}: {
  session: SessionState;
  state: ClueState;
  currentParticipantId: string;
  legalMoves: ClueLocation[];
  onMove?: (location: ClueLocation) => void;
}): JSX.Element {
  const order = state.playerOrder.length > 0
    ? state.playerOrder
    : state.suspects
        .filter((suspect) => suspect.participantId)
        .map((suspect) => suspect.participantId as string);
  const seats = clueSeatRing(order, currentParticipantId);
  const currentSuspectId =
    state.suspects.find((suspect) => suspect.participantId === state.currentParticipantId)?.id ?? null;

  return (
    <div className="clue-table" aria-label="Clue table">
      <ul className="clue-seat-list" aria-label="Players around the board">
        {seats.map((seat) => {
          const suspectId = suspectForParticipant(state, seat.participantId);
          const isYou = seat.participantId === currentParticipantId;
          const isCurrent = seat.participantId === state.currentParticipantId;
          const isShowing = state.phase === "disprove" && seat.participantId === state.disproverId;
          const isSuggester =
            state.suggestion != null && seat.participantId === state.suggestion.suggesterId;
          const eliminated = state.eliminatedParticipantIds.includes(seat.participantId);
          const handCount = state.handCounts[seat.participantId] ?? 0;
          return (
            <li
              key={seat.participantId}
              className={[
                "clue-seat",
                isCurrent ? "clue-seat--current" : "",
                isShowing ? "clue-seat--showing" : "",
                isSuggester && state.phase === "disprove" ? "clue-seat--suggester" : "",
                eliminated ? "clue-seat--out" : ""
              ]
                .filter(Boolean)
                .join(" ")}
              style={{ left: `${seat.left}%`, top: `${seat.top}%` }}
            >
              <span
                className="clue-seat-token"
                style={{ background: suspectColor(suspectId) }}
                aria-hidden
              />
              <span className="clue-seat-chip">
                <PlayerName
                  participantId={seat.participantId}
                  participants={session.participants}
                  size="sm"
                  inline
                />
                {isYou ? <span className="clue-you-tag">you</span> : null}
                {suspectId ? (
                  <span className="clue-seat-suspect">{clueSuspectName(suspectId)}</span>
                ) : null}
                {state.status !== "claiming" ? (
                  <span className="clue-seat-count">{handCount}</span>
                ) : null}
              </span>
              <span className="clue-seat-flags">
                {isCurrent && state.phase !== "disprove" ? (
                  <span className="clue-callout clue-callout--turn">Turn</span>
                ) : null}
                {isShowing ? <span className="clue-callout clue-callout--show">Showing</span> : null}
                {isSuggester && state.phase === "disprove" ? (
                  <span className="clue-callout clue-callout--ask">Asked</span>
                ) : null}
                {eliminated ? <span className="clue-callout clue-callout--out">Out</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="clue-felt">
        <div className="clue-board-stage">
          <ClueBoard
            suspects={state.suspects.map((suspect) => ({
              id: suspect.id,
              location: suspect.location,
              label: suspect.participantId
                ? `${clueSuspectName(suspect.id)} — ${
                    session.participants.find((participant) => participant.id === suspect.participantId)
                      ?.displayName ?? "Player"
                  }`
                : clueSuspectName(suspect.id)
            }))}
            weapons={state.weapons}
            legalMoves={legalMoves}
            currentSuspectId={currentSuspectId}
            onMove={onMove}
          />
        </div>
      </div>
    </div>
  );
}
