import { expect, test } from "@playwright/test";
import { fakePhoto } from "../fake-photo";

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 393, height: 852 }]] as const) {
  test(`photos on ${name}: upload, label, fix the clock, delete`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const run = `${name} ${Date.now()}`; // the e2e database keeps old runs
    await page.goto("/login");
    await page.getByLabel("Password").fill("e2e-owner-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();

    await page.goto("/destinations");
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New destination").click();
    await page.getByLabel("Name").fill(`Overlook ${run}`);
    await page.getByRole("button", { name: "Save destination" }).click();
    await expect(page.getByRole("heading", { name: `Overlook ${run}` })).toBeVisible();
    await page.goto("/");
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New trip").click();
    await page.getByLabel("Name").fill(`Photo loop ${run}`);
    await page.getByRole("button", { name: "Create trip" }).click();
    await page.getByLabel("Add a stop").selectOption({ label: `Overlook ${run}` });
    await page.getByRole("button", { name: "Add stop" }).click();
    await expect(page.getByText(`Stop 1: Overlook ${run}`, { exact: true })).toBeVisible();

    const first = { name: "first.jpg", mimeType: "image/jpeg", buffer: await fakePhoto({ taken: "2026:11:28 10:15:00" }) };
    const second = { name: "second.jpg", mimeType: "image/jpeg", buffer: await fakePhoto({ taken: "2026:11:28 11:00:00" }) };
    const picker = page.getByLabel("Add photos (JPEG or PNG)");
    await picker.setInputFiles([second, first, { name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") }]);
    const results = page.getByRole("list", { name: "Upload results" }).getByRole("listitem");
    await expect(results).toHaveText([/second\.jpgAdded/, /first\.jpgAdded/, /notes\.jpgNot a JPEG or PNG/]);
    await picker.setInputFiles([first]);
    await expect(results).toHaveText([/first\.jpgAlready in the app, skipped/]);

    const photos = page.locator("#photos li", { has: page.getByRole("checkbox") });
    await expect(photos).toHaveText([/first\.jpg.*2026-11-28 10:15/, /second\.jpg.*2026-11-28 11:00/]); // by time taken, not upload order
    const picture = photos.first().locator("img");
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(400);

    await page.getByLabel("Tick all photos").check();
    await page.getByLabel("Label ticked photos as").selectOption({ label: `Stop 1: Overlook ${run}` });
    await page.getByRole("button", { name: "Label photos" }).click();
    await expect(photos).toHaveText([/Stop 1: Overlook/, /Stop 1: Overlook/]);

    await photos.first().getByRole("checkbox").check();
    await page.getByLabel("Camera clock fix, in minutes").fill("60");
    await page.getByLabel("Camera clock fix, in minutes").press("Enter"); // must not press some other button
    await expect(photos.first()).toContainText("10:15");
    await page.getByRole("button", { name: "Fix times" }).click();
    await expect(photos).toHaveText([/second\.jpg/, /first\.jpg.*11:15 \(\+60 min\)/]);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/photos-${name}.png`, fullPage: true });

    const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(sideways).toBe(false);

    await photos.first().getByRole("checkbox").check();
    await page.getByLabel("Yes, delete the ticked photos from this app").check();
    await page.getByRole("button", { name: "Delete photos" }).click();
    await expect(photos).toHaveText([/first\.jpg/]);

    await page.goto("/");
    const cover = page.getByRole("link", { name: `Photo loop ${run}` }).locator("img");
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(400);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/trips-${name}.png` });

    const src = (await cover.getAttribute("src"))!;
    await page.context().clearCookies();
    expect((await page.request.get(src)).status()).toBe(401);
  });
}
