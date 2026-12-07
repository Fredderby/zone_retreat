# DECEMBER 2026 RETREAT

**Registration & Management Portal**

A production-oriented Next.js + MySQL registration management system for the December 2026 Retreat. It preserves every original registration answer, safely handles duplicate submissions, verifies attendance, coordinates dietary/accommodation/assistance needs, provides analytics, and maintains protected audited backups.

## Features

- Persistent MySQL storage and Prisma migrations
- Secure administrator authentication and role-based access control
- `SUPER_ADMIN`, `ADMIN`, `REGISTRATION_OFFICER`, `CATERING_OFFICER`, `VIEWER`
- Import `.xlsx`, `.xls`, `.csv`; preview and validate all **25 original fields**
- Normalised Ghanaian contact numbers, names and matching keys; no silent overwrites
- Exact duplicate skipping; holds for review:
  - same contact, different name
  - same name, different contact
  - missing contact number
- Review resolution: **Keep as is** or **Enter a new number** (including optional corrections); every decision is audited
- Registration search, filters, sorting, server-side pagination, individual sections, validated editing and Excel export
- Eleven dashboard metrics and seven charts; twelve analytics breakdowns and filters
- Fast verification search, confirmation, verification timestamp + officer, no double counting, reversal with reason
- Special Diet with tri-state `REPORTED`, `NONE_REPORTED`, `UNKNOWN`; blank is **not** confirmation of no allergies
- Protected logical MySQL backups, checksum + manifest, download, guarded restore with automatic safety backup
- Scheduled daily backups + retention; separate original uploads and import reports
- Full audit log; live cache invalidation; responsive dashboard shell

## Source workbook

The initial structure was inspected against `December_2026_Retreat_Registrations.xlsx`, sheet `Retreat Registrations`, 25 registration rows × 25 fields. Numeric prefixes on headers are stripped. No registration values are fabricated.

### The 25 original fields

1. Timestamp
2. Email Address
3. Full Name
4. Gender
5. Age Group
6. Contact Number
7. WhatsApp Number (if different)
8. Residential Area/Town
9. Local Assembly
10. District
11. Region/Group
12. Department/Unit (if applicable)
13. Your Status
14. Do you intend to participate in the December 2026 Retreat?
15. Will you be attending the entire retreat?
16. If partially indicate the days you intend to attend
17. Are you registering any dependants or children alongside you?
18. If yes indicate the number of dependants/children
19. Do you have any food allergies or ingredients you cannot consume?
20. If yes please specify your food allergies or ingredients
21. Are there any particular foods or ingredients that should be avoided when preparing your meals?
22. Do you have any special accommodation needs?
23. If yes please specify your special accommodation needs
24. Do you require any special assistance during the retreat?
25. If yes please specify the special assistance required

Raw values remain in `Registration`, and `ImportedRow.rawJson` retains original uploaded values. Additional normalized/derived fields are used only for matching, filtering, reporting and verification.

## Technology stack

Next.js App Router 16 · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) · Lucide · Prisma ORM 7 · MySQL 8 · NextAuth v5 credentials/JWT · bcryptjs · TanStack Query · React Hook Form · Zod · Recharts · SheetJS · sonner · node-cron. No paid services.

## Prerequisites

- Node.js **22** (or newer LTS), npm **10+**
- MySQL **8**
- Database user allowed to create tables, alter tables and insert/update/delete **application** tables. Restore uses `DROP TABLE`/`CREATE TABLE` for the listed application tables only; it does not drop the database or `_prisma_migrations`.
- Network access to install npm packages and run Prisma

## Installation

```bash
git clone <repository-url>
cd RETREAT
npm ci
cp .env.example .env
```

On PowerShell use `Copy-Item .env.example .env`. **Never commit `.env`.** `.gitignore` excludes it.

### Environment

Required database configuration (choose `DATABASE_URL`, or `DB_*`; `DATABASE_URL` wins when present):

```dotenv
DATABASE_URL="mysql://USERNAME:PASSWORD@HOST:3306/DATABASE_NAME"
DB_HOST="HOST"
DB_PORT="3306"
DB_USER="USERNAME"
DB_PASSWORD="PASSWORD"
DB_NAME="retreat"
```

Authentication + operations:

```dotenv
NEXTAUTH_SECRET="GENERATE_A_SECURE_SECRET"   # or SECRET_KEY
NEXTAUTH_URL="http://localhost:3013"
SECRET_KEY="GENERATE_A_SECURE_SECRET"
CRON_SECRET="GENERATE_A_SECURE_SECRET"
SEED_ADMIN_EMAIL="admin@example.com"
SEED_ADMIN_PASSWORD="CHANGE_ME"
SEED_ADMIN_NAME="Super Admin"
```

Generate random secrets; placeholders in `.env.example` are not real values. No database credentials are `NEXT_PUBLIC_*` or sent to the browser.

### Migrate and verify

```bash
npx prisma generate
npx prisma migrate dev          # development on a disposable/current schema
# production: npx prisma migrate deploy
npm run db:check
```

Migrations are additive/non-destructive for existing registration data; run `npx prisma migrate status`. Current initial + additive migrations are in `prisma/migrations`. Schema definitions are in `prisma/schema.prisma`.

## Initial SUPER_ADMIN

Public registration and public account creation are not provided. A `SUPER_ADMIN` creates accounts in **User Management**. Bootstrap the first account once:

```bash
npm run seed:admin -- --email admin@example.com --password "A-SECURE-12+-CHAR-PASSWORD" --name "Super Admin"
```

Alternatively set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` in `.env` and run `npm run seed:admin`. The command is idempotent for the same email. Never print or commit the password. Forgot-password reset links/tokens are issued only by `SUPER_ADMIN`, single-use, and expire after 30 minutes.

## Run

```bash
npm run dev          # http://localhost:3013
npm run build
npm start            # http://localhost:3013
npm run typecheck
npm run db:check
```

Sign in at `/login`. Unauthenticated registration data is not publicly exposed.

## Docker (port 3013)

The repository includes a `Dockerfile`, `docker-compose.yml`, and an entrypoint that applies Prisma migrations before starting Next.js. The app listens on **3013** in the container and is published as **3013** on the host.

```bash
docker compose up -d --build
docker compose exec app npm run seed:admin -- --email admin@example.org --password "A-SECURE-12+-CHAR-PASSWORD" --name "Super Admin"
```

Open **http://localhost:3013**. Compose connects to the MySQL server configured by `DB_HOST` and `DB_PORT` in `.env`, keeps application `storage/` in a named volume, and reads the database credentials plus `NEXTAUTH_SECRET` from `.env`. Behind a reverse proxy, NextAuth derives the public origin from forwarded headers; optionally set `NEXTAUTH_URL` to pin the public HTTPS origin (for example `https://zone.dclmgh-report.com`) and set `TRUST_PROXY=true`. Run `docker compose logs -f app` if startup fails; press `docker compose down` to stop without deleting stored files.

### Scripts

- `npm run db:check`
- `npm run seed:admin`
- `npm run scheduler`
- `npm test`
- `npm run test:e2e`
- `npm run test:e2e -- <test-file>`

## Registration import

1. Open **Registration Import** (`/import`; link from Registration Management / app shell workflows; `POST /api/import/preview`).
2. Select an `.xlsx`, `.xls`, or `.csv`, maximum 10 MB. Upload requires `import:write`.
3. Preview and validate all columns. Required field headers must match known aliases; numeric `1.`/`2.`… prefixes are stripped.
4. Check duplicates. Nothing inserted at preview; invalid rows are reported without losing valid rows; no automatic overwrite.
5. Confirm. DB transaction + unique `(normalizedName, normalizedPhone)` + per-batch `(importBatchId, sourceRowIndex)` protect concurrent/repeated imports. Re-uploading identical file bytes is recognised.

**Phone normalization:** remove spaces, dashes, parentheses and punctuation; `+233…`, `233…`, `0…`, and Ghanaian local formats normalize consistently. **Name normalization:** Unicode NFKC, lowercase, trim, collapse whitespace, strip punctuation for matching; original spelling remains displayed.

- **A Exact duplicate:** normalized name + contact already exists → skip
- **B Same contact, different name:** hold for admin (e.g. family sharing a number; no auto-delete). Review at `/import/review`.
- **C Same name, different contact:** hold for admin
- **D No match:** insert
- **E Missing contact:** hold for manual review
- Never overwrite an existing registration automatically.
- `MISSING_CONTACT`, `SAME_CONTACT_DIFF_NAME`, `SAME_NAME_DIFF_CONTACT` review types are preserved; original field values are in `DuplicateReview.candidateJson`.
- Summary: total, inserted, exact duplicates, possible duplicates, invalid, date + administrator; downloadable XLSX error report.

## Registration details

All original answers are grouped under Personal, Contact, Church, Attendance, Dependants, Food Allergies/Dietary, Accommodation, Special Assistance, Verification. Unclear answers are shown as **Response missing or unclear**, not as no requirement. Dietary states are **No reported dietary requirements**, **Dietary requirements reported**, **Response missing or unclear**.

## Verification

At `/verification`, search Registration ID, full name, contact, WhatsApp; filters; **MARK AS VERIFIED**; confirmation; `verifiedAt`, `verifiedById`, `VerificationEvent`, `AuditLog`. Server uses `updateMany(... verificationStatus=UNVERIFIED)`, which rejects repeat verification. Reversal requires reason (5+ chars), restores `UNVERIFIED`, records reversal event + audit, clears current verified fields but never removes history. Compact mode supports tablets/phones.

## Backup and restoration

See [`docs/BACKUP_RESTORE.md`](docs/BACKUP_RESTORE.md).

Protected files live in `storage/backups`; uploaded originals and import reports are separate in `storage/uploads`, `storage/reports`. They are not public. No passwords or connection URLs are written into dumps. Restore requires `SUPER_ADMIN` permission, typed `RESTORE`, checksum/manifest/table validation, and an automatic `SAFETY` backup first. Confirmation is not reversible by casual accident. **MySQL DDL implicitly commits and is not transactional**; failed restore attempts restore from `SAFETY`, but verify the safety backup if a severe infrastructure failure occurs.

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Run `npx prisma migrate deploy`, `npx prisma generate`, `npm run build`, `npm start`. Use secure generated secrets; protect persistent `storage/`; set `NEXTAUTH_URL`, `DATABASE_URL`, `CRON_SECRET`. Restore tests should run against a **copy**, not production.

## Tests and actual results

```bash
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Unit tests cover normalisation, validation, mapping, duplicate classification, aggregation, backup integrity and query invalidation. E2E tests cover auth/users/reset, import, review, registration, verification, diet, backup/restore, audit/live updates. Real commands + output + caveats are in [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md). Results are not fabricated.
