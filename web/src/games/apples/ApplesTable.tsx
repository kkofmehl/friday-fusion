import { useEffect, useState, type CSSProperties, type JSX } from "react";
import type { ApplesToApplesState, ClientEvent, SessionState } from "../../../../shared/contracts";
import { AvatarShower } from "../../components/AvatarShower";
import { PlayerName } from "../../components/PlayerName";
import { seatRing, visibleBacks } from "../uno/seating";
import { ApplesCardBack, ApplesResponseCard, ApplesTopicCard } from "./ApplesCardFace";
import "./applesTable.css";

type LiveApples = Exclude<ApplesToApplesState, { status: "finished" }>;

const SEAT_SCALE = 1.08;

function seatLabel(
  name: string,
  count: number,
  flags: { you: boolean; judge: boolean; played: boolean }
): string {
  const parts = [name];
  if (flags.you) {
    parts.push("you");
  }
  if (flags.judge) {
    parts.push("judge");
  }
  if (flags.played) {
    parts.push("played");
  }
  if (count > 0) {
    parts.push(`${count} ${count === 1 ? "card" : "cards"}`);
  }
  return parts.join(", ");
}

export function ApplesTable({
  session,
  state,
  currentParticipantId,
  canPlay,
  isHost,
  send
}: {
  session: SessionState;
  state: LiveApples;
  currentParticipantId: string;
  canPlay: boolean;
  isHost: boolean;
  send: (event: ClientEvent) => void;
}): JSX.Element {
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  const asideIds = state.status === "judging" ? state.setAsideEntryIds : [];
  const centerOptions =
    state.status === "judging"
      ? state.anonymousOptions.filter((option) => !asideIds.includes(option.entryId))
      : [];
  const asideOptions =
    state.status === "judging"
      ? asideIds.flatMap((entryId) => {
          const option = state.anonymousOptions.find((row) => row.entryId === entryId);
          return option ? [option] : [];
        })
      : [];

  const centerKey = centerOptions.map((option) => option.entryId).join("|");

  useEffect(() => {
    setSelectedEntryId(null);
  }, [state.status, state.roundNumber]);

  useEffect(() => {
    if (selectedEntryId && !centerKey.split("|").filter(Boolean).includes(selectedEntryId)) {
      setSelectedEntryId(null);
    }
  }, [centerKey, selectedEntryId]);

  const nameFor = (id: string): string =>
    session.participants.find((participant) => participant.id === id)?.displayName ?? "Player";
  const nameNode = (id: string, size: "xs" | "sm" | "md" | "lg" | "xl" = "sm"): JSX.Element => (
    <PlayerName participantId={id} participants={session.participants} size={size} inline />
  );

  const seats = seatRing(state.seatOrder, currentParticipantId).map((seat) => ({
    ...seat,
    left: 50 + (seat.left - 50) * SEAT_SCALE,
    top: 50 + (seat.top - 50) * SEAT_SCALE
  }));
  const judgeSeat = seats.find((seat) => seat.participantId === state.judgeId);
  const asideAnchor = judgeSeat
    ? {
        left: judgeSeat.left + (50 - judgeSeat.left) * 0.34,
        top: judgeSeat.top + (50 - judgeSeat.top) * 0.34
      }
    : null;

  const submitted =
    state.status === "collecting" && state.submittedNonJudgeIds.includes(currentParticipantId);
  const myHand = state.status === "roundResult" ? null : state.myHand;
  const viewerHasRail = myHand !== null;
  const pileCount = state.status === "collecting" ? state.submittedNonJudgeIds.length : 0;
  const selected = centerOptions.find((option) => option.entryId === selectedEntryId) ?? null;
  const acting =
    canPlay &&
    ((state.status === "collecting" && !state.isJudge && !submitted) ||
      (state.status === "judging" && state.isJudge));

  const modeLabel = state.mode === "finite" ? "Finite — 6 rounds, no redraw" : "Standard — refill hand each round";
  const countFor = (id: string): number => (state.status === "roundResult" ? 0 : (state.handCounts[id] ?? 0));

  let status: JSX.Element;
  if (state.status === "roundResult") {
    status = (
      <>
        Winner: <strong>{nameNode(state.winnerParticipantId, "lg")}</strong>
      </>
    );
  } else if (state.status === "judging") {
    status = state.isJudge ? (
      <>Set cards aside, or pick the one you like.</>
    ) : (
      <>Everyone has played. {nameNode(state.judgeId, "sm")} is picking a winner.</>
    );
  } else if (state.isJudge) {
    status = <>You are judging. Wait while everyone else plays a card.</>;
  } else if (submitted) {
    status = <>You&rsquo;re in. Waiting for the other players.</>;
  } else {
    status = <>Play one card from your hand that fits the topic.</>;
  }

  const winnerAvatar =
    state.status === "roundResult"
      ? session.participants.find((participant) => participant.id === state.winnerParticipantId)?.avatar
      : undefined;

  return (
    <div className="apples-board">
      {winnerAvatar && <AvatarShower avatar={winnerAvatar} variant="burst" active />}
      <header className="card-head">
        <h2>{state.status === "roundResult" ? `Round ${state.roundNumber} result` : "Apples to Apples"}</h2>
        <span className="pill pill-muted">
          Round {state.roundNumber} · {modeLabel}
        </span>
      </header>

      <div
        className={`apples-felt game-area-turn${acting ? " game-area-turn--active" : ""}`}
        aria-label={acting ? "Main table — your turn" : "Main table"}
      >
        <div className="apples-felt-wood" />
        <ul className="apples-seat-list" aria-label="Players around the table">
          {seats.map((seat) => {
            const count = countFor(seat.participantId);
            const isYou = seat.participantId === currentParticipantId;
            const isJudge = seat.participantId === state.judgeId;
            const played =
              state.status === "collecting" && state.submittedNonJudgeIds.includes(seat.participantId);
            const backs = visibleBacks(count);
            const showFan = backs > 0 && !(isYou && viewerHasRail);
            const fanRot = ((Math.PI / 2 - seat.angle) * 180) / Math.PI;
            return (
              <li
                key={seat.participantId}
                className={["apples-seat", isJudge ? "apples-seat--judge" : "", played ? "apples-seat--played" : ""]
                  .filter(Boolean)
                  .join(" ")}
                style={{ left: `${seat.left}%`, top: `${seat.top}%` }}
                aria-label={seatLabel(nameFor(seat.participantId), count, { you: isYou, judge: isJudge, played })}
              >
                {showFan && (
                  <span
                    className="apples-seat-fan"
                    style={{
                      transform: `translate(calc(-50% + ${-Math.cos(seat.angle) * 48}px), calc(-50% + ${-Math.sin(seat.angle) * 36}px)) rotate(${fanRot}deg)`
                    }}
                    aria-hidden
                  >
                    {Array.from({ length: backs }, (_, index) => (
                      <span
                        key={index}
                        className="apples-seat-back"
                        style={{ transform: `rotate(${(index - (backs - 1) / 2) * 7}deg)` }}
                      >
                        <ApplesCardBack size="seat" />
                      </span>
                    ))}
                  </span>
                )}
                <span className="apples-seat-chip">
                  <PlayerName participantId={seat.participantId} participants={session.participants} size="sm" inline />
                  {isYou && <span className="apples-you-tag">you</span>}
                  {count > 0 && <span className="apples-seat-count">{count}</span>}
                </span>
                <span className="apples-seat-flags">
                  {isJudge && <span className="apples-callout">Judge</span>}
                  {played && <span className="apples-callout apples-callout--played">Played</span>}
                </span>
              </li>
            );
          })}
        </ul>

        <div className={`apples-center${asideOptions.length > 0 ? " apples-center--raised" : ""}`}>
          <ApplesTopicCard text={state.topicText} />
          {state.status === "collecting" ? (
            <div className="apples-pile" role="group" aria-label={`Played cards, ${pileCount}`}>
              {pileCount === 0 && <span className="apples-pile-slot" aria-hidden />}
              {Array.from({ length: pileCount }, (_, index) => (
                <span
                  key={state.submittedNonJudgeIds[index] ?? index}
                  className="apples-pile-card"
                  style={{
                    transform: `translate(${index * 5}px, ${index * -3}px) rotate(${(index - (pileCount - 1) / 2) * 4}deg)`,
                    zIndex: index + 1
                  }}
                  aria-hidden
                >
                  <ApplesCardBack />
                </span>
              ))}
              <span className="apples-pile-count">{pileCount}</span>
            </div>
          ) : state.status === "roundResult" ? (
            <ul className="apples-spread" aria-label="Played cards this round">
              {state.revealedSubmissions.map((card) => {
                const winner = card.entryId === state.winningEntryId;
                return (
                  <li
                    key={card.entryId}
                    className={winner ? "apples-spread-item apples-spread-item--winner" : "apples-spread-item"}
                  >
                    <ApplesResponseCard text={card.text} winner={winner} />
                    <p className="apples-card-author">
                      {winner ? "Winner — " : ""}
                      {nameNode(card.participantId, "xs")}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="apples-spread" aria-label="Cards on the table">
              {centerOptions.map((card) => {
                const picked = selectedEntryId === card.entryId;
                return (
                  <li key={card.entryId} className="apples-spread-item">
                    {state.isJudge ? (
                      <button
                        type="button"
                        className={`apples-card-btn${picked ? " apples-card-btn--selected" : ""}`}
                        aria-pressed={picked}
                        disabled={!canPlay}
                        onClick={() => setSelectedEntryId(card.entryId)}
                      >
                        <ApplesResponseCard text={card.text} />
                      </button>
                    ) : (
                      <ApplesResponseCard text={card.text} />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {state.status === "judging" && asideOptions.length > 0 && asideAnchor && (
          <div className="apples-aside" style={{ left: `${asideAnchor.left}%`, top: `${asideAnchor.top}%` }}>
            <span className="apples-aside-label">In front of the judge</span>
            <ul className="apples-aside-list" aria-label="Cards in front of the judge">
              {asideOptions.map((option) => (
                <li key={option.entryId}>
                  {state.isJudge ? (
                    <button
                      type="button"
                      className="apples-card-btn apples-card-btn--aside"
                      disabled={!canPlay}
                      aria-label={`Return ${option.text} to the center`}
                      onClick={() =>
                        send({ type: "applesToApples:restore", payload: { entryId: option.entryId } })
                      }
                    >
                      <ApplesResponseCard text={option.text} />
                    </button>
                  ) : (
                    <ApplesResponseCard text={option.text} />
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="apples-status" aria-live="polite">
        {status}
      </p>

      {state.status === "judging" && state.isJudge && selected && (
        <div className="apples-judge-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!canPlay || centerOptions.length <= 1}
            onClick={() => send({ type: "applesToApples:setAside", payload: { entryId: selected.entryId } })}
          >
            Set aside
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canPlay}
            onClick={() => send({ type: "applesToApples:judgePick", payload: { entryId: selected.entryId } })}
          >
            I like this one
          </button>
        </div>
      )}

      {myHand && myHand.length > 0 && (
        <ul className="apples-hand" aria-label="Your hand">
          {myHand.map((card, index) => {
            const handCount = myHand.length;
            const spread = handCount === 1 ? 0 : (index / (handCount - 1)) * 2 - 1;
            const rot = spread * 3;
            const drop = Math.abs(spread) * 3;
            const locked = state.status !== "collecting" || submitted || !canPlay;
            return (
              <li key={card.id}>
                <button
                  type="button"
                  className="apples-hand-card"
                  style={{ "--fan-rot": `${rot}deg`, "--fan-drop": `${drop}px`, zIndex: index + 1 } as CSSProperties}
                  disabled={locked}
                  onClick={() => send({ type: "applesToApples:submitCard", payload: { cardId: card.id } })}
                >
                  <ApplesResponseCard text={card.text} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {state.status === "roundResult" && isHost && (
        <div className="card-footer card-footer-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => send({ type: "applesToApples:beginNextRound", payload: {} })}
          >
            {state.canContinue ? "Next round" : "End game"}
          </button>
        </div>
      )}
      {state.status === "roundResult" && !isHost && !state.canContinue && (
        <p className="mode-option-hint">The host will end the game when ready.</p>
      )}
      {!canPlay && <p className="mode-option-hint">You are benched and cannot play this round.</p>}
    </div>
  );
}
