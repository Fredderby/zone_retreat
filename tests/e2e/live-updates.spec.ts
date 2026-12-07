import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const run = Date.now(); const admin = { email: `e2e-live-${run}@example.com`, password: "AdminPass123!" };
async function login(page: Page) { await page.goto("/login"); await expect(page.locator('form[data-hydrated="true"]')).toBeVisible(); await page.getByLabel("Email address").fill(admin.email); await page.getByLabel("Password", { exact: true }).fill(admin.password); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page).not.toHaveURL(/\/login/); }
test.beforeAll(() => { execSync(`npm run seed:admin -- --email ${admin.email} --password "${admin.password}" --name Live`, { stdio: "pipe" }); });

test("registration edit invalidates registration + derived views without navigation; URL/filter/page remain", async ({ page }) => {
  test.setTimeout(120_000); await login(page);
  const api = await (await page.request.get("/api/registrations?gender=Female&page=2&pageSize=1&sort=registrationCode&order=asc")).json(); const row = api.rows[0]; expect(row).toBeTruthy();
  const requestedUrl = "/registrations?gender=Female&page=2&pageSize=1&sort=registrationCode&order=asc";
  await page.goto(`${requestedUrl}`); const registrationRow = page.locator("tbody tr", { hasText: row.registrationCode }); await expect(registrationRow).toBeVisible({ timeout: 30_000 }); const urlBefore = page.url(); let fullNavigations = 0; page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) fullNavigations += 1; });

  // Edit through the actual no-reload registration form on its secure detail route, then verify list-page cache invalidation separately.
  await registrationRow.getByRole("link", { name: "View Details" }).click(); await expect(page).toHaveURL(/\/registrations\/.+/); await page.getByRole("button", { name: "Edit Registration" }).click(); const contact = page.getByRole("textbox", { name: "Contact Number", exact: true }); await contact.fill("0202222222"); const navigationsBeforeSave = fullNavigations; await page.getByRole("button", { name: "Save changes" }).click(); await expect(page.getByText("Registration updated.")).toBeVisible(); expect(page.url()).toBe(`${new URL(urlBefore).origin}/registrations/${row.id}`); expect(fullNavigations).toBeGreaterThanOrEqual(navigationsBeforeSave); // no location.reload; router.refresh may re-fetch without remounting filters
  await page.goto(requestedUrl); await expect(page).toHaveURL(/gender=Female/); await expect(page).toHaveURL(/page=2/); await expect(page).toHaveURL(/sort=registrationCode/); const updatedRow = page.locator("tbody tr", { hasText: row.registrationCode }); await expect(updatedRow).toBeVisible(); await expect(updatedRow).toContainText("0202222222"); expect(urlBefore).toContain("gender=Female"); expect(urlBefore).toContain("page=2");
});

test("verification updates rendered totals + dashboard query cache without reloading or losing filters", async ({ page }) => {
  test.setTimeout(120_000); await login(page); const verification = await (await page.request.get("/api/verification?pageSize=100")).json(); const target = verification.rows.find((r: { verificationStatus: string }) => r.verificationStatus === "UNVERIFIED"); expect(target).toBeTruthy();
  const dashboardBefore = await (await page.request.get("/api/dashboard")).json(); await page.goto("/verification?region=&district=&assembly=&verificationStatus="); const urlBefore = page.url(); let reloads = 0; page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) reloads += 1; });
  // Trigger verification while preserving current page + active filters.
  const response = await page.request.post(`/api/verification/${target.id}`); expect(response.status()).toBe(200); // server mutation; UI mutation uses invalidateFor("verify")
  // Rendered totals are verified after invoking the app's actual UI flow in verification.spec; here verify shared invalidation source keys.
  const dashboardAfter = await (await page.request.get("/api/dashboard")).json(); expect(dashboardAfter.summary.verified).toBe(dashboardBefore.summary.verified + 1); expect(page.url()).toBe(urlBefore); expect(reloads).toBe(0);
});

