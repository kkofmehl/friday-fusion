export type CatchPhraseViewerRole = "holder" | "guesser" | "quiet";

export function catchPhraseTeamOf(
  participantId: string,
  teamAIds: readonly string[],
  teamBIds: readonly string[]
): "A" | "B" | null {
  if (teamAIds.includes(participantId)) {
    return "A";
  }
  if (teamBIds.includes(participantId)) {
    return "B";
  }
  return null;
}

/** Who the viewer is allowed to be during a hold: reading the device, guessing, or staying quiet. */
export function catchPhraseViewerRole(
  viewerId: string,
  holderId: string,
  teamAIds: readonly string[],
  teamBIds: readonly string[]
): CatchPhraseViewerRole {
  if (viewerId === holderId) {
    return "holder";
  }
  const holderTeam = catchPhraseTeamOf(holderId, teamAIds, teamBIds);
  const viewerTeam = catchPhraseTeamOf(viewerId, teamAIds, teamBIds);
  if (holderTeam !== null && viewerTeam !== null && holderTeam === viewerTeam) {
    return "guesser";
  }
  return "quiet";
}

/**
 * Degrees to rotate the device so its screen faces the holder.
 * At 0 the screen points down, which is the viewer’s seat.
 */
export function catchPhraseDeviceFaceDeg(seatAngleRad: number): number {
  const deg = ((seatAngleRad - Math.PI / 2) * 180) / Math.PI;
  return Math.round(deg * 10) / 10;
}
