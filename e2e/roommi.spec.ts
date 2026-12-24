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

test("a visitor asks for a home and an admin sends a shortlist", async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/find?campus=inu&stay=semester");
  // While the page streams in, a hidden copy of the form can exist too.
  const form = page.locator("form").filter({ visible: true });
  await expect(form.locator("#universityId")).toHaveValue("inu");
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(form.locator("#nationality")).toBeFocused();
  await form.locator("#nationality").selectOption("VN");
  await form.locator("#name").fill("Sample Visitor");
  await form.locator("#contact").fill("visitor@example.org");
  await form.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByRole("heading", { name: "We've got your request" })).toBeFocused();

  await page.goto("/admin");
  await page.getByRole("button", { name: "Open as demo admin" }).click();
  // The address was already /admin, so wait for the switch itself.
  await expect.poll(async () => (await context.cookies()).some((c) => c.name === "jip_user" && c.value === "admin-soyeon")).toBe(true);
  await context.addCookies([{ name: "jip_locale", value: "en", url: baseURL! }]);
  await page.goto("/admin/leads?filter=new");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Sample Visitor" }).click();
  await expect(page.getByText("visitor@example.org")).toBeVisible();
  await page.getByRole("button", { name: /^Add: Furnished officetel next/ }).click();
  await expect(page.getByRole("button", { name: /^Remove: Furnished officetel next/ })).toBeVisible();
  await page.getByRole("button", { name: "Mark as “Contacted”" }).click();
  await expect(page.locator('[aria-current="step"]')).toContainText("Contacted");
  const shortlist = (await page.getByRole("link", { name: "Open", exact: true }).getAttribute("href"))!;
  await page.goto(shortlist);
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.locator("main")).toContainText("Furnished officetel next");
  await expect(page.locator("main")).not.toContainText("Sample Visitor");
});

test("a student takes over a lease once the landlord accepts", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page
    .getByRole("region", { name: "Take over a lease" })
    .getByRole("link", { name: /Officetel with a desk nook/ })
    .click();
  await expect(page).toHaveURL(/takeovers\/to-zhang/);
  await expect(page.locator("main")).not.toContainText("인하로 77");
  await page.locator("#claim-message").fill("I would like to stay until the end");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Waiting for landlord")).toBeVisible();
  // Discard the in-process store ID to simulate a cold server between roles.
  await page.context().clearCookies({ name: "roommi_demo" });
  await page.goto("/profile");
  await page.getByRole("button", { name: /김민수/ }).click();
  await expect(page).toHaveURL(/landlord$/);
  await page.goto("/landlord/requests");
  const claim = page.locator("article").filter({ hasText: "계약 승계" }).filter({ hasText: "Aziz Karimov" });
  await expect(claim).toContainText("현재 계약은");
  await claim.getByRole("button", { name: "수락하고 계약 만들기" }).click();
  await expect(claim.locator('a[href^="/landlord/leases/"]')).toBeVisible();
  await page.goto("/profile");
  await page.getByRole("button", { name: /Aziz Karimov/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/leases");
  const request = page.locator("article").filter({ hasText: "Lease takeover" });
  await expect(request).toContainText("Officetel with a desk nook");
  await request.locator('a[href^="/leases/"]').click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Officetel with a desk nook");
  await page.goto("/takeovers");
  await expect(page.getByRole("link", { name: /Officetel with a desk nook/ })).toHaveCount(0);
});

test("a tenant offers a lease and takes the offer back", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/leases/lease-aziz");
  const panel = page.getByRole("region", { name: "Leaving early?" });
  await panel.locator("#takeover-note").fill("The desk stays");
  await panel.getByRole("button", { name: "Offer my lease" }).click();
  await panel.getByRole("link", { name: "See the offer" }).click();
  await expect(page.getByRole("heading", { name: "Your offer" })).toBeVisible();
  await expect(page.getByText("The desk stays")).toBeVisible();
  await page.goto("/leases/lease-aziz");
  await panel.getByRole("button", { name: "Stop looking" }).click();
  await expect(panel.getByRole("button", { name: "Offer my lease" })).toBeVisible();
});

for (const locale of ["en", "ko", "zh", "vi", "ru", "uz", "mn"]) {
  test("takeover pages fit on small phones in " + locale, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 812 });
    await context.addCookies([{ name: "jip_locale", value: locale, url: baseURL! }]);
    for (const path of ["/", "/takeovers", "/takeovers/to-jasur", "/leases/lease-aziz"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
    }
  });
}

for (const locale of ["en", "ko", "zh", "vi", "ru", "uz", "mn"]) {
  test("concierge pages fit on small phones in " + locale, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 812 });
    const cookies = { jip_locale: locale, jip_user: "admin-soyeon" };
    await context.addCookies(Object.entries(cookies).map(([name, value]) => ({ name, value, url: baseURL! })));
    for (const path of ["/find", "/shortlist/demo-lead-temuulen", "/admin", "/admin/leads", "/admin/leads/lead-temuulen"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
    }
  });
}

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
