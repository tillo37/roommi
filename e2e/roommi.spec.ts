import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\//, (route) => route.abort());
});
test("campus and dates survive map, details and a landlord decision", async ({ page, browser }) => {
  const march = Math.max(2027, new Date().getFullYear() + 1) + "-03";
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.locator("[name=campus]").selectOption("inu");
  await page.locator("[name=moveIn]").fill(march);
  await page.locator("[name=stay]").selectOption("semester");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.locator('main a[href^="/map?"]').click();
  await expect(page).toHaveURL(/map\?campus=inu/);
  await page.locator('nav a[href^="/?campus"]').last().click();
  await page.getByRole("link", { name: /Furnished officetel next/ }).click();
  await expect(page).toHaveURL(/listings\/l-songdo-05/);
  await page.reload();
  await expect(page.getByText(/2 min walk to Incheon/)).toBeVisible();
  await expect(page.getByText(/6 months from/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Back", exact: true })).toHaveAttribute("href", /campus=inu.*stay=semester/);
  await page.getByRole("button", { name: "Request to rent" }).click();
  await expect(page.locator("#lr-term-semester")).toBeChecked();
  await expect(page.locator("#lr-move-in")).toHaveValue(march + "-01");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("button", { name: "Waiting for landlord" })).toBeVisible();
  const independent = await browser.newPage();
  await independent.route(/^https:\/\//, (route) => route.abort());
  await independent.goto(page.url());
  await expect(independent.getByRole("button", { name: "Request to rent" })).toBeVisible();
  await independent.close();
  // Discard the in-process store ID to simulate a cold server between roles.
  await page.context().clearCookies({ name: "roommi_demo" });
  await page.goto("/profile");
  await page.getByRole("button", { name: /김민수/ }).click();
  await expect(page).toHaveURL(/landlord$/);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.goto("/landlord/requests");
  const req = page.locator("article").filter({ hasText: "Aziz Karimov" }).filter({ hasText: "Furnished officetel" });
  await req.getByRole("button", { name: "수락하고 계약 만들기" }).click();
  await expect(req.locator('a[href^="/landlord/leases/"]')).toBeVisible();
  await page.goto("/profile");
  await page.getByRole("button", { name: /Aziz Karimov/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.context().clearCookies({ name: "roommi_demo" });
  await page.goto("/leases");
  await expect(page.locator("article").filter({ hasText: "Furnished officetel" })).toContainText("Accepted");
  await page.goto("/profile");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/leases");
  await expect(page.locator("article").filter({ hasText: "Furnished officetel" })).toHaveCount(0);
});

test("comparison carries the search and demo reset clears the selection", async ({ page }) => {
  const term = "campus=inu&moveIn=" + (new Date().getFullYear() + 1) + "-03-01&stay=semester";
  await page.goto("/?" + term);
  for (const index of [0, 1]) {
    await page.locator("main article").nth(index).getByRole("button", { name: "Compare", exact: true }).click();
  }
  await page.locator('a[href^="/compare?"]').click();
  await expect(page).toHaveURL(/compare.*campus=inu.*stay=semester/);
  await expect(page.locator("main table")).toContainText("770,000");
  await expect(page.locator("main table")).toContainText("4,620,000");
  await page.goto("/profile");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('a[href^="/compare?"]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("jip_compare"))).toBe("[]");
});

test("an admin hides a home from students and the landlord can't republish it", async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin/listings");
  await expect(page.getByRole("button", { name: /^Hide listing/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Open as demo admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  // Switching account resets the language to the account's own.
  await context.addCookies([{ name: "jip_locale", value: "en", url: baseURL! }]);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Needs attention" })).toBeVisible();
  for (const path of ["/admin", "/admin/listings", "/admin/people", "/admin/requests"]) {
    await page.goto(path);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
  }
  await page.goto("/admin/listings?q=Furnished+officetel+next");
  await page.getByRole("button", { name: /^Hide listing/ }).click();
  await expect(page.getByRole("button", { name: /^Restore listing/ })).toBeVisible();
  await page.goto("/listings/l-songdo-05");
  await expect(page.getByRole("heading", { name: /404/ })).toBeVisible();
  await context.addCookies([{ name: "jip_user", value: "ll-kim", url: baseURL! }]);
  await page.goto("/landlord");
  const home = page.locator("li").filter({ hasText: "Furnished officetel next" });
  await expect(home).toContainText("Hidden by Roommi");
  await expect(home.getByRole("button")).toHaveCount(0);
  await context.addCookies([{ name: "jip_user", value: "admin-soyeon", url: baseURL! }]);
  await page.goto("/admin/listings?filter=hidden");
  await page.getByRole("button", { name: /^Restore listing/ }).click();
  await expect(page.getByText("No results.")).toBeVisible();
  await page.goto("/listings/l-songdo-05");
  await expect(page.locator("article h1")).toBeVisible();
});

for (const locale of ["en", "ko", "zh", "vi", "ru", "uz", "mn"]) {
  test("listing actions fit on phones in " + locale, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "jip_locale", value: locale, url: baseURL! }]);
    await page.goto("/listings/l-songdo-05");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const buttons = page.locator("article .fixed button");
    await expect(buttons).toHaveCount(3);
    for (const width of [320, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 812 });
      const fits = await buttons.evaluateAll((nodes) =>
        nodes.every((node) => {
          const box = node.getBoundingClientRect();
          return box.left >= 0 && box.right <= innerWidth + 1 && node.scrollWidth <= node.clientWidth + 1;
        }),
      );
      expect(fits, "width " + width).toBe(true);
    }
  });
}
