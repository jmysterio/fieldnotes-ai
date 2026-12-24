"use client";

import { useState } from "react";

/** Opens the phone's share sheet. Where there isn't one, it copies the link. */
export function Share({ title, url, className }: { title: string; url: string; className: string }) {
  const [note, setNote] = useState("");
  async function share() {
    try {
      if ("share" in navigator) await navigator.share({ title, url });
      else {
        await (navigator as Navigator).clipboard.writeText(url);
        setNote("Link copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("Couldn't share. Open the link and copy it from there"); // AbortError: the owner closed the share sheet
    }
  }
  return (
    <>
      <button type="button" onClick={share} aria-label={`Share ${title}`} className={className}>Share</button>
      <span role="status" className="text-sm">{note}</span>
    </>
  );
}
