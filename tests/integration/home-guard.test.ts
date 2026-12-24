import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, sql } from "@/lib/db";
import { destinations, tripStops } from "@/lib/db/schema";
import { assertNoHomeData, assertNoHomeTerms, HomeDataError } from "@/lib/home-guard";

// The words come from tests/setup.ts: "12 Fakehome Lane; zzhometown". Both are made up.
beforeEach(async () => {
  await db.delete(tripStops);
  await db.delete(destinations);
});
afterAll(async () => {
  await sql.end();
});

describe("home guard", () => {
  it.each([
    "Start at 12 Fakehome Lane",
    "12 FAKEHOME LANE",
    "12\nFakehome\n Lane",
    "https://maps.example/dir/12+Fakehome+Lane/Falls",
    "https://maps.example/dir/12%20Fakehome%20Lane",
    "https://maps.example/?u=12%2520Fakehome%2520Lane",
    "50% off near %zz zzhometown", // a broken % code must not hide the rest
    "ZZHométown",
  ])("finds it in %j", (text) => {
    expect(() => assertNoHomeTerms(text, "notes")).toThrow(HomeDataError);
  });

  it.each(["", "Falls and ledges", "112 Fakehome Lanes", "zzhometowner", "12 Oak Lane"])("lets %j through", (text) => {
    expect(() => assertNoHomeTerms(text, "notes")).not.toThrow();
  });

  it("blocks private place names in outbound text, but not public ones", async () => {
    await db.insert(destinations).values([{ name: "Friend's garage", isPrivate: true }, { name: "Brandywine Falls" }]);
    await expect(assertNoHomeData("Meet at friend's  GARAGE", "draft")).rejects.toThrow(HomeDataError);
    await expect(assertNoHomeData("Meet at Brandywine Falls", "draft")).resolves.toBeUndefined();
  });

  it("says where the match was and never what it was, and logs nothing", async () => {
    const spies = (["log", "info", "warn", "error"] as const).map((m) => vi.spyOn(console, m));
    const e: HomeDataError = await assertNoHomeData("12 Fakehome Lane", "routeUrl").catch((err) => err);
    expect(e.context).toBe("routeUrl");
    expect(`${e.stack} ${JSON.stringify(e)}`.toLowerCase()).not.toContain("12 fakehome");
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("an empty list, or stray semicolons, blocks nothing", () => {
    vi.stubEnv("HOME_REDACTION_TERMS", " ; ;; ");
    expect(() => assertNoHomeTerms("Anything at all", "notes")).not.toThrow();
    vi.unstubAllEnvs();
  });

  it("stops the send when private places can't be looked up", async () => {
    vi.spyOn(db, "select").mockImplementation(() => {
      throw new Error("database is down");
    });
    await expect(assertNoHomeData("Falls", "draft")).rejects.toThrow("database is down");
    vi.restoreAllMocks();
  });
});
