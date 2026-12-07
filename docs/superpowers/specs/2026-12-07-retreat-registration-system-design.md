# December 2026 Retreat — Registration Management System: Design Spec

**Date:** 2026-12-07
**Status:** Approved for implementation planning (Sections 1–3 approved by the human partner)

## 1. Purpose and success criteria

Build a private, production-ready Registration Management System for the December 2026 Retreat. It must manage the full 25-field registration record, detect duplicates reliably, support individual verification at the event entrance, surface dietary/welfare needs, produce real analytics, and provide auditable backup/restore — all against a persistent MySQL database.

Success is defined by the 22 acceptance tests in the project brief: secure login; workbook upload; correct mapping of all 25 columns; correct duplicate identification; insertion of new registrations without overwriting existing ones; manual review of possible duplicates; full detail views; working search/filter; dashboard and analytics driven by real queries; verification with date/time/officer and no double counting; dietary display; Excel exports; backup creation/download; guarded restore; enforced permissions; responsive UI; live updates without full page reloads; and graceful handling of invalid files.

Explicit non-goals: paid APIs or services, public registration, dummy/sample data in production, credentials in source control or browser bundles.

## 2. Environment findings (Phase 1, read-only)

- Project directory contained only `.env` and a Python venv; no existing application code.
- `.env` supplies `DB_HOST`, `DB_PORT` (19944), `DB_USER`, `DB_PASSWORD`, `DB_NAME=retreat`, `SECRET_KEY`. The app will read these **and** accept the brief's `DATABASE_URL`/`NEXTAUTH_SECRET`/`NEXTAUTH_URL`. Credentials are never hardcoded or exposed to the client.
- MySQL 8.0.26 is reachable; the `retreat` schema currently has **0 tables**. Migrations must remain additive/non-destructive so future existing records survive.
- Node v22.22.3 and npm 10.9.8 are available. `mysqldump` is **not** installed locally. Backup therefore uses the in-app logical dump (decision below).
- Source workbook: `C:\Users\fredk\Downloads\December_2026_Retreat_Registrations.xlsx`, sheet `Retreat Registrations`, **25 data rows × 25 columns**.
  - Headers have numeric prefixes (`1. Full Name` … `23. If yes please specify the special assistance required`) that must be stripped and alias-mapped.
  - Age groups use an en-dash (`41–60 years`, U+2013), not a plain hyphen.
  - **Five different people share contact `0549 175 181`** (rows 11, 23, 24, 25, 26) with different names — the exact "same contact, different name" case. These must be flagged for review, never deleted.
  - Region/district/assembly values have spelling variants (`Abeka lapaz` / `Abeka - Lapaz`, `Anyaah Group` / `Accra Metro/Anyaah`) — raw values are preserved and normalised copies are used for grouping.

## 3. Approved decisions

1. **Duplicate review:** rows with the same contact but a different name are *held* in a review queue (not inserted, not discarded). An administrator resolves them with **Keep as is** (insert as its own registration) or **Enter a new number** (edit contact, then insert). Both paths are transactional and audited.
2. **Forgot password:** admin-issued, single-use, short-lived reset token/link generated in User Management and handed to the user securely. No external email service.
3. **Backup:** in-app logical `.sql` dump generated through `mysql2` (schema + batched INSERTs + manifest + SHA-256), with in-app validated restore. No external binary, no credentials in backup files.

## 4. Technology stack

Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Lucide React; Prisma ORM over MySQL 8; NextAuth (credentials provider, JWT sessions) with bcryptjs; TanStack Query for client cache/live invalidation; React Hook Form + Zod; Recharts; SheetJS (`xlsx`); sonner toasts; Vitest + Playwright. `node-cron` powers the optional local daily-backup scheduler; a secret-protected cron route works with any external scheduler. Versions/APIs are verified against current docs before coding.

## 5. Architecture

```
app/
  (auth)/login/                    login page
  (dashboard)/dashboard/           summary cards, charts, recent registrations
  (dashboard)/registrations/       filterable table, [id] detail, new/edit
  (dashboard)/import/              import wizard + duplicate review queue
  (dashboard)/analytics/           breakdowns, filters, Excel reports
  (dashboard)/verification/        fast verification UI + compact mode
  (dashboard)/special-diet/        restricted dietary/welfare view
  (dashboard)/backups/             backup list, create, download, restore
  (dashboard)/users/               users, roles, reset tokens
  (dashboard)/settings/            auto-backup and system settings
  (dashboard)/audit/               audit log
  api/auth/[...nextauth]/          NextAuth handler
  api/registrations/…  api/import/…  api/verification/…  api/diet/…
  api/analytics/…  api/backups/…  api/users/…  api/cron/backup
components/ui/                     shadcn/ui primitives
components/features/               feature components (tables, forms, charts, dialogs)
lib/
  db.ts                            Prisma singleton + startup connectivity validation
  auth.ts                          NextAuth config, RBAC, requirePermission()
  normalize.ts                     name/phone/header/value normalisation
  import/                          parse.ts, validate.ts, detect.ts, commit.ts
  analytics/                       aggregate queries
  backup/                          dump.ts, restore.ts, storage.ts
  audit.ts                         audit helper
  excel.ts                         export helpers
prisma/schema.prisma + migrations/
storage/{uploads,backups,reports}/ non-public, served only via authorised routes
tests/unit, tests/e2e
```

Client data access goes through route handlers with TanStack Query. Query keys: `registrations`, `dashboard`, `analytics`, `verification`, `diet`, `backups`, `users`, `audit`, `reviews`. Mutations invalidate only affected keys. Filters live in URL `searchParams` so page, search, and filters survive any mutation. All list endpoints are server-side paginated/filtered/sorted.

## 6. Data model

All 25 original answers are stored verbatim (nullable raw strings) in addition to normalised/derived fields. Blank and `"No"` are distinguishable.

**`Registration`** (core): `id`, `registrationCode` (human-friendly), `submittedAtRaw`, `submittedAt`, `email`, `fullNameRaw`, `normalizedName`, `genderRaw`, `gender` (`MALE|FEMALE|UNKNOWN`), `ageGroupRaw`, `ageGroup`, `contactRaw`, `normalizedPhone` (nullable), `phoneHash`, `whatsappRaw`, `normalizedWhatsapp`, `residentialArea`, `localAssemblyRaw`, `normalizedLocalAssembly`, `districtRaw`, `normalizedDistrict`, `regionGroupRaw`, `normalizedRegionGroup`, `departmentUnit`, `churchStatusRaw`, `churchStatus` (`PASTOR_MINISTER|CHURCH_WORKER|OTHER|UNKNOWN`), `intentionRaw`, `intention` (`YES|NO|UNKNOWN`), `attendanceModeRaw`, `attendanceMode` (`FULL|PARTIAL|UNKNOWN`), `partialAttendanceDays`, `hasDependantsRaw`, `hasDependants` (`YES|NO|UNKNOWN`), `dependantsCount`, `allergiesRaw`, `allergiesStatus`, `allergensSpecified`, `avoidancesRaw`, `avoidanceStatus`, `avoidancesSpecified`, `accommodationRaw`, `accommodationStatus`, `accommodationDetails`, `assistanceRaw`, `assistanceStatus`, `assistanceDetails`, `verificationStatus` (`UNVERIFIED|VERIFIED`), `verifiedAt`, `verifiedById`, `source` (`IMPORT|MANUAL`), `importBatchId`, `sourceRowIndex`, `createdAt`, `updatedAt`, `createdById`, `updatedById`.

Dietary status enums use `NONE_REPORTED` (explicit "No"), `REPORTED` (yes/answer present), `UNKNOWN` (blank, "N/A", or unclear) — never conflating blank with absence.

**Other tables:** `User` (email, name, passwordHash, role, active, timestamps), `PasswordResetToken` (tokenHash, expiresAt, usedAt, createdById), `LoginAttempt` (identity, ip, succeeded, createdAt), `ImportBatch` (fileName, fileHash, size, originalPath, uploadedById, totals, status, errorReportPath), `ImportedRow` (batchId, sourceRowIndex, rawJson, outcome, errorsJson, registrationId), `DuplicateReview` (batchId, sourceRowIndex, type, candidateJson, existingRegistrationId, status, resolvedById/At, resolutionNotes, createdRegistrationId), `VerificationEvent` (registrationId, fromStatus, toStatus, reason, actorId, createdAt), `AuditLog` (userId, action, entityType, entityId, detailsJson, ip, userAgent, createdAt), `BackupRecord` (fileName, path, sizeBytes, status, type, checksumSha256, createdById, createdAt), `AppSetting` (key, valueJson, updatedById/At).

**Constraints & indexes:** unique `(normalizedName, normalizedPhone)` (NULL phones exempt) for exact duplicates; unique `(importBatchId, sourceRowIndex)` for idempotency; `ImportBatch.fileHash` indexed to detect re-uploads; indexes on phone hash, normalised name, region/district/assembly, verification status, gender, age group, createdAt. Batch writes run in `prisma.$transaction`; commit re-checks duplicate state inside the transaction so simultaneous imports cannot double-insert.

## 7. Import and duplicate rules

Normalisation: Unicode NFKC, lowercase, collapse/trim whitespace and strip punctuation for names; phone digits only, `+233`/`233` → `0…`, strip spaces/dashes/parentheses, for both contact and WhatsApp. Header aliases strip leading `1.`–`25.` and match known variants.

Classification per row:
- **A — Exact duplicate:** normalised name + contact match an existing registration → skip; count as exact duplicate.
- **B — Same contact, different name:** → `DuplicateReview` (`SAME_CONTACT_DIFF_NAME`), held for admin decision.
- **C — Same name, different contact:** → `DuplicateReview` (`SAME_NAME_DIFF_CONTACT`), held.
- **D — Neither:** insert in transaction.
- **E — Missing contact:** → `DuplicateReview` (`MISSING_CONTACT`), held; never silently dropped.

Validation: Zod per row; collect all row errors rather than failing the file. Wizard: upload → preview → column validation → duplicate check → confirm → summary. Summary shows total rows, imported, exact duplicates skipped, possible duplicates, invalid rows, timestamp and administrator, with an Excel error-report download. Re-uploading the identical file hash is reported as already imported. Resolution of B/C/E requires `Keep as is` or `Enter a new number` (edited contact/name), writes an audit entry, and creates exactly one registration.

## 8. Module behaviour

- **Auth:** split-screen login (card right, branding left, clean mobile stacking), password visibility toggle, remember-me, clear errors, loading state, DB-backed rate limiting. Only SUPER_ADMIN creates accounts; reset tokens are admin-issued and single-use.
- **Dashboard:** 11 summary cards (total, verified, pending, male, female, full, partial, dependants, dietary, accommodation, assistance) plus 7 charts (region, gender, age group, church status, assembly, full vs partial, daily trend) and recent registrations — all from real aggregate queries, with percentages where meaningful.
- **Registrations:** table columns per brief; search by name/contact/email; filters for gender, age group, region, district, assembly, church status, verification; sortable columns; server-side pagination; export of filtered results. Detail drawer covers all 25 fields in 9 sections; validated edit.
- **Analytics:** all listed distributions with region/district/gender/age/attendance filters and Excel reports; every calculation from registration data.
- **Verification:** totals + percentage, search by name/ID/contact/WhatsApp, filters, prominent MARK AS VERIFIED with confirmation, conditional update preventing double counting, exact timestamp + officer, toast, reversal with mandatory reason and audit record, compact mobile/tablet mode.
- **Special Diet:** role-restricted; searchable table with allergy/avoidance/accommodation/assistance columns, detail views, type + region/district/assembly filters, 4 summary cards, tri-state interpretation, Excel export.
- **Backup/Restore:** CREATE BACKUP NOW; configurable daily schedule via `CRON_SECRET`-protected `/api/cron/backup` (optional `node-cron` runner); backup list with filename/date/size/status/admin; authenticated downloads; restore requires warning acknowledgement, validation (manifest + checksum + format marker), automatic safety backup, then replacement of application tables, with audit entries. Original uploads and import reports remain in separate storage. Backup files contain no credentials.
- **Users/Settings/Audit:** RBAC matrix (`SUPER_ADMIN`, `ADMIN`, `REGISTRATION_OFFICER`, `CATERING_OFFICER`, `VIEWER`) enforced server-side; user create/role change/deactivate; reset-token issue/revoke; auto-backup settings; searchable audit log.

## 9. Security, performance, UI

Server-side `requirePermission()` on every action/route; Zod validation; Prisma parameterised queries; bcryptjs hashes; NextAuth JWT with secure cookies and same-origin/CSRF checks; login rate limiting; upload size/type/magic-byte validation; audit logging of login, import, edit, duplicate decisions, verification/reversal, backup/restore, user/permission changes. No credentials in browser or backups.

Server-side pagination, indexed search/filter columns, batched Excel parsing/inserts, no full-registration loads in the browser. Restrained navy/royal-blue design system, cards, subtle shadows, rounded corners, badges, skeletons, toasts, empty states, confirmation dialogs, responsive desktop→mobile.

## 10. Testing and delivery

Vitest unit tests for normalisation, classification, header mapping and aggregations; Playwright E2E for login, import (using the supplied workbook), duplicate resolution and verification; manual execution of the 22 acceptance checks against the real MySQL database using a separate `retreat_test` schema where available. Test results will be recorded verbatim — no fabricated passes.

Deliverables: working app, Prisma schema + migrations, `.env.example`, README (install, initial SUPER_ADMIN bootstrap, backup/restore, deployment), test-results document. The repo is initialised with `.gitignore` excluding `.env`, `storage/`, `node_modules/`, `.next/`, and other secrets/build artifacts.
