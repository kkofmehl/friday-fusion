import { useEffect, useState, type JSX } from "react";
import type { ClientEvent, SessionState, UnoActiveColor, UnoCard } from "../../../shared/contracts";
import { AvatarShower } from "../components/AvatarShower";
import { PlayerName } from "../components/PlayerName";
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
  const [, setCatchGateTick] = useState(0);

  const uno = session.gameState?.type === "uno" ? session.gameState : null;
  const state = uno?.state;
  const playing = uno && state && state.status === "playing" ? state : null;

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
          <span className="pill pill-muted">Game over</span>
        </header>
        {isHost ? (
          <div className="card-footer card-footer-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => send({ type: "game:start", payload: { game: "uno" } })}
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

  const playPlain = (card: UnoCard): void => {
    send({ type: "uno:playCard", payload: { cardId: card.id } });
    setWildPickId(null);
  };

  const playWild = (cardId: string, color: UnoActiveColor): void => {
    send({ type: "uno:playCard", payload: { cardId, chosenColor: color } });
    setWildPickId(null);
  };

  const onCardClick = (card: UnoCard): void => {
    if (!canPlay || !isMyTurn) {
      return;
    }
    if (wildPickId && wildPickId !== card.id) {
      setWildPickId(null);
    }
    if (card.rank === "wild" || card.rank === "wildDrawFour") {
      setWildPickId(card.id);
      return;
    }
    playPlain(card);
  };

  return (
    <section className="card game-surface" aria-label="UNO">
      <header className="card-head">
        <h2>UNO</h2>
        <span className="pill pill-muted">
          {isMyTurn ? (
            "Your turn"
          ) : (
            <PlayerName participantId={playing.currentPlayerId} participants={session.participants} size="md" inline />
          )}
        </span>
      </header>

      {announceId ? (
        <div className="uno-announce-banner" role="status">
          <strong>{nameNode(announceId, "md")}</strong> called UNO!
        </div>
      ) : null}

      <UnoTable
        session={session}
        playing={playing}
        currentParticipantId={currentParticipantId}
        canPlay={canPlay}
        isMyTurn={isMyTurn}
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
