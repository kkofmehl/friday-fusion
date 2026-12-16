import { useEffect, useRef, useState, type CSSProperties, type JSX } from "react";
import type { SessionState, UnoActiveColor, UnoCard, UnoState } from "../../../../shared/contracts";
import { peekNextParticipantId, unoCanPlayCardOnTurn } from "../../../../shared/unoRules";
import { PlayerName } from "../../components/PlayerName";
import { UnoCardBack, UnoCardFace, cardAccessibleName } from "./UnoCardFace";
import { chunkUnoHandRows } from "./handLayout";
import { flowArrow, previewAction, seatRing, visibleBacks, type ActionPreview } from "./seating";

type PlayingUno = Extract<UnoState, { status: "playing" }>;

const WILD_COLORS = ["red", "yellow", "green", "blue"] as const;

function seatLabel(
  name: string,
  count: number,
  flags: { you: boolean; current: boolean; next: boolean }
): string {
  const parts = [`${name}, ${count} ${count === 1 ? "card" : "cards"}`];
  if (flags.you) {
    parts.push("you");
  }
  if (flags.current) {
    parts.push("current turn");
  }
  if (flags.next) {
    parts.push("next");
  }
  return parts.join(", ");
}

function previewLine(preview: ActionPreview, nameFor: (id: string) => string, viewerId: string): string {
  if (preview.kind === "reverse") {
    return preview.youAgain ? "Reverses. You play again." : `Reverses to ${nameFor(preview.nextId)}.`;
  }
  const next = preview.nextId === viewerId ? "You" : nameFor(preview.nextId);
  return `Skips ${nameFor(preview.skippedId)}. ${next} would play next.`;
}

export function UnoTable({
  session,
  playing,
  currentParticipantId,
  canPlay,
  isMyTurn,
  isHost,
  wildPickId,
  catchTargetId,
  catchDelayActive,
  catchWaitSeconds,
  canCatchNow,
  onCardClick,
  onPlayWild,
  onCancelWild,
  onDraw,
  onPass,
  onAcceptDrawStack,
  onDeclareUno,
  onCatch
}: {
  session: SessionState;
  playing: PlayingUno;
  currentParticipantId: string;
  canPlay: boolean;
  isMyTurn: boolean;
  isHost: boolean;
  wildPickId: string | null;
  catchTargetId: string | null;
  catchDelayActive: boolean;
  catchWaitSeconds: number;
  canCatchNow: boolean;
  onCardClick: (card: UnoCard) => void;
  onPlayWild: (cardId: string, color: UnoActiveColor) => void;
  onCancelWild: () => void;
  onDraw: () => void;
  onPass: () => void;
  onAcceptDrawStack: () => void;
  onDeclareUno: () => void;
  onCatch: () => void;
}): JSX.Element {
  const feltRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [aspect, setAspect] = useState(16 / 10.5);

  useEffect(() => {
    const node = feltRef.current;
    if (!node || typeof ResizeObserver === "undefined") {
      return;
    }
    const measure = (): void => {
      const rect = node.getBoundingClientRect();
      if (rect.height > 0) {
        setAspect(rect.width / rect.height);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const nameFor = (id: string): string =>
    session.participants.find((participant) => participant.id === id)?.displayName ?? "Player";
  const countFor = (id: string): number =>
    id === currentParticipantId ? playing.myHand.length : (playing.handCounts[id] ?? 0);

  const seats = seatRing(playing.playerOrder, currentParticipantId);
  const viewerSeated = playing.playerOrder.includes(currentParticipantId);
  const currentIndex = playing.playerOrder.indexOf(playing.currentPlayerId);
  const eliminatedIds = playing.eliminatedParticipantIds ?? [];
  const steadyNextId =
    currentIndex >= 0
      ? peekNextParticipantId(
          playing.playerOrder,
          currentIndex,
          playing.direction,
          1,
          eliminatedIds
        )
      : playing.currentPlayerId;

  const hovered = playing.myHand.find((card) => card.id === hoveredId) ?? null;
  const tableMode = playing.mode === "noMercy" ? "noMercy" : "classic";
  const preview =
    isMyTurn && canPlay && hovered
      ? previewAction(
          playing.playerOrder,
          playing.currentPlayerId,
          playing.direction,
          hovered.rank,
          tableMode,
          eliminatedIds
        )
      : null;
  const displayDirection = preview?.kind === "reverse" ? preview.direction : playing.direction;
  const aimId = preview ? preview.nextId : steadyNextId;
  const aimSeat = seats.find((seat) => seat.participantId === aimId);
  const arrow = aimSeat ? flowArrow(aimSeat.angle, displayDirection, aspect) : null;
  const flowWord = displayDirection === 1 ? "Clockwise" : "Counterclockwise";
  const detail = wildPickId
    ? "Pick a color"
    : preview
      ? previewLine(preview, nameFor, currentParticipantId)
      : `Next: ${steadyNextId === currentParticipantId ? "You" : nameFor(steadyNextId)}`;

  const mode = playing.mode === "noMercy" ? "noMercy" : "classic";
  const pendingDrawAmount = playing.pendingDrawAmount ?? 0;
  const pendingDrawMinValue = playing.pendingDrawMinValue ?? 0;
  const eliminated = new Set(playing.eliminatedParticipantIds ?? []);
  const stackOpen = mode === "noMercy" && pendingDrawAmount > 0;
  const pendingAction = playing.pendingAction ?? null;
  const canDraw =
    canPlay &&
    isMyTurn &&
    !playing.currentHasDrawn &&
    playing.drawPileCount > 0 &&
    !stackOpen &&
    !pendingAction;
  const handRows = chunkUnoHandRows(playing.myHand);

  return (
    <div className="uno-board">
      <div
        ref={feltRef}
        className={`uno-felt game-area-turn${isMyTurn ? " game-area-turn--active" : ""}${
          displayDirection === -1 ? " uno-felt--ccw" : ""
        }`}
        aria-label={isMyTurn ? "Main table — your turn" : "Main table"}
      >
        <div className="uno-felt-wood" />
        <svg className="uno-flow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <ellipse className="uno-flow-ring" cx="50" cy="50" rx="26" ry="22" />
        </svg>
        {arrow && (
          <span
            className="uno-flow-head"
            style={{ left: `${arrow.x}%`, top: `${arrow.y}%`, transform: `translate(-40%, -50%) rotate(${arrow.rotate}deg)` }}
            aria-hidden
          />
        )}

        <ul className="uno-seat-list" aria-label="Players around the table">
          {seats.map((seat) => {
            const count = countFor(seat.participantId);
            const isYou = seat.participantId === currentParticipantId;
            const isCurrent = seat.participantId === playing.currentPlayerId;
            const isSkipped = preview?.kind === "skip" && preview.skippedId === seat.participantId;
            const isPlaysNext = preview !== null && preview.nextId === seat.participantId;
            const isNext = preview === null && seat.participantId === steadyNextId;
            const isUno = playing.unoAnnouncedParticipantId === seat.participantId;
            const isEliminated = eliminated.has(seat.participantId);
            const backs = visibleBacks(count);
            const showFan = !(isYou && viewerSeated);
            const fanRot = ((Math.PI / 2 - seat.angle) * 180) / Math.PI;
            return (
              <li
                key={seat.participantId}
                className={[
                  "uno-seat",
                  isCurrent ? "uno-seat--current" : "",
                  isNext ? "uno-seat--next" : "",
                  isSkipped ? "uno-seat--skipped" : "",
                  isPlaysNext ? "uno-seat--plays-next" : "",
                  isUno ? "uno-seat--uno" : "",
                  isEliminated ? "uno-seat--eliminated" : ""
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ left: `${seat.left}%`, top: `${seat.top}%` }}
                aria-label={seatLabel(nameFor(seat.participantId), count, {
                  you: isYou,
                  current: isCurrent,
                  next: isNext
                })}
              >
                {showFan && backs > 0 && (
                  <span
                    className="uno-seat-fan"
                    style={{
                      transform: `translate(calc(-50% + ${-Math.cos(seat.angle) * 56}px), calc(-50% + ${-Math.sin(seat.angle) * 44}px)) rotate(${fanRot}deg)`
                    }}
                    aria-hidden
                  >
                    {Array.from({ length: backs }, (_, index) => (
                      <span
                        key={index}
                        className="uno-seat-back"
                        style={{ transform: `rotate(${(index - (backs - 1) / 2) * 8}deg)` }}
                      >
                        <UnoCardBack />
                      </span>
                    ))}
                  </span>
                )}
                <span className="uno-seat-chip">
                  <PlayerName participantId={seat.participantId} participants={session.participants} size="sm" inline />
                  {isYou && <span className="uno-you-tag">you</span>}
                  <span className="uno-seat-count">{count}</span>
                </span>
                <span className="uno-seat-flags">
                  {isCurrent && <span className="uno-callout uno-callout--turn">Turn</span>}
                  {isNext && <span className="uno-callout uno-callout--next">Next</span>}
                  {isSkipped && <span className="uno-callout uno-callout--skip">Skipped</span>}
                  {isPlaysNext && <span className="uno-callout uno-callout--play">Plays next</span>}
                  {isUno && <span className="uno-callout uno-callout--uno">UNO</span>}
                  {isEliminated && <span className="uno-callout uno-callout--out">Out</span>}
                </span>
              </li>
            );
          })}
        </ul>

        <div className={`uno-center${wildPickId ? " uno-center--wild" : ""}`}>
          <button
            type="button"
            className="uno-draw"
            aria-label={`Draw pile, ${playing.drawPileCount} cards`}
            disabled={!canDraw}
            onClick={onDraw}
          >
            <span className="uno-draw-stack" aria-hidden>
              <UnoCardBack size="draw" />
              <UnoCardBack size="draw" />
              <UnoCardBack size="draw" />
            </span>
            <span className="uno-draw-count">{playing.drawPileCount}</span>
          </button>

          <div
            className={`uno-discard-wrap uno-discard-wrap--${playing.activeColor}`}
            aria-label={`Top discard, ${cardAccessibleName(playing.topDiscard)}`}
          >
            <span className="uno-discard-ghost uno-discard-ghost--a" aria-hidden />
            <span className="uno-discard-ghost uno-discard-ghost--b" aria-hidden />
            <UnoCardFace card={playing.topDiscard} size="discard" />
            {wildPickId && (
              <div className="uno-wild-orbit" role="group" aria-label="Choose wild color">
                {WILD_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`uno-wild-chip uno-wild-chip--${color}`}
                    aria-label={`Choose ${color}`}
                    disabled={!canPlay}
                    onClick={() => onPlayWild(wildPickId, color)}
                  >
                    {color}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="uno-flow-label" aria-live="polite">
            <span className="uno-flow-word">{flowWord}</span>
            <span className="uno-flow-next">{detail}</span>
          </p>
          {wildPickId && (
            <button type="button" className="btn btn-ghost btn-sm uno-wild-cancel" onClick={onCancelWild}>
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="uno-hand" aria-label="Your hand">
        {handRows.map((row, rowIndex) => {
          const rowCount = row.length;
          return (
            <ul
              key={`hand-row-${rowIndex}`}
              className="uno-hand-row"
              aria-label={
                handRows.length > 1
                  ? `Hand row ${rowIndex + 1} of ${handRows.length}`
                  : undefined
              }
            >
              {row.map((card, index) => {
                const spread = rowCount === 1 ? 0 : (index / (rowCount - 1)) * 2 - 1;
                const rot = spread * Math.min(14, 4 + rowCount);
                const drop = Math.abs(spread) * 8;
                const legal = unoCanPlayCardOnTurn(
                  card,
                  playing.topDiscard,
                  playing.activeColor,
                  playing.myHand,
                  mode,
                  pendingDrawAmount,
                  pendingDrawMinValue,
                  playing.pendingDrawnCardId ?? null
                );
                const showLegal = isMyTurn && canPlay;
                return (
                  <li key={card.id}>
                    <button
                      type="button"
                      className={[
                        "uno-hand-card",
                        showLegal && legal ? "uno-hand-card--legal" : "",
                        showLegal && !legal ? "uno-hand-card--dim" : "",
                        wildPickId === card.id ? "uno-hand-card--picked" : ""
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      style={
                        {
                          "--fan-rot": `${rot}deg`,
                          "--fan-drop": `${drop}px`,
                          zIndex: index + 1
                        } as CSSProperties
                      }
                      disabled={!canPlay || !isMyTurn}
                      aria-label={cardAccessibleName(card)}
                      onClick={() => onCardClick(card)}
                      onMouseEnter={() => setHoveredId(card.id)}
                      onMouseLeave={() => setHoveredId((current) => (current === card.id ? null : current))}
                      onFocus={() => setHoveredId(card.id)}
                      onBlur={() => setHoveredId((current) => (current === card.id ? null : current))}
                    >
                      <UnoCardFace card={card} />
                    </button>
                  </li>
                );
              })}
            </ul>
          );
        })}
      </div>

      <div className="uno-actions">
        {isMyTurn && stackOpen && (
          <button type="button" className="btn btn-secondary" disabled={!canPlay} onClick={onAcceptDrawStack}>
            Accept +{pendingDrawAmount}
          </button>
        )}
        {isMyTurn && !stackOpen && !pendingAction && !playing.currentHasDrawn && (
          <button type="button" className="btn btn-secondary" disabled={!canPlay} onClick={onDraw}>
            {mode === "noMercy" ? "Draw until playable" : "Draw a card"}
          </button>
        )}
        {isMyTurn && mode === "classic" && playing.currentHasDrawn && (
          <button type="button" className="btn btn-secondary" disabled={!canPlay} onClick={onPass}>
            Pass (keep hand)
          </button>
        )}
        {isMyTurn && mode === "noMercy" && playing.currentHasDrawn && !stackOpen && (
          <span className="uno-catch-wait-hint" aria-live="polite">
            Play the drawn card.
          </span>
        )}
        <button type="button" className="btn btn-primary" disabled={!canPlay || playing.myHand.length !== 1} onClick={onDeclareUno}>
          UNO!
        </button>
        {canCatchNow && catchTargetId && (
          <button type="button" className="btn btn-ghost" disabled={!canPlay} onClick={onCatch}>
            Catch missed UNO ({nameFor(catchTargetId)})
          </button>
        )}
        {catchTargetId && catchDelayActive && (
          <span className="uno-catch-wait-hint" aria-live="polite">
            Missed UNO can be called in {catchWaitSeconds}s…
          </span>
        )}
      </div>

      {!canPlay && <p className="mode-option-hint">You are benched and cannot play this round.</p>}
      {isHost && <p className="mode-option-hint">Host can restart or end the game from the player panel.</p>}
    </div>
  );
}
