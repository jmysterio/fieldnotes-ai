import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { answerSchema } from "./answer";
import type { Prompt } from "./prompt";

/** An AI service that can be asked for drafts. Copy and paste doesn't need one. */
export type Provider = {
  name: string;
  model: string;
  /** Throws NotCharged when the service turned the request down before doing any work. */
  draft(prompt: Prompt): Promise<{ answer: string; inputTokens: number; outputTokens: number }>;
};
export class NotCharged extends Error {}

export const MAX_OUTPUT_TOKENS = 16_000;

export type ApiConfig = { apiKey: string; model: string; priceIn: number; priceOut: number; capUsd: number };

/** Null unless the owner has set all five values. There are no defaults, so nothing can be spent by accident. */
export function apiConfig(env: Record<string, string | undefined> = process.env): ApiConfig | null {
  const [priceIn, priceOut, capUsd] = [env.AI_PRICE_IN_PER_MTOK, env.AI_PRICE_OUT_PER_MTOK, env.AI_MONTHLY_CAP_USD].map(Number);
  const { ANTHROPIC_API_KEY: apiKey, ANTHROPIC_MODEL: model } = env;
  if (!apiKey || !model || ![priceIn, priceOut, capUsd].every((n) => Number.isFinite(n) && n > 0)) return null;
  return { apiKey, model, priceIn, priceOut, capUsd };
}

/** One call with no tools and no retries. No fallback model either: it would be charged at a price the cap doesn't know. */
export const anthropicProvider = ({ apiKey, model }: ApiConfig): Provider => ({
  name: "anthropic",
  model,
  async draft({ system, user }) {
    const client = new Anthropic({ apiKey, maxRetries: 0, timeout: 180_000 });
    try {
      const res = await client.messages.create({
        model,
        max_tokens: MAX_OUTPUT_TOKENS,
        system,
        messages: [{ role: "user", content: user }],
        output_config: { format: zodOutputFormat(answerSchema) },
      });
      // cut off or refused: still charged, so the counts go back, and the empty answer is turned down later
      const text = res.stop_reason === "end_turn" ? res.content.map((b) => (b.type === "text" ? b.text : "")).join("") : "";
      return { answer: text, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
    } catch (e) {
      if (e instanceof Anthropic.APIError && e.status && e.status < 500) throw new NotCharged(`refused with ${e.status}`);
      throw e;
    }
  },
});
