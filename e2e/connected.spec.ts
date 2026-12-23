import { createClient } from "@supabase/supabase-js";
import { test, expect } from "@playwright/test";

test("local connected flow uses separate accounts, Storage, messages and lease decisions", async ({ browser }) => {
  test.skip(!process.env.ROOMMI_LOCAL_KEY, "Requires a local Supabase app running on port 3188");
  const title = "Campus studio " + Date.now();
  async function register(role: "tenant" | "landlord") {
    const page = await browser.newPage({ baseURL: "http://127.0.0.1:3188" });
    page.setDefaultTimeout(8500);
    await page.route(/^https:\/\//, (r) => r.abort());
    await page.goto("/login?join=1");
    await page.fill("[name=email]", crypto.randomUUID() + "@example.org");
    await page.fill("[name=password]", crypto.randomUUID());
    await page.fill("[name=name]", role + " Roommi");
    await page.selectOption("[name=role]", role);
    await page.locator("button[value=register]").click();
    await page.waitForURL(role === "tenant" ? "**/profile/student" : "**/landlord");
    return page;
  }
  const owner = await register("landlord");
  await owner.goto("/landlord/listings/new");
  await owner.fill("#title", title);
  await owner.fill("#description", "A quiet room near campus");
  await owner.fill("#addressKo", "인천광역시 미추홀구 인하로 100");
  await owner.fill("#areaLabel", "Inha University");
  await owner.fill("#station", "Inha");
  await owner.locator("input[type=file]").setInputFiles({ name: "home.png", mimeType: "image/png", buffer: await owner.screenshot() });
  await owner.locator("main button[type=submit]").click();
  await owner.waitForURL("**/landlord");
  const href = await owner.getByText(title, { exact: true }).getAttribute("href");
  const student = await register("tenant");
  await student.selectOption("#universityId", "inha");
  await student.locator("main button[type=submit]").click();
  await student.waitForURL("**/profile");
  await student.goto(href!);
  // By role, because a hidden copy of the page can exist for a moment while it streams in.
  await expect(student.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(student.locator("article img").first()).toHaveAttribute("src", /storage\/v1/);
  // Keep the subscription open while dropping a single notification.
  // The receiving tab must still catch up without a manual refresh.
  let dropInserts = false;
  await student.routeWebSocket(/\/realtime\/v1\/websocket/, (socket) => {
    const server = socket.connectToServer();
    server.onMessage((frame) => {
      if (dropInserts && frame.toString().includes("postgres_changes")) return;
      socket.send(frame);
    });
  });
  await student.locator("article form button").click();
  await student.waitForURL("**/chats/*");
  await student.fill("#chat-input", "Can I book a viewing?");
  await student.press("#chat-input", "Enter");
  await expect(student.getByText("Can I book a viewing?")).toBeVisible();
  await owner.goto("/landlord/chats");
  await owner.locator('main a[href^="/landlord/chats/"]').first().click();
  await expect(owner.getByText("Can I book a viewing?")).toBeVisible();
  await owner.fill("#chat-input", "Yes, this Saturday");
  await owner.press("#chat-input", "Enter");
  await expect(owner.getByText("Yes, this Saturday")).toBeVisible();
  await expect(student.getByText("Yes, this Saturday")).toBeVisible({ timeout: 9500 });
  dropInserts = true;
  const followUp = "See you at the entrance.";
  await owner.fill("#chat-input", followUp);
  await owner.press("#chat-input", "Enter");
  await expect(owner.getByText(followUp)).toBeVisible();
  await expect(student.getByText(followUp)).toBeVisible({ timeout: 9500 });
  await expect(student.getByText("Yes, this Saturday")).toHaveCount(1);
  await student.goto(href!);
  await student.getByRole("button", { name: "Request to rent" }).click();
  await student.fill("#lr-move-in", "2035-03-31");
  await student.getByRole("button", { name: "Send request" }).click();
  await expect(student.getByRole("button", { name: "Waiting for landlord" })).toBeVisible();
  await owner.goto("/landlord/requests");
  await owner.getByRole("button", { name: "수락하고 계약 만들기" }).click();
  await expect(owner.locator('a[href^="/landlord/leases/"]')).toBeVisible();
  await student.goto("/leases");
  await expect(student.locator("article")).toContainText("Accepted");
  await student.locator('article a[href^="/leases/"]').click();
  await expect(student).toHaveURL(/\/leases\/[\da-f-]+$/);
  await expect(student.getByRole("link", { name: title, exact: true })).toBeVisible();
  // A tenant can offer the rest of the lease with their own photos.
  await student.fill("#takeover-note", "The desk stays");
  await student.locator("#takeover-photos").setInputFiles({ name: "now.png", mimeType: "image/png", buffer: await student.screenshot() });
  await student.getByRole("button", { name: "Offer my lease" }).click();
  await student.getByRole("link", { name: "See the offer" }).click();
  await expect(student.getByRole("heading", { level: 1, name: title })).toBeVisible();
  const photo = student.locator("article img").first();
  await expect(photo).toHaveAttribute("src", /storage\/v1/);
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(student.locator("main")).not.toContainText("인하로 100");
  await owner.close();
  await student.close();
});

test("a visitor without an account sends a lead and opens a shortlist", async ({ page }) => {
  test.skip(!process.env.ROOMMI_LOCAL_SERVICE_KEY, "Requires a local Supabase app running on port 3188");
  await page.route(/^https:\/\//, (r) => r.abort());
  const app = "http://127.0.0.1:3188";
  const contact = crypto.randomUUID() + "@example.org";
  await page.goto(app + "/find?campus=inu");
  await page.locator("#nationality").selectOption("UZ");
  await page.locator("#name").fill("Sample Visitor");
  await page.locator("#contact").fill(contact);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByRole("heading", { name: "We've got your request" })).toBeVisible();
  const service = createClient("http://127.0.0.1:56321", process.env.ROOMMI_LOCAL_SERVICE_KEY!, { auth: { persistSession: false } });
  const { data: lead } = await service.from("leads").select("shortlist_token,university_id").eq("contact", contact).single();
  expect(lead!.university_id).toBe("inu");
  await page.goto(`${app}/shortlist/${lead!.shortlist_token}`);
  await expect(page.getByRole("heading", { name: "Homes picked for you" })).toBeVisible();
  // Everything else still needs an account.
  await page.goto(app + "/admin/leads");
  await expect(page).toHaveURL(/\/login$/);
});
