# Backup and restoration

## What is included

`lib/backup/dump.ts` produces a portable `RETREAT_BACKUP_V1` MySQL logical dump. It snapshots with `START TRANSACTION WITH CONSISTENT SNAPSHOT`, reads `SHOW CREATE TABLE`, emits `DROP TABLE IF EXISTS`, `CREATE TABLE`, and batched `INSERT` statements (500 rows per batch), disables foreign-key/unique checks while replaying, and verifies restored per-table counts.

Application tables:

- `User`, `PasswordResetToken`, `LoginAttempt`, `Registration`, `ImportBatch`, `ImportedRow`, `DuplicateReview`, `VerificationEvent`, `AuditLog`, `BackupRecord`, `AppSetting`

Not included in database dumps: `_prisma_migrations`, server database passwords/connection URLs, NextAuth secrets, database passwords in `.env`, or publicly served files. Original `storage/uploads` workbooks, `storage/reports`, and `storage/backups` are separate. Backup download is only through `GET /api/backups/[id]/download`; server filesystem paths are never returned to unauthorised users.

Every backup has `storage/backups/<file>.sql`, `<file>.sql.manifest.json`, SHA-256 checksum, size, type `MANUAL`/`AUTO`/`SAFETY`, administrator, status and timestamp. Manifest version is `1`. We generated and verified checksum + size against real dumps.

## Permissions and audit

Only `SUPER_ADMIN` has `backups:read`, `backups:write`, `backups:restore`, `settings:write`. Routes enforce permissions server-side. Logging includes `BACKUP_CREATED`, `BACKUP_FAILED`, `BACKUP_DOWNLOADED`, `RESTORE_STARTED`, `RESTORE_SAFETY_BACKUP_CREATED`, `RESTORE_COMPLETED`, `RESTORE_FAILED`, `RESTORE_REJECTED`, `BACKUP_RETENTION_PRUNED`. Because `AuditLog` itself is restored, restoration events are appended after restore; safety backup `BackupRecord`s are reinserted after restore.

## Manual backup

1. Sign in as `SUPER_ADMIN`.
2. Open **Backup & Restore**.
3. Choose **CREATE BACKUP NOW** and confirm.
4. Wait for `COMPLETED`.
5. Choose **Download**. Authorised downloads are `no-store`, `nosniff`, attachment-only.

## Controlled restore

1. Keep current users and work safe; confirm you have downloaded the backup you intend to restore.
2. Open **Backup & Restore**, choose **Restore**.
3. Read warning. Restore replaces current application tables; additions made after the backup can disappear.
4. Type `RESTORE`; server separately requires `backups:restore`.
5. Confirm. Server first verifies:
   - completed source `BackupRecord`
   - `RETREAT_BACKUP_V1` header + end marker
   - `FOREIGN_KEY_CHECKS` preamble
   - matching `BackupRecord.checksumSha256`, manifest SHA-256, actual file SHA-256
   - supported version, known table list, valid nonnegative counts, `CREATE TABLE`, and `INSERT` coverage
   - no NUL bytes
6. Server creates a `SAFETY` backup of current DB **before** restoring.
7. Server restores; checks actual per-table row counts against manifest. On any restore-stage error it attempts automatic restore from `SAFETY`, reinserts source + safety `BackupRecord`s, logs failure/rollback. Invalid checksum, missing/invalid manifest, unknown table, malformed backup, wrong confirmation, or insufficient permission make no restoration changes. `RESTORE_REJECTED` is logged when possible.

### Critical infrastructure caveat

MySQL **DDL** (`DROP`, `CREATE`, `ALTER`) causes implicit commits and cannot be placed inside one SQL transaction. “Transactional” restore does **not** mean MySQL DDL is atomic. Safeguard = pre-restore safety backup + checksum + counts + attempted safety rollback. If automatic rollback itself fails, do not retry blindly. Contact your DBA, keep `SAFETY`, validate a copy first, and restore manually in dependency order.

## Automatic scheduled backup

**Settings** (`SUPER_ADMIN`) can enable daily backups and choose `autoBackupHour` (0–23 server local time), `retentionDays`. Scheduled type is `AUTO`; retention prunes **only old automatic backups**, never `MANUAL`, `SAFETY`, current `SOURCE`, or unrelated files. `lastBackup` reflects latest completed backup.

### Built-in scheduler

```bash
npm run scheduler
```

Requires a persistent process. It checks hourly; when `autoBackupEnabled`, at `autoBackupHour`, it runs `createBackup('AUTO', activeSuperAdminId)`. `CRON_SECRET` does not apply to `npm run scheduler`; DB permissions still apply.

### External cron

Call once per hour (or once per day at your chosen hour):

```bash
curl -X POST https://your-app.example/api/cron/backup \
  -H "Authorization: Bearer $CRON_SECRET"
```

Route accepts `POST` (and `GET` for cron services that only send GET). Without `CRON_SECRET` or a matching `Bearer` token it returns **401**. With auth, `runScheduledBackup()` honours `autoBackupEnabled`; if called hourly, `scheduledBackupDue` is for `npm run scheduler`, but `POST /api/cron/backup` calls `runScheduledBackup()`. Therefore external cron should schedule the call for `autoBackupHour`, or call hourly only when `autoBackupEnabled`. The route returns **200** when authorised. Failures return **500** without exposing secrets/paths.

`CRON_SECRET` is never exposed to browser JavaScript.

## Restore test procedure (use a copy, not production first)

```bash
# create a test schema and point a separate DATABASE_URL at it
npx prisma migrate deploy
npm run seed:admin
# run app + tests; in the app restore into test schema and verify row counts
```

Recommended regular test: create backup; add test registration; restore; verify Registration count returns to backup count; confirm `SAFETY` exists; verify restore + rejected events; test tampered checksum rejection; restore test on staging before production.

## Recovering manually

If automatic safety restore reports failure, keep `SAFETY` + original `BACKUP`, check MySQL availability/permissions, and restore `SAFETY` using this app on a copy first. Do not run arbitrary untrusted SQL. `DB_PASSWORD`, `DATABASE_URL`, `SECRET_KEY`, `NEXTAUTH_SECRET`, `CRON_SECRET` must remain outside dumps.
