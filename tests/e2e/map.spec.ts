import { expect, test } from "@playwright/test";

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 393, height: 852 }]] as const) {
  test(`map on ${name}: nothing goes to Google until I ask, and the list stays when it fails`, async ({ page, context }) => {
    const asked: string[] = [];
    let answer = true;
    await context.route("https://www.google.com/**", (route) => {
      asked.push(route.request().url());
      return answer ? route.fulfill({ contentType: "text/html", body: "<p>A pretend map</p>" }) : route.abort();
    });
    await page.setViewportSize(viewport);
    await page.goto("/login");
    await page.getByLabel("Password").fill("e2e-owner-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
    const tag = `${name}${Date.now()}`;
    for (const place of [`Falls ${tag}`, `Bridge ${tag}`]) {
      await page.goto("/destinations");
      if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New destination").click();
      await page.getByLabel("Name").fill(place);
      await page.getByLabel("Town").fill("Peninsula");
      await page.getByRole("button", { name: "Save destination" }).click();
      await expect(page.getByText(place).first()).toBeVisible();
    }
    await page.goto("/");
    if (!(await page.getByLabel("Name").isVisible())) await page.getByText("New trip").click();
    await page.getByLabel("Name").fill(`Map loop ${tag}`);
    await page.getByRole("button", { name: "Create trip" }).click();
    for (const place of [`Falls ${tag}`, `Bridge ${tag}`]) {
      await page.getByLabel("Add a stop").selectOption({ label: `${place} (Peninsula)` });
      await page.getByRole("button", { name: "Add stop" }).click();
      await expect(page.getByRole("link", { name: place }).first()).toBeVisible();
    }
    const map = page.getByRole("region", { name: "Map" });
    await expect(map.getByRole("listitem")).toHaveText([`Falls ${tag}`, `Bridge ${tag}`]);
    expect(asked).toEqual([]);

    await context.setOffline(true);
    await map.getByRole("button", { name: "Show the map" }).click();
    await expect(map.getByText("No signal")).toBeVisible();
    await context.setOffline(false);
    await map.getByRole("button", { name: "Show the map" }).click();
    await expect(map.frameLocator("iframe").getByText("A pretend map")).toBeVisible();
    expect(new URL(asked[0]).searchParams.get("origin")).toBe("Fakeville Visitor Center");
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    if (process.env.SHOTS) await map.screenshot({ path: `${process.env.SHOTS}/map-${name}.png` });

    answer = false;
    await page.reload();
    await map.getByRole("button", { name: "Show the map" }).click();
    await expect(map.getByRole("listitem")).toHaveCount(2);
  });
}
