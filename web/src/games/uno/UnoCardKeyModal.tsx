import type { JSX } from "react";
import type { UnoCard, UnoMode } from "../../../../shared/contracts";
import { UnoCardFace } from "./UnoCardFace";

type KeyEntry = {
  card: UnoCard;
  title: string;
  body: string;
};

const CLASSIC_ENTRIES: KeyEntry[] = [
  {
    card: { id: "k-num", color: "red", rank: 7 },
    title: "Number cards",
    body: "Play by matching color or number. First player to empty their hand wins."
  },
  {
    card: { id: "k-skip", color: "yellow", rank: "skip" },
    title: "Skip",
    body: "The next player loses their turn."
  },
  {
    card: { id: "k-rev", color: "green", rank: "reverse" },
    title: "Reverse",
    body: "Play direction flips. With two players, it acts like a skip."
  },
  {
    card: { id: "k-d2", color: "blue", rank: "drawTwo" },
    title: "Draw Two",
    body: "The next player draws 2 cards and loses their turn."
  },
  {
    card: { id: "k-wild", color: "wild", rank: "wild" },
    title: "Wild",
    body: "Play anytime. Choose the color that continues play."
  },
  {
    card: { id: "k-wd4", color: "wild", rank: "wildDrawFour" },
    title: "Wild Draw Four",
    body: "Play only when you have no card of the current color. Choose a color; the next player draws 4 and is skipped."
  }
];

const NO_MERCY_ENTRIES: KeyEntry[] = [
  {
    card: { id: "k-nm-num", color: "red", rank: 7 },
    title: "Numbers, 0 & 7",
    body: "Match color or number. Playing a 0 passes every hand in the current direction. Playing a 7 forces you to swap hands with a player you choose."
  },
  {
    card: { id: "k-nm-skip", color: "yellow", rank: "skip" },
    title: "Skip",
    body: "The next player loses their turn."
  },
  {
    card: { id: "k-nm-rev", color: "green", rank: "reverse" },
    title: "Reverse",
    body: "Play direction flips. With two players, you play again."
  },
  {
    card: { id: "k-nm-d2", color: "blue", rank: "drawTwo" },
    title: "Draw Two (+2)",
    body: "Starts or continues a draw stack. The next player must stack an equal-or-higher draw card or take the full total."
  },
  {
    card: { id: "k-nm-d4", color: "red", rank: "drawFour" },
    title: "Draw Four (+4)",
    body: "Colored +4. Matches by color or symbol. Stacks as value 4 (not a wild; does not change color)."
  },
  {
    card: { id: "k-nm-da", color: "yellow", rank: "discardAll" },
    title: "Discard All",
    body: "Also discard every other card in your hand of this same color, tucked under this card."
  },
  {
    card: { id: "k-nm-se", color: "green", rank: "skipEveryone" },
    title: "Skip Everyone",
    body: "All other players are skipped — you take another turn."
  },
  {
    card: { id: "k-nm-wr4", color: "wild", rank: "wildReverseDrawFour" },
    title: "Wild Reverse Draw Four",
    body: "Choose a color, reverse direction, then the next player in the new direction faces a +4 stack. With two players, that next player is you unless you stack it back."
  },
  {
    card: { id: "k-nm-d6", color: "wild", rank: "wildDrawSix" },
    title: "Wild Draw Six",
    body: "Choose a color. Opens a +6 stack for the next player."
  },
  {
    card: { id: "k-nm-d10", color: "wild", rank: "wildDrawTen" },
    title: "Wild Draw Ten",
    body: "Choose a color. Opens a +10 stack for the next player."
  },
  {
    card: { id: "k-nm-cr", color: "wild", rank: "wildColorRoulette" },
    title: "Wild Color Roulette",
    body: "The next player picks a color, then reveals from the draw pile until that color appears (wilds do not count). They take all revealed cards and lose their turn."
  },
  {
    card: { id: "k-nm-mercy", color: "blue", rank: 0 },
    title: "Mercy & stacking",
    body: "Reach 25 or more cards and you are eliminated. Draw cards stack: answer with equal or higher (+2 / +4 / +6 / +10). Draw until you have a playable card, then play it."
  }
];

export function UnoCardKeyModal({
  mode,
  onClose
}: {
  mode: UnoMode;
  onClose: () => void;
}): JSX.Element {
  const entries = mode === "noMercy" ? NO_MERCY_ENTRIES : CLASSIC_ENTRIES;
  const title = mode === "noMercy" ? "No Mercy card key" : "Classic UNO card key";

  return (
    <div className="profile-modal-backdrop" onClick={onClose}>
      <div
        className="profile-modal card uno-card-key-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="uno-card-key-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="card-head">
          <h2 id="uno-card-key-title">{title}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        </header>
        <ul className="uno-card-key-list">
          {entries.map((entry) => (
            <li key={entry.card.id} className="uno-card-key-item">
              <UnoCardFace card={entry.card} size="hand" />
              <div className="uno-card-key-copy">
                <p className="uno-card-key-name">{entry.title}</p>
                <p className="uno-card-key-body">{entry.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
