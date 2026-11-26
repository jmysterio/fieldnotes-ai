import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { createTrip } from "@/app/actions";
import { ErrorNote, input, label, primary, button } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { trips, tripStops } from "@/lib/db/schema";

export default async function Home({ searchParams }: PageProps<"/">) {
  await requireOwner();
  const { error } = (await searchParams) as { error?: string };
  const list = await db
    .select({ id: trips.id, title: trips.title, tripDate: trips.tripDate, stops: sql<number>`count(${tripStops.id})::int` })
    .from(trips)
    .leftJoin(tripStops, eq(tripStops.tripId, trips.id))
    .groupBy(trips.id)
    .orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Trips</h1>
        <Link href="/destinations" className="underline">Destinations</Link>
      </header>

      <form action={createTrip} className="flex flex-col gap-3 rounded border border-zinc-300 p-4">
        <h2 className="font-semibold">New trip</h2>
        <ErrorNote error={error} />
        <label className={label}>Name<input name="title" required maxLength={200} className={input} /></label>
        <label className={label}>Date (optional)<input name="tripDate" type="date" className={input} /></label>
        <button type="submit" className={primary}>Create trip</button>
      </form>

      {list.length === 0 ? (
        <p className="text-zinc-600">No trips yet. Create your first one above.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-300 rounded border border-zinc-300">
          {list.map((t) => (
            <li key={t.id}>
              <Link href={`/trips/${t.id}`} className="flex justify-between gap-3 p-3">
                <span className="font-medium">{t.title}</span>
                <span className="text-sm text-zinc-600">
                  {t.tripDate ?? "No date"} · {t.stops} {t.stops === 1 ? "stop" : "stops"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <form method="post" action="/api/logout">
        <button type="submit" className={button}>Sign out</button>
      </form>
    </main>
  );
}
