import { afterEach, describe, expect, it, vi } from "vitest";
import { createTriviaWebSearch } from "./triviaWebSearch";

const ORIGINAL_KEY = process.env.GOOGLE_CSE_API_KEY;
const ORIGINAL_CX = process.env.GOOGLE_CSE_CX;

describe("createTriviaWebSearch", () => {
  afterEach(() => {
    if (ORIGINAL_KEY === undefined) {
      delete process.env.GOOGLE_CSE_API_KEY;
    } else {
      process.env.GOOGLE_CSE_API_KEY = ORIGINAL_KEY;
    }
    if (ORIGINAL_CX === undefined) {
      delete process.env.GOOGLE_CSE_CX;
    } else {
      process.env.GOOGLE_CSE_CX = ORIGINAL_CX;
    }
  });

  it("returns a browser search when Google is not configured", async () => {
    delete process.env.GOOGLE_CSE_API_KEY;
    delete process.env.GOOGLE_CSE_CX;
    const search = createTriviaWebSearch(vi.fn() as unknown as typeof fetch);
    const card = await search("What is H2O?");
    expect(card).toEqual({
      kind: "browser",
      message: "Google search isn't set up on this server. You can look this question up in your browser.",
      searchUrl: "https://www.google.com/search?q=What%20is%20H2O%3F"
    });
  });

  it("returns the top Google result when search is configured", async () => {
    process.env.GOOGLE_CSE_API_KEY = "test-key";
    process.env.GOOGLE_CSE_CX = "test-cx";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [{ title: "Water", link: "https://example.com/water", snippet: "H2O" }]
      })
    });
    const search = createTriviaWebSearch(fetchMock as unknown as typeof fetch);
    const card = await search("What is H2O?");
    expect(card).toEqual({
      kind: "result",
      title: "Water",
      link: "https://example.com/water",
      snippet: "H2O"
    });
    const calledUrl = String(fetchMock.mock.calls[0]?.[0]);
    expect(calledUrl).toContain("key=test-key");
    expect(calledUrl).toContain("cx=test-cx");
    expect(calledUrl).toContain("num=1");
  });

  it("fails a configured search that returns no results", async () => {
    process.env.GOOGLE_CSE_API_KEY = "test-key";
    process.env.GOOGLE_CSE_CX = "test-cx";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [] })
    });
    const search = createTriviaWebSearch(fetchMock as unknown as typeof fetch);
    await expect(search("What is H2O?")).rejects.toThrow("Google search returned no results.");
  });
});
