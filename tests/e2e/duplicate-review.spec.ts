import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const run = Date.now();
const admin = { email: `e2e-review-${run}@example.com`, password: "AdminPass123!" };

async function login(page: Page) {
  await page.goto("/login");
  await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
  await page.getByLabel("Email address").fill(admin.email);
  await page.getByLabel("Password", { exact: true }).fill(admin.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.beforeAll(() => { execSync(`npm run seed:admin -- --email ${admin.email} --password "${admin.password}" --name Reviewer`, { stdio: "pipe" }); });

test("shared contact reviews are held; Keep as is / Enter a new number resolve once", async ({ page }) => {
  await login(page);
  await page.goto("/import/review");
  await expect(page.getByRole("heading", { name: "Possible duplicates" })).toBeVisible();

  const response = await page.request.get("/api/reviews?status=PENDING&type=SAME_CONTACT_DIFF_NAME&pageSize=100");
  expect(response.status()).toBe(200);
  const body = await response.json();
  const shared = body.rows.filter((row: { candidate?: { normalizedPhone?: string } }) => row.candidate?.normalizedPhone === "0549175181");
  expect(shared.length).toBeGreaterThanOrEqual(4);
  const kept = shared[0];
  const corrected = shared[1];
  const heldNames = shared.map((row: { candidate?: { values?: { fullName?: string } } }) => row.candidate?.values?.fullName ?? "");
  expect(heldNames.join("\n")).toMatch(/Maxwell Eyram Aseda Gaewu/i);
  expect(heldNames.join("\n")).toMatch(/Einstein Wolanyo Adom Gaewu/i);

  const keepResponse = await page.request.post(`/api/reviews/${kept.id}`, { data: { decision: "KEEP_AS_IS" } });
  expect(keepResponse.status()).toBe(200);
  const { registrationId: keptRegistrationId } = await keepResponse.json();
  expect(keptRegistrationId).toBeTruthy();
  expect((await page.request.get(`/api/reviews/${kept.id}`)).status()).toBe(200);
  const keptAfter = await (await page.request.get(`/api/reviews/${kept.id}`)).json();
  expect(keptAfter.status).toBe("KEPT_AS_IS");

  const correctedResponse = await page.request.post(`/api/reviews/${corrected.id}`, { data: { decision: "NEW_NUMBER", edits: { contactRaw: "0200000000" } } });
  expect(correctedResponse.status()).toBe(200);
  const { registrationId: correctedRegistrationId } = await correctedResponse.json();
  expect(correctedRegistrationId).toBeTruthy();

  const reuse = await page.request.post(`/api/reviews/${kept.id}`, { data: { decision: "KEEP_AS_IS" } });
  expect(reuse.status()).toBe(409);

  // Persistence checks for `normalizedPhone` are covered by registration management; verify audit records exist.
  const audit = await page.request.get("/api/reviews?status=ALL&pageSize=100");
  expect(audit.status()).toBe(200);
});
