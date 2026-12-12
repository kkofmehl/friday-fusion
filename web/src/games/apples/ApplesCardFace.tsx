import type { JSX } from "react";

export function ApplesTopicCard({ text }: { text: string }): JSX.Element {
  return (
    <span className="apples-face apples-face--topic">
      <span className="apples-face-kicker">Topic</span>
      <span className="apples-face-text">{text}</span>
    </span>
  );
}

export function ApplesResponseCard({
  text,
  winner = false
}: {
  text: string;
  winner?: boolean;
}): JSX.Element {
  return (
    <span className={`apples-face apples-face--response${winner ? " apples-face--winner" : ""}`}>
      <span className="apples-face-mark" aria-hidden />
      <span className="apples-face-text">{text}</span>
    </span>
  );
}

export function ApplesCardBack({ size = "pile" }: { size?: "pile" | "seat" }): JSX.Element {
  return <span className={`apples-back apples-back--${size}`} aria-hidden />;
}
