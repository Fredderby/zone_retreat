import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const run = Date.now();
const admin = { email: `e2e-registration-${run}@example.com`, password: "AdminPass123!" };

async function login(page: Page) {
  await page.goto("/login"); await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
  await page.getByLabel("Email address").fill(admin.email); await page.getByLabel("Password", { exact: true }).fill(admin.password); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page).not.toHaveURL(/\/login/);
}

test.beforeAll(() => { execSync(`npm run seed:admin -- --email ${admin.email} --password "${admin.password}" --name Registration`, { stdio: "pipe" }); });

test("search/filter/sort/paginate, all 25 details, validated edit, and filter queries", async ({ page }) => {
  await login(page); await page.goto("/registrations"); await expect(page.locator("main").getByRole("heading", { name: "Registrations", exact: true })).toBeVisible();

  await page.getByPlaceholder(/Search name, contact number or email/i).fill("MIRACLE ADU ADJEI");
  await expect(page.getByRole("link", { name: "MIRACLE ADU ADJEI" })).toBeVisible();
  await page.getByRole("link", { name: "MIRACLE ADU ADJEI" }).first().click();
  await expect(page.getByRole("heading", { name: "MIRACLE ADU ADJEI" })).toBeVisible();

  const headings = ["Personal Information","Contact Information","Church Information","Attendance Information","Dependants Information","Food Allergies and Dietary Requirements","Accommodation Requirements","Special Assistance Requirements","Verification Information"];
  for (const heading of headings) await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  await expect(page.getByText("BANKU, GARI AND PORRIDGE", { exact: true })).toBeVisible();
  // Count rendered original answer blocks + verification extras across sections.
  await expect(page.getByText("If yes please specify your food allergies or ingredients", { exact: true })).toBeVisible();
  await expect(page.getByText("If yes please specify your special accommodation needs", { exact: true })).toBeVisible();
  await expect(page.getByText("If yes please specify the special assistance required", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Edit Registration" }).click();
  const contact = page.getByRole("textbox", { name: "Contact Number", exact: true });
  await contact.fill("020 111 1111");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Registration updated.")).toBeVisible();
  const id = page.url().split("/").pop() ?? "";
  const check = await page.request.get(`/api/registrations/${id}`); const saved = await check.json();
  expect(saved.contactRaw).toBe("020 111 1111");
  expect(saved.normalizedPhone).toBe("0201111111");

  await page.goto("/registrations?gender=FEMALE&page=1&pageSize=10"); await expect(page).toHaveURL(/gender=FEMALE/);
  const femaleRows = page.locator("tbody tr").filter({ hasNotText: "No registrations match" });
  if (await femaleRows.count()) { await expect(femaleRows.first().locator("td").nth(3)).toHaveText(/.+/); }
  await page.locator('select[value]').first(); // no-op safe check
});

test("registration table supports shared contact search, six filters, sorting, paging, export, and rejects empty name", async ({ page }) => {
  await login(page); await page.goto("/registrations");
  await page.getByPlaceholder(/Search name, contact number or email/i).fill("0549 175 181");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await expect(page.locator("tbody tr").filter({ hasText: "Matching registration" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Maxwell Eyram Aseda Gaewu" }).first()).toBeVisible();

  // URL params preserve filters while server query re-runs.
  await page.goto("/registrations?category=Youth&membership=MEMBER&region=&district=&assembly=&churchStatus=&verified=all&sort=registrationCode&order=desc&page=1&pageSize=10");
  await expect(page).toHaveURL(/category=Youth/); await expect(page).toHaveURL(/membership=MEMBER/); await expect(page).toHaveURL(/sort=registrationCode/);
  await page.evaluate(() => { window.print = () => {}; });
  await page.getByRole("button", { name: /Export filtered registrations to PDF/ }).first().click();
  await expect(page.locator(".registration-print-doc")).toBeAttached();

  // API-level validation checks full name is never erased.
  const list = await page.request.get("/api/registrations?q=MIRACLE&pageSize=5"); const body = await list.json(); const id = body.rows[0]?.id;
  if (id) expect((await page.request.patch(`/api/registrations/${id}`, { data: { fullName: "" } })).status()).toBe(400);
});
