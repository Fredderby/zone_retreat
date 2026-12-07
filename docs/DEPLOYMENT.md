# Deployment

## 1. Requirements

- Node.js 22+
- MySQL 8.0+
- Persistent `storage/backups`, `storage/uploads`, `storage/reports` (owned by app user; **not public web root**; backup up permissions)
- TLS at public `NEXTAUTH_URL`; secure secrets; regular MySQL snapshots + independent recovery testing

## 2. Environment

Copy `.env.example` to deployment secrets. Do not commit `.env`.

```dotenv
DATABASE_URL="mysql://USERNAME:PASSWORD@HOST:3306/DATABASE_NAME"
NEXTAUTH_SECRET="RANDOM_32_BYTE_OR_LONGER"
NEXTAUTH_URL="https://retreat.example.org"
SECRET_KEY="RANDOM_FALLBACK_IF_NEEDED"       # NEXTAUTH_SECRET wins
CRON_SECRET="RANDOM_SHARED_CRON_SECRET"
SEED_ADMIN_EMAIL="admin@example.org"
SEED_ADMIN_PASSWORD="..."                   # only for first run; remove afterwards
SEED_ADMIN_NAME="Super Admin"
```

Alternatively use `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`; `DATABASE_URL`, when set, takes precedence. `getDatabaseUrl()` builds a properly URL-encoded connection string. Keep `NEXTAUTH_URL` equal to final origin. For non-Vercel hosts NextAuth `trustHost` is enabled, but an explicit `NEXTAUTH_URL` is recommended.

## 3. Build + migration

```bash
npm ci
npx prisma generate
npx prisma migrate deploy      # non-destructive; preserve existing registration records
npm run db:check
npm run build
```

## 4. Initial administrator

```bash
npm run seed:admin -- --email admin@example.org --password "$SECURE_TEMPORARY_PASSWORD" --name "Super Admin"
```

Use at least 12 characters. Remove seed secrets after first bootstrap. Sign in, change/verify role `SUPER_ADMIN`, create least-privilege accounts, test logout/reset. No public accounts.

## 5. Run

```bash
npm start -- --port 3013   # after npm run build
# or process manager: node_modules/.bin/next start -p 3013
```

For Vercel/serverless ensure `DATABASE_URL`/`DB_*`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `CRON_SECRET` are project secrets. **Persistent local `storage/` backups are not reliable on ephemeral serverless.** Use a persistent VM/container or adapt `lib/backup/storage.ts` to protected S3-compatible storage (not public); encrypted-at-rest + signed short-lived authorised downloads. This repo's controlled restore currently expects a persistent server-local backups directory.

### Docker (port 3013)

The included `Dockerfile` and `docker-compose.yml` publish the app on port **3013**. The entrypoint applies `prisma migrate deploy` before starting Next.js, and Compose connects to the MySQL server at `DB_HOST:DB_PORT` from `.env` while keeping `storage/` in a named volume.

```bash
docker compose up -d --build
docker compose exec app npm run seed:admin -- --email admin@example.org --password "$SECURE_TEMPORARY_PASSWORD" --name "Super Admin"
```

Open `http://localhost:3013` (or set `NEXTAUTH_URL` to the final HTTPS origin in `.env`). Compose reads `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `NEXTAUTH_SECRET`, and other app settings from `.env`. Behind a reverse proxy, NextAuth uses the forwarded host automatically; setting `NEXTAUTH_URL="https://your.domain"` and `TRUST_PROXY="true"` pins the public origin, and the proxy must forward `Host`, `X-Forwarded-Host` and `X-Forwarded-Proto`. To stop without deleting uploaded/backup files use `docker compose down`; add `-v` only when intentionally removing the application storage volume.

## 6. Scheduled backups

Prefer persistent `npm run scheduler` (Node VM/container). Or scheduler service:

```bash
# hourly external cron, only invoke at chosen hour or check setting first
curl -X POST https://retreat.example.org/api/cron/backup \
  -H "Authorization: Bearer $CRON_SECRET"
```

Settings in app: `autoBackupEnabled`, `autoBackupHour`, `retentionDays`. Choose a backup hour + retention. Preserve `.manifest.json` beside `.sql`. Copy `SAFETY`, `MANUAL`, `AUTO` backups off-host securely; encrypt backups at rest because registration data is sensitive. Backup contains PII, no DB password, but PII still requires access control + retention.

## 7. Security checklist

- `.env`, `storage/`, `.superpowers`, test artifacts excluded from git/public assets
- DB user least privilege; app DB separate; no hardcoded credentials
- HTTPS only in production; secure `SameSite`/`Secure` session cookies; NextAuth CSRF + same-origin checks
- `NEXTAUTH_SECRET` rotation invalidates sessions
- Login rate limiting; audit; disabled users revoked on next request; role changes read from DB
- Backups restricted + checksums; restore tested on staging; confirmation phrase `RESTORE`
- Upload extension + magic bytes + 10 MB + validation; protected upload/report paths
- Keep `_prisma_migrations` in DB; `npx prisma migrate deploy`, not `db push`
- CSP, trusted reverse proxy, body size limits, backups + `.env` permissions, `X-Content-Type-Options`, etc. at reverse proxy

## 8. Update an existing installation

```bash
git pull
npm ci
npx prisma generate
npx prisma migrate deploy   # does not drop data
npm run build
```

Create an app `MANUAL` or external backup before upgrades. Preserve `storage/`, verify backup checksum, run acceptance checks, monitor logs. No migration in this project resets registration tables.
