// The content board's rules. The stage a checklist adds up to is worked out here and never saved;
// only the owner's own move is saved (trip_workflow.manual_stage), so ticking an item can't undo it.
import type { boardStage, checklistItems } from "@/lib/db/schema";

export type Stage = (typeof boardStage.enumValues)[number];
export type Item = Pick<typeof checklistItems.$inferSelect, "kind" | "state">;

export const STAGES: { stage: Stage; name: string }[] = [
  { stage: "completed", name: "Completed" },
  { stage: "editing", name: "Editing" },
  { stage: "ready", name: "Ready to post" },
  { stage: "posted", name: "Posted" },
];
export const stageName = (stage: Stage) => STAGES.find((s) => s.stage === stage)!.name;

/** Copied into a trip's own list the first time it's completed. Changing these doesn't touch lists already made. */
export const DEFAULT_ITEMS = [
  { kind: "edit", code: "youtube-long", label: "YouTube long cut" },
  { kind: "edit", code: "master-vertical", label: "Master vertical cut" },
  { kind: "edit", code: "reformats", label: "Reformats and Shorts" },
  { kind: "edit", code: "photos", label: "Photos" },
  { kind: "upload", code: "youtube-video", label: "YouTube video" },
  { kind: "upload", code: "youtube-short", label: "YouTube Short" },
  { kind: "upload", code: "youtube-short-2", label: "Second YouTube Short (optional)" },
  { kind: "upload", code: "tiktok-video", label: "TikTok video" },
  { kind: "upload", code: "instagram-reel", label: "Instagram Reel" },
  { kind: "upload", code: "tiktok-carousel", label: "TikTok carousel" },
  { kind: "upload", code: "instagram-carousel", label: "Instagram carousel" },
] as const;

/** Reminders by item code. VERIFY BEFORE RELEASE: platforms change sizes, so check these against their help pages. */
export const HINTS: Record<string, string> = {
  "youtube-video": "Needs a thumbnail, title and description",
  "instagram-reel": "Needs a cover",
  "tiktok-carousel": "Check the current size before posting",
  "instagram-carousel": "3:4, 1080 × 1440. Check it's still right before posting",
};

const finished = (i: Item) => i.state !== "todo"; // skipped counts too

export const editsFinished = (items: Item[]) => items.filter((i) => i.kind === "edit").every(finished);

export function calculatedStage(items: Item[]): Stage {
  if (!items.some(finished)) return "completed";
  if (!editsFinished(items)) return items.some((i) => i.kind === "edit" && finished(i)) ? "editing" : "completed";
  const uploads = items.filter((i) => i.kind === "upload");
  return uploads.length > 0 && uploads.every(finished) ? "posted" : "ready";
}

export const progress = (items: Item[]) => ({ finished: items.filter(finished).length, total: items.length });
