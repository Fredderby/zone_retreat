# December 2026 Retreat Registration System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete, MySQL-backed, role-protected registration management system described in the approved design spec.

**Architecture:** A single Next.js App Router application with route handlers, Prisma/MySQL, NextAuth credentials/JWT sessions, and TanStack Query for fine-grained live cache invalidation. Business logic lives in small `lib/` modules (normalise, import, analytics, backup, audit); UI in `components/features` over shadcn/ui primitives.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind, shadcn/ui, Lucide, Prisma, MySQL 8, NextAuth v4-style credentials + bcryptjs, TanStack Query, React Hook Form, Zod, Recharts, SheetJS, sonner, Vitest, Playwright, node-cron.

**Spec:** `docs/superpowers/specs/2026-12-07-retreat-registration-system-design.md`

## Global Constraints

- All 25 original workbook fields must be retained verbatim; blank answers must remain distinguishable from `"No"`.
- Source workbook: `C:\Users\fredk\Downloads\December_2026_Retreat_Registrations.xlsx` (sheet `Retreat Registrations`, 25 rows, 25 columns).
- Database credentials exist only in `.env` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `SECRET_KEY`); also accept `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`. Never hardcode, never ship to browser, never commit.
- Roles: `SUPER_ADMIN`, `ADMIN`, `REGISTRATION_OFFICER`, `CATERING_OFFICER`, `VIEWER`; permissions enforced server-side on every route/action.
- Duplicate rules A–E exactly as in spec §7; "same contact, different name" is held for **Keep as is / Enter a new number** — never auto-deleted.
- No paid APIs/services, no dummy data in production, no public registration.
- Storage directories (`storage/uploads`, `storage/backups`, `storage/reports`) are non-public and served only via authorised routes.
- Test results must be real commands with real output; no fabricated passes.
- Windows environment, PowerShell, Node 22, npm 10; prefer dedicated tools over shell where available.

## Review Focus

These failure modes are easy to miss and are pinned to tests in the owning tasks:

1. Five workbook rows share contact `0549 175 181` with different names → all five must be held as possible duplicates, not deduplicated by phone alone — pinned in Task 7 `detect.test.ts`.
2. A blank dietary answer must classify as `UNKNOWN`, never `NONE_REPORTED` ("no allergies") — pinned in Task 5 `normalize.test.ts` and Task 13 `diet.spec.ts`.
3. Re-uploading the same workbook or two simultaneous imports must not double-insert — pinned in Task 7 `detect.test.ts` (file hash + unique constraints).
4. Reversing a verification must not decrement counts twice and must always write an audit event — pinned in Task 12 `verification.spec.ts`.
5. A tampered/invalid backup must be rejected before any data is changed — pinned in Task 15 `backup-restore.spec.ts`.

---

### Task 1: Scaffold, environment, Prisma schema and migrations

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `tailwind.config.ts`, `eslint.config.mjs`, `.env.example`, `lib/db.ts`, `lib/env.ts`, `prisma/schema.prisma`, `prisma/migrations/0001_init/migration.sql`, `tests/unit/env.test.ts`
- Modify: `.gitignore` (keep existing exclusions)

**Interfaces:**
- Consumes: spec §2 environment values and §6 data model.
- Produces: `prisma` (PrismaClient singleton), `assertDatabaseConnection(): Promise<void>`, `getDatabaseUrl(): string` (accepts `DATABASE_URL` or builds it from `DB_*`), `parseEnv(raw: Record<string,string|undefined>): AppEnv`.

- [ ] **Step 1: Verify library versions/APIs before any config or install**
  Using Context7, confirm the current stable setup commands and config keys for Next.js App Router, Prisma with MySQL, NextAuth credentials, Tailwind, shadcn/ui, TanStack Query, Zod, SheetJS, Recharts, Vitest and Playwright. Record any version-specific choices in the task notes; do not guess APIs.

- [ ] **Step 2: Write the failing environment test**
  `tests/unit/env.test.ts`: `parseEnv` returns `{ databaseUrl: "mysql://admin:***@host:19944/retreat", nextAuthSecret, nextAuthUrl }` from `DB_*` keys, prefers `DATABASE_URL` when set, and falls back to `SECRET_KEY` for `nextAuthSecret` when `NEXTAUTH_SECRET` is absent; asserts returned object contains no `DB_PASSWORD` property.

- [ ] **Step 3: Run it to verify it fails**
  Run: `npx vitest run tests/unit/env.test.ts`
  Expected: FAIL — `lib/env.ts` not found.

- [ ] **Step 4: Scaffold without touching existing files**
  Run `npx create-next-app@latest` into a temporary `scaffold/` dir with TypeScript, Tailwind, App Router, ESLint, npm, no git; move generated config and `app/`, `components/`, `lib/` skeletons into repo root; delete `scaffold/`. Keep `.env`, `env/`, `docs/`, `.gitignore`, `.git` intact.

- [ ] **Step 5: Install dependencies from verified versions**
  Install: `prisma @prisma/client mysql2 next-auth bcryptjs @tanstack/react-query react-hook-form @hookform/resolvers zod recharts xlsx lucide-react sonner clsx tailwind-merge class-variance-authority @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-select @radix-ui/react-slot date-fns node-cron`; dev: `vitest @vitejs/plugin-react jsdom @testing-library/react @playwright/test tsx @types/bcryptjs @types/node-cron`.

- [ ] **Step 6: Implement `lib/env.ts` and `lib/db.ts`**
  `parseEnv` as tested (including `SECRET_KEY` → `nextAuthSecret` fallback); `getDatabaseUrl()` reads `.env` through Next's `process.env`; `assertDatabaseConnection()` runs `SELECT 1` with Prisma and throws a descriptive error. `prisma` is a module-level singleton that reuses `globalThis.prisma` in development.

- [ ] **Step 7: Write the full Prisma schema**
  Models: `User`, `PasswordResetToken`, `LoginAttempt`, `Registration`, `ImportBatch`, `ImportedRow`, `DuplicateReview`, `VerificationEvent`, `AuditLog`, `BackupRecord`, `AppSetting`, with exactly the fields and enums from spec §6. Enums: `UserRole`, `Gender`, `AttendanceIntention`, `AttendanceMode`, `ChurchStatus`, `TriState`, `VerificationStatus`, `ImportBatchStatus`, `RowOutcome`, `ReviewType`, `ReviewStatus`, `BackupStatus`, `BackupType`. Unique `(normalizedName, normalizedPhone)`, unique `(importBatchId, sourceRowIndex)`, index `fileHash`; add indexes listed in spec §6. Relations and cascade rules only where spec requires (never cascade-delete registrations).

- [ ] **Step 8: Create and apply the initial migration non-destructively**
  Run `npx prisma migrate dev --name init --schema prisma/schema.prisma` against the `retreat` schema; verify `prisma migrate status` is up to date and no existing rows are dropped. Run `npm run db:check` (script calling `assertDatabaseConnection`) and confirm a success line.

- [ ] **Step 9: Write `.env.example`**
  Exactly:
  ```
  DATABASE_URL="mysql://USERNAME:PASSWORD@HOST:3306/DATABASE_NAME"
  NEXTAUTH_SECRET="GENERATE_A_SECURE_SECRET"
  NEXTAUTH_URL="http://localhost:3000"
  DB_HOST="HOST"
  DB_PORT="3306"
  DB_USER="USERNAME"
  DB_PASSWORD="PASSWORD"
  DB_NAME="retreat"
  SECRET_KEY="GENERATE_A_SECURE_SECRET"
  CRON_SECRET="GENERATE_A_SECURE_SECRET"
  SEED_ADMIN_EMAIL="admin@example.com"
  SEED_ADMIN_PASSWORD="CHANGE_ME"
  SEED_ADMIN_NAME="Super Admin"
  ```
  No real values.

- [ ] **Step 10: Run tests and commit**
  Run: `npx vitest run tests/unit/env.test.ts` → PASS. Commit: `git add . && git commit -m "feat: scaffold app, environment config and Prisma schema"`.

### Task 2: Authentication, RBAC and login UI

**Files:**
- Create: `lib/auth.ts`, `lib/rbac.ts`, `lib/rate-limit.ts`, `lib/audit.ts`, `app/api/auth/[...nextauth]/route.ts`, `middleware.ts`, `app/(auth)/login/page.tsx`, `app/(auth)/layout.tsx`, `components/features/login-form.tsx`, `tests/unit/rbac.test.ts`

**Interfaces:**
- Consumes: `prisma`, `assertDatabaseConnection`, `parseEnv` (Task 1).
- Produces: `authOptions`, `getSessionUser(): Promise<SessionUser|null>`, `requireUser(): Promise<SessionUser>`, `requirePermission(p: Permission): Promise<SessionUser>`, `PERMISSIONS: Record<UserRole, Permission[]>`, `logAudit(input: AuditInput): Promise<void>`, `checkLoginRate(identity: string): Promise<boolean>`.

- [ ] **Step 1: Write the failing RBAC test**
  `tests/unit/rbac.test.ts`: `PERMISSIONS.SUPER_ADMIN` contains every key in `ALL_PERMISSIONS`; `PERMISSIONS.REGISTRATION_OFFICER` includes `verification:write` but excludes `backups:write`; `PERMISSIONS.CATERING_OFFICER` includes `diet:export` but excludes `registrations:write`; `PERMISSIONS.VIEWER` includes `dashboard:read` only with `analytics:read`.
  Permission keys exactly: `dashboard:read`, `registrations:read`, `registrations:write`, `import:write`, `analytics:read`, `analytics:export`, `verification:read`, `verification:write`, `verification:reverse`, `diet:read`, `diet:export`, `backups:read`, `backups:write`, `backups:restore`, `users:read`, `users:write`, `audit:read`, `settings:write`.

- [ ] **Step 2: Run it to verify it fails**
  Run: `npx vitest run tests/unit/rbac.test.ts` → FAIL (module missing).

- [ ] **Step 3: Implement `lib/rbac.ts`, `lib/audit.ts`, `lib/rate-limit.ts`**
  `ALL_PERMISSIONS` as the 18 keys above; matrix per spec §8 with ADMIN granted registrations/import/analytics/verification/diet-read/audit-read, REGISTRATION_OFFICER granted dashboard/registrations-read/verification-read+write, CATERING_OFFICER granted dashboard/diet-read+export, VIEWER granted dashboard+analytics read. `requirePermission` resolves the role by querying `User` from the session user id (so role changes apply immediately) and throws `ForbiddenError` otherwise. `logAudit` inserts into `AuditLog` with user, action, entity, details, ip, userAgent. `checkLoginRate` counts failed `LoginAttempt` rows for identity/IP in the last 15 minutes and blocks at 10.

- [ ] **Step 4: Implement NextAuth credentials provider**
  `lib/auth.ts`: `session.strategy='jwt'`, credentials `email`/`password`, bcryptjs `compare`, `User.active` check, JWT carries only `id`/`email`, `session` callback attaches `id`; `authorize` writes a `LoginAttempt` row and an audit event for both success and failure. Route handler in `app/api/auth/[...nextauth]/route.ts`. `middleware.ts` redirects unauthenticated `/dashboard/*` and API mutation routes (except auth/cron) to `/login`.

- [ ] **Step 5: Build the login page**
  Left branding panel "DECEMBER 2026 RETREAT / Registration & Management Portal", right elevated card; username/email + password fields, password visibility toggle, remember-me checkbox, clear error alerts, loading indicator; at ≤768px the card moves below branding with no horizontal scroll. Forgot-password link opens a dialog explaining the admin-issued reset token. Use React Hook Form + Zod.

- [ ] **Step 6: Run tests and commit**
  Run: `npx vitest run tests/unit/rbac.test.ts` → PASS; `npx tsc --noEmit` → PASS. Commit: `feat: add authentication, RBAC and login page`.

### Task 3: SUPER_ADMIN bootstrap, user management and reset tokens

**Files:**
- Create: `scripts/seed-admin.ts`, `app/(dashboard)/users/page.tsx`, `app/api/users/route.ts`, `app/api/users/[id]/route.ts`, `app/api/users/reset-token/route.ts`, `app/api/auth/reset-password/route.ts`, `components/features/users/*`, `tests/e2e/users.spec.ts`

**Interfaces:**
- Consumes: `requirePermission`, `PERMISSIONS`, `logAudit`, `prisma`.
- Produces: `seedAdmin(): Promise<void>` (idempotent), `issueResetToken(userId: string, actorId: string): Promise<{token: string}>`, `resetPassword(token: string, newPassword: string): Promise<void>`.

- [ ] **Step 1: Write the failing E2E test**
  `tests/e2e/users.spec.ts`: as SUPER_ADMIN, create an `ADMIN` user, change its role to `VIEWER`, issue a reset token, complete reset, then log in with the new password; a VIEWER session cannot open `/users` (redirect/403). Seed via `npm run seed:admin` in `beforeAll`.

- [ ] **Step 2: Run it to verify it fails**
  Run: `npx playwright test tests/e2e/users.spec.ts` → FAIL (CLI/script missing).

- [ ] **Step 3: Implement bootstrap and user APIs**
  `scripts/seed-admin.ts` reads `SEED_ADMIN_*` (or `--email/--password/--name` flags for CI), hashes with bcryptjs, upserts by email, exits with setup instructions if email/password missing, never prints the password; add `npm run seed:admin`. The current `.env` does not yet contain `SEED_ADMIN_*`, so the README instructs the operator to add them locally (or pass flags); Playwright config supplies test values via flags. User APIs require `users:read/write`; role changes are audited and deactivation revokes access on next request. Reset tokens: 32-byte random token, SHA-256 hash stored, 30-minute expiry, single use, audited.

- [ ] **Step 4: Build the Users page**
  Table with name/email/role/status/last login/actions; create-user dialog with role select; role-change confirmation; reset-token dialog showing the one-time token with a copy button and warning; deactivate action with confirmation.

- [ ] **Step 5: Run test and commit**
  Run: `npx playwright test tests/e2e/users.spec.ts` → PASS. Commit: `feat: user management and password reset tokens`.

### Task 4: Application shell, shadcn/ui and navigation

**Files:**
- Create: `app/layout.tsx` (modify), `app/(dashboard)/layout.tsx`, `app/globals.css` (modify), `components/ui/*`, `components/layout/sidebar.tsx`, `components/layout/topbar.tsx`, `components/layout/mobile-nav.tsx`, `lib/utils.ts`, `components/providers.tsx`, `app/not-found.tsx`, `app/loading.tsx`

**Interfaces:**
- Consumes: `getSessionUser`, `PERMISSIONS` (Task 2).
- Produces: `AppShell`, `Sidebar`, `NavItem[]`, TanStack `QueryClientProvider` with default stale time 30 s, sonner `Toaster`.

- [ ] **Step 1: Initialise shadcn/ui and the design tokens**
  Run the verified shadcn `init` command; add `button, card, input, label, badge, table, dialog, select, dropdown-menu, skeleton, tabs, alert, toast/sonner, checkbox, separator, avatar, sheet, tooltip, pagination`. Define navy/royal-blue/light-blue palette and light-grey background in `globals.css`; all radii/shadows consistent.

- [ ] **Step 2: Build the persistent shell**
  Sidebar with the eight required nav items (Dashboard, Registrations, Analytics, Verification, Special Diet, Backup & Restore, User Management, Settings) in that order, Lucide icons, active indicator, collapsible state persisted in `localStorage`, role-based item visibility, user profile + logout at the bottom. Mobile: hamburger with slide-out sheet; ≤768px no horizontal scroll. Topbar shows page title, breadcrumb and quick actions.

- [ ] **Step 3: Add providers and loading states**
  `components/providers.tsx` wraps `QueryClientProvider` + `Toaster`; `app/loading.tsx` skeleton; per-page skeletons reused later.

- [ ] **Step 4: Verify and commit**
  Run `npx tsc --noEmit` and `npm run build` → PASS; commit `feat: app shell and navigation`.

### Task 5: Normalisation library

**Files:**
- Create: `lib/normalize.ts`, `tests/unit/normalize.test.ts`

**Interfaces:**
- Consumes: spec §7.
- Produces: `normalizeName(v: unknown): string`, `normalizePhone(v: unknown): string | null`, `normalizeHeader(v: string): FieldKey | null`, `normalizeAgeGroup(v: string): string`, `parseTimestamp(v: string): Date | null`, `classifyTristate(v: unknown): TriState`, `FIELD_KEYS: readonly FieldKey[]`.

- [ ] **Step 1: Write the failing tests with exact workbook values**
  `tests/unit/normalize.test.ts` asserts:
  - `normalizePhone('+233 549 175 181') === '0549175181'`; `normalizePhone('0549 175 181') === '0549175181'`; `normalizePhone('(024) 401-9196') === '0244019196'`; `normalizePhone('') === null`.
  - `normalizeName('  MIRACLE   ADU ADJEI ') === 'miracle adu adjei'`.
  - `normalizeHeader('1. Full Name') === 'fullName'`; `normalizeHeader('25. If yes please specify the special assistance required') === 'assistanceDetails'`; `normalizeHeader('Unexpected') === null`.
  - `normalizeAgeGroup('41–60 years') === '41-60 years'`.
  - `parseTimestamp('12/3/2026 20:50:26')` has year 2026, month 11, day 3.
  - `classifyTristate('') === 'UNKNOWN'`; `classifyTristate('No') === 'NONE_REPORTED'`; `classifyTristate('N/A') === 'UNKNOWN'`; `classifyTristate('BANKU, GARI AND PORRIDGE') === 'REPORTED'`.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx vitest run tests/unit/normalize.test.ts` → FAIL.

- [ ] **Step 3: Implement `lib/normalize.ts`**
  NFKC + lowercase + collapse whitespace for names; digits-only phone with `+233`/`233` → `0…` and null for empty; alias map for all 25 headers (strip leading `\d+\.\s*`, lower-case, match known variants including WhatsApp/accommodation/assistance long headers); tri-state returns `UNKNOWN` for empty/`N/A`/`none given`, `NONE_REPORTED` only for explicit no/negative, otherwise `REPORTED`. `FIELD_KEYS` is exactly: `timestamp, email, fullName, gender, ageGroup, contactNumber, whatsappNumber, residentialArea, localAssembly, district, regionGroup, departmentUnit, churchStatus, intention, attendanceMode, partialAttendanceDays, hasDependants, dependantsCount, allergies, allergensSpecified, avoidances, accommodation, accommodationDetails, assistance, assistanceDetails`.

- [ ] **Step 4: Run and commit**
  Run: `npx vitest run tests/unit/normalize.test.ts` → PASS. Commit: `feat: name, phone and header normalisation`.

### Task 6: Workbook parsing, validation and import preview wizard

**Files:**
- Create: `lib/import/parse.ts`, `lib/import/validate.ts`, `app/api/import/preview/route.ts`, `app/(dashboard)/import/page.tsx`, `components/features/import/import-wizard.tsx`, `components/features/import/preview-table.tsx`, `tests/unit/import-map.test.ts`

**Interfaces:**
- Consumes: `normalizeHeader`, `FIELD_KEYS`, `classifyTristate` (Task 5), `requirePermission` (Task 2).
- Produces: `parseWorkbook(file: Buffer, filename: string): ParsedWorkbook` where `ParsedWorkbook = { sheetName: string; headers: string[]; rows: RawRow[]; totalRows: number; fileHash: string }`, `RawRow = { index: number; values: Record<FieldKey, string> }`; `validateRows(rows: RawRow[]): RowValidation[]` where `RowValidation = { index: number; errors: string[] }`; `InvalidWorkbookError` with `code`.

- [ ] **Step 1: Write the failing mapping test**
  `tests/unit/import-map.test.ts` reads the real workbook from `C:\Users\fredk\Downloads\December_2026_Retreat_Registrations.xlsx` with `xlsx`, asserts `parseWorkbook` returns `sheetName === 'Retreat Registrations'`, `totalRows === 25`, all 25 `FIELD_KEYS` mapped (no `null` headers), first row `fullName === 'Jerry Adjin-Tettey'`, and a `contactNumber` of `0244019196`; a buffer of random bytes throws `InvalidWorkbookError` with code `BAD_FORMAT`.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx vitest run tests/unit/import-map.test.ts` → FAIL.

- [ ] **Step 3: Implement parsing and validation**
  `parseWorkbook` checks ≤10 MB and magic bytes (`.xlsx` `PK\x03\x04`, `.xls` `\xD0\xCF\x11\xE0`, `.csv` valid UTF-8), reads with SheetJS, maps headers via `normalizeHeader`, computes SHA-256, returns raw strings unmodified. `validateRows` requires non-empty full name, validates email shape when present, keeps missing contact as a review condition rather than an error, and collects all errors.

- [ ] **Step 4: Implement preview API and wizard UI**
  `POST /api/import/preview` requires `import:write`, accepts `multipart/form-data`, stores the original in `storage/uploads/<hash>.<ext>`, returns parsed preview (first 10 rows), mapped-column list, validation counts, file hash and a temporary `previewToken` (DB row in `ImportBatch` with status `PREVIEW`). Wizard steps: Select → Preview → Column validation → Duplicate check → Confirm → Summary; progress indicator, drag-drop, invalid-file error state.

- [ ] **Step 5: Run and commit**
  Run: `npx vitest run tests/unit/import-map.test.ts` → PASS; commit `feat: workbook parsing, validation and preview wizard`.

### Task 7: Duplicate detection, transactional commit and import summary

**Files:**
- Create: `lib/import/detect.ts`, `lib/import/commit.ts`, `app/api/import/route.ts`, `app/api/import/[id]/report/route.ts`, `tests/unit/detect.test.ts`, `tests/e2e/import.spec.ts`

**Interfaces:**
- Consumes: `parseWorkbook`, `validateRows`, `normalizeName`, `normalizePhone` (Tasks 5–6), `prisma`, `logAudit`.
- Produces: `classifyRow(candidate: NormalizedRow, index: DuplicateIndex): Classification` with `Classification = { outcome: 'INSERT'|'EXACT_DUPLICATE'|'HOLD'; reviewType?: ReviewType; existingRegistrationId?: string }`; `commitImport(batchId: string, actorId: string): Promise<ImportSummary>`; `DuplicateIndex` built from existing registrations.

- [ ] **Step 1: Write the failing duplicate tests (including Review Focus #1 and #3)**
  `tests/unit/detect.test.ts` asserts:
  - Five candidates in one batch with distinct names and phone `0549175181`, starting from an empty database: the first classifies `INSERT` and the next four classify `HOLD` with `reviewType='SAME_CONTACT_DIFF_NAME'` (the detection index updates as each row is committed within the transaction); never an `EXACT_DUPLICATE` based on phone alone.
  - Same normalised name + phone as existing → `EXACT_DUPLICATE`.
  - Same name, different phone → `HOLD`/`SAME_NAME_DIFF_CONTACT`.
  - Missing contact → `HOLD`/`MISSING_CONTACT`.
  - Two `commitImport` calls for the same `fileHash` produce one set of registrations; simulated parallel commits do not violate unique constraints.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx vitest run tests/unit/detect.test.ts` → FAIL.

- [ ] **Step 3: Implement detection and commit**
  `detect.ts` builds a mutable `{byNamePhone, byPhone, byName}` index from existing registrations and classifies per spec §7 rules A–E. `commit.ts` runs in `prisma.$transaction`: re-check duplicates inside the transaction, create registrations with all 25 raw + derived fields, add each inserted row to the in-transaction index so later rows in the same file see it, create `ImportedRow` outcomes, create `DuplicateReview` rows (candidate JSON) for holds, set batch totals and status `COMPLETED`, audit the import. Unique `(normalizedName, normalizedPhone)` and `(importBatchId, sourceRowIndex)` enforce idempotency; catch P2002 as "already imported".

- [ ] **Step 4: Implement import/confirm API, summary and error report**
  `POST /api/import` confirms `batchId`; `GET /api/import/[id]/report` streams an `.xlsx` error report (row, field, message) via authorised route. Summary card shows total rows, imported, exact duplicates skipped, possible duplicates, invalid, date and admin.

- [ ] **Step 5: Write and run the E2E import test**
  `tests/e2e/import.spec.ts`: SUPER_ADMIN uploads the supplied workbook, confirms, and the UI shows 25 total / 21 inserted / 0 exact duplicates / 4 held (the four extra people sharing `0549 175 181`) / 0 invalid; an error report downloads; re-uploading the same file reports "already imported".

- [ ] **Step 6: Run tests and commit**
  Run: `npx vitest run tests/unit/detect.test.ts` and `npx playwright test tests/e2e/import.spec.ts` → PASS. Commit: `feat: duplicate detection and transactional import`.

### Task 8: Duplicate review queue and resolution

**Files:**
- Create: `app/(dashboard)/import/review/page.tsx`, `app/api/reviews/[id]/route.ts`, `components/features/import/duplicate-review.tsx`, `tests/e2e/duplicate-review.spec.ts`

**Interfaces:**
- Consumes: `DuplicateReview`, `requirePermission`, `logAudit` (Tasks 2, 7).
- Produces: `resolveReview(id: string, decision: 'KEEP_AS_IS'|'NEW_NUMBER', actorId: string, edits?: { fullNameRaw?: string; contactRaw?: string; whatsappRaw?: string }): Promise<{ registrationId: string }>`.

- [ ] **Step 1: Write the failing E2E test for the user's explicit case**
  `tests/e2e/duplicate-review.spec.ts`: after import, the review queue shows four held rows sharing `0549 175 181`; resolving one with `KEEP_AS_IS` creates a registration with that contact and status `KEPT_AS_IS`; resolving another with `NEW_NUMBER` and `0200000000` creates a registration with `normalizedPhone='0200000000'`; a second resolution attempt on the same review returns 409; both actions appear in the audit log.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx playwright test tests/e2e/duplicate-review.spec.ts` → FAIL.

- [ ] **Step 3: Implement the resolution API**
  Transaction: re-read review with `status=PENDING`, create registration from `candidateJson` (applying `edits` and recomputing normalised fields), mark review resolved with actor/time/notes, log audit. Return 409 if already resolved. Never delete or overwrite an existing registration.

- [ ] **Step 4: Build the review UI**
  Side-by-side candidate vs existing record, type badge, all 25 candidate fields expandable, decision dialog with "Keep as is" and "Enter a new number" (editable name/contact/WhatsApp, Zod validated), confirmation + toast, filter by type/status, server-side pagination.

- [ ] **Step 5: Run and commit**
  Run: `npx playwright test tests/e2e/duplicate-review.spec.ts` → PASS. Commit: `feat: duplicate review queue and resolution`.

### Task 9: Registration management, detail view, edit and export

**Files:**
- Create: `app/api/registrations/route.ts`, `app/api/registrations/[id]/route.ts`, `app/api/registrations/export/route.ts`, `app/(dashboard)/registrations/page.tsx`, `app/(dashboard)/registrations/[id]/page.tsx`, `components/features/registrations/registration-table.tsx`, `components/features/registrations/registration-detail.tsx`, `components/features/registrations/registration-form.tsx`, `lib/validation/registration.ts`, `tests/unit/registration-query.test.ts`, `tests/e2e/registrations.spec.ts`

**Interfaces:**
- Consumes: `prisma`, `requirePermission`, `logAudit` (Tasks 1–2).
- Produces: `ListParams` = `{ q?, gender?, ageGroup?, region?, district?, assembly?, churchStatus?, verified?: 'all'|'verified'|'unverified', sort?: string, order?: 'asc'|'desc', page?: number, pageSize?: number }`; `listRegistrations(p: ListParams): Promise<{rows: RegistrationRow[]; total: number; page: number; pageSize: number}>`; `updateRegistration(id: string, input: RegistrationEditInput, actorId: string): Promise<RegistrationRow>`.

- [ ] **Step 1: Write failing query tests**
  `tests/unit/registration-query.test.ts`: search by name/contact/email matches case-insensitively; each filter narrows results; sort by `registrationCode` desc; `page=2&pageSize=10` returns rows 11–20 with correct `total`; export builder receives only filtered rows.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx vitest run tests/unit/registration-query.test.ts` → FAIL.

- [ ] **Step 3: Implement API and validation**
  `GET /api/registrations` parses Zod `ListParams`, builds Prisma `where`/`orderBy`, uses `findMany` + `count`, returns JSON; `PATCH /api/registrations/[id]` requires `registrations:write`, validates with `registrationEditSchema` (Zod), recomputes normalised fields only for edited columns, audits. `GET /api/registrations/export` uses the same `where` and streams an `.xlsx` of filtered rows.

- [ ] **Step 4: Build table, detail and edit UI**
  Columns per spec §6; debounced search (name/contact/email), six filter selects, sortable headers, server-side pagination; name opens drawer/route showing all 25 raw fields in the 9 specified sections plus verification info; Edit opens validated form with save/cancel and optimistic row update.

- [ ] **Step 5: Write and run the E2E test**
  `tests/e2e/registrations.spec.ts`: detail shows all 25 original answers including allergens `BANKU, GARI AND PORRIDGE`; search `0549175181` finds the family rows; gender filter returns 13 female / 12 male on the untouched workbook; edit changes a contact and audit records it; export downloads.

- [ ] **Step 6: Run and commit**
  Run: `npx vitest run tests/unit/registration-query.test.ts` and `npx playwright test tests/e2e/registrations.spec.ts` → PASS. Commit: `feat: registration management, detail and export`.

### Task 10: Dashboard with real aggregate queries

**Files:**
- Create: `lib/analytics/dashboard.ts`, `app/api/dashboard/route.ts`, `app/(dashboard)/dashboard/page.tsx`, `components/features/dashboard/stat-card.tsx`, `components/features/dashboard/charts.tsx`, `components/features/dashboard/recent-registrations.tsx`, `tests/unit/dashboard.test.ts`

**Interfaces:**
- Consumes: `prisma` (Task 1), TanStack Query keys (Task 4).
- Produces: `getDashboardSummary(): Promise<DashboardSummary>` with keys `total, verified, pendingVerification, male, female, fullAttendance, partialAttendance, withDependants, dietaryRequirements, accommodationRequests, assistanceRequests` and `percentages`; `getDashboardCharts(): Promise<DashboardCharts>` with `byRegion, byGender, byAgeGroup, byChurchStatus, byAssembly, attendanceSplit, dailyTrend`.

- [ ] **Step 1: Write failing aggregation tests**
  `tests/unit/dashboard.test.ts` with a seeded fixture set: all 11 summary values match counts computed from fixtures; `male + female <= total`; `verified + pendingVerification === total`; `attendanceSplit.full + partial` equals the corresponding intention counts; `dailyTrend` buckets by `submittedAt` date ascending.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx vitest run tests/unit/dashboard.test.ts` → FAIL.

- [ ] **Step 3: Implement aggregate queries and API**
  Use Prisma `groupBy`/`count` with indexes; derive dietary/accommodation/assistance from status enums `REPORTED`; percentages guard division by zero and round to 1 decimal. `GET /api/dashboard` requires `dashboard:read`.

- [ ] **Step 4: Build UI**
  11 stat cards with icons, deltas/percentages where meaningful; seven Recharts visualisations (bar for region/age/assembly/status, pie for gender and attendance split, line/area for daily trend); recent registrations list with links; skeleton loading and empty states.

- [ ] **Step 5: Run and commit**
  Run: `npx vitest run tests/unit/dashboard.test.ts` → PASS; commit `feat: dashboard with database-driven metrics and charts`.

### Task 11: Analytics module and Excel reports

**Files:**
- Create: `lib/analytics/breakdowns.ts`, `app/api/analytics/route.ts`, `app/api/analytics/export/route.ts`, `app/(dashboard)/analytics/page.tsx`, `components/features/analytics/*`, `tests/unit/analytics.test.ts`

**Interfaces:**
- Consumes: `getDashboardCharts` patterns, `ListParams` filtering style (Tasks 9–10).
- Produces: `AnalyticsFilters` = `{ region?, district?, gender?, ageGroup?, intention? }`; `getAnalytics(filters: AnalyticsFilters): Promise<AnalyticsReport>` containing the 12 categories from spec §8; `buildAnalyticsWorkbook(report: AnalyticsReport): Buffer`.

- [ ] **Step 1: Write failing tests**
  `tests/unit/analytics.test.ts`: all 12 report sections exist and sum to the filtered total; filtering by region and gender changes counts consistently; pastor/minister vs church-worker totals equal total where status is known; workbook buffer is a valid xlsx with one sheet per category.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx vitest run tests/unit/analytics.test.ts` → FAIL.

- [ ] **Step 3: Implement breakdowns, API and export**
  Group queries over normalised fields; keep raw labels for display; `GET /api/analytics` requires `analytics:read`; `GET /api/analytics/export` requires `analytics:export` and returns the workbook.

- [ ] **Step 4: Build analytics UI**
  Five filter controls, sectioned tables/charts for all categories, totals, download button, skeletons/empty states.

- [ ] **Step 5: Run and commit**
  Run: `npx vitest run tests/unit/analytics.test.ts` → PASS; commit `feat: analytics breakdowns and Excel reports`.

### Task 12: Verification module (fast entrance workflow)

**Files:**
- Create: `app/api/verification/route.ts`, `app/api/verification/[id]/route.ts`, `app/(dashboard)/verification/page.tsx`, `components/features/verification/verification-table.tsx`, `components/features/verification/compact-verification.tsx`, `tests/e2e/verification.spec.ts`

**Interfaces:**
- Consumes: `prisma`, `requirePermission`, `logAudit` (Tasks 1–2).
- Produces: `markVerified(id: string, actorId: string): Promise<{ok: boolean; reason?: string}>`, `reverseVerification(id: string, reason: string, actorId: string): Promise<void>`.

- [ ] **Step 1: Write failing E2E test including Review Focus #4**
  `tests/e2e/verification.spec.ts`: totals show 0 verified / 25 unverified / 0%; search by registration ID, full name, contact and WhatsApp each finds the right row; MARK AS VERIFIED with confirmation sets status, `verifiedAt`, `verifiedById`; a second mark is rejected and leaves the timestamp unchanged; reversal requires a non-empty reason, restores `UNVERIFIED`, and creates exactly one `VerificationEvent` plus one `AuditLog` row per action (verify and reverse), each carrying the officer's identity.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx playwright test tests/e2e/verification.spec.ts` → FAIL.

- [ ] **Step 3: Implement verification APIs**
  `markVerified` uses `updateMany({ where: { id, verificationStatus: 'UNVERIFIED' }, data: { verificationStatus: 'VERIFIED', verifiedAt: new Date(), verifiedById: actorId } })` and returns `ok: count === 1`; writes `VerificationEvent` and audit only when count is 1. `reverseVerification` validates reason length ≥ 5, writes event with `toStatus: 'UNVERIFIED'` and audit in one transaction. GET list requires `verification:read`, POST requires `verification:write`, reversal requires `verification:reverse`.

- [ ] **Step 4: Build UI and compact mode**
  Four summary cards, search box (ID/name/contact/WhatsApp), region/district/assembly/status filters, prominent MARK AS VERIFIED button with confirmation dialog, toast on success/error, reversal dialog with mandatory reason; a "Compact mode" toggle with large touch targets and simplified table for tablets/phones.

- [ ] **Step 5: Run and commit**
  Run: `npx playwright test tests/e2e/verification.spec.ts` → PASS; commit `feat: verification workflow and reversal audit`.

### Task 13: Special Diet module

**Files:**
- Create: `app/api/diet/route.ts`, `app/api/diet/export/route.ts`, `app/(dashboard)/special-diet/page.tsx`, `components/features/diet/diet-table.tsx`, `components/features/diet/diet-detail.tsx`, `tests/e2e/diet.spec.ts`

**Interfaces:**
- Consumes: `classifyTristate`, `listRegistrations` filtering style (Tasks 5, 9).
- Produces: `listDietRegistrations(p: DietListParams): Promise<{rows: DietRow[]; total: number}>`; `dietLabel(status: TriState): string` with exact labels `NONE_REPORTED -> 'No reported dietary requirements'`, `REPORTED -> 'Dietary requirements reported'`, `UNKNOWN -> 'Response missing or unclear'`.

- [ ] **Step 1: Write failing E2E test including Review Focus #2**
  `tests/e2e/diet.spec.ts`: a row with blank allergy answer appears with label "Response missing or unclear" and is NOT counted in "No reported dietary requirements"; the workbook row with `BANKU, GARI AND PORRIDGE` appears as reported; four summary cards match enum counts; region/district/assembly/type filters work; a CATERING_OFFICER can export but a REGISTRATION_OFFICER receives 403.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx playwright test tests/e2e/diet.spec.ts` → FAIL.

- [ ] **Step 3: Implement API and export**
  Filter on any of `allergiesStatus`, `avoidanceStatus`, `accommodationStatus`, `assistanceStatus` being `REPORTED` or `UNKNOWN`; type filter maps to those columns; require `diet:read` / `diet:export` server-side; detail endpoint returns all 25 fields with section grouping.

- [ ] **Step 4: Build UI**
  Summary cards, searchable table with the eight columns from spec §9, badges for the three states, expandable detail sheet, filters, Excel export button, sensitive-data notice.

- [ ] **Step 5: Run and commit**
  Run: `npx playwright test tests/e2e/diet.spec.ts` → PASS; commit `feat: special diet module with tri-state handling`.

### Task 14: Backup creation, storage and download

**Files:**
- Create: `lib/backup/dump.ts`, `lib/backup/storage.ts`, `app/api/backups/route.ts`, `app/api/backups/[id]/download/route.ts`, `app/(dashboard)/backups/page.tsx`, `components/features/backups/backup-list.tsx`, `tests/unit/backup.test.ts`

**Interfaces:**
- Consumes: `prisma`, `requirePermission`, `logAudit`, `getDatabaseUrl` (Tasks 1–2).
- Produces: `createBackup(type: BackupType, actorId: string): Promise<BackupRecord>`; `readBackupRecord(id: string): Promise<BackupRecord>`; `listBackups(): Promise<BackupRecord[]>`; `buildDump(): Promise<{ sql: string; manifest: BackupManifest }>`; `BackupManifest = { version: 1; tables: { name: string; rows: number }[]; sha256: string; createdAt: string }`.

- [ ] **Step 1: Write failing dump tests**
  `tests/unit/backup.test.ts`: dump starts with marker `-- RETREAT_BACKUP_V1`, contains `CREATE TABLE` for every application table and batched `INSERT INTO \`Registration\`` statements; the SQL and manifest do not contain the DB password or `DB_PASSWORD`; manifest includes per-table row counts and `sha256` of the SQL.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx vitest run tests/unit/backup.test.ts` → FAIL.

- [ ] **Step 3: Implement dump and storage**
  `buildDump` uses `information_schema`/`SHOW CREATE TABLE` and batched `SELECT` (500 rows per batch) with literal escaping; storage helper writes `storage/backups/<timestamp>-<type>.sql` plus `.manifest.json`, returns size and checksum, inserts `BackupRecord`; `createBackup` requires `backups:write` at the route, takes a `BackupRecord` row on failure with status `FAILED`, and audits.

- [ ] **Step 4: Implement list/download UI and API**
  `GET /api/backups` requires `backups:read`; `GET /api/backups/[id]/download` streams with `Content-Disposition` requiring `backups:write`, never exposes filesystem paths in responses. Page shows filename, date/time, size, status, administrator, CREATE BACKUP NOW button with confirmation and toast.

- [ ] **Step 5: Run and commit**
  Run: `npx vitest run tests/unit/backup.test.ts` → PASS; commit `feat: logical backups and secured downloads`.

### Task 15: Restore safeguards, scheduled backups and settings

**Files:**
- Create: `lib/backup/restore.ts`, `app/api/backups/restore/route.ts`, `app/api/cron/backup/route.ts`, `scripts/scheduler.ts`, `app/(dashboard)/settings/page.tsx`, `app/api/settings/route.ts`, `tests/e2e/backup-restore.spec.ts`

**Interfaces:**
- Consumes: `createBackup`, `buildDump`, `readBackupRecord` (Task 14), `AppSetting`.
- Produces: `validateBackup(buffer: Buffer, manifest: BackupManifest): { valid: boolean; errors: string[] }`; `restoreBackup(id: string, actorId: string): Promise<void>`; `runScheduledBackup(): Promise<void>`.

- [ ] **Step 1: Write failing E2E test including Review Focus #5**
  `tests/e2e/backup-restore.spec.ts`: a tampered manifest/checksum is rejected with no row count change; restoring a valid backup after adding a new registration returns the original row count; a `BackupRecord` of type `SAFETY` is created before restore; restore and rejection both appear in audit; `/api/cron/backup` returns 401 without `Authorization: Bearer <CRON_SECRET>` and 200 with it.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx playwright test tests/e2e/backup-restore.spec.ts` → FAIL.

- [ ] **Step 3: Implement validation and restore**
  `validateBackup` checks marker, manifest checksum, table list and row counts before any write. `restoreBackup`: safety backup first, then execute SQL with `mysql2` `multipleStatements`, `FOREIGN_KEY_CHECKS=0` (documented: MySQL DDL is not transactional), verify post-restore counts against manifest, auto-restore the safety dump on failure, audit every step. Requires `backups:restore` and an explicit confirmation phrase from the UI.

- [ ] **Step 4: Implement scheduling and settings**
  Cron route checks `CRON_SECRET`; `scripts/scheduler.ts` uses `node-cron` and reads `autoBackupEnabled`/`autoBackupHour` from `AppSetting`; Settings page (SUPER_ADMIN) toggles daily backup, hour, retention, and shows last backup.

- [ ] **Step 5: Build restore UI**
  Warning panel, confirmation dialog with typed phrase, progress states, success/failure toasts, "safety backup created" notice.

- [ ] **Step 6: Run and commit**
  Run: `npx playwright test tests/e2e/backup-restore.spec.ts` → PASS; commit `feat: guarded restore, scheduling and settings`.

### Task 16: Audit log and live-update wiring

**Files:**
- Create: `app/api/audit/route.ts`, `app/(dashboard)/audit/page.tsx`, `components/features/audit/audit-table.tsx`, `lib/query/keys.ts`, `tests/e2e/live-updates.spec.ts`
- Modify: mutation hooks in `components/features/{registrations,verification,import,diet,backups}/*` to use the shared query keys.

**Interfaces:**
- Consumes: `logAudit`, TanStack `QueryClient` (Tasks 2, 4).
- Produces: `queryKeys` factory with `registrations`, `dashboard`, `analytics`, `verification`, `diet`, `backups`, `reviews`, `users`, `audit`; `invalidateFor(event: 'import'|'edit'|'verify'|'reverse'|'review'|'backup'|'restore'|'user')`.

- [ ] **Step 1: Write failing E2E live-update test**
  `tests/e2e/live-updates.spec.ts`: on `/registrations?gender=Female&page=2`, changing a record's contact keeps the URL, page and filter unchanged, shows a toast, updates the visible row without `framenavigated`, and the dashboard verified count changes after a verification with no navigation.

- [ ] **Step 2: Run to verify it fails**
  Run: `npx playwright test tests/e2e/live-updates.spec.ts` → FAIL.

- [ ] **Step 3: Wire cache invalidation**
  All mutations call `invalidateFor(...)`; optimistic updates only for verification and inline edits with rollback on error; no `window.location.reload()` anywhere.

- [ ] **Step 4: Build audit page and verify coverage**
  Searchable/paginated audit table with user, action, entity, date/time, details; `GET /api/audit` requires `audit:read`; verify events exist for login, import, edit, duplicate decision, verification, reversal, backup, restore, user create and permission change.

- [ ] **Step 5: Run and commit**
  Run: `npx playwright test tests/e2e/live-updates.spec.ts` → PASS; commit `feat: audit log and live cache invalidation`.

### Task 17: Responsive polish, documentation and full verification

**Files:**
- Modify: `README.md` (create), `docs/TEST_RESULTS.md` (create), minor component tweaks from review.
- Create: `docs/DEPLOYMENT.md`, `docs/BACKUP_RESTORE.md`.

**Interfaces:**
- Consumes: everything above.
- Produces: documented commands `npm install`, `cp .env.example .env`, `npx prisma migrate deploy`, `npm run seed:admin`, `npm run dev`, `npm run build`, `npm test`, `npm run test:e2e`, `npm run db:check`, `npm run scheduler`.

- [ ] **Step 1: Run the complete test suite**
  Run: `npx vitest run` and `npx playwright test` → capture real output; fix failures before continuing.

- [ ] **Step 2: Execute the 22 acceptance checks manually**
  Follow the brief's acceptance list against the real MySQL database, including a fresh import of the supplied workbook, verification, diet, export, backup download and guarded restore. Record pass/fail honestly in `docs/TEST_RESULTS.md` with commands and observed output.

- [ ] **Step 3: Responsive review**
  Check every page at 1440px, 1024px, 768px and 390px; fix overflow, touch-target size, table scrolling and chart resizing; verify login card repositioning.

- [ ] **Step 4: Write documentation**
  README: install, env, migrations, initial SUPER_ADMIN, roles, import workflow, verification, backup/restore, deployment, tests. `.env.example` confirmed credential-free. `docs/BACKUP_RESTORE.md` and `docs/DEPLOYMENT.md` with the CRON_SECRET and scheduler guidance.

- [ ] **Step 5: Final build, status and commit**
  Run: `npm run build`, `npx tsc --noEmit`, `git status --short`, confirm `.env` is not tracked (`git ls-files .env` returns nothing). Commit: `docs: delivery documentation and verified test results`.
