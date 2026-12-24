import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addItem, removeItem, saveItemDetails, setItemState, setTripCompleted } from "@/app/actions";
import { Band, button, h2, Icon, input, label, link, Notes, panel, primary, SourceLink } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { calculatedStage, editsFinished, HINTS, progress, stageName } from "@/lib/board";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { checklistItems, trips, tripWorkflow } from "@/lib/db/schema";
import { pieceOf } from "@/lib/drafts/pieces";
import { isId } from "@/lib/form";
import { Share } from "./share";

type Item = typeof checklistItems.$inferSelect;

export default async function ChecklistPage({ params, searchParams }: PageProps<"/trips/[id]/checklist">) {
  await requireOwner();
  const { id } = await params;
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  if (!isId(id)) notFound();
  const [trip] = await db
    .select({ id: trips.id, title: trips.title, tripDate: trips.tripDate, status: trips.status, made: tripWorkflow.tripId, manualStage: tripWorkflow.manualStage })
    .from(trips)
    .leftJoin(tripWorkflow, eq(tripWorkflow.tripId, trips.id))
    .where(eq(trips.id, id));
  if (!trip) notFound();
  const items = await db.select().from(checklistItems).where(eq(checklistItems.tripId, id)).orderBy(asc(checklistItems.position), asc(checklistItems.id));
  const { finished, total } = progress(items);
  const uploads = items.filter((i) => i.kind === "upload");

  return (
    <>
      <Band title={trip.title} current="board">
        <span>{formatDay(trip.tripDate, "No date yet")}</span>
        {trip.made && <span>{finished} of {total} finished</span>}
        {trip.status === "completed" && <span>On the board under {stageName(trip.manualStage ?? calculatedStage(items))}</span>}
      </Band>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-5 py-8 sm:px-10">
        <Notes error={error} saved={saved} />
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/board" className={link}>Back to the board</Link>
          <Link href={`/trips/${trip.id}`} className={link}>Open the trip</Link>
        </p>
        {!trip.made ? (
          <form action={setTripCompleted} className="flex flex-col items-start gap-3">
            <p>This trip has no checklist yet. It gets one when it&apos;s marked completed.</p>
            <input type="hidden" name="tripId" value={trip.id} />
            <input type="hidden" name="completed" value="on" />
            <button type="submit" className={primary}><Icon name="check" className="size-4" /> Mark completed</button>
          </form>
        ) : (
          <>
            <section aria-labelledby="edits" className="flex flex-col gap-3">
              <h2 id="edits" className={h2}>Edits</h2>
              <ItemList list={items.filter((i) => i.kind === "edit")} />
              <AddItem tripId={trip.id} kind="edit" />
            </section>
            <section aria-labelledby="uploads" className="flex flex-col gap-3">
              <h2 id="uploads" className={h2}>Uploads</h2>
              {editsFinished(items) ? (
                <ItemList list={uploads} />
              ) : (
                <p className="text-muted">{uploads.length} waiting. They show up once every edit is done or skipped.</p>
              )}
              <AddItem tripId={trip.id} kind="upload" />
            </section>
          </>
        )}
      </main>
    </>
  );
}

function ItemList({ list }: { list: Item[] }) {
  if (list.length === 0) return <p className="text-muted">Nothing on this list.</p>;
  return (
    <ul className="border-t border-rule">
      {list.map((item) => (
        <li key={item.id} id={`item-${item.id}`} className="flex scroll-mt-4 flex-col gap-3 border-b border-rule py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-extrabold break-words">
                {item.state === "done" && <Icon name="check" className="size-5 shrink-0" />}
                <span className={item.state === "skipped" ? "font-semibold text-muted line-through" : ""}>{item.label}</span>
                {item.state !== "todo" && <span className="border border-band px-1.5 text-xs font-bold">{item.state === "done" ? "Done" : "Skipped"}</span>}
              </p>
              {HINTS[item.code] && <p className="text-sm text-muted">{HINTS[item.code]}</p>}
            </div>
            <div className="flex gap-2">
              {item.state === "todo" ? (
                <>
                  <SetState item={item} state="done" name="Done" />
                  <SetState item={item} state="skipped" name="Skip" />
                </>
              ) : (
                <SetState item={item} state="todo" name="Undo" />
              )}
            </div>
          </div>
          {pieceOf(item.code) && <Link href={`/trips/${item.tripId}/drafts/${item.code}`} className={`${link} inline-flex min-h-11 items-center self-start text-sm font-semibold`}>Write it</Link>}
          {item.postUrl && (
            <p className="flex flex-wrap items-center gap-3">
              <SourceLink url={item.postUrl} />
              <Share title={item.label} url={item.postUrl} className={button} />
            </p>
          )}
          {item.fileLocation && <p className="text-sm break-words text-muted">File: {item.fileLocation}</p>}
          <details className={item.kind === "edit" ? "hidden lg:block" : ""}>
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-water underline">
              {item.kind === "edit" ? "File location" : <>Link<span className="hidden lg:inline">&nbsp;and file location</span></>}
            </summary>
            <form action={saveItemDetails} className="flex flex-wrap items-end gap-3 pt-2">
              <ItemFields item={item} />
              {item.kind === "upload" && (
                <label className={`${label} min-w-56 flex-1`}>
                  Link to the post
                  <input name="postUrl" type="url" inputMode="url" maxLength={2000} placeholder="https://" defaultValue={item.postUrl} className={input} />
                </label>
              )}
              {/* hidden on a phone, but still sent, so saving a link there keeps it */}
              <label className={`${label} hidden min-w-56 flex-1 lg:flex`}>
                File location
                <input name="fileLocation" maxLength={500} defaultValue={item.fileLocation} className={input} />
              </label>
              <button type="submit" className={button}>Save</button>
            </form>
            <form action={removeItem} className="hidden pt-3 lg:block">
              <ItemFields item={item} />
              <button type="submit" aria-label={`Remove ${item.label}`} className={button}><Icon name="remove" className="size-4" /> Remove from this list</button>
            </form>
          </details>
        </li>
      ))}
    </ul>
  );
}

const ItemFields = ({ item }: { item: Item }) => (
  <>
    <input type="hidden" name="tripId" value={item.tripId} />
    <input type="hidden" name="itemId" value={item.id} />
  </>
);

function SetState({ item, state, name }: { item: Item; state: Item["state"]; name: string }) {
  return (
    <form action={setItemState}>
      <ItemFields item={item} />
      <input type="hidden" name="state" value={state} />
      <button type="submit" aria-label={`${name}: ${item.label}`} className={button}>{name}</button>
    </form>
  );
}

function AddItem({ tripId, kind }: { tripId: string; kind: Item["kind"] }) {
  return (
    <form action={addItem} className={`${panel} hidden items-end gap-3 lg:flex`}>
      <input type="hidden" name="tripId" value={tripId} />
      <input type="hidden" name="kind" value={kind} />
      <label className={`${label} flex-1`}>
        {kind === "edit" ? "Add an edit" : "Add an upload"}
        <input name="label" required maxLength={200} className={input} />
      </label>
      <button type="submit" className={button}>Add</button>
    </form>
  );
}
