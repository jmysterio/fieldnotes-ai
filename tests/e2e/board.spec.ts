import { expect, test } from "@playwright/test";

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 393, height: 852 }]] as const) {
  test(`board on ${name}: finish a trip's checklist and follow its card`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const title = `Board loop ${name} ${Date.now()}`; // the e2e database keeps old runs
    await page.goto("/login");
    await page.getByLabel("Password").fill("e2e-owner-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New trip").click();
    await page.getByLabel("Name").fill(title);
    await page.getByRole("button", { name: "Create trip" }).click();
    await page.getByRole("button", { name: "Mark completed" }).click();
    await page.getByRole("link", { name: "Open checklist" }).click();
    await expect(page.getByText("7 waiting")).toBeVisible();

    const column = (c: string) => page.getByRole("region", { name: new RegExp(`^${c}`) });
    const inColumn = async (c: string) => {
      await page.goto("/board");
      await expect(column(c).getByRole("link", { name: title })).toBeVisible();
    };
    const openChecklist = () => page.getByRole("link", { name: title }).click();
    const finish = async (label: string, how = "Done") => {
      await page.getByRole("button", { name: `${how}: ${label}`, exact: true }).click();
      await expect(page.getByRole("button", { name: `Undo: ${label}`, exact: true })).toBeVisible();
    };

    await inColumn("Completed");
    await openChecklist();
    await finish("YouTube long cut");
    await inColumn("Editing");
    await openChecklist();
    for (const edit of ["Master vertical cut", "Reformats and Shorts"]) await finish(edit);
    await finish("Photos", "Skip");
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/checklist-${name}.png`, fullPage: true });

    // the link to a post
    const upload = page.getByRole("listitem").filter({ hasText: "TikTok video" });
    await upload.locator("summary").click();
    await upload.getByLabel("Link to the post").fill("https://www.tiktok.com/@me/video/1");
    await upload.getByRole("button", { name: "Save" }).click();
    await expect(upload.getByRole("button", { name: "Share TikTok video" })).toBeVisible();

    await inColumn("Ready to post");
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/board-${name}.png`, fullPage: true });
    const select = page.getByLabel(`Move ${title} to`);
    if (name === "phone") {
      await expect(select).toBeHidden();
    } else {
      await page.getByRole("listitem").filter({ hasText: title }).dragTo(column("Posted"), { targetPosition: { x: 40, y: 20 } }); // its middle can be off the screen when earlier runs left trips behind
      await expect(column("Posted").getByRole("listitem").filter({ hasText: title })).toContainText("The checklist says Ready to post, with 7 left to do.");
      await select.selectOption("Automatic");
      await expect(column("Ready to post").getByRole("link", { name: title })).toBeVisible();
    }

    await openChecklist();
    for (const u of ["YouTube video", "YouTube Short", "TikTok video", "Instagram Reel", "TikTok carousel", "Instagram carousel"]) await finish(u);
    await finish("Second YouTube Short (optional)", "Skip");
    await inColumn("Posted");

    await page.goto("/specs"); // an old link
    await expect(page).toHaveURL(/\/board#export-specs$/);
    await expect(page.getByRole("heading", { name: "Export specs" })).toBeVisible();
  });
}
