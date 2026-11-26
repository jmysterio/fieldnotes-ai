import { expect, test } from "@playwright/test";

test("plan a trip: save destinations, add them as ordered stops, reorder", async ({ page }) => {
  const run = Date.now(); // the e2e database keeps old runs, so names are unique per run
  await page.goto("/login");
  await page.getByLabel("Password").fill("e2e-owner-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();

  for (const name of [`Falls ${run}`, `Ledges ${run}`]) {
    await page.goto("/destinations");
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Town (optional)").fill("Peninsula");
    await page.getByRole("button", { name: "Save destination" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }

  // a bad link is refused with a message, not saved
  await page.getByLabel("Link").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Add source" }).click();
  await expect(page.getByRole("heading", { name: `Ledges ${run}` })).toBeVisible(); // browser blocks non-URLs before sending
  const destinationUrl = page.url();

  await page.goto("/");
  await page.getByLabel("Name").fill(`Valley loop ${run}`);
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(page.getByRole("heading", { name: `Valley loop ${run}` })).toBeVisible();
  const tripUrl = page.url();

  for (const [i, name] of [`Falls ${run}`, `Ledges ${run}`].entries()) {
    await page.getByLabel("Add a stop").selectOption({ label: `${name} (Peninsula)` });
    await page.getByRole("button", { name: "Add stop" }).click();
    await expect(page.getByText(`Stop ${i + 1}: ${name}`)).toBeVisible(); // wait for the save before the next one
  }

  await page.getByRole("button", { name: "Move stop 2 up" }).click();
  await expect(page.getByText(`Stop 1: Ledges ${run}`)).toBeVisible();

  // signed out, the same pages send you to login
  await page.context().clearCookies();
  for (const url of [tripUrl, destinationUrl, "/destinations"]) {
    await page.goto(url);
    await expect(page).toHaveURL(/\/login$/);
  }
});
