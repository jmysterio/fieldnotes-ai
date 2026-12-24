import { expect, test } from "@playwright/test";
import { goodAnswer } from "../mock-ai";

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 393, height: 852 }]] as const) {
  test(`drafts on ${name}: copy the prompt, paste an answer, edit it, get more`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize(viewport);
    await page.goto("/login");
    await page.getByLabel("Password").fill("e2e-owner-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New trip").click();
    await page.getByLabel("Name").fill(`Drafts loop ${name} ${Date.now()}`);
    await page.getByRole("button", { name: "Create trip" }).click();
    await page.getByRole("link", { name: "Write posts" }).click();
    await expect(page.getByText("nothing to write from yet")).toBeVisible();
    await page.getByRole("link", { name: "Back to the trip" }).click();
    await page.getByLabel("Ride report").fill("The bridge was closed, so we took the long way.");
    await page.getByRole("button", { name: "Save trip" }).click();
    await expect(page.getByText("Trip saved")).toBeVisible();

    await page.getByRole("link", { name: "Write posts" }).click();
    await page.getByRole("link", { name: "TikTok video" }).click();
    await expect(page).toHaveURL(/tiktok-video/); // the page before it says "AI is off" too
    await expect(page.getByText("AI is off")).toBeVisible();
    await page.getByRole("button", { name: "Copy prompt" }).click();
    await expect(page.getByText("Copied")).toBeVisible();
    await page.getByText("See everything the AI gets").click();
    const shown = (await page.locator("pre").textContent())!.replace(/\r/g, ""); // Windows checks the style guide out with \r\n
    expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, "")).toBe(shown);
    await page.getByText("See everything the AI gets").click();

    const answer = page.getByLabel("Paste the AI's whole answer");
    await answer.fill("Sorry, I can't.");
    await page.getByRole("button", { name: "Check and save" }).click();
    await expect(page.getByText("That answer can't be read")).toBeVisible();
    await expect(answer).toHaveValue("Sorry, I can't."); // still there to fix
    await answer.fill(goodAnswer("The bridge was closed in 1912, so we took the long way."));
    await page.getByRole("button", { name: "Check and save" }).click();
    const drafts = page.getByRole("article");
    await expect(drafts).toHaveCount(2);
    await expect(drafts.first().getByText("Not in your notes: 1912")).toBeVisible();
    await expect(answer).toHaveValue("");

    await drafts.first().getByLabel("Your version").fill("The bridge was closed. We took the long way home.");
    await drafts.first().getByRole("button", { name: "Save my version" }).click();
    await expect(drafts.first().getByText("edited by you")).toBeVisible();
    await drafts.first().getByText("What it claims").click();
    await expect(drafts.first().getByText("From your notes:")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/drafts-${name}.png`, fullPage: true });

    await answer.fill(goodAnswer("Closed bridge, long way."));
    await page.getByRole("button", { name: "Check and save" }).click();
    await expect(drafts).toHaveCount(4);
    await expect(drafts.nth(2).getByLabel("Your version")).toHaveValue("The bridge was closed. We took the long way home.");
  });
}
