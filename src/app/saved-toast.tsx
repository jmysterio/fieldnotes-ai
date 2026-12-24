"use client";
import { type ReactNode, useEffect, useState } from "react";

/** Shows "Trip saved" for a moment after a save, then hides and drops ?saved from the address bar. */
export function SavedToast({ message, icon }: { message: string; icon: ReactNode }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    url.hash = ""; // the page has already scrolled; left in, Next glues the next link's #stop onto it
    window.history.replaceState(window.history.state, "", url); // a refresh won't show it again
    const timer = setTimeout(() => setShown(false), 2500);
    return () => clearTimeout(timer);
  }, []);
  if (!shown) return null;
  return (
    <div
      role="status"
      className="toast fixed inset-x-4 bottom-4 z-10 mx-auto flex max-w-sm items-center gap-3 bg-park px-4 py-3 font-bold text-white shadow-[0_8px_24px_rgb(0_0_0/0.25)]"
    >
      <span className="flex size-7 items-center justify-center bg-white text-park">{icon}</span>
      {message}
    </div>
  );
}
