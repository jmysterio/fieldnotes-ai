import { requireOwner } from "@/lib/auth";

export default async function Home() {
  await requireOwner();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">XR Fieldbook</h1>
      <p>Trips are coming in the next milestone.</p>
      <form method="post" action="/api/logout">
        <button type="submit" className="rounded border border-zinc-400 px-3 py-2">Sign out</button>
      </form>
    </main>
  );
}
