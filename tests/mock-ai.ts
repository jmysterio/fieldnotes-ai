import type { Provider } from "@/lib/drafts/anthropic";

/** A good answer: two options, each with one fact from the ride report. */
export const goodAnswer = (text = "The bridge was closed, so we took the long way.", extra: object = {}) =>
  JSON.stringify({
    options: [1, 2].map((n) => ({
      text: `${text}${n === 2 ? " Worth it." : ""}`,
      hashtags: ["#ride"],
      claims: [{ text: "The bridge was closed", kind: "supported", sources: ["ride-report"] }],
      ...extra,
    })),
  });

/** Always gives the same answer and counts how often it was asked. */
export function mockProvider(answer: string | Error = goodAnswer()) {
  const seen: string[] = [];
  const provider: Provider = {
    name: "mock",
    model: "mock-1",
    async draft(prompt) {
      seen.push(prompt.full);
      if (answer instanceof Error) throw answer;
      return { answer, inputTokens: 1000, outputTokens: 500 };
    },
  };
  return { provider, seen };
}
