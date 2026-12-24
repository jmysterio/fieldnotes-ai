import { afterEach, expect, it, vi } from "vitest";
import { anthropicProvider, NotCharged } from "@/lib/drafts/anthropic";
import { goodAnswer } from "../mock-ai";

const provider = anthropicProvider({ apiKey: "fake", model: "some-model", priceIn: 4, priceOut: 20, capUsd: 5 });
const prompt = { system: "rules", user: "notes", sources: [], full: "rules\n\nnotes", hash: "x" };
/** Stands in for the network, so the real SDK runs but nothing leaves the laptop. */
const network = (status: number, body: object) => {
  const fake = vi.fn(async (...args: Parameters<typeof fetch>) => (void args, new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })));
  vi.stubGlobal("fetch", fake);
  return fake;
};
const message = (stop_reason: string) => ({
  id: "msg_1", type: "message", role: "assistant", model: "some-model", stop_reason,
  content: [{ type: "text", text: goodAnswer() }],
  usage: { input_tokens: 12, output_tokens: 34 },
});
afterEach(() => vi.unstubAllGlobals());

it("sends one message with no tools and asks for the answer's format", async () => {
  const fake = network(200, message("end_turn"));
  expect(await provider.draft(prompt)).toEqual({ answer: goodAnswer(), inputTokens: 12, outputTokens: 34 });
  expect(fake).toHaveBeenCalledTimes(1);
  const sent = JSON.parse(String(fake.mock.calls[0][1]?.body));
  expect(sent).toMatchObject({ model: "some-model", system: "rules", messages: [{ role: "user", content: "notes" }], output_config: { format: { type: "json_schema" } } });
  expect(sent.tools).toBeUndefined();
});

it("gives back the cost but no text when the answer was cut off or refused", async () => {
  network(200, message("max_tokens"));
  expect(await provider.draft(prompt)).toEqual({ answer: "", inputTokens: 12, outputTokens: 34 });
});

it("never tries twice, and knows which failures weren't charged", async () => {
  const refused = network(429, { type: "error", error: { type: "rate_limit_error", message: "slow down" } });
  await expect(provider.draft(prompt)).rejects.toBeInstanceOf(NotCharged);
  expect(refused).toHaveBeenCalledTimes(1);
  const broken = network(500, { type: "error", error: { type: "api_error", message: "oops" } });
  await expect(provider.draft(prompt)).rejects.not.toBeInstanceOf(NotCharged);
  expect(broken).toHaveBeenCalledTimes(1);
});
