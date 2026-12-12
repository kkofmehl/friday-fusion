import { catchPhraseDeviceFaceDeg, catchPhraseTeamOf, catchPhraseViewerRole } from "./catchPhraseRole";

const teamA = ["a", "b"];
const teamB = ["c", "d"];

describe("catchPhraseViewerRole", () => {
  it("treats the device holder as the holder", () => {
    expect(catchPhraseViewerRole("a", "a", teamA, teamB)).toBe("holder");
  });

  it("treats a teammate of the holder as a guesser", () => {
    expect(catchPhraseViewerRole("b", "a", teamA, teamB)).toBe("guesser");
  });

  it("tells the other team to stay quiet", () => {
    expect(catchPhraseViewerRole("c", "a", teamA, teamB)).toBe("quiet");
    expect(catchPhraseViewerRole("d", "a", teamA, teamB)).toBe("quiet");
  });

  it("stays quiet for a player who is not on either team", () => {
    expect(catchPhraseViewerRole("z", "a", teamA, teamB)).toBe("quiet");
  });

  it("follows the holder onto the other team", () => {
    expect(catchPhraseViewerRole("d", "c", teamA, teamB)).toBe("guesser");
    expect(catchPhraseViewerRole("a", "c", teamA, teamB)).toBe("quiet");
  });
});

describe("catchPhraseTeamOf", () => {
  it("reads team membership and leaves outsiders unassigned", () => {
    expect(catchPhraseTeamOf("b", teamA, teamB)).toBe("A");
    expect(catchPhraseTeamOf("d", teamA, teamB)).toBe("B");
    expect(catchPhraseTeamOf("z", teamA, teamB)).toBeNull();
  });
});

describe("catchPhraseDeviceFaceDeg", () => {
  it("points the screen down toward the viewer at the bottom of the table", () => {
    expect(catchPhraseDeviceFaceDeg(Math.PI / 2)).toBeCloseTo(0);
  });

  it("turns the screen toward a seat on the right or across the table", () => {
    expect(catchPhraseDeviceFaceDeg(0)).toBeCloseTo(-90);
    expect(catchPhraseDeviceFaceDeg(Math.PI / 2 + Math.PI)).toBeCloseTo(180);
  });
});
