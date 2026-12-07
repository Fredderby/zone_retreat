import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const run = Date.now(); const password = "AdminPass123!";
const admin = { email: `e2e-diet-admin-${run}@example.com`, password };
const catering = { email: `e2e-diet-catering-${run}@example.com`, password };
const registrationOfficer = { email: `e2e-diet-officer-${run}@example.com`, password };

async function loginAs(page: Page, email: string, pw = password) { await page.goto("/login"); await expect(page.locator('form[data-hydrated="true"]')).toBeVisible(); await page.getByLabel("Email address").fill(email); await page.getByLabel("Password", { exact: true }).fill(pw); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page).not.toHaveURL(/\/login/); }
test.beforeAll(() => { execSync(`npm run seed:admin -- --email ${admin.email} --password "${admin.password}" --name DietAdmin`, { stdio: "pipe" }); });

test("tri-state dietary display, BANKU report, filters, summary, detail, export, sensitive RBAC", async ({ page }) => {
  test.setTimeout(240_000); await loginAs(page, admin.email);
  // Create two additional users through authorised admin APIs.
  expect((await page.request.post("/api/users", { data: { name: "Catering", email: catering.email, password, role: "CATERING_OFFICER" } })).status()).toBe(201);
  expect((await page.request.post("/api/users", { data: { name: "Registration", email: registrationOfficer.email, password, role: "REGISTRATION_OFFICER" } })).status()).toBe(201);

  const list = await (await page.request.get("/api/diet?pageSize=100")).json(); const rows = list.rows as { id: string; allergiesStatus: string; avoidanceStatus: string; accommodationStatus: string; assistanceStatus: string; allergensSpecified: string | null; regionGroupRaw: string | null; districtRaw: string | null; localAssemblyRaw: string | null; fullNameRaw: string }[];
  const banku = rows.find((r) => (r.allergensSpecified ?? "").toUpperCase().includes("BANKU, GARI AND PORRIDGE")); expect(banku).toBeTruthy();
  expect(banku?.allergiesStatus).toBe("REPORTED");
  const statuses = new Set(["REPORTED", "NONE_REPORTED", "UNKNOWN"]); expect(statuses.has(banku?.allergiesStatus ?? "")).toBe(true);
  const unknown = rows.find((r) => [r.allergiesStatus, r.avoidanceStatus, r.accommodationStatus, r.assistanceStatus].includes("UNKNOWN")); expect(unknown).toBeTruthy();
  expect(unknown?.allergiesStatus).not.toBe("NONE_REPORTED"); // blank/unclear never means confirmed no allergies

  const unknownList = await (await page.request.get("/api/diet?type=UNKNOWN&pageSize=100")).json(); expect(unknownList.rows.some((r: { id: string }) => r.id === unknown?.id)).toBe(true);
  const noneList = await (await page.request.get("/api/diet?type=NONE_REPORTED&pageSize=100")).json(); expect(noneList.rows.some((r: { id: string }) => r.id === unknown?.id)).toBe(false);

  if (unknown?.regionGroupRaw) { const region = await (await page.request.get(`/api/diet?region=${encodeURIComponent(unknown.regionGroupRaw)}&pageSize=100`)).json(); expect(region.rows.some((r: { id: string }) => r.id === unknown.id)).toBe(true); }
  if (unknown?.districtRaw) { const district = await (await page.request.get(`/api/diet?district=${encodeURIComponent(unknown.districtRaw)}&pageSize=100`)).json(); expect(district.rows.some((r: { id: string }) => r.id === unknown.id)).toBe(true); }
  if (unknown?.localAssemblyRaw) { const assembly = await (await page.request.get(`/api/diet?assembly=${encodeURIComponent(unknown.localAssemblyRaw)}&pageSize=100`)).json(); expect(assembly.rows.some((r: { id: string }) => r.id === unknown.id)).toBe(true); }
  const foodAllergyFiltered = await (await page.request.get("/api/diet?type=food_allergies&pageSize=100")).json(); expect(foodAllergyFiltered.rows.every((r: { allergiesStatus: string }) => r.allergiesStatus === "REPORTED")).toBe(true);

  const foodTotal = await (await page.request.get("/api/diet?type=food_allergies&pageSize=1")).json(); const dietaryTotal = await (await page.request.get("/api/diet?type=dietary_restrictions&pageSize=1")).json(); const accommodationTotal = await (await page.request.get("/api/diet?type=accommodation&pageSize=1")).json(); const assistanceTotal = await (await page.request.get("/api/diet?type=assistance&pageSize=1")).json();
  expect(list.summary.foodAllergies).toBe(foodTotal.total); expect(list.summary.dietaryRestrictions).toBe(dietaryTotal.total); expect(list.summary.accommodationNeeds).toBe(accommodationTotal.total); expect(list.summary.specialAssistance).toBe(assistanceTotal.total); expect(list.summary.foodAllergies).toBeGreaterThan(0); expect(list.summary.dietaryRestrictions).toBeGreaterThan(0);
  await page.goto("/special-diet"); await expect(page.locator("main").getByRole("heading", { name: "Special Diet" })).toBeVisible(); await expect(page.getByText("Participants reporting food allergies")).toBeVisible(); await expect(page.getByText("Participants with dietary restrictions")).toBeVisible(); await expect(page.getByText("Participants with accommodation needs")).toBeVisible(); await expect(page.getByText("Participants requiring special assistance")).toBeVisible(); await expect(page.getByText("Response missing or unclear").first()).toBeVisible();
  await page.getByPlaceholder(/Search name, registration ID or contact/i).fill("MIRACLE"); await expect(page.getByText("MIRACLE ADU ADJEI").first()).toBeVisible(); await expect(page.getByText("BANKU, GARI AND PORRIDGE").first()).toBeVisible(); const detailButton = page.locator("tbody tr", { hasText: "MIRACLE ADU ADJEI" }).getByRole("button", { name: "View Details" }); await detailButton.click(); await expect(page.getByRole("dialog")).toContainText("Full registration details"); await expect(page.getByText("Age Group")).toBeVisible(); await expect(page.getByText("BANKU, GARI AND PORRIDGE").first()).toBeVisible(); await page.keyboard.press("Escape");
  const downloadPromise = page.waitForEvent("download"); await page.getByRole("link", { name: "Export to Excel" }).click(); const download = await downloadPromise; expect(download.suggestedFilename()).toMatch(/special-diet-\d{4}-\d{2}-\d{2}\.xlsx$/);

  // Switch to CATERING_OFFICER.
  await page.context().clearCookies(); await loginAs(page, catering.email); expect((await page.request.get("/api/diet/export")).status()).toBe(200); await page.goto("/special-diet"); await expect(page.locator("main").getByRole("heading", { name: "Special Diet" })).toBeVisible();
  // Switch to REGISTRATION_OFFICER.
  await page.context().clearCookies(); await loginAs(page, registrationOfficer.email); expect((await page.request.get("/api/diet")).status()).toBe(403); expect((await page.request.get("/api/diet/export")).status()).toBe(403); await page.goto("/special-diet"); await expect(page.getByText(/do not have permission/i)).toBeVisible();
});
