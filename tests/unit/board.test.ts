import { describe, expect, it } from "vitest";
import { calculatedStage, DEFAULT_ITEMS, type Item } from "@/lib/board";

const T = "todo", D = "done", S = "skipped";
const list = (edits: Item["state"][], uploads: Item["state"][]): Item[] => [
  ...edits.map((state) => ({ kind: "edit" as const, state })),
  ...uploads.map((state) => ({ kind: "upload" as const, state })),
];

describe("calculatedStage", () => {
  it.each([
    ["nothing ticked", [T, T], [T], "completed"],
    ["one edit done", [D, T], [T], "editing"],
    ["one edit skipped", [S, T], [T], "editing"],
    ["last edit still to do", [D, D, T], [T], "editing"],
    ["every edit done or skipped", [D, S], [T, T], "ready"],
    ["some uploads done", [D, D], [D, T], "ready"],
    ["everything done or skipped", [D, S], [S, D], "posted"],
    ["an edit unticked after posting", [D, T], [D, D], "editing"],
    ["only an upload ticked", [T, T], [D], "completed"],
    ["no uploads on the list", [D], [], "ready"],
    ["no edits on the list, none posted", [], [T], "completed"],
    ["no edits on the list, some posted", [], [D, T], "ready"],
    ["an empty list", [], [], "completed"],
  ] as const)("%s", (_, edits, uploads, stage) => {
    expect(calculatedStage(list([...edits], [...uploads]))).toBe(stage);
  });

  it("the default list has four edits, seven uploads and no repeated codes", () => {
    expect(DEFAULT_ITEMS.map((i) => i.kind).join()).toBe([...Array(4).fill("edit"), ...Array(7).fill("upload")].join());
    expect(new Set(DEFAULT_ITEMS.map((i) => i.code)).size).toBe(11);
  });
});
