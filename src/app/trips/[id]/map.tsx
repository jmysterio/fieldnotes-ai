"use client";

import { useState } from "react";
import { button } from "@/app/ui";

/** Google only hears about the trip once this button is pressed. The stop list stays on the page, in case the map can't load. */
export function ShowMap({ url }: { url: string }) {
  const [state, setState] = useState<"closed" | "open" | "offline">("closed");
  if (state === "open") {
    return (
      <iframe
        src={url}
        title="Map of this route"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-96 w-full border border-rule bg-white"
      />
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={button} onClick={() => setState(navigator.onLine ? "open" : "offline")}>Show the map</button>
      {state === "offline" && <span role="alert" className="text-sm">No signal, so no map. Your stops are listed here.</span>}
    </div>
  );
}
