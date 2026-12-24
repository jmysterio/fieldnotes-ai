import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { exportSchema } from "../export-schema";
import { fakePhoto } from "../fake-photo";
import { goodAnswer } from "../mock-ai";

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 393, height: 852 }]] as const) {
  test(`downloads on ${name}: copy a post, pick its photos, take everything`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize(viewport);
    await page.goto("/login");
    await page.getByLabel("Password").fill("e2e-owner-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New trip").click();
    const title = `Downloads loop ${name} ${Date.now()}`;
    await page.getByLabel("Name").fill(title);
    await page.getByRole("button", { name: "Create trip" }).click();
    await page.getByLabel("Ride report").fill("The bridge was closed.");
    await page.getByRole("button", { name: "Save trip" }).click();
    await expect(page.getByText("Trip saved")).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles([
      { name: "DSC_1.jpg", mimeType: "image/jpeg", buffer: await fakePhoto() },
      { name: "DSC_2.jpg", mimeType: "image/jpeg", buffer: await fakePhoto() },
    ]);
    await page.getByRole("link", { name: "Download photos" }).click();
    await expect(page.getByText("between-stops-2.jpg")).toBeVisible();
    await page.getByRole("button", { name: "Download ticked photos" }).click();
    await expect(page.getByText("Tick at least one photo first.")).toBeVisible();
    await page.getByLabel("Tick all photos").check();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/download-${name}.png`, fullPage: true });
    const zipped = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download ticked photos" }).click();
    const zip = unzipSync(await readFile(await (await zipped).path()));
    expect(Object.keys(zip)).toEqual(["between-stops-1.jpg", "between-stops-2.jpg"]);

    await page.getByRole("link", { name: "Back to the trip" }).click();
    await page.getByRole("link", { name: "Write posts" }).click();
    await page.getByLabel("Paste the AI's whole answer").fill(goodAnswer("The bridge was closed."));
    await page.getByRole("button", { name: "Check and save" }).click();
    const draft = page.getByRole("article").first();
    await draft.getByLabel("Your version").fill("Closed bridge. My words.");
    await draft.getByRole("button", { name: "Save my version" }).click();
    await expect(draft.getByText("edited by you")).toBeVisible();
    await draft.getByRole("button", { name: "Copy saved text" }).click();
    await expect(draft.getByText("Copied")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Closed bridge. My words.");

    await page.goto("/");
    await expect(page.getByText("No backup found.")).toBeVisible();
    if (process.env.SHOTS) await page.locator("section[aria-labelledby=your-data]").screenshot({ path: `${process.env.SHOTS}/your-data-${name}.png` });
    const everything = page.waitForEvent("download");
    await page.getByRole("link", { name: "Data and photos" }).click();
    const all = unzipSync(await readFile(await (await everything).path()));
    const trip = exportSchema.parse(JSON.parse(strFromU8(all["fieldbook-export.json"]))).trips.find((t) => t.title === title)!;
    expect(trip.drafts.map((d) => d.edited)).toContain("Closed bridge. My words.");
    expect(trip.photos).toHaveLength(2);
    for (const p of trip.photos) expect(all[p.file].length).toBeGreaterThan(0);
  });
}
