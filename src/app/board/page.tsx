import { asc, desc, eq, sql } from "drizzle-orm";
import { Band, ExportSpecs, Notes } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { calculatedStage, progress } from "@/lib/board";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { checklistItems, trips, tripWorkflow } from "@/lib/db/schema";
import { tripCovers } from "@/lib/photos";
import { Board } from "./board";

export default async function BoardPage({ searchParams }: PageProps<"/board">) {
  await requireOwner();
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  const [completed, items, covers] = await Promise.all([
    db
      .select({ id: trips.id, title: trips.title, tripDate: trips.tripDate, manualStage: tripWorkflow.manualStage })
      .from(trips)
      .leftJoin(tripWorkflow, eq(tripWorkflow.tripId, trips.id))
      .where(eq(trips.status, "completed"))
      .orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt)),
    db.select().from(checklistItems).orderBy(asc(checklistItems.position)),
    tripCovers(),
  ]);
  const cards = completed.map((t) => {
    const mine = items.filter((i) => i.tripId === t.id);
    return { id: t.id, title: t.title, day: formatDay(t.tripDate), cover: covers.get(t.id) ?? null, manual: t.manualStage, calculated: calculatedStage(mine), ...progress(mine) };
  });

  return (
    <>
      <Band title="Board" current="board">
        <span>{cards.length} completed {cards.length === 1 ? "trip" : "trips"}</span>
      </Band>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 py-8 sm:px-10">
        <Notes error={error} saved={saved} />
        {cards.length === 0 ? <p className="text-muted">No completed trips yet. Open a trip and press Mark completed.</p> : <Board cards={cards} />}
        <div className="max-w-2xl"><ExportSpecs /></div>
      </main>
    </>
  );
}
