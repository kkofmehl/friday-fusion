import type { CodenamesCardPublic, CodenamesColor } from "../../../../shared/contracts";

const colorClass = (color: CodenamesColor | null): string => (color ? ` is-${color}` : "");

const colorLabel = (color: CodenamesColor | null, revealed: boolean): string => {
  if (!color) {
    return "covered";
  }
  if (color === "assassin") {
    return revealed ? "assassin, revealed" : "assassin";
  }
  if (color === "neutral") {
    return revealed ? "neutral, revealed" : "neutral";
  }
  return revealed ? `${color} agent, revealed` : `${color} agent`;
};

export function CodenamesBoard({
  cards,
  selectedCardId,
  canGuess,
  onSelect,
  onConfirm,
  onUnselect
}: {
  cards: CodenamesCardPublic[];
  selectedCardId: string | null;
  canGuess: boolean;
  onSelect: (cardId: string) => void;
  onConfirm: (cardId: string) => void;
  onUnselect: () => void;
}): JSX.Element {
  return (
    <div className="codenames-board-scroll">
      <ul className="codenames-board">
        {cards.map((card) => {
          const selected = card.id === selectedCardId;
          const interactive = canGuess && !card.revealed;
          const className = `codenames-card${card.revealed ? " is-revealed" : " is-covered"}${colorClass(card.color)}${selected ? " is-selected" : ""}${interactive && selected ? " is-confirming" : ""}`;
          const label = `${card.word}, ${colorLabel(card.color, card.revealed)}${selected ? ", selected" : ""}`;
          return (
            <li key={card.id}>
              <div className={className} aria-label={interactive ? undefined : label}>
                {interactive ? (
                  <button
                    type="button"
                    className="codenames-card-hit"
                    aria-label={label}
                    aria-pressed={selected}
                    onClick={() => onSelect(card.id)}
                  >
                    {card.word}
                  </button>
                ) : (
                  <span className="codenames-card-word">{card.word}</span>
                )}
                {interactive && selected ? (
                  <div className="codenames-card-actions">
                    <button
                      type="button"
                      className="codenames-confirm"
                      aria-label={`Confirm ${card.word}`}
                      onClick={() => onConfirm(card.id)}
                    >
                      ✓
                    </button>
                    <button
                      type="button"
                      className="codenames-cancel"
                      aria-label={`Unselect ${card.word}`}
                      onClick={onUnselect}
                    >
                      ✕
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
