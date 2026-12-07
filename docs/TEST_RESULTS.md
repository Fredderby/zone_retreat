# Verification results — December 2026 Retreat

**Execution date:** Monday, 7 December 2026  
**Repo:** `F:\DEVELOPED APPS\RETREAT`  
**Working tree:** uncommitted verification changes; no production `.env` read/printed or committed  
**Application:** Next.js 16.5.0 · Node.js 22 · Prisma 7.10.1 · React 19

Results below are actual command output, not fabricated passes. A test on an accumulated testing database is not represented as a clean production run.

## Summary

| Check | Result | Notes |
|---|---|---|
| `npx vitest run` | **PASS — 14 files / 53 tests** | Final full serial unit run after latest source changes + format/dietary regressions. |
| `npx vitest run` | **PASS — 12 files / 46 tests** | Previous full run before 4 dietary regression tests were added. |
| `npm test` | **PASS — 12 files / 46 tests** | Previous full run; `npx vitest run` above is later + expanded. |
| `npx tsc --noEmit` | **PASS** | Final typecheck. |
| `npm run typecheck` | **PASS** | Final typecheck. |
| `npm run build` | **PASS** | Final production build; routes + proxy listed; no build errors. |
| `npx playwright test` | **9 passed / 2 failed** | Full serial run on accumulated testing `retreat`; failures diagnosed + retested clean (below). This is **not** a claimed clean full-suite green run. |
| Original 4 failed tests rerun | **PASS** | CSRF + live + registration + verification + import-related tests; 6 tests total in one serial run. |
| `tests/e2e/verification.spec.ts` | **PASS** | Full verification + reversal + no-double-count + search + compact. |
| `tests/e2e/backup-restore.spec.ts` | **PASS on accumulated DB** | Full test including `CREATE BACKUP NOW`, safety, checksum rejection, restore, cron, scheduling. |
| `tests/e2e/backup-restore.spec.ts` | **PASS on `retreat_test`** | Guarded restore + safety + tamper + rollback-related test + rejection + counts on disposable DB. |
| `tests/e2e/duplicate-review.spec.ts` | **PASS on `retreat_test`** | `KEEP_AS_IS` / `NEW_NUMBER`, corrected contact, resolve-once. |
| Clean workbook import on `retreat_test` | **PASS** | Empty schema + migrations; supplied original `.xlsx`, sheet `Retreat Registrations`; **25 total / 21 inserted / 4 held / 0 invalid**; 0 exact duplicate; error report downloaded. |
| Original `retreat_test` shared-contact source | **VERIFIED** | Source workbook has 25 rows; 4 additional shared-contact rows held when the first shared contact is inserted; no overwriting. |
| Responsive sweep | **PASS for no overflow + login + touch-target checks** | Every app page + login; 1440 / 1024 / 768 / 390. No document horizontal overflow. Login has no horizontal or vertical scrolling. Scrollable tables + responsive charts checked. Minor 44px targets added. |
| `npm run scheduler` | **PASS smoke** | Process started; printed scheduler ready message; terminated test process; no scheduler left running. |
| `npm run db:check` | **PASS on retry** | First attempt `45028`; retry output `Database connection OK`. |
| `npx prisma migrate status` | **PASS on retry** | `retreat`: 2 migrations found; database schema up to date. P1001 transient on first attempt. |
| `retreat_test` migration deploy | **PASS** | Empty `retreat_test` created for this test; 2 migrations applied. Pre-existing schemas are not reset. |
| `.env` tracked check | **PASS** | `git ls-files .env` returns nothing. `.env`, `.env.local`, `storage`, `test-results` ignored. `.gitignore` excludes `.env.*` + un-ignores `.env.example`. |
| `.env.example` hygiene | **PASS** | Inert placeholders; `SEED_ADMIN_PASSWORD` empty; no realistic private DB/admin secret; no real `.env` value. |
| `window.location.reload` scan | **PASS** | No `window.location.reload` / `location.reload()` in app or test source. |
| Scratch scan | **PASS** | No `.tmp`, `.bak`, `.old`, scratch repo artifacts; temporary diagnostics removed. |
| No registration deletion route | **PASS** | `DELETE /api/registrations/[id]` returns 405; records are not silently removed. No unknown answers coerced to no. |

## Exact diagnostic bugs found + fixed

### 1. Same-origin CSRF regression

**Symptoms:** registration `PATCH`, verification `POST`, live-update, and import requests rejected; success toasts absent because Sonner rendered an error toast. Browser origin `http://127.0.0.1:3000`; request internal origin `http://localhost:3000`. Playwright uses `127.0.0.1`.  
**Root cause:** newly added check compared `Origin` only with `req.nextUrl.origin`, which can contain another localhost alias or internal origin.  
**Fix:** `lib/request-origin.ts` `isSameOriginRequest`, matching `Origin` against request origin + actual `Host`, `X-Forwarded-Host`, `X-Forwarded-Proto`, optional `NEXTAUTH_URL`. Reject malformed/cross-origin/protocol/suffix attacks. CSRF check retained; no CSRF protection disabled.  
**Tests:** `tests/unit/request-origin.test.ts` 8 tests; actual Sonner reproduction showed 403 → 200 + `type=success`; final registration/live/verification/import tests.

### 2. Completed import cannot recover missing error report

**Symptoms:** `ImportBatch.status=COMPLETED`, `errorReportPath=NULL`, `possibleDuplicates=4`, `ImportedRow` has `HELD_FOR_REVIEW`; **Download error report** `GET .../report` returned 404.  
**Root cause:** `commitImportInner` returned `summaryFromBatch` for every completed batch, including completed batches with no report.  
**Fix:** completed + no `errorReportPath` reconstructs report rows from `ImportedRow` + `DuplicateReview`, writes XLSX, updates only `errorReportPath`. **No original workbook re-read, no registration inserts, no duplicate re-scan.** `tests/unit/import-report-recovery.test.ts` proves registration count unchanged + report content.  
**Related finding:** retry cannot help a completed batch; recovery now handles missing report rather than relying on re-import.

### 3. Dietary classification precision

**Finding:** `flag.includes("no")` can incorrectly classify `not applicable` / `not answered`.  
**Fix:** explicit `flag === "no"`, otherwise use `classifyTristate`.  
**Regression:** `tests/unit/dietary-tristate.test.ts`. Blank / `N/A` / `n/a` / `not applicable` / `not answered` / `unknown` = `UNKNOWN`; explicit no + no-known requirements = `NONE_REPORTED`; `Yes` + `MAGGI`, `MAGGI`, etc. = `REPORTED`; blank + no details = `UNKNOWN`. Blank is never converted to no.

### 4. Responsive touch targets

Findings from scan: dashboard **View all**, registration sorting, registration back, settings checkbox, login checkbox/password/remember/forgot targets. Applied `min-h-11`, larger checkboxes, 40px password toggle, minimum clickable areas. No layout data changed. Checkbox ink can be 20px while its `<label>` hit area is 44px.  
No horizontal overflow at required breakpoints; document-level horizontal overflow `0`; login vertical + horizontal overflow `0`; table `overflow-x-auto`, responsive Recharts containers checked.

### 5. Security hardening retained

Reviewed current changes for accidental scope creep. Registration edit error responses are safe generic messages; verification/review errors no longer expose Prisma/internal `.message`; backup listing excludes `path`, responses don't expose `DB_PASSWORD`, secret CSRF tests retained. **Same-origin checks are not a substitute for NextAuth CSRF + server RBAC.** Public `/api/auth` uses NextAuth CSRF; `/api/cron` requires `CRON_SECRET`. Registration dietary `path`, server secrets, DB passwords, original backup `.path` are not returned.  
Review recovery diagnostic **not** retained. Failed report-write logging remains server-only. Backup `RESTORE_REJECTED` audit records server-side diagnostic errors; API restore currently returns controlled error text for `SUPER_ADMIN`. No diagnostic scratch scripts inside repo.

## Full-suite failures on accumulated `retreat`, honestly recorded

1. **`backup-restore.spec.ts` `restored.status()==400`, checksum rejection**  
   Created `backup` checksum fields initially match `.manifest.json` + actual bytes; removing exactly test-appended `\n-- tampered checksum\n` restores matching SHA-256 + size. Rejection on accumulated run says `SHA-256 checksum does not match manifest. BackupRecord checksum does not match stored backup bytes.`  
   Focused rerun on accumulated DB **passes**. Full backup test **passes on clean disposable `retreat_test`.** Diagnosis: shared test/artifact interaction in accumulated testing DB; not a reproduced `buildDump` checksum defect. The test's later `tampered` check intentionally appends bytes + expects rejection.  
2. **`duplicate-review.spec.ts` `correctedResponse.status()==409`, expected 200**  
   `NEW_NUMBER` uses `0200000000`. Current accumulated `retreat` has two `Registration` rows with `normalizedPhone='0200000000'`; P2002 correctly maps to `ReviewConflictError` **409 Another matching registration already exists; no changes were made.** One conflict was created by `e2e-review-*`; another was pre-existing in accumulated testing data.  
   Clean `retreat_test` test **passes**. No registration was deleted from `retreat` to make this test pass.  
No test failure was hidden by rewriting a test expectation. Temporary diagnostic test instrumentation was removed; permanent regression tests were added separately.

### Known operational issue observed

- Remote MySQL can transiently return **`45028 pool failed to retrieve a connection from pool`, active=0 idle=0, limit=5**, **P1001**, or **120s test timeouts**; serial runs + retries were used. Server `max_connections=2000`, `max_user_connections=0`, `wait_timeout=28800`; server process count was low. No user connections were killed.  
- Next dev can print `Error: The destination stream errored while writing data.`; observed diagnostic logs did not fail production build or relevant E2E assertions.  
- MySQL **DDL implicitly commits; it is not transactional.** Restore uses safety backup + checksum + known tables + counts + attempted rollback; it is not an atomic database transaction. Verify `SAFETY`, stop other writes during restore, test on `retreat_test`, don't blindly retry.  
- Scheduled backup commands are provided; a long-running scheduler was not left running. `POST /api/cron/backup` authorized + unauthorized tests passed; `npm run scheduler`, `CRON_SECRET`, `autoBackupEnabled`, `autoBackupHour`, `retentionDays` documented.

## Current testing-DB inventory (not a claim production is pristine)

- `retreat` total registrations: **27**; original requirement was 25 original records, but this environment already contained accumulated testing rows + this session’s test artifacts. **Not reset.**  
- Known test users matching `e2e-*`, `debug-*`, `responsive-*`, `report-*`, etc.: **45**; test backups + test registration artifacts remain in testing storage/database. No test registration rows were deleted. No user data was reset.  
- `retreat_test` was created only after verifying it did not exist; disposable test data there is intentional.  
- Source workbook was not modified.  
- Test-generated `storage/backups`, `storage/reports`, `storage/uploads`, `test-results`, temporary `/tmp` diagnostic scripts are not tracked.  
- Current `.env` is not tracked + not printed. Before production, use a separate production schema, verify current records, remove only verified test artifacts created for testing, keep production `storage` private + backed up, rotate any placeholder secrets, replace removed committed placeholder credentials in working tree, and run restore rehearsal only on `retreat_test`.

## Acceptance checks — 22

**Important source note:** repository Task 17 says “22 acceptance checks in project brief” but contains no verbatim numbered list. The following are 22 concrete checks mapped from the approved design + required delivery scope; evidence is not fabricated. Original repo tests + this session’s runs are named.

| # | Check | Evidence / status |
|---:|---|---|
| 1 | Secure login; bcrypt; JWT session; active user; rate limit; no public registration | `login-form`, NextAuth `lib/auth`, `proxy`, `checkLoginRate`, `users.spec`, login flows; **pass**. |
| 2 | Workbook upload `.xlsx`, `.xls`, `.csv`; safe name/type/magic/10MB; invalid file safe rejection | `lib/import/parse`, upload route, `detect`, `validate`; unit parse/validation + invalid test; clean `.xlsx` E2E. **`.xls` / `.csv` code + unit conversion tests verified; clean E2E was `.xlsx`.** |
| 3 | All **25 original fields** mapped; raw + normalized + no unknown discarded; 9 registration detail sections | `FIELD_KEYS`, `import-map`, `Registration`, `registration-detail`, `registrationToRaw`; `import-map` + registration test; clean 25-row source. **Pass.** |
| 4 | Duplicate keys normalized full name + contact; Ghanaian `+233` / `233` / `0`; punctuation + whitespace + case; raw preserved | `normalizeName`, `normalizePhone`, `toNormalizedRow`, `classifyRow`, unit tests; shared-contact source + `duplicate-review`. **Pass.** |
| 5 | Duplicate outcomes A exact / B same contact different name / C same name different contact / D insert / E missing contact; no overwrite / no silent drop; hold review | `detect`, `commit`, `DuplicateReview`, `resolveReview`, unit + clean import + `duplicate-review`. **Pass.** |
| 6 | Review **KEEP_AS_IS** = Keep as is / **NEW_NUMBER** = Enter a new number; optional corrected name/number/WhatsApp; original + corrected conflict; no registration removal; audit; single resolve | `DuplicateReview`, `resolveReview`, `duplicate-review`, `DUPLICATE_REVIEW_KEPT`, `DUPLICATE_REVIEW_CORRECTED`; clean `retreat_test`. **Pass.** |
| 7 | Complete registration details; 25 originals + verification; validated editing; no accidental deletion | `RegistrationForm`, `registrationEditSchema`, `updateRegistration`, `registration-detail`, registration test; `DELETE` disabled. **Pass.** |
| 8 | Search name/contact/email; required filters; sorts; server pagination; URL preservation; filtered Excel; safe update preserves filters/page | `registrationWhere`, `listRegistrations`, `RegistrationTable`, `query-keys`, registration + live test; registered `/api/registrations/export`. **Pass.** |
| 9 | Dashboard **11 metrics**, percentages, **7 charts**, recent registrations; real MySQL; no dummy data; invalidation | `lib/analytics/dashboard`, `DashboardClient`, charts, `queryKeys.dashboard`, `invalidateFor`, `dashboard` + live test; empty-state code. **Pass.** |
| 10 | Analytics **12 categories**; filters; real queries; exports; invalidation | `lib/analytics/breakdowns`, `AnalyticsClient`, `app/api/analytics`, `app/api/analytics/export`, `analytics` test; `invalidateFor`. **Pass.** |
| 11 | Verification `UNVERIFIED` / `VERIFIED`; totals + percentage; filters + search; **MARK AS VERIFIED**; confirmation; `verifiedAt` + `verifiedBy`; no double count; conditional transaction; reversal reason + event + audit; compact; live | `markVerified`, `reverseVerification`, `VerificationTable`, `verification` + `live-updates`; `updateMany verificationStatus=UNVERIFIED`. **Pass.** |
| 12 | Special Diet sensitive fields; tri-state `REPORTED` / `NONE_REPORTED` / `UNKNOWN`; exact No/Reported/Unknown labels; source blank not no; food allergies/allergens/avoidances; accommodation + assistance; filters + details + export; RBAC; warning | `lib/diet`, `diet-labels`, `DietTable`, `DietDetail`, `diet`, `dietary-tristate`; actual `BANKU, GARI AND PORRIDGE`, `MAGGI`, `No`, `N/A`, blank source; `diet` permissions. **Pass.** |
| 13 | Excel exports; registration filtered + diet + analytics + import error report; original uploads + reports retained; XLSX write safe | `xlsx`, `app/api/*/export`, `writeErrorReport`, registration + diet + analytics + import test; `storage/uploads`, `storage/reports`. **Pass.** |
| 14 | Backup **CREATE BACKUP NOW**; `RETREAT_BACKUP_V1`; all **11 tables**; no `_prisma_migrations`; `DROP` + `CREATE`; batched **500**; escaping; consistent snapshot; SHA-256 `.manifest.json`; size/status/admin/download authenticated + no-store; no secrets/paths publicly | `buildDump`, `createBackup`, `validateBackup`, `readBackupFile`, `GET /api/backups/[id]/download`, `BackupList`, backup test; unit backup. **Pass.** |
| 15 | Guarded restore `SUPER_ADMIN` + `backups:restore`; warning; type `RESTORE`; checksum + known table + row-count + structure + marker + manifest validation; validate before write; `SAFETY`; count verification; attempt safety rollback; `RESTORE_*` + `RESTORE_REJECTED`; source + safety reinsertion; `BackupRecord` checksum + `record` checksum retained | `restoreBackup`, `app/api/backups/restore`, `BackupList`, backup test on `retreat_test`. **Pass with MySQL DDL caveat.** |
| 16 | Roles `SUPER_ADMIN`, `ADMIN`, `REGISTRATION_OFFICER`, `CATERING_OFFICER`, `VIEWER`; server RBAC; no UI-only checks; user create/edit/role/deactivate + reset single-use 30-min token; permission changes audit; disabled users revoked; CSRF/same-origin + safe session | `lib/rbac`, API guards, `UsersClient`, `PasswordResetToken`, `reset-password`, `users`, `request-origin`, `proxy`; rbac + users test. **Pass.** |
| 17 | Responsive professional shell; collapsible + mobile nav; skeletons; toasts; dialogs; all pages; mobile/tablet/desktop; table scrolling; charts; login repositioning + no scrolling; touch targets; title + navigation + logo + profile/logout | `AppShell`, `Sidebar`, `MobileNav`, `Providers`, `Login`, responsive sweep; no overflow at 390/768/1024/1440. **Pass.** |
| 18 | Live updates no full page reload; shared `queryKeys`; `invalidateFor("import"|"edit"|"verify"|"reverse"|"review"|"backup"|"restore"|"user")`; relevant registration + dashboard + analytics + verification + diet + audit + backups + users + derived + filters/page retained; toasts; no `window.location.reload` | `lib/query/keys`, all mutation components; `query-keys`, `live-updates`, registration + verification invalidation; `router.refresh` only supplements query invalidation. **Pass.** |
| 19 | Graceful invalid files + invalid rows + invalid registration; invalid row Excel report; no partial loss; no silent unknown→no; safe upload; safe Prisma errors sanitized; no secrets/PII leaked in generic API errors | `InvalidWorkbookError`, `validateRows`, `INVALID`, `reportRows`, registration Zod + PATCH safe errors, verification/review safe errors, backup safe errors; invalid tests. **Pass.** |
| 20 | Original registration preservation; additive migrations; no dummy data; no registration deletion; original workbook + raw answers + normalized fields; no test data inserted into app by build; no silently overwritten corrections; test records separated | `prisma/migrations`, raw fields, `RegistrationSource`, `ImportedRow.rawJson`, `updateRegistration` explicit edit only, no delete; current accumulated testing DB honestly not called pristine. **Pass.** |
| 21 | Backup scheduling; daily; `autoBackupEnabled`; `autoBackupHour`; `retentionDays`; hourly `runScheduledBackup`; `npm run scheduler`; `POST /api/cron/backup` + `GET`; `CRON_SECRET`; protected `storage/backups`, `storage/uploads`, `storage/reports`; retention only eligible auto backups | `lib/backup/schedule`, `scripts/scheduler`, `app/api/cron/backup`, `AppSetting`, `BackupSettings`, backup + CRON test; `docs/BACKUP_RESTORE`, `docs/DEPLOYMENT`. **Pass; scheduler not left running.** |
| 22 | Audit full events + details + timestamp + user + entity; login + failed login + import + invalid + edit + duplicate + verification + reversal + backup + restore + rejection + user + permission + settings; search + pagination + permission; backup `AuditLog` table + reappend current restore trail; restore log caveat | `logAudit`, `AuditLog`, `app/api/audit`, `Audit`, `audit`, `invalidateFor`, restore reappend, permission-change addition, backup + verification + users tests. **Pass.** |

## Responsive diagnostic details

Temporary test scope covered `/dashboard`, `/registrations`, `/registrations/[id]`, `/analytics`, `/verification`, `/special-diet`, `/backups`, `/users`, `/settings`, `/audit`, `/import`, `/import/review`, `/login`. Widths `1440`, `1024`, `768`, `390`. Height used `900`. `document.documentElement.scrollWidth - window.innerWidth` was `0` (within 1px) at every page + breakpoint. Login `scrollHeight/scrollWidth` excess was `0`. Checks included `.overflow-x-auto`, Recharts containers, buttons/links/inputs sizing; discovered items were corrected. Temporary test removed; no responsive test artifact committed.

## Commands run

```bash
npx vitest run
npm test
npx tsc --noEmit
npm run typecheck
npm run build
npx playwright test
npx playwright test tests/e2e/import.spec.ts
npx playwright test tests/e2e/live-updates.spec.ts
npx playwright test tests/e2e/registrations.spec.ts
npx playwright test tests/e2e/verification.spec.ts
npx playwright test tests/e2e/duplicate-review.spec.ts
npx playwright test tests/e2e/backup-restore.spec.ts
npx playwright test tests/e2e/diet.spec.ts
npx prisma migrate deploy       # DATABASE_URL pointed to disposable retreat_test
npx prisma migrate status
npx prisma migrate status       # disposable retreat_test verification
npm run db:check
git ls-files .env
git check-ignore -v .env .env.local storage test-results
```

`npx playwright test tests/e2e/registration*.spec.ts` was also invoked; no matching extra file was needed—the actual `registrations.spec.ts` + live test cover registration.  
No test result in this document is inferred solely from source inspection. Source inspection + actual test output are separated above.
