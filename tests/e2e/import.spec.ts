import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const FIXTURE = join(process.cwd(), "tests", "fixtures", "new-form-responses.csv");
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

test("current form layout imports 2 valid rows, holds 1 invalid row, and reports it", async ({ page }) => {
  const suffix = String(run).slice(-7);
  const invalidRow = `1/12/2026 11:00:00,,,Female,26–40 years,020${suffix}4,,Tema,Community 1,Community 1,Tema,Member,Adult,Yes,Yes,,No,,No,,No,No,,No,`;
  const csv = readFileSync(FIXTURE, "utf8")
    .replace("Ada Mensah", `E2E Import Ada ${run}`)
    .replace("Kofi Boateng", `E2E Import Kofi ${run}`)
    .replace("ada@example.com", `e2e-import-ada-${run}@example.com`)
    .replace("kofi@example.com", `e2e-import-kofi-${run}@example.com`)
    .replace("0200000001", `020${suffix}1`)
    .replace("0200000002", `020${suffix}2`)
    .replace("0200000003", `020${suffix}3`) + invalidRow + "\n";

  await login(page, admin.email, admin.password);
  await page.goto("/import");
  await expect(page.locator('[data-wizard="import"][data-hydrated="true"]')).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ name: "retreat-import.csv", mimeType: "text/csv", buffer: Buffer.from(csv, "utf8") });

  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Check duplicates" }).click();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Confirm import" }).click();

  await expect(page.getByRole("heading", { name: "Import complete" })).toBeVisible({ timeout: 60_000 });

  const summary = (label: string) => page.locator("p.text-xs.uppercase", { hasText: label }).locator("xpath=following-sibling::p[1]");
  await expect(summary("Total rows")).toHaveText("3");
  await expect(summary("Imported")).toHaveText("2");
  await expect(summary("Exact duplicates")).toHaveText("0");
  await expect(summary("Possible duplicates")).toHaveText("0");
  await expect(summary("Invalid")).toHaveText("1");
  await expect(page.getByRole("link", { name: "Review possible duplicates" })).toHaveCount(0);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download error report" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/error-report\.xlsx$/);
});
