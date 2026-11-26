import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addSource, deleteDestination, deleteSource, updateDestination } from "@/app/actions";
import { button, DeleteForm, DestinationFields, ErrorNote, input, label, primary } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { destinations, sourceReferences } from "@/lib/db/schema";
import { isId } from "@/lib/form";

export default async function DestinationPage({ params, searchParams }: PageProps<"/destinations/[id]">) {
  await requireOwner();
  const { id } = await params;
  const { error } = (await searchParams) as { error?: string };
  if (!isId(id)) notFound();
  const [dest] = await db.select().from(destinations).where(eq(destinations.id, id));
  if (!dest) notFound();
  const sources = await db
    .select()
    .from(sourceReferences)
    .where(eq(sourceReferences.destinationId, id))
    .orderBy(desc(sourceReferences.checkedOn));
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the laptop's time zone

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link href="/destinations" className="underline">← Destinations</Link>
      <h1 className="text-2xl font-semibold">
        {dest.name}
        {dest.isPrivate && <span className="ml-2 rounded bg-zinc-200 px-2 align-middle text-xs font-normal">Private</span>}
      </h1>
      <ErrorNote error={error} />

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Sources</h2>
        {sources.length === 0 && <p className="text-zinc-600">No sources yet. Add a link where you checked hours, rules or directions.</p>}
        <ul className="flex flex-col divide-y divide-zinc-300 rounded border border-zinc-300">
          {sources.map((s) => (
            <li key={s.id} className="flex flex-wrap items-start gap-2 p-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-all underline">{s.url}</a>
                {s.note && <span>{s.note}</span>}
                <span className="text-sm text-zinc-600">Checked {s.checkedOn}</span>
              </div>
              <form action={deleteSource}>
                <input type="hidden" name="destinationId" value={dest.id} />
                <input type="hidden" name="sourceId" value={s.id} />
                <button type="submit" className={button}>Remove</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addSource} className="flex flex-col gap-3 rounded border border-zinc-300 p-4">
          <input type="hidden" name="destinationId" value={dest.id} />
          <label className={label}>Link<input name="url" type="url" required placeholder="https://www.nps.gov/cuva/" className={input} /></label>
          <label className={label}>What it says (optional)<input name="note" maxLength={1000} placeholder="Open dawn to dusk" className={input} /></label>
          <label className={label}>Date you checked it<input name="checkedOn" type="date" required defaultValue={today} className={input} /></label>
          <button type="submit" className={primary}>Add source</button>
        </form>
      </section>

      <form action={updateDestination} className="flex flex-col gap-3 rounded border border-zinc-300 p-4">
        <h2 className="font-semibold">Destination details</h2>
        <input type="hidden" name="destinationId" value={dest.id} />
        <DestinationFields d={dest} />
        <button type="submit" className={primary}>Save destination</button>
      </form>

      <DeleteForm action={deleteDestination} hidden={{ destinationId: dest.id }} what="destination" />
    </main>
  );
}
