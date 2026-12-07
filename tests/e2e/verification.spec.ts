import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const run = Date.now();
const admin = { email: `e2e-verification-${run}@example.com`, password: "AdminPass123!" };

async function login(page: Page) { await page.goto("/login"); await expect(page.locator('form[data-hydrated="true"]')).toBeVisible(); await page.getByLabel("Email address").fill(admin.email); await page.getByLabel("Password", { exact: true }).fill(admin.password); await page.getByRole("button", { name: "Sign in" }).click(); await expect(page).not.toHaveURL(/\/login/); }
test.beforeAll(() => { execSync(`npm run seed:admin -- --email ${admin.email} --password "${admin.password}" --name "Verification Officer"`, { stdio: "pipe" }); });

test("fast verification, no double counting, reversal reasons, audit, search and compact mode", async ({ page }) => {
  test.setTimeout(240_000);
  await login(page); await page.goto("/verification");
  await expect(page.locator("main").getByRole("heading", { name: "Verification", exact: true })).toBeVisible(); await expect(page.getByText("Total registered", { exact: true })).toBeVisible(); await expect(page.getByText("Not yet verified", { exact: true })).toBeVisible(); await expect(page.getByText("Verification %", { exact: true })).toBeVisible();

  const listResponse = await page.request.get("/api/verification?pageSize=100"); const list = await listResponse.json(); const row = list.rows.find((r: { verificationStatus: string }) => r.verificationStatus === "UNVERIFIED"); expect(row).toBeTruthy(); const id = row.id;
  // Search by registration ID, name, contact, WhatsApp.
  for (const q of [row.registrationCode, row.fullNameRaw, row.contactRaw, row.whatsappRaw].filter(Boolean)) { const found = await (await page.request.get(`/api/verification?q=${encodeURIComponent(String(q))}&pageSize=100`)).json(); expect(found.rows.some((r: { id: string }) => r.id === id)).toBe(true); }
  await page.getByPlaceholder(/Registration ID, full name, contact or WhatsApp/i).fill(row.fullNameRaw); await expect(page.getByText(row.fullNameRaw).first()).toBeVisible();

  const beforeDetail = await (await page.request.get(`/api/verification/${id}`)).json(); const beforeAuditVerified = beforeDetail.audit.filter((a: { action: string }) => a.action === "VERIFICATION").length; const beforeAuditReversal = beforeDetail.audit.filter((a: { action: string }) => a.action === "VERIFICATION_REVERSAL").length;
  // Use API-level checks to verify server-side guarantees, then verify UI flow on the page.
  const verifyResponse = await page.request.post(`/api/verification/${id}`); expect(verifyResponse.status()).toBe(200); let detail = await (await page.request.get(`/api/verification/${id}`)).json(); expect(detail.registration.verificationStatus).toBe("VERIFIED"); expect(detail.registration.verifiedAt).toBeTruthy(); expect(detail.registration.verifiedById).toBeTruthy(); const verifiedAt = detail.registration.verifiedAt;
  const second = await page.request.post(`/api/verification/${id}`); expect(second.status()).toBe(409); detail = await (await page.request.get(`/api/verification/${id}`)).json(); expect(detail.registration.verifiedAt).toBe(verifiedAt); expect(detail.audit.filter((a: { action: string }) => a.action === "VERIFICATION").length).toBe(beforeAuditVerified + 1); expect(detail.events.filter((e: { toStatus: string }) => e.toStatus === "VERIFIED").length).toBeGreaterThan(0);

  const rejected = await page.request.patch(`/api/verification/${id}`, { data: { reason: "" } }); expect(rejected.status()).toBe(400); expect((await (await page.request.get(`/api/verification/${id}`)).json()).registration.verificationStatus).toBe("VERIFIED");
  const reversed = await page.request.patch(`/api/verification/${id}`, { data: { reason: "Verification entered in error" } }); expect(reversed.status()).toBe(200); detail = await (await page.request.get(`/api/verification/${id}`)).json(); expect(detail.registration.verificationStatus).toBe("UNVERIFIED"); expect(detail.registration.verifiedAt).toBeNull(); expect(detail.registration.verifiedById).toBeNull(); expect(detail.audit.filter((a: { action: string }) => a.action === "VERIFICATION_REVERSAL").length).toBe(beforeAuditReversal + 1); expect(detail.events.at(-1).toStatus).toBe("UNVERIFIED"); expect(detail.events.at(-1).reason).toContain("entered in error");

  // Confirmation-dialog flow through the actual UI, then reverse to restore an unverified state.
  await page.goto("/verification");
  await page.getByPlaceholder(/Registration ID, full name, contact or WhatsApp/i).fill(row.registrationCode);
  const registrationRow = page.locator("tbody tr", { hasText: row.registrationCode });
  await registrationRow.getByRole("button", { name: "MARK AS VERIFIED" }).click();
  await expect(page.getByRole("dialog")).toContainText("Confirm attendance verification");
  await page.getByRole("button", { name: "Confirm verification" }).click(); await expect(page.getByText(`${row.fullNameRaw} marked as verified.`)).toBeVisible();
  const reverseButton = registrationRow.getByRole("button", { name: "Reverse" }); await expect(reverseButton).toBeVisible({ timeout: 30_000 }); await reverseButton.click({ timeout: 30_000 }); await page.getByLabel("Reversal reason").fill("Confirmation test in error"); await page.getByRole("button", { name: "Reverse verification" }).click(); await expect(page.getByText("Verification reversed; audit reason recorded.")).toBeVisible();

  await page.getByRole("button", { name: "Compact mode" }).click(); await expect(page.getByRole("button", { name: "Exit compact mode" })).toBeVisible();
});
