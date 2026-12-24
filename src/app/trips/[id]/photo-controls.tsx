"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const PROBLEMS: Record<string, string> = {
  duplicate: "Already in the app, skipped",
  type: "Not a JPEG or PNG",
  tooBig: "Too big (25 MB or 100 megapixels at most)",
  unreadable: "The file looks damaged",
  storage: "The photo folder can't be reached",
  full: "Photo storage is full",
  unauthorized: "Signed out. Sign in and try again",
};

type Item = { name: string; status: string };

/** Sends the chosen photos one at a time and says how each one went. */
export function AddPhotos({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  async function send(files: File[]) {
    setBusy(true);
    setItems(files.map((f) => ({ name: f.name, status: "Waiting" })));
    const mark = (i: number, status: string) => setItems((all) => all.map((item, n) => (n === i ? { ...item, status } : item)));
    for (const [i, file] of files.entries()) {
      mark(i, "Uploading");
      try {
        const res = await fetch(`/api/trips/${tripId}/photos`, { method: "POST", body: file, headers: { "X-Filename": encodeURIComponent(file.name) } });
        const error = res.ok ? null : ((await res.json().catch(() => ({}))) as { error?: string }).error;
        mark(i, res.ok ? "Added" : (PROBLEMS[error ?? ""] ?? "Didn't upload. Try it again"));
      } catch {
        mark(i, "Didn't upload. Check the connection and try it again");
      }
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Add photos (JPEG or PNG)
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png"
          disabled={busy}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = ""; // so choosing the same file again still counts as a change
            if (files.length) void send(files);
          }}
          className="w-full border border-band bg-white p-2 text-base font-normal file:mr-3 file:min-h-11 file:border-0 file:bg-band file:px-4 file:font-bold file:text-white"
        />
      </label>
      {items.length > 0 && (
        <ul aria-live="polite" aria-label="Upload results" className="border-t border-rule text-sm">
          {items.map((item, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-x-4 border-b border-rule py-2">
              <span className="min-w-0 break-words">{item.name}</span>
              <span className="font-semibold">{item.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Ticks or clears every photo in the form it sits in. */
export function TickAll() {
  return (
    <label className="flex min-h-11 items-center gap-2 self-start text-sm font-semibold">
      <input
        type="checkbox"
        className="size-4 accent-band"
        onChange={(e) => e.target.form?.querySelectorAll<HTMLInputElement>('input[name="photo"]').forEach((box) => (box.checked = e.target.checked))}
      />
      Tick all photos
    </label>
  );
}
