import { asc, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { createTrip } from "@/app/actions";
import { button, input, label, Nav, Notes, primary } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { destinations, trips, tripStops } from "@/lib/db/schema";

export default async function Home({ searchParams }: PageProps<"/">) {
  await requireOwner();
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  const list = await db
    .select()
    .from(trips)
    .orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt));
  const stops = await db
    .select({ tripId: tripStops.tripId, name: destinations.name })
    .from(tripStops)
    .innerJoin(destinations, eq(destinations.id, tripStops.destinationId))
    .orderBy(asc(tripStops.position));
  const stopNames = (tripId: string) => stops.filter((s) => s.tripId === tripId).map((s) => s.name);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Nav current="trips" />
      <h1 className="text-2xl font-semibold">Trips</h1>
      <Notes error={error} saved={saved} />

      {list.length === 0 ? (
        <p className="text-zinc-600">No trips yet. Create your first one below.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-300 rounded border border-zinc-300">
          {list.map((t) => {
            const names = stopNames(t.id);
            return (
              <li key={t.id}>
                <Link href={`/trips/${t.id}`} className="flex flex-col gap-1 p-3">
                  <span className="flex justify-between gap-3">
                    <span className="font-medium">{t.title}</span>
                    <span className="text-sm text-zinc-600">{t.tripDate ?? "No date"}</span>
                  </span>
                  <span className="text-sm text-zinc-600">
                    {names.length ? names.map((n, i) => `${i + 1}. ${n}`).join("  →  ") : "No stops yet"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <form action={createTrip} className="flex flex-col gap-3 rounded border border-zinc-300 p-4">
        <h2 className="font-semibold">New trip</h2>
        <label className={label}>Name<input name="title" required maxLength={200} className={input} /></label>
        <label className={label}>Date (optional)<input name="tripDate" type="date" className={input} /></label>
        <button type="submit" className={primary}>Create trip</button>
      </form>

      <form method="post" action="/api/logout">
        <button type="submit" className={button}>Sign out</button>
      </form>
    </main>
  );
}
