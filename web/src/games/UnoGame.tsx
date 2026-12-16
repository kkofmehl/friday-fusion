import { useEffect, useState, type JSX } from "react";
import type { ClientEvent, SessionState, UnoActiveColor, UnoCard } from "../../../shared/contracts";
import { isUnoWildRank, unoCardRequiresChosenColor } from "../../../shared/unoRules";
import { AvatarShower } from "../components/AvatarShower";
import { PlayerName } from "../components/PlayerName";
import { UnoCardKeyModal } from "./uno/UnoCardKeyModal";
import { UnoTable } from "./uno/UnoTable";
import "./uno/unoTable.css";

export function UnoGame({
  session,
  currentParticipantId,
  isHost,
  canPlay,
  send
}: {
  session: SessionState;
  currentParticipantId: string;
  isHost: boolean;
  canPlay: boolean;
  send: (event: ClientEvent) => void;
}): JSX.Element | null {
  const [wildPickId, setWildPickId] = useState<string | null>(null);
  const [swapPickId, setSwapPickId] = useState<string | null>(null);
  const [cardKeyOpen, setCardKeyOpen] = useState(false);
  const [, setCatchGateTick] = useState(0);

  const uno = session.gameState?.type === "uno" ? session.gameState : null;
  const state = uno?.state;
  const playing = uno && state && state.status === "playing" ? state : null;
  const mode = state?.mode === "noMercy" ? "noMercy" : "classic";

  const catchAllowedAfter = playing?.unoCatchAllowedAfterMs ?? null;
  const catchTargetId = playing?.unoCatchOpenFor ?? null;

  useEffect(() => {
    if (catchAllowedAfter == null || Date.now() >= catchAllowedAfter) {
      return;
    }
    const id = window.setInterval(() => {
      setCatchGateTick((n) => n + 1);
      if (Date.now() >= catchAllowedAfter) {
        clearInterval(id);
      }
    }, 200);
    return () => clearInterval(id);
  }, [catchAllowedAfter, catchTargetId]);

  if (!uno || !state) {
    return null;
  }

  const nameNode = (id: string, size: "xs" | "sm" | "md" | "lg" | "xl" = "sm"): JSX.Element => (
    <PlayerName participantId={id} participants={session.participants} size={size} inline />
  );

  if (state.status === "finished") {
    const winnerId = state.winnerParticipantId;
    const winnerParticipant = session.participants.find((p) => p.id === winnerId);
    const winnerScore = winnerParticipant?.score ?? 0;
    const youWon = winnerId === currentParticipantId;
    const finishedMode = state.mode === "noMercy" ? "noMercy" : "classic";

    return (
      <section className="card game-surface" aria-label="UNO finished">
        {winnerParticipant?.avatar && (
          <AvatarShower avatar={winnerParticipant.avatar} variant="rain" active />
        )}
        <div className="uno-winner-banner" role="status">
          <p className="uno-winner-title">Hand over</p>
          <p className="uno-winner-name">
            {youWon ? (
              <>
                You won, <strong>{nameNode(winnerId, "xl")}</strong>!
              </>
            ) : (
              <>
                Winner: <strong>{nameNode(winnerId, "xl")}</strong>
              </>
            )}
          </p>
          <p className="uno-winner-score">
            {nameNode(winnerId, "sm")}&rsquo;s score is now <strong>{winnerScore}</strong> (everyone else&rsquo;s totals are in the player list).
          </p>
        </div>
        <header className="card-head">
          <h2>UNO</h2>
          <span className="pill pill-muted">{finishedMode === "noMercy" ? "No Mercy" : "Classic"}</span>
          <span className="pill pill-muted">Game over</span>
        </header>
        {isHost ? (
          <div className="card-footer card-footer-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                send({
                  type: "game:start",
                  payload: { game: "uno", options: { unoMode: finishedMode } }
                })
              }
            >
              Deal new hand
            </button>
            <p className="mode-option-hint uno-host-finished-hint">
              Or use <strong>Restart game</strong> in the player panel to start fresh with the same players.
            </p>
          </div>
        ) : (
          <p className="mode-option-hint">The host can deal a new hand when everyone is ready.</p>
        )}
      </section>
    );
  }

  if (!playing) {
    return null;
  }

  const isMyTurn = playing.currentPlayerId === currentParticipantId;
  const canCatch = Boolean(catchTargetId && catchTargetId !== currentParticipantId && canPlay);
  const catchDelayActive = Boolean(
    catchTargetId &&
      typeof catchAllowedAfter === "number" &&
      Number.isFinite(catchAllowedAfter) &&
      Date.now() < catchAllowedAfter
  );
  const catchWaitSeconds =
    catchDelayActive && typeof catchAllowedAfter === "number"
      ? Math.max(0, Math.ceil((catchAllowedAfter - Date.now()) / 1000))
      : 0;
  const canCatchNow = canCatch && !catchDelayActive;
  const announceId = playing.unoAnnouncedParticipantId;
  const pendingDraw = playing.pendingDrawAmount ?? 0;
  const pendingAction = playing.pendingAction ?? null;
  const eliminated = playing.eliminatedParticipantIds ?? [];
  const iAmEliminated = eliminated.includes(currentParticipantId);
  const roulettePendingForMe =
    pendingAction?.kind === "colorRoulette" && pendingAction.victimId === currentParticipantId;

  const playPlain = (card: UnoCard, swapWithParticipantId?: string): void => {
    send({
      type: "uno:playCard",
      payload: {
        cardId: card.id,
        ...(swapWithParticipantId ? { swapWithParticipantId } : {})
      }
    });
    setWildPickId(null);
    setSwapPickId(null);
  };

  const playWild = (cardId: string, color: UnoActiveColor): void => {
    send({ type: "uno:playCard", payload: { cardId, chosenColor: color } });
    setWildPickId(null);
    setSwapPickId(null);
  };

  const onCardClick = (card: UnoCard): void => {
    if (!canPlay || !isMyTurn || iAmEliminated || pendingAction) {
      return;
    }
    if (wildPickId && wildPickId !== card.id) {
      setWildPickId(null);
    }
    if (swapPickId && swapPickId !== card.id) {
      setSwapPickId(null);
    }
    if (unoCardRequiresChosenColor(card) || (isUnoWildRank(card.rank) && card.rank !== "wildColorRoulette")) {
      setWildPickId(card.id);
      setSwapPickId(null);
      return;
    }
    if (mode === "noMercy" && card.rank === 7) {
      setSwapPickId(card.id);
      setWildPickId(null);
      return;
    }
    playPlain(card);
  };

  const swapTargets = playing.playerOrder.filter(
    (id) => id !== currentParticipantId && !eliminated.includes(id)
  );

  return (
    <section className="card game-surface" aria-label="UNO">
      <header className="card-head">
        <h2>UNO</h2>
        <span className="pill pill-muted">{mode === "noMercy" ? "No Mercy" : "Classic"}</span>
        <span className="pill pill-muted">
          {iAmEliminated ? (
            "Eliminated"
          ) : isMyTurn ? (
            "Your turn"
          ) : (
            <PlayerName participantId={playing.currentPlayerId} participants={session.participants} size="md" inline />
          )}
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCardKeyOpen(true)}>
          Card Key
        </button>
      </header>

      {cardKeyOpen ? <UnoCardKeyModal mode={mode} onClose={() => setCardKeyOpen(false)} /> : null}

      {announceId ? (
        <div className="uno-announce-banner" role="status">
          <strong>{nameNode(announceId, "md")}</strong> called UNO!
        </div>
      ) : null}

      {pendingDraw > 0 ? (
        <div className="uno-announce-banner" role="status">
          Draw stack: <strong>+{pendingDraw}</strong>
          {isMyTurn ? " — stack equal-or-higher, or accept the penalty." : null}
        </div>
      ) : null}

      {pendingAction?.kind === "colorRoulette" ? (
        roulettePendingForMe ? (
          <div className="uno-roulette-picker" role="group" aria-label="Color roulette — choose a color to draw until">
            <p className="uno-roulette-prompt">Color Roulette — choose which color to dig for:</p>
            <div className="uno-roulette-actions">
              {(["red", "yellow", "green", "blue"] as const).map((color) => {
                const label = color.charAt(0).toUpperCase() + color.slice(1);
                return (
                  <button
                    key={color}
                    type="button"
                    className={`btn btn-secondary uno-roulette-draw-btn uno-roulette-draw-btn--${color}`}
                    disabled={!canPlay}
                    onClick={() => send({ type: "uno:colorRouletteChoose", payload: { color } })}
                  >
                    Draw until {label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="uno-announce-banner" role="status">
            Waiting for <strong>{nameNode(pendingAction.victimId, "md")}</strong> to choose a Color Roulette color…
          </div>
        )
      ) : null}

      {swapPickId ? (
        <div className="uno-swap-picker" role="group" aria-label="Choose a player to swap hands with">
          <p className="mode-option-hint">7&rsquo;s Swap: choose a player.</p>
          {swapTargets.map((id) => (
            <button
              key={id}
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!canPlay}
              onClick={() => {
                const card = playing.myHand.find((c) => c.id === swapPickId);
                if (card) {
                  playPlain(card, id);
                }
              }}
            >
              {nameNode(id, "sm")}
            </button>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSwapPickId(null)}>
            Cancel
          </button>
        </div>
      ) : null}

      <UnoTable
        session={session}
        playing={playing}
        currentParticipantId={currentParticipantId}
        canPlay={canPlay && !iAmEliminated}
        isMyTurn={isMyTurn && !iAmEliminated}
        isHost={isHost}
        wildPickId={wildPickId}
        catchTargetId={catchTargetId}
        catchDelayActive={catchDelayActive}
        catchWaitSeconds={catchWaitSeconds}
        canCatchNow={canCatchNow}
        onCardClick={onCardClick}
        onPlayWild={playWild}
        onCancelWild={() => setWildPickId(null)}
        onDraw={() => send({ type: "uno:draw", payload: {} })}
        onPass={() => send({ type: "uno:passAfterDraw", payload: {} })}
        onAcceptDrawStack={() => send({ type: "uno:acceptDrawStack", payload: {} })}
        onDeclareUno={() => send({ type: "uno:declareUno", payload: {} })}
        onCatch={() => {
          if (catchTargetId) {
            send({ type: "uno:catchPlayer", payload: { targetParticipantId: catchTargetId } });
          }
        }}
      />
    </section>
  );
}
