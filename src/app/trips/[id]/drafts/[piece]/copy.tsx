"use client";

import { useState } from "react";

/** Copies text, or says how to do it by hand where the browser won't allow it. */
export function Copy({ text, children, className }: { text: string; children: string; className: string }) {
  const [note, setNote] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied");
    } catch {
      setNote("Couldn't copy. Select the text and copy it yourself");
    }
  }
  return (
    <span className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={copy} className={className}>{children}</button>
      <span role="status" className="text-sm">{note}</span>
    </span>
  );
}
