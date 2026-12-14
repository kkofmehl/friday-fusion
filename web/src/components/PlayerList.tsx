import { useEffect, useRef, useState } from "react";
import type { ClientEvent, Participant, SessionState } from "../../../shared/contracts";
import { PlayerName } from "./PlayerName";

type TurnTag = { label: string; tone: "creator" | "guesser" | "presenter" | "voter" | "answerer" | "submitting" };

const participantIsActive = (p: Participant): boolean => p.isActive !== false;

const resolveTurnTag = (session: SessionState, participantId: string): TurnTag | null => {
  if (!session.gameState) return null;
  if (session.gameState.type === "hangman") {
    const state = session.gameState.state;
    if (state.puzzleCreatorId === participantId) {
      return { label: "Puzzle creator", tone: "creator" };
    }
    if (state.status === "inProgress") {
      return { label: "Guessing", tone: "guesser" };
    }
    return null;
  }
  if (session.gameState.type === "twoTruthsLie") {
    const state = session.gameState.state;
    if (state.status === "collecting") {
      return state.submissions[participantId] ? null : { label: "Submitting", tone: "submitting" };
    }
    if (state.currentPresenterId === participantId) {
      return { label: "Presenter", tone: "presenter" };
    }
    if (state.status === "voting") {
      return { label: "Voting", tone: "voter" };
    }
    return null;
  }
  if (session.gameState.type === "trivia") {
    if (session.gameState.state.status === "questionOpen") {
      return { label: "Answering", tone: "answerer" };
    }
  }
  if (session.gameState.type === "icebreaker") {
    const st = session.gameState.state;
    if (st.status === "gatheringPrompts" && !st.submittedPromptParticipantIds.includes(participantId)) {
      return { label: "Submitting", tone: "submitting" };
    }
    if (st.status === "collecting" && !st.submittedParticipantIds.includes(participantId)) {
      return { label: "Submitting", tone: "submitting" };
    }
  }
  if (session.gameState.type === "guessWhoSaidIt") {
    const st = session.gameState.state;
    if (st.status === "collecting" && !st.submittedParticipantIds.includes(participantId)) {
      return { label: "Submitting", tone: "submitting" };
    }
    if (st.status === "voting" && !st.votedParticipantIds.includes(participantId)) {
      return { label: "Guessing", tone: "voter" };
    }
  }
  if (session.gameState.type === "twentyQuestions") {
    const st = session.gameState.state;
    if (st.status === "waitingForItem" && st.itemSelectorId === participantId) {
      return { label: "Choosing item", tone: "creator" };
    }
    if (st.status === "playing") {
      if (st.itemSelectorId === participantId) {
        return { label: "Oracle", tone: "presenter" };
      }
      if (st.currentAskerId === participantId) {
        return { label: "Asking", tone: "answerer" };
      }
    }
  }
  if (session.gameState.type === "captionThis") {
    const st = session.gameState.state;
    if (st.status === "waitingForImage" && st.imageProviderId === participantId) {
      return { label: "Image provider", tone: "presenter" };
    }
    if (st.status === "collectingCaptions" && !st.submittedCaptionParticipantIds.includes(participantId)) {
      return { label: "Captioning", tone: "submitting" };
    }
    if (st.status === "voting" && !st.votedParticipantIds.includes(participantId)) {
      return { label: "Voting", tone: "voter" };
    }
  }
  if (session.gameState.type === "badAdvice") {
    const st = session.gameState.state;
    if (st.status === "collecting" && !st.submittedParticipantIds.includes(participantId)) {
      return { label: "Writing advice", tone: "submitting" };
    }
    if (st.status === "voting" && !st.votedParticipantIds.includes(participantId)) {
      return { label: "Voting", tone: "voter" };
    }
  }
  if (session.gameState.type === "applesToApples") {
    const st = session.gameState.state;
    if (st.status === "collecting" && !st.isJudge && !st.submittedNonJudgeIds.includes(participantId)) {
      return { label: "Playing a card", tone: "submitting" };
    }
    if (st.status === "judging" && st.isJudge) {
      return { label: "Judging", tone: "presenter" };
    }
    if (st.status === "judging" && !st.isJudge) {
      return { label: "Waiting for judge", tone: "voter" };
    }
  }
  if (session.gameState.type === "taboo") {
    const st = session.gameState.state;
    if (st.status === "playing" && st.clueGiverId === participantId) {
      return { label: "Clue giver", tone: "creator" };
    }
    if (st.status === "playing" && st.buzzerId === participantId) {
      return { label: "Buzzer", tone: "presenter" };
    }
  }
  if (session.gameState.type === "uno") {
    const st = session.gameState.state;
    if (st.status === "playing" && st.currentPlayerId === participantId) {
      return { label: "Your turn", tone: "answerer" };
    }
  }
  if (session.gameState.type === "splendor") {
    const st = session.gameState.state;
    if (st.status === "playing" && st.currentPlayerId === participantId) {
      return { label: "Your turn", tone: "answerer" };
    }
  }
  if (session.gameState.type === "bs") {
    const st = session.gameState.state;
    if ((st.status === "playing" || st.status === "challenging" || st.status === "challenged") && st.currentPlayerId === participantId) {
      return { label: "Your turn", tone: "answerer" };
    }
    if (st.status === "challenging" || st.status === "challenged") {
      return { label: "Challenging", tone: "voter" };
    }
  }
  if (session.gameState.type === "clue") {
    const st = session.gameState.state;
    if (st.eliminatedParticipantIds.includes(participantId) && st.status !== "finished") {
      return { label: "Out", tone: "voter" };
    }
    if (st.status === "playing" && st.phase === "disprove" && st.disproverId === participantId) {
      return { label: "Show a card", tone: "answerer" };
    }
    if (st.status === "playing" && st.currentParticipantId === participantId) {
      return { label: "Your turn", tone: "answerer" };
    }
  }
  return null;
};

export function PlayerList({
  session,
  currentParticipantId,
  isHost = false,
  send,
  allowActivate = true,
  allowBench = true,
  onViewProfile
}: {
  session: SessionState;
  currentParticipantId: string;
  isHost?: boolean;
  send?: (event: ClientEvent) => void;
  /** When false (in-game), host cannot activate benched players from this list. */
  allowActivate?: boolean;
  /** When false (in-game), host cannot bench players; use the lobby to bench before a game starts. */
  allowBench?: boolean;
  onViewProfile?: (participantId: string) => void;
}): JSX.Element {
  const hideScores = session.activeGame === "icebreaker";
  const ranked = hideScores
    ? [...session.participants]
    : [...session.participants].sort((a, b) => b.score - a.score);
  const topScore = ranked[0]?.score ?? 0;
  const canEditScores = Boolean(isHost && send && !hideScores);
  const [localEditingId, setLocalEditingId] = useState<string | null>(null);
  const [draftScore, setDraftScore] = useState("");
  const [openHostMenuId, setOpenHostMenuId] = useState<string | null>(null);
  const localEditingIdRef = useRef<string | null>(null);
  const sendRef = useRef(send);
  const hostMenuRef = useRef<HTMLDivElement>(null);

  localEditingIdRef.current = localEditingId;
  sendRef.current = send;

  const beginEdit = (participant: Participant): void => {
    setLocalEditingId(participant.id);
    setDraftScore(String(participant.score));
    send!({ type: "session:beginScoreEdit", payload: { participantId: participant.id } });
  };

  const cancelEdit = (): void => {
    if (localEditingId) {
      send?.({ type: "session:cancelScoreEdit", payload: {} });
    }
    setLocalEditingId(null);
    setDraftScore("");
  };

  const saveEdit = (participantId: string): void => {
    const score = Number.parseInt(draftScore, 10);
    if (!Number.isFinite(score) || score < 0) {
      return;
    }
    send!({ type: "session:setScore", payload: { participantId, score } });
    setLocalEditingId(null);
    setDraftScore("");
  };

  useEffect(() => {
    return () => {
      if (localEditingIdRef.current) {
        sendRef.current?.({ type: "session:cancelScoreEdit", payload: {} });
      }
    };
  }, []);

  useEffect(() => {
    if (!openHostMenuId) {
      return;
    }

    const handlePointerDown = (event: MouseEvent): void => {
      if (hostMenuRef.current && !hostMenuRef.current.contains(event.target as Node)) {
        setOpenHostMenuId(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpenHostMenuId(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openHostMenuId]);

  return (
    <ul className="players-list">
      {ranked.map((participant: Participant) => {
        const turnTag = resolveTurnTag(session, participant.id);
        const isYou = participant.id === currentParticipantId;
        const isLeader = !hideScores && topScore > 0 && participant.score === topScore;
        const isInactive = !participantIsActive(participant);
        const showHostActions =
          Boolean(isHost && send && !participant.isHost && participant.id !== currentParticipantId);
        const isEditing = canEditScores && localEditingId === participant.id;
        const isBeingUpdatedByHost = session.scoreEditingParticipantId === participant.id;
        return (
          <li
            key={participant.id}
            className={`player-row${isYou ? " player-row-you" : ""}${isInactive ? " player-row-inactive" : ""}${isBeingUpdatedByHost ? " player-row-score-editing" : ""}`}
          >
            <div className="player-identity">
              <span className="player-name">
                <PlayerName participant={participant} size="sm" inline />
                {isYou && <span className="player-you-tag">you</span>}
                {participant.hasProfile && (
                  <button
                    type="button"
                    className="player-profile-star"
                    aria-label={`View profile for ${participant.displayName}`}
                    title={`View profile for ${participant.displayName}`}
                    onClick={() => onViewProfile?.(participant.id)}
                  >
                    ★
                  </button>
                )}
              </span>
              {isBeingUpdatedByHost && (
                <p className="player-score-editing-notice" role="status">
                  The host is updating the score...
                </p>
              )}
              <div className="player-tags">
                {participant.isHost && <span className="tag tag-host">Host</span>}
                {isInactive && <span className="tag tag-inactive">Inactive</span>}
                {turnTag && <span className={`tag tag-turn tag-${turnTag.tone}`}>{turnTag.label}</span>}
                {isLeader && <span className="tag tag-leader">Leader</span>}
              </div>
              {session.gameState?.type === "uno" && session.gameState.state.status === "playing" && (
                <div
                  className="uno-hand-silhouette"
                  aria-label={`${session.gameState.state.handCounts[participant.id] ?? 0} cards`}
                >
                  {Array.from(
                    {
                      length: Math.min(18, session.gameState.state.handCounts[participant.id] ?? 0)
                    },
                    (_, i) => (
                      <span key={i} className="uno-hand-slab" />
                    )
                  )}
                </div>
              )}
            </div>
            <div className="player-row-right">
              {!hideScores &&
                (isEditing ? (
                  <div className="player-score-edit">
                    <input
                      type="number"
                      className="player-score-input"
                      min={0}
                      step={1}
                      value={draftScore}
                      aria-label={`Score for ${participant.displayName}`}
                      onChange={(event) => setDraftScore(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          saveEdit(participant.id);
                        }
                        if (event.key === "Escape") {
                          event.preventDefault();
                          cancelEdit();
                        }
                      }}
                    />
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(participant.id)}>
                      Save
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={cancelEdit}>
                      Cancel
                    </button>
                  </div>
                ) : canEditScores ? (
                  <button
                    type="button"
                    className="player-score player-score-editable"
                    aria-label={`Edit score for ${participant.displayName}`}
                    onClick={() => beginEdit(participant)}
                  >
                    {participant.score}
                  </button>
                ) : (
                  <span className="player-score">{participant.score}</span>
                ))}
              {showHostActions && (
                <div
                  className="player-host-menu"
                  ref={openHostMenuId === participant.id ? hostMenuRef : undefined}
                >
                  <button
                    type="button"
                    className="player-host-menu-trigger"
                    aria-label={`Options for ${participant.displayName}`}
                    aria-expanded={openHostMenuId === participant.id}
                    aria-haspopup="menu"
                    onClick={() =>
                      setOpenHostMenuId((current) =>
                        current === participant.id ? null : participant.id
                      )
                    }
                  >
                    <span className="player-host-menu-icon" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                  </button>
                  {openHostMenuId === participant.id && (
                    <ul className="player-host-menu-dropdown" role="menu">
                      {allowBench && participantIsActive(participant) && (
                        <li role="none">
                          <button
                            type="button"
                            role="menuitem"
                            className="player-host-menu-item"
                            onClick={() => {
                              send!({
                                type: "session:setParticipantActive",
                                payload: { participantId: participant.id, isActive: false }
                              });
                              setOpenHostMenuId(null);
                            }}
                          >
                            Bench
                          </button>
                        </li>
                      )}
                      {allowActivate && !participantIsActive(participant) && (
                        <li role="none">
                          <button
                            type="button"
                            role="menuitem"
                            className="player-host-menu-item"
                            onClick={() => {
                              send!({
                                type: "session:setParticipantActive",
                                payload: { participantId: participant.id, isActive: true }
                              });
                              setOpenHostMenuId(null);
                            }}
                          >
                            Activate
                          </button>
                        </li>
                      )}
                      <li role="none">
                        <button
                          type="button"
                          role="menuitem"
                          className="player-host-menu-item player-host-menu-item-danger"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Remove ${participant.displayName} from the session? They will be disconnected.`
                              )
                            ) {
                              send!({ type: "session:boot", payload: { participantId: participant.id } });
                              setOpenHostMenuId(null);
                            }
                          }}
                        >
                          Remove
                        </button>
                      </li>
                    </ul>
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
