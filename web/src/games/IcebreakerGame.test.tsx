import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionState } from "../../../shared/contracts";
import { IcebreakerGame } from "./IcebreakerGame";

const baseSession = (): SessionState => ({
  sessionId: "s1",
  sessionName: "Test",
  joinCode: "BRIGHT-OTTER",
  participants: [
    { id: "p1", displayName: "Alice", score: 0, isHost: true, isActive: true },
    { id: "p2", displayName: "Bob", score: 0, isHost: false, isActive: true }
  ],
  activeGame: "icebreaker",
  gameState: {
    type: "icebreaker",
    state: {
      questionIndex: 0,
      totalQuestions: 2,
      activeQuestion: { id: "ib-1", text: "What makes you smile?" },
      submittedParticipantIds: [],
      revealed: [],
      usedQuestionIds: ["ib-1"],
      status: "idle"
    }
  }
});

describe("IcebreakerGame", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ fileId: "abc.png" })
      } as Response)
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends startRound when host starts from idle with stock questions", () => {
    const send = vi.fn();
    render(
      <IcebreakerGame
        session={baseSession()}
        currentParticipantId="p1"
        isHost
        send={send}
        apiBase="http://localhost:3000"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Stock questions" }));
    fireEvent.change(screen.getByLabelText("How many questions?"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Start round" }));
    expect(send).toHaveBeenCalledWith({ type: "icebreaker:startRound", payload: { totalQuestions: 3 } });
  });

  it("sends beginPromptGathering when host chooses submitted questions and OK", () => {
    const send = vi.fn();
    render(
      <IcebreakerGame
        session={baseSession()}
        currentParticipantId="p1"
        isHost
        send={send}
        apiBase="http://localhost:3000"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Submitted questions" }));
    fireEvent.change(screen.getByLabelText("How many questions should each person submit?"), {
      target: { value: "4" }
    });
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(send).toHaveBeenCalledWith({
      type: "icebreaker:beginPromptGathering",
      payload: { promptsPerParticipant: 4 }
    });
  });

  it("sends submitPrompts from gathering state with filled fields", () => {
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "icebreaker",
        state: {
          questionIndex: 0,
          totalQuestions: 1,
          activeQuestion: null,
          submittedParticipantIds: [],
          revealed: [],
          usedQuestionIds: [],
          status: "gatheringPrompts",
          promptsPerParticipant: 2,
          submittedPromptParticipantIds: []
        }
      }
    };
    render(
      <IcebreakerGame session={session} currentParticipantId="p1" isHost send={send} apiBase="http://localhost:3000" />
    );
    fireEvent.change(screen.getByLabelText("Question 1"), { target: { value: "First?" } });
    fireEvent.change(screen.getByLabelText("Question 2"), { target: { value: "Second?" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(send).toHaveBeenCalledWith({
      type: "icebreaker:submitPrompts",
      payload: { texts: ["First?", "Second?"] }
    });
  });

  it("sends returnToSetup when host plays again from finished", () => {
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "icebreaker",
        state: {
          questionIndex: 1,
          totalQuestions: 1,
          activeQuestion: null,
          submittedParticipantIds: [],
          revealed: [{ participantId: "p1", text: "Done", imageUrl: null }],
          usedQuestionIds: ["ib-1"],
          status: "finished"
        }
      }
    };
    render(
      <IcebreakerGame session={session} currentParticipantId="p1" isHost send={send} apiBase="http://localhost:3000" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expect(send).toHaveBeenCalledWith({ type: "icebreaker:returnToSetup", payload: {} });
  });

  it("sends submit with text when no image", () => {
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "icebreaker",
        state: {
          questionIndex: 0,
          totalQuestions: 2,
          activeQuestion: { id: "ib-1", text: "What makes you smile?" },
          submittedParticipantIds: [],
          revealed: [],
          usedQuestionIds: ["ib-1"],
          status: "collecting"
        }
      }
    };
    render(
      <IcebreakerGame
        session={session}
        currentParticipantId="p2"
        isHost={false}
        send={send}
        apiBase="http://localhost:3000"
      />
    );
    fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "Sunshine" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(send).toHaveBeenCalledWith({
      type: "icebreaker:submit",
      payload: { text: "Sunshine", imageFileId: null }
    });
  });

  it("discards a pending picture and submits text without uploading", () => {
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: () => "blob:preview"
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: () => undefined
    });
    const send = vi.fn();
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "icebreaker",
        state: {
          questionIndex: 0,
          totalQuestions: 2,
          activeQuestion: { id: "ib-1", text: "What makes you smile?" },
          submittedParticipantIds: [],
          revealed: [],
          usedQuestionIds: ["ib-1"],
          status: "collecting"
        }
      }
    };
    const { container } = render(
      <IcebreakerGame
        session={session}
        currentParticipantId="p2"
        isHost={false}
        send={send}
        apiBase="http://localhost:3000"
      />
    );
    const input = screen.getByLabelText("Optional image") as HTMLInputElement;
    const file = new File(["pixels"], "smile.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(container.querySelector(".icebreaker-preview")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Discard picture" }));
    expect(container.querySelector(".icebreaker-preview")).toBeNull();
    expect(screen.queryByRole("button", { name: "Discard picture" })).toBeNull();
    expect(input.value).toBe("");
    fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: "Sunshine" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(send).toHaveBeenCalledWith({
      type: "icebreaker:submit",
      payload: { text: "Sunshine", imageFileId: null }
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("confirms before next question when a submitted player has not been revealed", () => {
    const send = vi.fn();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "icebreaker",
        state: {
          questionIndex: 0,
          totalQuestions: 2,
          activeQuestion: { id: "ib-1", text: "Q" },
          submittedParticipantIds: ["p1", "p2"],
          revealed: [{ participantId: "p1", text: "A", imageUrl: null }],
          usedQuestionIds: ["ib-1"],
          status: "revealing"
        }
      }
    };
    render(
      <IcebreakerGame session={session} currentParticipantId="p1" isHost send={send} apiBase="http://localhost:3000" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(confirmSpy).toHaveBeenCalledWith(
      "There are still presenters left, are you sure you want to proceed to the next question?"
    );
    expect(send).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(send).toHaveBeenCalledWith({ type: "icebreaker:nextQuestion", payload: {} });
  });

  it("skips confirm for next question when every submission has been revealed", () => {
    const send = vi.fn();
    const confirmSpy = vi.spyOn(window, "confirm");
    const session: SessionState = {
      ...baseSession(),
      gameState: {
        type: "icebreaker",
        state: {
          questionIndex: 0,
          totalQuestions: 2,
          activeQuestion: { id: "ib-1", text: "Q" },
          submittedParticipantIds: ["p1", "p2"],
          revealed: [
            { participantId: "p1", text: "A", imageUrl: null },
            { participantId: "p2", text: "B", imageUrl: null }
          ],
          usedQuestionIds: ["ib-1"],
          status: "revealing"
        }
      }
    };
    render(
      <IcebreakerGame session={session} currentParticipantId="p1" isHost send={send} apiBase="http://localhost:3000" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Next question" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({ type: "icebreaker:nextQuestion", payload: {} });
  });
});
