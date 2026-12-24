import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { aiDrafts, aiUsage, settings } from "@/lib/db/schema";
import { InvalidInput } from "@/lib/form";
import { assertNoHomeData } from "@/lib/home-guard";
import { MAX_OUTPUT_TOKENS, NotCharged, type ApiConfig, type Provider } from "./anthropic";
import { readAnswer } from "./answer";
import type { Piece } from "./pieces";
import { buildPrompt, type Prompt } from "./prompt";

export async function aiEnabled(): Promise<boolean> {
  const [row] = await db.select().from(settings).where(eq(settings.key, "ai_enabled"));
  return row?.value === "true";
}

/** The prompt as it is now, only if it's still the one the owner looked at. */
async function previewed(tripId: string, piece: Piece, hash: string): Promise<Prompt> {
  const prompt = await buildPrompt(tripId, piece);
  if (!prompt) throw new InvalidInput("nothingToWrite");
  if (prompt.hash !== hash) throw new InvalidInput("promptChanged");
  return prompt;
}

type From = { source: "mock" | "manual_paste" | "api"; provider?: string; model?: string };

/** Saves both options as new drafts. Nothing already saved is touched. */
async function saveDrafts(tripId: string, piece: Piece, prompt: Prompt, answer: string, from: From) {
  const options = readAnswer(answer, piece, prompt.sources);
  if (!options) throw new InvalidInput("answer");
  await assertNoHomeData(options.flatMap((o) => [o.text, ...o.review.claims.flatMap((c) => [c.text, ...c.sources])]).join("\n"), "draftText");
  await db.insert(aiDrafts).values(
    options.map((o, i) => ({ ...from, tripId, pieceCode: piece.code, optionIndex: i + 1, inputSnapshot: prompt.full, inputHash: prompt.hash, originalText: o.text, review: o.review })),
  );
}

/** Copy and paste: the owner took the prompt to an AI themself and brought the answer back. */
export async function draftFromPaste(tripId: string, piece: Piece, hash: string, answer: string) {
  await saveDrafts(tripId, piece, await previewed(tripId, piece, hash), answer, { source: "manual_paste" });
}

/** Prices are dollars per million tokens, which is the same number as millionths of a dollar per token. */
const micros = (c: ApiConfig, tokensIn: number, tokensOut: number) => Math.ceil(tokensIn * c.priceIn + tokensOut * c.priceOut);
/** A token is never less than one byte, so this can't come out too low. The extra covers the answer format that's sent along. */
export const worstCost = (c: ApiConfig, prompt: Prompt) => micros(c, Buffer.byteLength(prompt.full) + 3000, MAX_OUTPUT_TOKENS);

/**
 * Asks a paid AI service. The worst possible price is written down before the call, so neither a double tap, two calls at
 * once, nor a crash can go over the monthly cap. If a call dies halfway, that worst price stays on the books.
 */
export async function draftFromApi(tripId: string, piece: Piece, hash: string, key: string, config: ApiConfig, provider: Provider, source: "api" | "mock" = "api") {
  if (!(await aiEnabled())) throw new InvalidInput("aiOff");
  const prompt = await previewed(tripId, piece, hash);
  const worst = worstCost(config, prompt);

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('ai_usage'))`); // one at a time past the cap check
    const [row] = await tx
      .select({ spent: sql<string>`coalesce(sum(${aiUsage.costMicros}), 0)` })
      .from(aiUsage)
      .where(sql`${aiUsage.createdAt} >= date_trunc('month', now())`);
    const [booked] = await tx.insert(aiUsage).values({ idempotencyKey: key, tripId, costMicros: worst }).onConflictDoNothing().returning();
    if (!booked) throw new InvalidInput("aiRepeat");
    if (Number(row.spent) + worst > config.capUsd * 1_000_000) throw new InvalidInput("aiCap"); // also undoes the booking
  });

  let result: Awaited<ReturnType<Provider["draft"]>>;
  try {
    result = await provider.draft(prompt);
  } catch (e) {
    const free = e instanceof NotCharged;
    if (free) await db.update(aiUsage).set({ costMicros: 0 }).where(eq(aiUsage.idempotencyKey, key));
    console.error("ai draft failed", { tripId, piece: piece.code, provider: provider.name, charged: free ? "no" : "maybe" });
    throw new InvalidInput("aiFailed");
  }
  const { answer, inputTokens, outputTokens } = result;
  await db.update(aiUsage).set({ inputTokens, outputTokens, costMicros: micros(config, inputTokens, outputTokens) }).where(eq(aiUsage.idempotencyKey, key));
  await saveDrafts(tripId, piece, prompt, answer, { source, provider: provider.name, model: provider.model });
}
