import { asc } from "drizzle-orm";
import Link from "next/link";
import { createDestination } from "@/app/actions";
import { DestinationFields, ErrorNote, primary } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { destinations } from "@/lib/db/schema";

export default async function DestinationsPage({ searchParams }: PageProps<"/destinations">) {
  await requireOwner();
  const { error } = (await searchParams) as { error?: string };
  const list = await db.select().from(destinations).orderBy(asc(destinations.name));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link href="/" className="underline">← Trips</Link>
      <h1 className="text-2xl font-semibold">Destinations</h1>

      <form action={createDestination} className="flex flex-col gap-3 rounded border border-zinc-300 p-4">
        <h2 className="font-semibold">New destination</h2>
        <ErrorNote error={error} />
        <DestinationFields />
        <button type="submit" className={primary}>Save destination</button>
      </form>

      {list.length === 0 ? (
        <p className="text-zinc-600">No destinations yet. Save the places you want to ride to.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-300 rounded border border-zinc-300">
          {list.map((d) => (
            <li key={d.id}>
              <Link href={`/destinations/${d.id}`} className="flex justify-between gap-3 p-3">
                <span className="font-medium">
                  {d.name}
                  {d.isPrivate && <span className="ml-2 rounded bg-zinc-200 px-2 text-xs font-normal">Private</span>}
                </span>
                <span className="text-sm text-zinc-600">{d.town}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
