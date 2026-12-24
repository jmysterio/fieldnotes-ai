import { describe, expect, it } from "vitest";
import { apiConfig } from "@/lib/drafts/anthropic";
import { notInInput, readAnswer } from "@/lib/drafts/answer";
import { PIECES, pieceOf } from "@/lib/drafts/pieces";
import { DEFAULT_ITEMS } from "@/lib/board";
import { goodAnswer } from "../mock-ai";

const sources = [
  { id: "ride-report", text: "The bridge was closed. We met Dana in Peninsula at 9:30 and rode 42 miles." },
  { id: "place-1", text: "Brandywine Falls\n65 feet tall" },
];
const tiktok = pieceOf("tiktok-video")!;
const youtube = pieceOf("youtube-video")!;

describe("readAnswer", () => {
  it.each([
    ["plain", (a: string) => a],
    ["in a code block", (a: string) => "```json\n" + a + "\n```"],
    ["with chat around it", (a: string) => `Sure! Here you go:\n${a}\nHope that helps.`],
  ])("reads an answer %s", (_, wrap) => {
    const drafts = readAnswer(wrap(goodAnswer()), tiktok, sources)!;
    expect(drafts.map((d) => d.text)).toEqual(["The bridge was closed, so we took the long way.\n\n#ride", "The bridge was closed, so we took the long way. Worth it.\n\n#ride"]);
    expect(drafts[0].review).toEqual({ claims: [{ text: "The bridge was closed", kind: "supported", sources: ["ride-report"] }], warnings: [] });
  });

  it.each([
    ["nothing", ""],
    ["no JSON", "I can't help with that."],
    ["broken JSON", '{"options":[{"text":"a"'],
    ["one option", JSON.stringify({ options: [{ text: "a", hashtags: [], claims: [] }] })],
    ["empty text", goodAnswer("x", { text: "  " })],
    ["a made-up kind", goodAnswer("x", { claims: [{ text: "x", kind: "verified", sources: [] }] })],
    ["a missing part", goodAnswer("x", { claims: undefined })],
  ])("refuses %s", (_, answer) => expect(readAnswer(answer, tiktok, sources)).toBeNull());

  it("won't call something a fact when it points to no real note", () => {
    const claims = [
      { text: "It opened early", kind: "supported", sources: [] },
      { text: "It is tall", kind: "supported", sources: ["place-9"] },
      { text: "It is 65 feet", kind: "supported", sources: ["place-1", "place-9"] },
    ];
    const [draft] = readAnswer(goodAnswer("Falls", { claims }), tiktok, sources)!;
    expect(draft.review.claims.map((c) => c.kind)).toEqual(["unsupported", "unsupported", "supported"]);
    expect(draft.review.claims.every((c) => c.problem)).toBe(true);
  });

  it("warns about limits and a missing claims list", () => {
    const [draft] = readAnswer(goodAnswer("x".repeat(2300), { claims: [], hashtags: ["a", "b", "c", "d", "e", "f", "#"] }), tiktok, sources)!;
    expect(draft.review.warnings).toHaveLength(3);
    expect(readAnswer(goodAnswer(`${"x".repeat(100)}\n\ntext`), youtube, sources)![0].review.warnings).toEqual([]);
    expect(readAnswer(goodAnswer(`${"x".repeat(101)}\n\ntext`), youtube, sources)![0].review.warnings[0]).toContain("101 characters");
  });
});

describe("notInInput", () => {
  it.each([
    ["We met Dana in Peninsula at 9:30.", []],
    ["Rode 42 miles past Brandywine Falls.", []],
    ["I think I'm hooked. Great day.", []],
    ["We rode 43 miles.", ["43"]],
    ["Built in 1912, it was great.", ["1912"]],
    ["We met Alex in Cleveland on Saturday.", ["Alex", "Cleveland", "Saturday"]],
    ["Blue Hen Falls was next.", ["Blue Hen Falls"]],
  ])("%s", (text, missing) => expect(notInInput(text, sources)).toEqual(missing));
});

describe("settings", () => {
  const all = { ANTHROPIC_API_KEY: "fake", ANTHROPIC_MODEL: "some-model", AI_PRICE_IN_PER_MTOK: "4", AI_PRICE_OUT_PER_MTOK: "20", AI_MONTHLY_CAP_USD: "5" };
  it("needs all five values, and real prices", () => {
    expect(apiConfig(all)).toEqual({ apiKey: "fake", model: "some-model", priceIn: 4, priceOut: 20, capUsd: 5 });
    for (const name of Object.keys(all)) expect(apiConfig({ ...all, [name]: undefined })).toBeNull();
    for (const bad of ["", "0", "-1", "free", "Infinity"]) expect(apiConfig({ ...all, AI_MONTHLY_CAP_USD: bad })).toBeNull();
  });
  it("has one post for each upload on the checklist", () => {
    expect(PIECES.map((p) => p.code)).toEqual(DEFAULT_ITEMS.filter((i) => i.kind === "upload").map((i) => i.code));
  });
});
