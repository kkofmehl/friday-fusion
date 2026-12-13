import type { TriviaGoogleCard } from "../../shared/contracts";

export type TriviaWebSearch = (questionText: string) => Promise<TriviaGoogleCard>;

const GOOGLE_SEARCH_URL = "https://www.googleapis.com/customsearch/v1";
const BROWSER_FALLBACK_MESSAGE =
  "Google search isn't set up on this server. You can look this question up in your browser.";

type GoogleSearchItem = {
  title?: string;
  link?: string;
  snippet?: string;
};

type GoogleSearchResponse = {
  items?: GoogleSearchItem[];
};

export const triviaBrowserSearchUrl = (questionText: string): string => {
  const query = questionText.trim().slice(0, 500);
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
};

export const createTriviaWebSearch = (
  fetchImpl: typeof fetch | undefined = globalThis.fetch
): TriviaWebSearch => {
  return async (questionText: string): Promise<TriviaGoogleCard> => {
    const searchUrl = triviaBrowserSearchUrl(questionText);
    const apiKey = process.env.GOOGLE_CSE_API_KEY;
    const searchEngineId = process.env.GOOGLE_CSE_CX;
    if (!apiKey || !searchEngineId) {
      return {
        kind: "browser",
        message: BROWSER_FALLBACK_MESSAGE,
        searchUrl
      };
    }
    if (!fetchImpl) {
      throw new Error("Google search failed.");
    }

    const url = new URL(GOOGLE_SEARCH_URL);
    url.searchParams.set("key", apiKey);
    url.searchParams.set("cx", searchEngineId);
    url.searchParams.set("q", questionText.trim().slice(0, 500));
    url.searchParams.set("num", "1");

    let response: Response;
    try {
      response = await fetchImpl(url);
    } catch {
      throw new Error("Google search failed.");
    }
    if (!response.ok) {
      throw new Error("Google search failed.");
    }

    const payload = (await response.json()) as GoogleSearchResponse;
    const top = payload.items?.[0];
    if (!top?.title || !top.link) {
      throw new Error("Google search returned no results.");
    }
    return {
      kind: "result",
      title: top.title,
      link: top.link,
      snippet: top.snippet ?? ""
    };
  };
};
