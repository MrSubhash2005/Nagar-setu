# Database Backup & Recovery Strategy — NAGAR SETU

## 1. Local & Logical Snapshot Backups
- **Export logical JSON snapshot:**
  ```powershell
  node scripts/database/backup.mjs
  ```
  Saves timestamped snapshot of divisions, districts, departments, complaints, history, messages, feedback, tourism, settings, CMS, and audit logs to `backups/`.
- **PostgreSQL `pg_dump` / `pg_restore` (when PostgreSQL CLI or Supabase direct URI is connected):**
  ```powershell
  pg_dump "$env:DIRECT_URL" --format=custom --no-owner --file=nagar_setu_backup.dump
  pg_restore --clean --if-exists --dbname="$env:DIRECT_URL" nagar_setu_backup.dump
  ```

## 2. Supabase Managed Backups
- On Supabase Pro/Team plans, enable **Daily Automated Backups** and **Point-in-Time Recovery (PITR)** in Supabase Dashboard → *Database → Backups*.
- On Supabase Free tier, schedule periodic `pg_dump` exports via GitHub Actions or secure administrative script using `DIRECT_URL`.
- **Important:** Do not assume backups are active until verified in your Supabase dashboard!

## 3. Storage Bucket Backups
- Mirror private Supabase buckets (`complaint-photos`, `complaint-documents`, `resolution-evidence`, `profile-images`, `public-assets`) periodically via Supabase CLI or S3-compatible sync if configured.

## 4. Prisma Migration Rollback Strategy
1. Never edit previously applied migration SQL files in `apps/api/prisma/migrations/` after deployment.
2. To revert a failed schema change in production:
   - Restore the pre-migration PostgreSQL snapshot (`pg_restore` or Supabase PITR), OR
   - Create a forward compensating migration (`prisma migrate dev --name revert_<feature>`), verify with `prisma migrate resolve`, and deploy cleanly.
