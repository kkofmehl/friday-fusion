import { useEffect, useState } from "react";
import type { ClientEvent, SessionState, TabooLastResult } from "../../../shared/contracts";
import { PlayerName } from "../components/PlayerName";
import { activeParticipants } from "../utils/participants";

const roleLabel = (role: "clueGiver" | "guesser" | "buzzer" | "sideline"): string => {
  if (role === "clueGiver") return "Clue giver";
  if (role === "guesser") return "Guesser";
  if (role === "buzzer") return "Buzzer";
  return "Not the buzzer";
};

const resultLine = (result: TabooLastResult): string => {
  if (result.reason === "guessed") return `Got it: ${result.target}`;
  if (result.reason === "buzz") return `Buzz: ${result.target}`;
  if (result.reason === "skip") return `Skipped: ${result.target}`;
  return `Time: ${result.target}`;
};

export function TabooGame({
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
  const gs = session.gameState;
  const state = gs?.type === "taboo" ? gs.state : null;
  const [draftTeamA, setDraftTeamA] = useState<string[]>(state?.status === "teamSetup" ? [...state.teamAIds] : []);
  const [draftTeamB, setDraftTeamB] = useState<string[]>(state?.status === "teamSetup" ? [...state.teamBIds] : []);
  const [now, setNow] = useState(() => Date.now());
  const liveEndsAt = state?.status === "playing" && state.roundPhase === "live" ? state.turnEndsAt : null;

  useEffect(() => {
    if (liveEndsAt === null) {
      return;
    }
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [liveEndsAt]);

  if (!state) {
    return null;
  }

  const nameOf = (participantId: string): string =>
    session.participants.find((participant) => participant.id === participantId)?.displayName ?? "Someone";

  const setPlayerTeam = (participantId: string, team: "A" | "B" | "none") => {
    setDraftTeamA((ids) => ids.filter((id) => id !== participantId));
    setDraftTeamB((ids) => ids.filter((id) => id !== participantId));
    if (team === "A") {
      setDraftTeamA((ids) => [...ids, participantId]);
    } else if (team === "B") {
      setDraftTeamB((ids) => [...ids, participantId]);
    }
  };

  if (state.status === "teamSetup") {
    if (!isHost) {
      return (
        <section className="card taboo-card">
          <h2 className="taboo-role">Waiting for teams</h2>
          <p className="taboo-lead">
            Only the host can assign teams and start the game. You will see your role here once play begins.
          </p>
        </section>
      );
    }
    const roster = activeParticipants(session.participants);
    return (
      <section className="card taboo-card">
        <h2 className="taboo-role">Team setup</h2>
        <p className="taboo-lead">
          Set two teams with at least two players each. One player gives clues. One player on the other team holds the
          buzzer. Guessers say the word out loud.
        </p>
        <ul className="pictionary-team-picks">
          {roster.map((participant) => {
            const onA = draftTeamA.includes(participant.id);
            const onB = draftTeamB.includes(participant.id);
            return (
              <li key={participant.id} className="pictionary-team-pick-row">
                <span className="pictionary-team-pick-name">
                  <PlayerName participant={participant} size="xs" inline />
                </span>
                <div className="pictionary-team-pick-actions">
                  <label className="pictionary-team-radio">
                    <input
                      type="radio"
                      name={`taboo-team-${participant.id}`}
                      checked={onA}
                      onChange={() => setPlayerTeam(participant.id, "A")}
                    />
                    Team A
                  </label>
                  <label className="pictionary-team-radio">
                    <input
                      type="radio"
                      name={`taboo-team-${participant.id}`}
                      checked={onB}
                      onChange={() => setPlayerTeam(participant.id, "B")}
                    />
                    Team B
                  </label>
                  <label className="pictionary-team-radio">
                    <input
                      type="radio"
                      name={`taboo-team-${participant.id}`}
                      checked={!onA && !onB}
                      onChange={() => setPlayerTeam(participant.id, "none")}
                    />
                    Unassigned
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="catchphrase-team-summary">
          <span>
            <strong>Team A:</strong> {draftTeamA.length}
          </span>
          <span>
            <strong>Team B:</strong> {draftTeamB.length}
          </span>
        </div>
        <div className="pictionary-setup-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              send({
                type: "taboo:setTeams",
                payload: { teamAIds: draftTeamA, teamBIds: draftTeamB }
              })
            }
          >
            Save teams
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              send({
                type: "taboo:setTeams",
                payload: { teamAIds: draftTeamA, teamBIds: draftTeamB }
              });
              send({ type: "taboo:beginPlay", payload: {} });
            }}
          >
            Start Taboo
          </button>
        </div>
      </section>
    );
  }

  if (state.status === "finished") {
    const winnerName = state.winnerTeam === "A" ? "Team A" : "Team B";
    return (
      <section className="card taboo-card">
        <h2 className="taboo-role">{winnerName} wins</h2>
        <p className="taboo-scoreline">
          Team A {state.teamScores.A} · Team B {state.teamScores.B}
        </p>
        {state.lastResult ? <p className="taboo-result">{resultLine(state.lastResult)}</p> : null}
      </section>
    );
  }

  const giverName = nameOf(state.clueGiverId);
  const buzzerName = nameOf(state.buzzerId);
  const secondsLeft =
    state.roundPhase === "live" ? Math.max(0, Math.ceil((state.turnEndsAt - now) / 1000)) : null;

  return (
    <section className="card taboo-card">
      <h2 className="taboo-role">{roleLabel(state.myRole)}</h2>
      <p className="taboo-who">
        Clue giver: {giverName}. Buzzer: {buzzerName}.
      </p>
      <p className="taboo-scoreline">
        Team A {state.teamScores.A} · Team B {state.teamScores.B} · First to {state.targetScore}
        {secondsLeft !== null ? ` · ${secondsLeft}s` : ""}
      </p>
      {state.lastResult ? <p className="taboo-result">{resultLine(state.lastResult)}</p> : null}

      {state.roundPhase === "awaitingTurnStart" ? (
        state.myRole === "clueGiver" ? (
          <button type="button" className="btn btn-primary taboo-action" onClick={() => send({ type: "taboo:startTurn", payload: {} })}>
            Start turn
          </button>
        ) : (
          <p className="taboo-lead">Waiting for {giverName} to start the turn.</p>
        )
      ) : null}

      {state.roundPhase === "live" && state.myRole === "guesser" ? (
        <p className="taboo-speak">Say your guesses out loud.</p>
      ) : null}

      {state.roundPhase === "live" && state.myRole === "sideline" ? (
        <p className="taboo-speak">Stay quiet. {buzzerName} has the buzzer.</p>
      ) : null}

      {state.roundPhase === "live" && state.myCard ? (
        <article className="taboo-face" aria-label={`Card: ${state.myCard.target}`}>
          <p className="taboo-target">{state.myCard.target}</p>
          <ul className="taboo-forbidden">
            {state.myCard.forbidden.map((word) => (
              <li key={word}>{word}</li>
            ))}
          </ul>
        </article>
      ) : null}

      {state.roundPhase === "live" && state.myRole === "clueGiver" ? (
        <div className="taboo-actions">
          <button type="button" className="btn btn-primary taboo-action" onClick={() => send({ type: "taboo:guessed", payload: {} })}>
            Got it
          </button>
          <button type="button" className="btn btn-secondary taboo-action" onClick={() => send({ type: "taboo:skip", payload: {} })}>
            Skip
          </button>
        </div>
      ) : null}

      {state.roundPhase === "live" && state.myRole === "buzzer" ? (
        <>
          <p className="taboo-lead">Watch for a forbidden word.</p>
          <button type="button" className="btn btn-primary taboo-action taboo-action-buzz" onClick={() => send({ type: "taboo:buzz", payload: {} })}>
            Buzz
          </button>
        </>
      ) : null}
    </section>
  );
}
