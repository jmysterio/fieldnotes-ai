"use client";
import { useEffect, useState } from "react";

/** Shows "✓ Trip saved" for a moment after a save, then hides and drops ?saved from the address bar. */
export function SavedToast({ message }: { message: string }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    window.history.replaceState(window.history.state, "", url); // a refresh won't show it again
    const timer = setTimeout(() => setShown(false), 2500);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <div
      role="status"
      className="toast fixed inset-x-4 bottom-4 z-10 mx-auto flex max-w-sm items-center gap-2 rounded-lg bg-green-800 px-4 py-3 text-white shadow-lg"
    >
      <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-white text-green-800">✓</span>
      {message}
    </div>
  );
}
