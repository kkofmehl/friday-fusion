import { useEffect, useRef } from "react";
import type { CodenamesActivity, CodenamesClueCount, CodenamesColor, Participant } from "../../../../shared/contracts";
import { PlayerName } from "../../components/PlayerName";

const teamName = (team: "red" | "blue"): string => (team === "red" ? "Red" : "Blue");

export const formatCodenamesCount = (count: CodenamesClueCount): string =>
  count === "unlimited" ? "∞" : String(count);

const colorName = (color: CodenamesColor): string => {
  if (color === "assassin") {
    return "the assassin";
  }
  if (color === "neutral") {
    return "neutral";
  }
  return `${color === "red" ? "Red" : "Blue"} agent`;
};

export function CodenamesActivityFeed({
  entries,
  participants
}: {
  entries: CodenamesActivity[];
  participants: Participant[];
}): JSX.Element {
  const endRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [entries.length]);

  return (
    <section className="card codenames-feed" aria-label="Codenames activity">
      <header className="card-head">
        <h2>Activity</h2>
      </header>
      {entries.length === 0 ? (
        <p>Clues and guesses will show up here.</p>
      ) : (
        <ol className="codenames-feed-list">
          {entries.map((entry) => (
            <li key={entry.id} className="codenames-feed-item">
              {entry.kind === "clue" ? (
                <>
                  <PlayerName participantId={entry.participantId} participants={participants} size="xs" inline />
                  {` (${teamName(entry.team)} code master): ${entry.word} ${formatCodenamesCount(entry.count)}`}
                </>
              ) : null}
              {entry.kind === "guess" ? (
                <>
                  <PlayerName participantId={entry.participantId} participants={participants} size="xs" inline />
                  {` guessed ${entry.word} — ${colorName(entry.color)}`}
                </>
              ) : null}
              {entry.kind === "turnEnd" && entry.reason === "pass"
                ? `${teamName(entry.team)} ended the turn.`
                : null}
              {entry.kind === "turnEnd" && entry.reason === "limit"
                ? `${teamName(entry.team)} used every guess.`
                : null}
              {entry.kind === "turnEnd" && entry.reason === "miss"
                ? `${teamName(entry.team)} opened the wrong card. Turn over.`
                : null}
              {entry.kind === "gameOver" && entry.reason === "assassin"
                ? `${teamName(entry.winner)} wins. The assassin was opened.`
                : null}
              {entry.kind === "gameOver" && entry.reason === "agents"
                ? `${teamName(entry.winner)} wins. All of their agents were found.`
                : null}
            </li>
          ))}
          <li ref={endRef} aria-hidden="true" />
        </ol>
      )}
    </section>
  );
}
