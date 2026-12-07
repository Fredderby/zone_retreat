import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

const run = Date.now();
const admin = { email: `e2e-super-${run}@example.com`, password: "AdminPass123!" };
const target = { email: `e2e-target-${run}@example.com`, password: "InitialPass123!" };
const changedPassword = "ChangedPass123!";

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await expect(page.locator('form[data-hydrated="true"]')).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.beforeAll(() => {
  execSync(
    `npm run seed:admin -- --email ${admin.email} --password "${admin.password}" --name "E2E Super"`,
    { cwd: process.cwd(), stdio: "pipe" },
  );
});

test("super admin manages users and issues a single-use reset token", async ({ page }) => {
  await login(page, admin.email, admin.password);
  await expect(page).not.toHaveURL(/\/login/);

  const created = await page.request.post("/api/users", {
    data: { name: "E2E Target", email: target.email, password: target.password, role: "ADMIN" },
  });
  expect(created.status()).toBe(201);
  const user = await created.json();

  const changed = await page.request.patch(`/api/users/${user.id}`, { data: { role: "VIEWER" } });
  expect(changed.status()).toBe(200);

  const tokenResponse = await page.request.post("/api/users/reset-token", {
    data: { userId: user.id },
  });
  expect(tokenResponse.status()).toBe(200);
  const { token } = await tokenResponse.json();
  expect(token).toBeTruthy();

  await page.goto(`/reset-password?token=${encodeURIComponent(token)}`);
  await page.getByLabel("New password", { exact: true }).fill(changedPassword);
  await page.getByLabel("Confirm new password").fill(changedPassword);
  await page.getByRole("button", { name: "Reset password" }).click();
  await expect(page.getByText(/password has been reset/i)).toBeVisible();

  await page.context().clearCookies();
  await login(page, target.email, changedPassword);
  await expect(page).not.toHaveURL(/\/login/);

  await page.goto("/users");
  await expect(page).not.toHaveURL(/\/users/);
});

test("a reset token cannot be used twice", async ({ page }) => {
  await login(page, admin.email, admin.password);
  const list = await page.request.get("/api/users");
  const users = await list.json();
  const user = users.find((u: { email: string }) => u.email === target.email);
  const tokenResponse = await page.request.post("/api/users/reset-token", { data: { userId: user.id } });
  const { token } = await tokenResponse.json();

  const reset = await page.request.post("/api/auth/reset-password", {
    data: { token, password: "AnotherPass123!" },
  });
  expect(reset.status()).toBe(200);
  const reuse = await page.request.post("/api/auth/reset-password", {
    data: { token, password: "AnotherPass123!" },
  });
  expect(reuse.status()).toBe(400);
});
