import type { CSSProperties, JSX } from "react";
import type { CatchPhraseState, SessionState } from "../../../../shared/contracts";
import { PlayerName } from "../../components/PlayerName";
import { seatRing } from "../uno/seating";
import type { CatchPhraseSignalStage } from "../catchPhraseSignals";
import {
  catchPhraseDeviceFaceDeg,
  catchPhraseTeamOf,
  catchPhraseViewerRole,
  type CatchPhraseViewerRole
} from "./catchPhraseRole";
import "./catchphraseTable.css";

type Playing = Extract<CatchPhraseState, { status: "playing" }>;

const SEAT_SCALE = 1.08;
/** How far the device sits from the holder toward the middle of the table. */
/** Big device the holder is reading sits nearer the middle so the buttons stay clear. */
const DEVICE_INWARD_MINE = 0.74;
/** Everyone else sees a smaller back tucked in front of the holder. */
const DEVICE_INWARD_THEIRS = 0.4;

function cueLabel(role: CatchPhraseViewerRole): string {
  if (role === "holder") {
    return "Device";
  }
  if (role === "guesser") {
    return "Guess";
  }
  return "Quiet";
}

function seatLabel(name: string, team: "A" | "B" | null, role: CatchPhraseViewerRole, you: boolean): string {
  const parts = [name];
  if (you) {
    parts.push("you");
  }
  if (team) {
    parts.push(`Team ${team}`);
  }
  parts.push(cueLabel(role));
  return parts.join(", ");
}

function phaseLabel(stage: CatchPhraseSignalStage): string {
  if (stage === "slow") {
    return "Slow beeps";
  }
  if (stage === "medium") {
    return "Medium beeps";
  }
  return "Fast beeps";
}

export function CatchPhraseTable({
  session,
  state,
  currentParticipantId,
  signalStage,
  onStartRound,
  onPass,
  onSkipClue
}: {
  session: SessionState;
  state: Playing;
  currentParticipantId: string;
  signalStage: CatchPhraseSignalStage;
  onStartRound: () => void;
  onPass: () => void;
  onSkipClue: () => void;
}): JSX.Element {
  const role = catchPhraseViewerRole(currentParticipantId, state.holderId, state.teamAIds, state.teamBIds);
  const acting = role === "holder" || role === "guesser";
  const live = state.roundPhase === "live";
  const phrase = live ? state.myPhrase : null;
  const clueSkipsRemaining = live ? state.clueSkipsRemaining : 0;
  const canSkipClue = role === "holder" && live && clueSkipsRemaining > 0;

  const nameFor = (id: string): string =>
    session.participants.find((participant) => participant.id === id)?.displayName ?? "Player";

  const seats = seatRing(state.passOrder, currentParticipantId).map((seat) => ({
    ...seat,
    left: 50 + (seat.left - 50) * SEAT_SCALE,
    top: 50 + (seat.top - 50) * SEAT_SCALE
  }));
  const holderSeat = seats.find((seat) => seat.participantId === state.holderId) ?? null;
  const deviceInward = role === "holder" ? DEVICE_INWARD_MINE : DEVICE_INWARD_THEIRS;
  const deviceAnchor = holderSeat
    ? {
        left: holderSeat.left + (50 - holderSeat.left) * deviceInward,
        top: holderSeat.top + (50 - holderSeat.top) * deviceInward,
        faceDeg: catchPhraseDeviceFaceDeg(holderSeat.angle)
      }
    : null;

  const feltLabel =
    role === "holder"
      ? "Catch Phrase table — you have the device"
      : role === "guesser"
        ? "Catch Phrase table — guess"
        : "Catch Phrase table — stay quiet";

  return (
    <div className="catchphrase-board">
      <div className={`catchphrase-banner catchphrase-banner--${role}`} role="status">
        {role === "holder" && (
          <>
            <p className="catchphrase-banner-kicker">You have the device</p>
            <p className="catchphrase-banner-title">Give clues. Don't say the word.</p>
            {live ? (
              <p className="catchphrase-banner-detail">Pass as soon as your team gets it.</p>
            ) : (
              <p className="catchphrase-banner-detail">Tap Start on the device.</p>
            )}
          </>
        )}
        {role === "guesser" && (
          <>
            <p className="catchphrase-banner-kicker">Your team</p>
            <p className="catchphrase-banner-title">Guess</p>
            <p className="catchphrase-banner-detail">
              {live ? "Shout it out." : "Shout it out when the round starts."}
            </p>
          </>
        )}
        {role === "quiet" && (
          <>
            <p className="catchphrase-banner-kicker">Other team has the device</p>
            <p className="catchphrase-banner-title">Stay quiet</p>
            <p className="catchphrase-banner-detail">Not your team's turn.</p>
          </>
        )}
      </div>

      {live && <p className="catchphrase-phase">{phaseLabel(signalStage)}</p>}

      <div
        className={[
          "catchphrase-felt",
          "game-area-turn",
          acting ? "game-area-turn--active" : "",
          role === "quiet" ? "catchphrase-felt--quiet" : ""
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label={feltLabel}
      >
        <div className="catchphrase-felt-wood" />
        <ul className="catchphrase-seat-list" aria-label="Players around the table">
          {seats.map((seat) => {
            const cue = catchPhraseViewerRole(seat.participantId, state.holderId, state.teamAIds, state.teamBIds);
            const team = catchPhraseTeamOf(seat.participantId, state.teamAIds, state.teamBIds);
            const isYou = seat.participantId === currentParticipantId;
            const holding = cue === "holder";
            return (
              <li
                key={seat.participantId}
                className={[
                  "catchphrase-seat",
                  team ? `catchphrase-seat--${team.toLowerCase()}` : "",
                  `catchphrase-seat--${cue}`,
                  holding ? "catchphrase-seat--holding" : ""
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={
                  {
                    left: `${seat.left}%`,
                    top: `${seat.top}%`,
                    "--lean-x": `${-Math.cos(seat.angle) * 10}px`,
                    "--lean-y": `${-Math.sin(seat.angle) * 8}px`
                  } as CSSProperties
                }
                aria-label={seatLabel(nameFor(seat.participantId), team, cue, isYou)}
              >
                <span className="catchphrase-seat-chip">
                  {team && <span className={`catchphrase-team-pip catchphrase-team-pip--${team.toLowerCase()}`}>{team}</span>}
                  <PlayerName participantId={seat.participantId} participants={session.participants} size="sm" inline />
                  {isYou && <span className="catchphrase-you-tag">you</span>}
                </span>
                <span className={`catchphrase-callout catchphrase-callout--${cue}`}>{cueLabel(cue)}</span>
              </li>
            );
          })}
        </ul>

        {deviceAnchor && (
          <div
            className={`catchphrase-device${role === "holder" ? " catchphrase-device--mine" : " catchphrase-device--theirs"}`}
            style={{
              left: `${deviceAnchor.left}%`,
              top: `${deviceAnchor.top}%`,
              transform: `translate(-50%, -50%) rotate(${deviceAnchor.faceDeg}deg)`
            }}
            role="group"
            aria-label={`Catch Phrase device with ${nameFor(state.holderId)}`}
          >
            <span
              className={
                live
                  ? `catchphrase-led catchphrase-led--${signalStage}`
                  : "catchphrase-led catchphrase-led--idle"
              }
              aria-hidden
            />
            {role === "holder" ? (
              <div className="catchphrase-device-face">
                {live ? (
                  <p className="catchphrase-lcd">{phrase ?? "Word hidden"}</p>
                ) : (
                  <p className="catchphrase-lcd catchphrase-lcd--idle">Ready</p>
                )}
                <div className="catchphrase-device-actions">
                  {live ? (
                    <>
                      <button type="button" className="btn catchphrase-device-pass" onClick={onPass}>
                        Got it — pass
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary catchphrase-device-skip"
                        disabled={!canSkipClue}
                        onClick={onSkipClue}
                        title={
                          canSkipClue
                            ? "Replace this clue once this turn without passing"
                            : "You already used your clue skip this turn"
                        }
                      >
                        {canSkipClue ? "New clue (1 skip left)" : "Skip used this turn"}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary catchphrase-device-start"
                      onClick={onStartRound}
                    >
                      Start round
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="catchphrase-device-back" aria-hidden />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
