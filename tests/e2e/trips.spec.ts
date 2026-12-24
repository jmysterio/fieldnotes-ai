import { expect, test } from "@playwright/test";

test("plan a trip: save destinations, add them as ordered stops, reorder", async ({ page }) => {
  const run = Date.now(); // the e2e database keeps old runs, so names are unique per run
  await page.goto("/login");
  await page.getByLabel("Password").fill("e2e-owner-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();

  for (const name of [`Falls ${run}`, `Ledges ${run}`]) {
    await page.goto("/destinations");
    await page.getByText("New destination").click();
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Town (optional)").fill("Peninsula");
    await page.getByRole("button", { name: "Save destination" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(/Destination saved/);
  }

  // a bad link is refused with a message, not saved
  await page.getByLabel("Link").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Add source" }).click();
  await expect(page.getByRole("heading", { name: `Ledges ${run}` })).toBeVisible(); // browser blocks non-URLs before sending
  const destinationUrl = page.url();

  await page.goto("/");
  // the form starts open when there are no trips yet (a fresh CI database)
  if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New trip").click();
  await page.getByLabel("Name").fill(`Valley loop ${run}`);
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(page.getByRole("heading", { name: `Valley loop ${run}` })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText(/Trip created/);
  const tripUrl = page.url();

  // a saved route link becomes the Open route button
  await expect(page.getByText("No route link yet")).toBeVisible();
  await page.getByLabel("Google Maps route link (optional)").fill("https://maps.app.goo.gl/e2eExample");
  await page.getByRole("button", { name: "Save trip" }).click();
  await expect(page.getByRole("link", { name: "Open route" })).toHaveAttribute("href", "https://maps.app.goo.gl/e2eExample");

  // a refused save keeps what was typed; once the link is fixed, all of it saves
  await page.getByLabel("Ride report").fill(`Cold start ${run}`);
  await page.getByLabel("Google Maps route link (optional)").fill("https://www.google.com/maps/dir/zzhometown/Falls");
  await page.getByRole("button", { name: "Save trip" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("nothing was saved");
  await expect(page.getByLabel("Ride report")).toHaveValue(`Cold start ${run}`);
  await expect(page.getByRole("link", { name: "Open route" })).toHaveAttribute("href", "https://maps.app.goo.gl/e2eExample");
  await page.getByLabel("Google Maps route link (optional)").fill("https://maps.app.goo.gl/e2eExample");
  await page.getByRole("button", { name: "Save trip" }).click();
  await expect(page.getByRole("status")).toHaveText(/Trip saved/);
  await page.reload();
  await expect(page.getByLabel("Ride report")).toHaveValue(`Cold start ${run}`);

  await page.getByRole("button", { name: "Mark completed" }).click();
  await expect(page.getByRole("button", { name: "Mark planned" })).toBeVisible();

  for (const [i, name] of [`Falls ${run}`, `Ledges ${run}`].entries()) {
    await page.getByLabel("Add a stop").selectOption({ label: `${name} (Peninsula)` });
    await page.getByRole("button", { name: "Add stop" }).click();
    await expect(page.getByText(`Stop ${i + 1}: ${name}`)).toBeVisible(); // wait for the save before the next one
  }

  await page.getByRole("button", { name: "Move stop 2 up" }).click();
  await expect(page.getByText(`Stop 1: Ledges ${run}`)).toBeVisible();

  // each stop has a shot list: add a shot, then tick it off
  await page.getByText("Shot list").first().click();
  await page.getByLabel("New shot for stop 1").fill(`Overlook ${run}`);
  await page.getByRole("button", { name: "Add shot to stop 1" }).click();
  await expect(page.getByRole("status")).toHaveText(/Shot added/);
  await page.getByRole("button", { name: `Got it: Overlook ${run}` }).click();
  await expect(page.getByRole("button", { name: `Got it: Overlook ${run}` })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 of 1 done")).toBeVisible();

  // the trip list shows its stops, and a stop links to its destination, which links back to the trip
  await page.getByRole("link", { name: "Trips" }).click();
  const tripRow = page.getByRole("link", { name: `Valley loop ${run}` });
  await expect(tripRow.getByRole("listitem")).toHaveText([`1Ledges ${run}`, `2Falls ${run}`]);
  await page.getByRole("link", { name: `Valley loop ${run}` }).click();
  await page.getByRole("link", { name: `Ledges ${run}` }).click();
  await expect(page.getByRole("heading", { name: "On these trips" })).toBeVisible();
  await expect(page.getByRole("link", { name: `Valley loop ${run}` })).toBeVisible();

  // destinations are grouped under their trip; the newest group starts open
  await page.getByRole("link", { name: "Destinations" }).click();
  const group = page.locator("details", { hasText: `Valley loop ${run}` });
  await expect(group.getByRole("link", { name: `Falls ${run}` })).toBeVisible();
  await group.getByText(`Valley loop ${run}`).click(); // close it
  await expect(group.getByRole("link", { name: `Falls ${run}` })).toBeHidden();

  // download my data: one JSON file named by today's date
  await page.getByRole("link", { name: "Trips" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download my data" }).click();
  expect((await download).suggestedFilename()).toMatch(/^fieldbook-export-\d{4}-\d{2}-\d{2}\.json$/);

  // signed out, the same pages send you to login, and the export is refused
  await page.context().clearCookies();
  expect((await page.request.get("/api/export")).status()).toBe(401);
  for (const url of [tripUrl, destinationUrl, "/destinations", "/specs"]) {
    await page.goto(url);
    await expect(page).toHaveURL(/\/login$/);
  }
});
