import { Band, ExportSpecs } from "@/app/ui";
import { requireOwner } from "@/lib/auth";

// Not in the menu yet: a reference for editing exports. Moves to the posts page when that exists.
export default async function SpecsPage() {
  await requireOwner();
  return (
    <>
      <Band title="Export specs">
        <span>What to export for TikTok, Instagram and YouTube</span>
      </Band>
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-10">
        <div className="max-w-2xl">
          <ExportSpecs />
        </div>
      </main>
    </>
  );
}
