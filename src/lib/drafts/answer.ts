import { z } from "zod";
import type { Piece } from "./pieces";
import type { Source } from "./prompt";

const claim = z.object({
  text: z.string().max(1000),
  kind: z.enum(["supported", "style", "check", "unsupported"]),
  sources: z.array(z.string().max(100)).max(50),
});
export const answerSchema = z.object({
  options: z
    .array(z.object({ text: z.string().trim().min(1).max(10_000), hashtags: z.array(z.string().max(100)).max(50), claims: z.array(claim).max(100) }))
    .length(2),
});

/** What the page shows beside a draft to help check it. It's a review aid, never proof that something is true. */
export type Review = { claims: (z.infer<typeof claim> & { problem?: string })[]; warnings: string[] };
export type ReviewedDraft = { text: string; review: Review };

const wordsOf = (text: string): string[] => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * Numbers, dates and names in a draft that aren't in what the AI was given.
 * shortcut: only finds digits and capitalized words, so "five miles" gets past it. The owner still reads every draft.
 */
export function notInInput(text: string, sources: Source[]): string[] {
  const known = new Set(sources.flatMap((s) => wordsOf(s.text)));
  const missing = (phrase: string) => wordsOf(phrase).some((w) => !known.has(w.replace(/s$/, "")) && !known.has(w));
  const numbers = text.match(/\d[\d.,:/]*/g) ?? [];
  // a single capitalized word that starts a sentence or line is usually just grammar
  const names = [...text.matchAll(/\p{Lu}[\p{L}\p{N}'’]*(?:[ -]\p{Lu}[\p{L}\p{N}'’]*)*/gu)]
    .filter((m) => /[ -]/.test(m[0]) || !/(^|[.!?:\n"“(])\s*$/.test(text.slice(0, m.index)))
    .map((m) => m[0])
    .filter((name) => !/^I(['’]\p{L}+)?$/u.test(name));
  return [...new Set([...numbers.map((n) => n.replace(/[.,:/]+$/, "")), ...names])].filter(missing);
}

/** Reads an AI's answer, pasted or from the API. Null when it isn't the JSON that was asked for. */
export function readAnswer(answer: string, piece: Piece, sources: Source[]): ReviewedDraft[] | null {
  let json: unknown;
  try {
    json = JSON.parse(answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1)); // chat apps wrap it in ``` or add a sentence
  } catch {
    return null;
  }
  const parsed = answerSchema.safeParse(json);
  if (!parsed.success) return null;

  const ids = new Set(sources.map((s) => s.id));
  return parsed.data.options.map((o) => {
    const tags = o.hashtags.map((t) => `#${t.replace(/[#\s]/g, "")}`).filter((t) => t.length > 1);
    const text = tags.length ? `${o.text}\n\n${tags.join(" ")}` : o.text;
    const claims = o.claims.map((c) => {
      if (c.kind !== "supported") return c;
      const real = c.sources.filter((s) => ids.has(s));
      if (real.length === 0) return { ...c, kind: "unsupported" as const, problem: "The AI called this a fact from your notes, but didn't point to any of them." };
      return real.length < c.sources.length ? { ...c, problem: "It also points to notes that don't exist." } : c;
    });
    const unseen = notInInput(o.text, sources);
    const title = o.text.split("\n")[0].length;
    const warnings = [
      unseen.length > 0 && `Not in your notes: ${unseen.join(", ")}`,
      claims.length === 0 && "The AI didn't list its claims, so check every fact yourself.",
      piece.limits.title && title > piece.limits.title && `The title is ${title} characters. The limit is about ${piece.limits.title}.`,
      text.length > piece.limits.text && `This is ${text.length} characters. The limit is about ${piece.limits.text}.`,
      tags.length > piece.limits.hashtags && `This has ${tags.length} hashtags. The limit is about ${piece.limits.hashtags}.`,
    ].filter((w): w is string => !!w);
    return { text, review: { claims, warnings } };
  });
}
