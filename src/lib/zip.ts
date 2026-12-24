import { readFile, stat } from "node:fs/promises";
import { Zip, ZipPassThrough } from "fflate";
import { InvalidInput } from "@/lib/form";

export type ZipEntry = { name: string; data: Uint8Array } | { name: string; path: string };

// shortcut: fflate can't write a ZIP over 4 GB. Split it into parts if the photos ever get there.
const MAX_ZIP = 4_000_000_000;

/** Sends files as one ZIP, reading one at a time so a big trip doesn't fill the memory. Checks they're all there before it starts. */
export async function zipResponse(filename: string, entries: ZipEntry[]): Promise<Response> {
  let total = 0;
  for (const e of entries) {
    total += "data" in e ? e.data.length : (await stat(e.path).catch(() => { throw new InvalidInput("photoFiles"); })).size;
  }
  if (total > MAX_ZIP) throw new InvalidInput("zipTooBig");

  const left = [...entries];
  let zip: Zip;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      zip = new Zip((err, chunk, last) => {
        if (err) return controller.error(err);
        controller.enqueue(chunk);
        if (last) controller.close();
      });
    },
    async pull() {
      const entry = left.shift();
      if (!entry) return zip.end();
      const data = "data" in entry ? entry.data : new Uint8Array(await readFile(entry.path));
      const file = new ZipPassThrough(entry.name); // JPEGs don't get smaller, so nothing is compressed
      zip.add(file);
      file.push(data, true);
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" },
  });
}
