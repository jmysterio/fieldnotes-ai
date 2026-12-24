import { expect, test } from "@playwright/test";
import { fakePhoto } from "../fake-photo";

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 393, height: 852 }]] as const) {
  test(`timeline on ${name}: read a trip back and pick a favorite`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const run = `${name} ${Date.now()}`; // the e2e database keeps old runs
    await page.goto("/login");
    await page.getByLabel("Password").fill("e2e-owner-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();

    await page.goto("/destinations");
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New destination").click();
    await page.getByLabel("Name").fill(`Ledges ${run}`);
    await page.getByLabel("Town (optional)").fill("Peninsula");
    await page.getByLabel("Notes (optional)").fill("Best light is an hour before sunset.");
    await page.getByRole("button", { name: "Save destination" }).click();
    await expect(page.getByRole("heading", { name: `Ledges ${run}` })).toBeVisible();
    await page.goto("/");
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New trip").click();
    await page.getByLabel("Name").fill(`Fall ride ${run}`);
    await page.getByRole("button", { name: "Create trip" }).click();
    await page.getByLabel("Add a stop").selectOption({ label: `Ledges ${run} (Peninsula)` });
    await page.getByRole("button", { name: "Add stop" }).click();
    await expect(page.getByText(`Stop 1: Ledges ${run}`, { exact: true })).toBeVisible(); // or the reload wipes what's typed next
    await page.getByLabel("Ride report").fill("Cold start, dry roads.\nStopped twice for coffee.");
    await page.getByRole("button", { name: "Save trip" }).click();
    await expect(page.getByText("Trip saved")).toBeVisible();

    const photo = async (file: string, taken: string) => ({ name: file, mimeType: "image/jpeg", buffer: await fakePhoto({ taken }) });
    await page.getByLabel("Add photos (JPEG or PNG)").setInputFiles([await photo("overlook.jpg", "2026:11:28 10:15:00"), await photo("coffee.jpg", "2026:11:28 11:00:00")]);
    await page.getByRole("checkbox", { name: /overlook\.jpg/ }).check();
    await page.getByLabel("Label ticked photos as").selectOption({ label: `Stop 1: Ledges ${run}` });
    await page.getByRole("button", { name: "Label photos" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: "overlook.jpg" }).filter({ hasText: "Stop 1" })).toBeVisible();

    await page.getByRole("link", { name: "View timeline" }).click();
    await expect(page.getByText("Stopped twice for coffee.")).toBeVisible();
    const stop = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: `Stop 1: Ledges ${run}` }) });
    await expect(stop.getByRole("link", { name: "Open overlook.jpg" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Between stops" }).getByRole("link", { name: "Open coffee.jpg" })).toBeVisible();

    const star = page.getByRole("button", { name: "Favorite coffee.jpg" });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Added to favorites")).toBeVisible();
    await expect(star).toBeInViewport(); // back on the same photo, not at the top
    await page.reload();
    await expect(star).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/timeline-${name}.png`, fullPage: true });

    await stop.getByRole("link", { name: `Ledges ${run}` }).click();
    await expect(page.getByRole("list", { name: `Photos from Fall ride ${run}` }).getByRole("link")).toHaveCount(1);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/visits-${name}.png` });
    await page.getByRole("link", { name: "See it on the timeline" }).click();
    await expect(page).toHaveURL(/\/timeline#stop-/);
  });
}
