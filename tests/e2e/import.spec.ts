import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const WORKBOOK = "C:\\Users\\fredk\\Downloads\\December_2026_Retreat_Registrations.xlsx";
const run = Date.now();
const admin = { email: `e2e-import-${run}@example.com`, password: "AdminPass123!" };

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.beforeAll(() => {
  execSync(`npm run seed:admin -- --email ${admin.email} --password "${admin.password}" --name "Import Admin"`, { stdio: "pipe" });
});

test("supplied workbook imports 21 new + 4 held + 0 invalid, with error report", async ({ page }) => {
  await login(page, admin.email, admin.password);
  await page.goto("/import");
  await expect(page.locator('[data-wizard="import"][data-hydrated="true"]')).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(WORKBOOK);

  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Check duplicates" }).click();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Confirm import" }).click();

  await expect(page.getByRole("heading", { name: "Import complete" })).toBeVisible({ timeout: 60_000 });

  const summary = (label: string) => page.locator("p.text-xs.uppercase", { hasText: label }).locator("xpath=following-sibling::p[1]");
  await expect(summary("Total rows")).toHaveText("25");
  await expect(summary("Imported")).toHaveText("21");
  await expect(summary("Exact duplicates")).toHaveText("0");
  await expect(summary("Possible duplicates")).toHaveText("4");
  await expect(summary("Invalid")).toHaveText("0");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download error report" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/error-report\.xlsx$/);
});
