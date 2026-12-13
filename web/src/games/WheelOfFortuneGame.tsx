import { FormEvent, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ClientEvent, SessionState, WheelOfFortuneState } from "../../../shared/contracts";
import {
  WHEEL_OF_FORTUNE_ROUNDS,
  WHEEL_OF_FORTUNE_VOWEL_COST,
  WHEEL_DEGREES_PER_WEDGE,
  isVowel
} from "../../../shared/wheelOfFortuneLogic";
import { PlayerName } from "../components/PlayerName";
import { activeParticipants } from "../utils/participants";
import { layoutPuzzleBoard, type BoardCell } from "./wheelOfFortune/boardLayout";
import { WheelOfFortuneWheel, useSyncedWheelRotation } from "./wheelOfFortune/Wheel";
import "./wheelOfFortune/wheel.css";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const CONSONANTS = "BCDFGHJKLMNPQRSTVWXYZ".split("");
const VOWELS = "AEIOU".split("");

type MoneyState = Extract<
  WheelOfFortuneState,
  { status: "playing" | "spinning" | "bonusLetterPick" | "bonusSolve" | "finished" }
>;

function BoardTile({ cell }: { cell: Extract<BoardCell, { kind: "letter" }> }): JSX.Element {
  const { ch, lead, trail } = cell.glyph;
  const hidden = ch === "_";
  return (
    <span className="wof-tile-slot">
      {lead ? <span className="wof-punct is-lead">{lead}</span> : null}
      <span
        className={`wof-tile is-letter${hidden ? " is-blank" : ""}`}
        data-ch={ch}
        aria-label={hidden ? "Blank" : ch}
      >
        {hidden ? "" : ch}
      </span>
      {trail ? <span className="wof-punct">{trail}</span> : null}
    </span>
  );
}

function BoardRow({ row }: { row: BoardCell[] }): JSX.Element {
  const nodes: JSX.Element[] = [];
  let index = 0;
  while (index < row.length) {
    const cell = row[index]!;
    if (cell.kind === "empty") {
      nodes.push(<span key={index} className="wof-tile is-empty" aria-hidden="true" />);
      index += 1;
      continue;
    }
    const wordIndex = cell.wordIndex;
    const letters: Extract<BoardCell, { kind: "letter" }>[] = [];
    while (index < row.length) {
      const next = row[index]!;
      if (next.kind !== "letter" || next.wordIndex !== wordIndex) {
        break;
      }
      letters.push(next);
      index += 1;
    }
    nodes.push(
      <span key={`word-${wordIndex}`} className="wof-board-word">
        {letters.map((letter, letterIndex) => (
          <BoardTile key={letterIndex} cell={letter} />
        ))}
      </span>
    );
  }
  return <div className="wof-board-row">{nodes}</div>;
}

function Board({ masked }: { masked: string }): JSX.Element {
  const rows = useMemo(() => layoutPuzzleBoard(masked), [masked]);
  return (
    <div className="wof-board-frame">
      <div className="wof-board" aria-label="Puzzle board">
        {rows.map((row, rowIndex) => (
          <BoardRow key={rowIndex} row={row} />
        ))}
      </div>
    </div>
  );
}

function MoneyStrip({
  state,
  session,
  turnId
}: {
  state: MoneyState;
  session: SessionState;
  turnId: string | null;
}): JSX.Element {
  const roster = activeParticipants(session.participants);
  const ids = state.playerOrder.length > 0 ? state.playerOrder : roster.map((p) => p.id);
  return (
    <div className="wof-money-strip">
      {ids.map((id) => {
        const p = session.participants.find((x) => x.id === id);
        if (!p) return null;
        return (
          <div key={id} className={`wof-player-chip${turnId === id ? " is-turn" : ""}`}>
            <strong>
              <PlayerName participant={p} inline />
            </strong>
            <span>Round: ${(state.roundMoney[id] ?? 0).toLocaleString()}</span>
            <span>Banked: ${(state.bankedMoney[id] ?? 0).toLocaleString()}</span>
            {(state.freeSpinTokens[id] ?? 0) > 0 && (
              <span className="wof-free-spin">Free Spin ×{state.freeSpinTokens[id]}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function participantName(session: SessionState, id: string | null): string {
  if (!id) return "";
  return session.participants.find((p) => p.id === id)?.displayName ?? "";
}

function Ticker({ name, message }: { name: string; message: string }): JSX.Element {
  return (
    <div className="wof-ticker" role="status">
      {name ? <span className="wof-ticker-name">{name}:</span> : null}
      <p className="wof-outcome">{message}</p>
    </div>
  );
}

function Stage({
  category,
  masked,
  showWheel,
  rotation,
  spinning,
  highlightIndex,
  session,
  money,
  turnId,
  children
}: {
  category: string;
  masked: string;
  showWheel: boolean;
  rotation: number;
  spinning: boolean;
  highlightIndex: number | null;
  session: SessionState;
  money: MoneyState;
  turnId: string | null;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className="wof-game wof-studio play-stage">
      <div className="wof-sky">
        <div className="wof-board-scroll">
          <Board masked={masked} />
        </div>
        {category ? <p className="wof-category">{category}</p> : null}
      </div>
      <div className="wof-floor">
        {showWheel ? (
          <div className="wof-stage">
            <div className="wof-platform">
              <WheelOfFortuneWheel
                rotationDeg={rotation}
                spinning={spinning}
                highlightIndex={highlightIndex}
              />
            </div>
          </div>
        ) : null}
        <MoneyStrip state={money} session={session} turnId={turnId} />
        <div className="wof-console">{children}</div>
      </div>
    </div>
  );
}

function LetterKey({
  letter,
  used,
  disabled,
  selected,
  onClick
}: {
  letter: string;
  used: boolean;
  disabled: boolean;
  selected?: boolean;
  onClick: () => void;
}): JSX.Element {
  return (
    <button
      type="button"
      className={`wof-letter${isVowel(letter) ? " is-vowel" : ""}${used ? " is-used" : ""}${selected ? " is-selected" : ""}`}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {letter}
    </button>
  );
}

const emptyCustomPuzzles = () =>
  Array.from({ length: WHEEL_OF_FORTUNE_ROUNDS + 1 }, () => ({ category: "", answer: "" }));

export function WheelOfFortuneGame({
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
  const [customPuzzles, setCustomPuzzles] = useState(emptyCustomPuzzles);
  const [solveGuess, setSolveGuess] = useState("");
  const [bonusCons, setBonusCons] = useState<string[]>([]);
  const [bonusVowel, setBonusVowel] = useState<string | null>(null);
  const [bonusGuess, setBonusGuess] = useState("");

  const state = session.gameState?.type === "wheelOfFortune" ? session.gameState.state : null;

  const restingRotation = useMemo(() => {
    if (!state) return 0;
    if (state.status === "spinning") {
      return state.finalRotationDeg;
    }
    if (state.status === "playing" && state.pendingWedgeIndex != null) {
      const idx = state.pendingWedgeIndex;
      const center = idx * WHEEL_DEGREES_PER_WEDGE + WHEEL_DEGREES_PER_WEDGE / 2;
      return 360 - center;
    }
    return 0;
  }, [state]);

  const spinning = state?.status === "spinning";
  const rotation = useSyncedWheelRotation({
    spinning: Boolean(spinning),
    spinStartedAt: spinning && state?.status === "spinning" ? state.spinStartedAt : null,
    spinEndsAt: spinning && state?.status === "spinning" ? state.spinEndsAt : null,
    finalRotationDeg: spinning && state?.status === "spinning" ? state.finalRotationDeg : null,
    restingRotationDeg: restingRotation
  });

  if (!state) return null;

  const highlightIndex =
    state.status === "playing" || state.status === "spinning"
      ? state.status === "spinning"
        ? state.targetWedgeIndex
        : state.pendingWedgeIndex
      : null;

  if (state.status === "setup") {
    return (
      <div className="wof-game wof-studio play-stage">
        <div className="wof-sky">
          <div className="wof-panel">
            <h3>Custom puzzles</h3>
            <p>Enter four round puzzles and one bonus puzzle (category + answer).</p>
            {!isHost ? (
              <p>Waiting for the host to enter puzzles…</p>
            ) : (
              <form
                className="wof-setup-grid"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  send({
                    type: "wheelOfFortune:setPuzzles",
                    payload: { puzzles: customPuzzles }
                  });
                }}
              >
                {customPuzzles.map((row, i) => (
                  <div key={i} className="wof-setup-row">
                    <label>
                      {i < WHEEL_OF_FORTUNE_ROUNDS ? `Round ${i + 1}` : "Bonus"}
                    </label>
                    <div style={{ display: "grid", gap: "0.35rem" }}>
                      <input
                        placeholder="Category"
                        value={row.category}
                        onChange={(ev) => {
                          const next = [...customPuzzles];
                          next[i] = { ...next[i]!, category: ev.target.value };
                          setCustomPuzzles(next);
                        }}
                        required
                      />
                      <input
                        placeholder="Answer"
                        value={row.answer}
                        onChange={(ev) => {
                          const next = [...customPuzzles];
                          next[i] = { ...next[i]!, answer: ev.target.value };
                          setCustomPuzzles(next);
                        }}
                        required
                      />
                    </div>
                  </div>
                ))}
                <button type="submit" className="btn btn-primary">
                  Start game
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (state.status === "finished") {
    return (
      <div className="wof-game wof-studio play-stage">
        <div className="wof-sky">
          <h3>Game over</h3>
          {state.revealedBoard ? <Board masked={state.revealedBoard} /> : null}
          {state.category ? <p className="wof-category">{state.category}</p> : null}
        </div>
        <div className="wof-floor">
          <p className="wof-outcome">{state.lastOutcome}</p>
          <MoneyStrip state={state} session={session} turnId={null} />
          <p className="wof-points">
            Friday Fusion points: first place gets points equal to the number of players
            {state.bonusSolved ? "; bonus solve awards the same again" : ""}.
          </p>
        </div>
      </div>
    );
  }

  if (state.status === "bonusLetterPick" || state.status === "bonusSolve") {
    const isBonusPlayer = state.bonusPlayerId === currentParticipantId;
    const used = new Set(state.usedLetters);
    return (
      <Stage
        category={`Bonus — ${state.category}`}
        masked={state.maskedBoard}
        showWheel
        rotation={rotation}
        spinning={false}
        highlightIndex={null}
        session={session}
        money={state}
        turnId={state.bonusPlayerId}
      >
        <Ticker
          name={participantName(session, state.bonusPlayerId)}
          message={state.lastOutcome ?? ""}
        />
        {state.status === "bonusLetterPick" && isBonusPlayer && (
          <div>
            <p className="wof-pick-label">RSTLNE are revealed. Pick 3 consonants and 1 vowel.</p>
            <p className="wof-pick-label">Consonants ({bonusCons.length}/3)</p>
            <div className="wof-letter-row">
              {CONSONANTS.map((letter) => {
                const selected = bonusCons.includes(letter);
                const disabled = used.has(letter) || (!selected && bonusCons.length >= 3);
                return (
                  <LetterKey
                    key={letter}
                    letter={letter}
                    used={used.has(letter)}
                    selected={selected}
                    disabled={disabled}
                    onClick={() => {
                      setBonusCons((prev) =>
                        prev.includes(letter)
                          ? prev.filter((x) => x !== letter)
                          : prev.length < 3
                            ? [...prev, letter]
                            : prev
                      );
                    }}
                  />
                );
              })}
            </div>
            <p className="wof-pick-label">Vowel</p>
            <div className="wof-letter-row">
              {VOWELS.map((letter) => (
                <LetterKey
                  key={letter}
                  letter={letter}
                  used={used.has(letter)}
                  selected={bonusVowel === letter}
                  disabled={used.has(letter)}
                  onClick={() => setBonusVowel(letter)}
                />
              ))}
            </div>
            <div className="wof-actions">
              <button
                type="button"
                className="btn btn-primary wof-chunk"
                disabled={bonusCons.length !== 3 || !bonusVowel}
                onClick={() => {
                  if (!bonusVowel) return;
                  send({
                    type: "wheelOfFortune:bonusPickLetters",
                    payload: { consonants: bonusCons, vowel: bonusVowel }
                  });
                }}
              >
                Reveal letters
              </button>
            </div>
          </div>
        )}
        {state.status === "bonusLetterPick" && !isBonusPlayer && (
          <p className="wof-outcome">Waiting for bonus player to pick letters…</p>
        )}
        {state.status === "bonusSolve" && (
          <div>
            <p className="wof-pick-label">
              Time left: <BonusCountdown endsAt={state.bonusEndsAt} />
            </p>
            {isBonusPlayer ? (
              <form
                className="wof-solve-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  send({ type: "wheelOfFortune:bonusSolve", payload: { guess: bonusGuess } });
                }}
              >
                <input
                  value={bonusGuess}
                  onChange={(ev) => setBonusGuess(ev.target.value)}
                  placeholder="Solve the puzzle"
                  aria-label="Bonus solve"
                />
                <button type="submit" className="btn btn-primary wof-chunk" disabled={!bonusGuess.trim()}>
                  Solve
                </button>
              </form>
            ) : (
              <p className="wof-outcome">Bonus player is solving…</p>
            )}
          </div>
        )}
      </Stage>
    );
  }

  const isMyTurn = state.currentTurnId === currentParticipantId;
  const used = new Set(state.usedLetters);
  const canAct = isMyTurn && state.status === "playing";
  const phase = state.phase;
  const canCallConsonant = canAct && phase === "awaitingLetter";
  const canBuyVowel =
    canAct &&
    phase === "awaitingAction" &&
    (state.roundMoney[currentParticipantId] ?? 0) >= WHEEL_OF_FORTUNE_VOWEL_COST;
  const canSolve = canAct && (phase === "awaitingAction" || phase === "awaitingLetter");
  const canSpin = canAct && phase === "awaitingAction";
  const tickerMessage = spinning ? "Wheel spinning…" : (state.lastOutcome ?? "");

  return (
    <Stage
      category={`Round ${state.roundIndex} — ${state.category}`}
      masked={state.maskedBoard}
      showWheel
      rotation={rotation}
      spinning={Boolean(spinning)}
      highlightIndex={highlightIndex}
      session={session}
      money={state}
      turnId={state.currentTurnId}
    >
      <Ticker name={participantName(session, state.currentTurnId)} message={tickerMessage} />
      <div className="wof-keyboard">
        <p className={`wof-vowel-cost${canBuyVowel ? "" : " is-disabled"}`}>
          Buy vowel (${WHEEL_OF_FORTUNE_VOWEL_COST})
        </p>
        <div className="wof-letter-row">
          {ALPHABET.map((letter) => {
            const vowel = isVowel(letter);
            const isUsed = used.has(letter);
            const disabled = isUsed || (vowel ? !canBuyVowel : !canCallConsonant);
            return (
              <LetterKey
                key={letter}
                letter={letter}
                used={isUsed}
                disabled={disabled}
                onClick={() => {
                  if (vowel) {
                    send({ type: "wheelOfFortune:buyVowel", payload: { letter } });
                  } else {
                    send({ type: "wheelOfFortune:callConsonant", payload: { letter } });
                  }
                }}
              />
            );
          })}
        </div>
      </div>

      {phase === "freeSpinPrompt" && isMyTurn && (
        <div className="wof-actions">
          <button
            type="button"
            className="btn btn-primary wof-chunk"
            onClick={() => send({ type: "wheelOfFortune:useFreeSpin", payload: { use: true } })}
          >
            Use Free Spin
          </button>
          <button
            type="button"
            className="btn btn-secondary wof-chunk"
            onClick={() => send({ type: "wheelOfFortune:useFreeSpin", payload: { use: false } })}
          >
            Pass
          </button>
        </div>
      )}

      {phase === "roundSolved" && (
        <div className="wof-actions">
          <button
            type="button"
            className="btn btn-primary wof-chunk"
            onClick={() => send({ type: "wheelOfFortune:continue", payload: {} })}
          >
            Continue
          </button>
        </div>
      )}

      {(canSpin || canSolve) && (
        <div className="wof-actions">
          {canSpin && (
            <button
              type="button"
              className="btn btn-primary btn-lg wof-chunk"
              onClick={() => send({ type: "wheelOfFortune:spin", payload: {} })}
            >
              Spin
            </button>
          )}
          {canSolve && (
            <form
              className="wof-solve-form"
              onSubmit={(e) => {
                e.preventDefault();
                send({ type: "wheelOfFortune:solve", payload: { guess: solveGuess } });
                setSolveGuess("");
              }}
            >
              <input
                value={solveGuess}
                onChange={(ev) => setSolveGuess(ev.target.value)}
                placeholder="Solve puzzle"
                aria-label="Solve puzzle"
              />
              <button type="submit" className="btn btn-secondary wof-chunk" disabled={!solveGuess.trim()}>
                Solve
              </button>
            </form>
          )}
        </div>
      )}

      {!isMyTurn && state.status === "playing" && phase !== "roundSolved" && (
        <p className="wof-outcome">Waiting for other players…</p>
      )}
    </Stage>
  );
}

function BonusCountdown({ endsAt }: { endsAt: number }): JSX.Element {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, []);
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return <strong>{remaining}s</strong>;
}
