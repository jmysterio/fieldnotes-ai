import { expect, test } from "@playwright/test";

test("signed-out visitor is sent to login; owner can sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That is not the password." })).toBeVisible();

  await page.getByLabel("Password").fill("e2e-owner-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();

  // No sign-out button (single owner); a browser without the cookie is signed out.
  await page.context().clearCookies();
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});
