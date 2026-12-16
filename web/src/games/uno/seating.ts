import type { UnoCard, UnoMode } from "../../../../shared/contracts";
import { advanceTurnAfterPlay, peekNextParticipantId } from "../../../../shared/unoRules";

/** Horizontal radius of a seat, as a percent of the table box. */
export const SEAT_RX = 30;
/** Vertical radius of a seat, as a percent of the table box. */
export const SEAT_RY = 28;
/** Desktop felt width / height. Mobile measures the real box before aiming the arrow. */
export const TABLE_ASPECT = 16 / 10.5;

export type TableSeat = {
  participantId: string;
  /** 0 is the viewer when they are seated. Increases clockwise, matching `playerOrder`. */
  index: number;
  /** Radians in screen space. 0 is the right, π/2 is the bottom, increasing clockwise. */
  angle: number;
  left: number;
  top: number;
};

/**
 * Places `playerOrder` on an oval with the viewer at the bottom.
 * When the viewer is not in the order (benched), the ring stays in `playerOrder`.
 */
export function seatRing(playerOrder: string[], viewerId: string): TableSeat[] {
  const count = playerOrder.length;
  if (count === 0) {
    return [];
  }
  const viewerAt = playerOrder.indexOf(viewerId);
  const origin = viewerAt >= 0 ? viewerAt : 0;
  return Array.from({ length: count }, (_, index) => {
    const participantId = playerOrder[(origin + index) % count]!;
    const angle = Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      participantId,
      index,
      angle,
      left: 50 + Math.cos(angle) * SEAT_RX,
      top: 50 + Math.sin(angle) * SEAT_RY
    };
  });
}

export type ActionPreview =
  | { kind: "skip"; skippedId: string; nextId: string }
  | { kind: "reverse"; nextId: string; direction: 1 | -1; youAgain: boolean };

const CLASSIC_PREVIEW_RANKS = new Set<UnoCard["rank"]>(["skip", "reverse", "drawTwo", "wildDrawFour"]);
const NO_MERCY_PREVIEW_RANKS = new Set<UnoCard["rank"]>(["skip", "reverse", "skipEveryone"]);

/** Who a Skip, Reverse, +2, or +4 would land on, using the shared turn rules. */
export function previewAction(
  playerOrder: string[],
  currentPlayerId: string,
  direction: 1 | -1,
  rank: UnoCard["rank"],
  mode: UnoMode = "classic",
  eliminatedParticipantIds: readonly string[] = []
): ActionPreview | null {
  const previewRanks = mode === "noMercy" ? NO_MERCY_PREVIEW_RANKS : CLASSIC_PREVIEW_RANKS;
  if (!previewRanks.has(rank) || playerOrder.length === 0) {
    return null;
  }
  const currentIndex = playerOrder.indexOf(currentPlayerId);
  if (currentIndex < 0) {
    return null;
  }
  const advanced = advanceTurnAfterPlay(playerOrder, currentIndex, direction, rank, {
    mode,
    eliminatedParticipantIds
  });
  const nextId = playerOrder[advanced.currentPlayerIndex]!;
  if (rank === "reverse") {
    return {
      kind: "reverse",
      nextId,
      direction: advanced.direction,
      youAgain: nextId === currentPlayerId
    };
  }
  if (rank === "skipEveryone") {
    return {
      kind: "reverse",
      nextId: currentPlayerId,
      direction,
      youAgain: true
    };
  }
  return {
    kind: "skip",
    skippedId: peekNextParticipantId(playerOrder, currentIndex, direction, 1, eliminatedParticipantIds),
    nextId
  };
}

/** Arrowhead on the direction ellipse, in the same percent space as the seats. */
export function flowArrow(
  angle: number,
  direction: 1 | -1,
  aspect: number = TABLE_ASPECT
): { x: number; y: number; rotate: number } {
  const rx = 26;
  const ry = 22;
  const x = 50 + Math.cos(angle) * rx;
  const y = 50 + Math.sin(angle) * ry;
  const dx = direction * -Math.sin(angle) * rx * aspect;
  const dy = direction * Math.cos(angle) * ry;
  return { x, y, rotate: (Math.atan2(dy, dx) * 180) / Math.PI };
}

export function visibleBacks(count: number): number {
  return Math.min(7, Math.max(0, count));
}
