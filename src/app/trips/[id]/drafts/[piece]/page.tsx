import { randomUUID } from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { draftWithApi, pasteDrafts, saveDraftEdit, setAiEnabled } from "@/app/actions";
import { KeepForm } from "@/app/keep-form";
import { Band, button, h2, input, label, link, Notes, panel, primary } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { aiDraftEdits, aiDrafts, trips } from "@/lib/db/schema";
import { aiEnabled, worstCost } from "@/lib/drafts";
import { apiConfig } from "@/lib/drafts/anthropic";
import type { Review } from "@/lib/drafts/answer";
import { PIECES, pieceOf } from "@/lib/drafts/pieces";
import { buildPrompt } from "@/lib/drafts/prompt";
import { isId } from "@/lib/form";
import { assertNoHomeData, HomeDataError } from "@/lib/home-guard";
import { Copy } from "./copy";

const KINDS: Record<Review["claims"][number]["kind"], string> = {
  supported: "From your notes",
  check: "Check this",
  unsupported: "Not in your notes",
  style: "Opinion",
};

export default async function DraftsPage({ params, searchParams }: PageProps<"/trips/[id]/drafts/[piece]">) {
  await requireOwner();
  const { id, piece: code } = await params;
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  const piece = pieceOf(code);
  if (!isId(id) || !piece) notFound();
  const [trip] = await db.select({ title: trips.title, tripDate: trips.tripDate }).from(trips).where(eq(trips.id, id));
  if (!trip) notFound();

  const rows = await db
    .select({ draft: aiDrafts, edited: aiDraftEdits.text })
    .from(aiDrafts)
    .leftJoin(aiDraftEdits, eq(aiDraftEdits.draftId, aiDrafts.id))
    .where(and(eq(aiDrafts.tripId, id), eq(aiDrafts.pieceCode, piece.code)))
    .orderBy(desc(aiDrafts.createdAt), asc(aiDrafts.optionIndex));
  // a place can become private after a draft was saved, so check again before offering to copy it
  const drafts = await Promise.all(
    rows.map(async (row) => {
      const text = row.edited ?? row.draft.originalText;
      const safe = await assertNoHomeData(text, "draftText").then(() => true, (e) => {
        if (e instanceof HomeDataError) return false;
        throw e;
      });
      return { ...row, text, safe };
    }),
  );
  const config = apiConfig();
  const on = config !== null && (await aiEnabled());
  const prompt = await buildPrompt(id, piece).catch((e) => {
    if (e instanceof HomeDataError) return "blocked" as const;
    throw e;
  });
  const ids = (
    <>
      <input type="hidden" name="tripId" value={id} />
      <input type="hidden" name="piece" value={piece.code} />
    </>
  );

  return (
    <>
      <Band title={trip.title}>
        <span>{formatDay(trip.tripDate, "No date yet")}</span>
        <span>Drafts</span>
      </Band>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-5 py-8 sm:px-10">
        <Notes error={error} saved={saved} />
        <nav aria-label="Posts" className="flex flex-wrap gap-x-5 gap-y-2">
          {PIECES.map((p) => (
            <Link key={p.code} href={`/trips/${id}/drafts/${p.code}`} aria-current={p === piece ? "page" : undefined} className={p === piece ? "inline-flex min-h-11 items-center font-extrabold" : `${link} inline-flex min-h-11 items-center`}>
              {p.name}
            </Link>
          ))}
          <Link href={`/trips/${id}`} className={`${link} inline-flex min-h-11 items-center`}>Back to the trip</Link>
        </nav>

        <section aria-labelledby="get" className="flex flex-col gap-4">
          <h2 id="get" className={h2}>Get drafts for the {piece.name}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <p>{on ? "AI is on. This app can send the prompt itself, for a price." : "AI is off. This app sends nothing. You copy the prompt to any AI chat, then paste its answer back."}</p>
            {config && (
              <form action={setAiEnabled}>
                {ids}
                <input type="hidden" name="enabled" value={on ? "" : "on"} />
                <button type="submit" className={button}>{on ? "Turn AI off" : "Turn AI on"}</button>
              </form>
            )}
          </div>
          {prompt === null ? (
            <p className={panel}>There&apos;s nothing to write from yet. Add a ride report to the trip, or research to one of its places.</p>
          ) : prompt === "blocked" ? (
            <p role="alert" className="border-2 border-band bg-white p-4 font-semibold">
              No prompt was made. The ride report, a place&apos;s research or a source note names a private place or something on your home list. Take it out, then come back.
            </p>
          ) : (
            <>
              <details className={panel}>
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold">See everything the AI gets</summary>
                <pre className="mt-3 max-h-96 overflow-auto font-sans text-sm whitespace-pre-wrap">{prompt.full}</pre>
              </details>
              <Copy text={prompt.full} className={primary}>Copy prompt</Copy>
              {on && config && (
                <form action={draftWithApi} className="flex flex-wrap items-center gap-3">
                  {ids}
                  <input type="hidden" name="hash" value={prompt.hash} />
                  <input type="hidden" name="key" value={randomUUID()} />
                  <button type="submit" className={button}>Send it to {config.model}</button>
                  <span className="text-sm text-muted">Costs at most ${(worstCost(config, prompt) / 1_000_000).toFixed(2)}. Monthly cap ${config.capUsd}.</span>
                </form>
              )}
              {/* the key empties the box once its drafts are saved, so a second press can't save them twice */}
              <KeepForm key={drafts[0]?.draft.id} action={pasteDrafts} className="flex flex-col items-start gap-3">
                {ids}
                <input type="hidden" name="hash" value={prompt.hash} />
                <label className={`${label} w-full`}>
                  Paste the AI&apos;s whole answer
                  <textarea name="answer" required maxLength={100_000} rows={5} className={`${input} py-2`} />
                </label>
                <button type="submit" className={button}>Check and save</button>
              </KeepForm>
            </>
          )}
        </section>

        <section aria-labelledby="drafts" className="flex flex-col gap-4">
          <h2 id="drafts" className={h2}>Your drafts</h2>
          <Link href={`/trips/${id}/download`} className={`${link} inline-flex min-h-11 items-center self-start`}>Download photos for this post</Link>
          {drafts.length === 0 && <p className="text-muted">None yet. Each answer adds two, and never changes the ones you have.</p>}
          {drafts.map(({ draft, edited, text, safe }) => (
            <article key={draft.id} id={`draft-${draft.id}`} aria-label={`Option ${draft.optionIndex}`} className={`${panel} flex scroll-mt-4 flex-col gap-4`}>
              <p className="text-sm text-muted">
                Option {draft.optionIndex}, {draft.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}, {draft.model ? `written by ${draft.model}` : "pasted in"}
                {edited !== null && ", edited by you"}
              </p>
              {draft.review.warnings.length > 0 && (
                <ul className="flex flex-col gap-1 border-2 border-band p-3 font-semibold break-words">
                  {edited !== null && <li className="text-sm">About what the AI first wrote:</li>}
                  {draft.review.warnings.map((w) => <li key={w}>{w}</li>)}
                </ul>
              )}
              <KeepForm action={saveDraftEdit} className="flex flex-col items-start gap-3">
                {ids}
                <input type="hidden" name="draftId" value={draft.id} />
                <label className={`${label} w-full`}>
                  Your version
                  <textarea name="text" required maxLength={11_000} rows={8} defaultValue={text} className={`${input} py-2`} />
                </label>
                <button type="submit" className={button}>Save my version</button>
              </KeepForm>
              {safe ? (
                <Copy text={text} className={button}>Copy saved text</Copy>
              ) : (
                <p className="font-semibold">This names a private place or something on your home list. Take it out and save before you copy it.</p>
              )}
              {edited !== null && (
                <details>
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-water underline">What the AI wrote</summary>
                  <p className="break-words whitespace-pre-wrap">{draft.originalText}</p>
                </details>
              )}
              {draft.review.claims.length > 0 && (
                <details>
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-water underline">
                    What it claims ({draft.review.claims.filter((c) => c.kind === "check" || c.kind === "unsupported").length} to check)
                  </summary>
                  <p className="text-sm text-muted">This is the AI&apos;s own list about what it first wrote. It helps you check. It doesn&apos;t prove anything.</p>
                  <ul className="mt-2 flex flex-col gap-2">
                    {draft.review.claims.map((c, i) => (
                      <li key={i} className="break-words">
                        <strong>{KINDS[c.kind]}:</strong> {c.text}
                        {c.sources.length > 0 && <span className="text-sm text-muted"> ({c.sources.join(", ")})</span>}
                        {c.problem && <span className="block text-sm">{c.problem}</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          ))}
        </section>
      </main>
    </>
  );
}
