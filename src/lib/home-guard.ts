// Keeps the owner's home, and places marked private, out of anything saved or sent where they don't belong.
// This is a second line of defence. It only finds the words it knows: not coordinates, abbreviations, or
// what's behind a short link. Code that builds a payload must leave private places out by itself first.
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { destinations } from "@/lib/db/schema";

/** Says where the match was, never what matched, so it's safe to log or show. */
export class HomeDataError extends Error {
  constructor(public context: string) {
    super(`protected text found in ${context}`);
    this.name = "HomeDataError";
  }
}

/** Undoes %20-style encoding, more than once if it was encoded twice. Broken codes are left as they are. */
function decoded(text: string): string {
  for (let i = 0; i < 3; i++) {
    const next = text.replace(/(?:%[0-9a-f]{2})+/gi, (run) => {
      try {
        return decodeURIComponent(run);
      } catch {
        return run;
      }
    });
    if (next === text) break;
    text = next;
  }
  return text;
}

/** Lowercase words with single spaces around them, so case, accents, punctuation and line breaks can't hide a match. */
const words = (text: string) =>
  ` ${decoded(text).normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

function assertNone(text: string, terms: string[], context: string) {
  const haystack = words(text);
  if (terms.map(words).some((term) => term.trim() && haystack.includes(term))) throw new HomeDataError(context);
}

/** HOME_REDACTION_TERMS holds words or phrases separated by semicolons (an address can have commas in it). */
const homeTerms = () => (process.env.HOME_REDACTION_TERMS ?? "").split(";");

/** For text the owner saves in the journal: home is never stored. Private place names are fine there. */
export function assertNoHomeTerms(text: string, context: string): void {
  assertNone(text, homeTerms(), context);
}

/** For anything that can leave the app: no home words and no private place names. Pass the names if you already have them. */
export async function assertNoHomeData(text: string, context: string, privateNames?: string[]): Promise<void> {
  const names =
    privateNames ??
    (await db.select({ name: destinations.name }).from(destinations).where(eq(destinations.isPrivate, true))).map((d) => d.name);
  assertNone(text, [...homeTerms(), ...names], context);
}
