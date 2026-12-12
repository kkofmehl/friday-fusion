import type { JSX } from "react";
import type { UnoCard } from "../../../../shared/contracts";

const CORNER: Record<string, string> = {
  skip: "S",
  reverse: "R",
  drawTwo: "+2",
  wild: "W",
  wildDrawFour: "+4"
};

const CENTER: Record<string, string> = {
  skip: "Skip",
  reverse: "Rev",
  drawTwo: "+2",
  wild: "Wild",
  wildDrawFour: "+4"
};

const SPOKEN: Record<string, string> = {
  skip: "Skip",
  reverse: "Reverse",
  drawTwo: "+2",
  wild: "Wild",
  wildDrawFour: "Wild draw four"
};

export function cardAccessibleName(card: UnoCard): string {
  if (card.rank === "wild" || card.rank === "wildDrawFour") {
    return SPOKEN[card.rank] ?? "Wild";
  }
  const color = card.color.charAt(0).toUpperCase() + card.color.slice(1);
  const rank = typeof card.rank === "number" ? String(card.rank) : (SPOKEN[card.rank] ?? String(card.rank));
  return `${color} ${rank}`;
}

function faceText(card: UnoCard): { corner: string; center: string } {
  if (typeof card.rank === "number") {
    const label = String(card.rank);
    return { corner: label, center: label };
  }
  return {
    corner: CORNER[card.rank] ?? String(card.rank),
    center: CENTER[card.rank] ?? String(card.rank)
  };
}

export function UnoCardFace({
  card,
  size = "hand"
}: {
  card: UnoCard;
  size?: "hand" | "discard";
}): JSX.Element {
  const { corner, center } = faceText(card);
  const cornerClass = (place: "tl" | "br"): string =>
    `uno-face-corner uno-face-corner--${place}${corner === "6" || corner === "9" ? " uno-face-corner--bar" : ""}`;
  return (
    <span className={`uno-face uno-face--${size} uno-face--${card.color}`} aria-hidden>
      <span className={cornerClass("tl")}>{corner}</span>
      <span className="uno-face-oval">
        <span className="uno-face-rank">{center}</span>
      </span>
      <span className={cornerClass("br")}>{corner}</span>
    </span>
  );
}

export function UnoCardBack({ size = "seat" }: { size?: "seat" | "draw" }): JSX.Element {
  return <span className={`uno-back uno-back--${size}`} aria-hidden />;
}
