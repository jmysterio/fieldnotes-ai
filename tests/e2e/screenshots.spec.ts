import { expect, test } from "@playwright/test";

// Screenshot checks at iPhone size. Run them in CI (the "Screenshots" job) on a fresh database:
// the saved pictures show empty pages, so a database with old test data won't match.
// To make new saved pictures, run the CI workflow by hand with "update_screenshots" ticked,
// then commit the pictures from its download.

test("login page", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page).toHaveScreenshot("login.png", { fullPage: true });
});

test("empty trips and destinations pages", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Password").fill("e2e-owner-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
  await expect(page).toHaveScreenshot("trips-empty.png", { fullPage: true });

  await page.goto("/destinations");
  await expect(page.getByRole("heading", { name: "Destinations" })).toBeVisible();
  await expect(page).toHaveScreenshot("destinations-empty.png", { fullPage: true });
});
