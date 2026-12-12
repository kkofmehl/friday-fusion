import type { ClientEvent, SessionState } from "../../../shared/contracts";
import { ApplesTable } from "./apples/ApplesTable";

export function ApplesToApplesGame({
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
  const game = session.gameState?.type === "applesToApples" ? session.gameState : null;
  const state = game?.state;
  if (!state) {
    return null;
  }

  if (state.status === "finished") {
    return (
      <section className="card game-surface" aria-label="Apples to Apples finished">
        <header className="card-head">
          <h2>Apples to Apples</h2>
          <span className="pill pill-muted">Game over</span>
        </header>
        <p>Final scores are in the player list.</p>
        <p className="mode-option-hint">
          Phrases are original stock cards in the server JSON—expand the libraries anytime.
        </p>
      </section>
    );
  }

  return (
    <ApplesTable
      session={session}
      state={state}
      currentParticipantId={currentParticipantId}
      canPlay={canPlay}
      isHost={isHost}
      send={send}
    />
  );
}
