# Database Source of Truth and Recovery

This directory is the checked-in record of the Events District Supabase database. The live database is not fully represented here yet; the one-time baseline procedure below is required before this can be considered a complete rebuild system.

## Rules

1. New database work goes in `migrations/`, in timestamp order. Do not edit an applied migration.
2. A migration must contain the complete SQL for its objects and must document dependencies, RLS/grants, verification queries, and rollback notes.
3. Update `SCHEMA_INVENTORY.md` in the same change.
4. Apply migrations through the Supabase CLI or SQL editor, then record the deployment and take a fresh backup. A file existing in Git is not proof that production has changed.
5. Do not make planned schema changes only in the Supabase dashboard. If an emergency dashboard change is unavoidable, export it immediately into a migration and document the incident.
6. Never commit database backups, credentials, connection strings, or customer data.

## Current SQL files

- `migrations/` - canonical future schema changes.
- `SCHEMA_INVENTORY.md` - object catalog, ownership, access boundaries, and recovery notes.
- `catalog_import.sql` - legacy function deployment script for the Birthday/Graduation importer.
- `hero_slides_schema.sql` - legacy hero CMS table, policies, and fallback rows.
- `portfolio_schema.sql` and `portfolio_seed.sql` - legacy portfolio deployment and seed scripts.

The repository-derived inventory currently covers the catalog (`services`, `categories`, `items`,
`packages`, `package_items`), quotes and lead capture, email/newsletter, blog, feedback, inbound
email, notifications, hero CMS, and portfolio tables. It also records the `item-images` Storage
bucket and all RPCs called by the application. Exact remote columns, policies, grants, triggers,
and objects not referenced by the app still require the live baseline dump.

Legacy files remain for traceability. New changes to those features must be represented by an ordered migration as well.

## One-time baseline capture

The repository currently has no complete dump of the remote Supabase schema. An administrator with the production database connection string must create the baseline before relying on Git for a full rebuild:

```powershell
$env:SUPABASE_DB_URL = 'postgresql://...'
pg_dump --dbname=$env:SUPABASE_DB_URL --schema-only --no-owner --no-privileges --file scripts/sql/migrations/0000_baseline_schema.sql
pg_dump --dbname=$env:SUPABASE_DB_URL --data-only --no-owner --no-privileges --file scripts/sql/migrations/0000_baseline_data.sql
```

Review the files for secrets or unnecessary production rows before committing. Do not put customer PII or large operational data in Git. For a large or sensitive production database, keep the baseline schema in Git and store the encrypted baseline data backup off-site, with its checksum and location recorded in the inventory.

The baseline must include, or explicitly account for:

- Tables, columns, types, defaults, constraints, indexes, views, functions, triggers, and extensions.
- RLS enabled state, policies, grants, and security-definer function settings.
- Required reference/catalog seed data and admin role assumptions.
- Supabase Storage buckets, bucket policies, and an external object backup plan.

Before calling the inventory complete, compare the baseline against `SCHEMA_INVENTORY.md` and add
every remote object that is not referenced by application code, including auth hooks, storage
metadata, extensions, and scheduled jobs.

## Backup procedure

Run this before risky work and after every production migration:

```powershell
$env:SUPABASE_DB_URL = 'postgresql://...'
npm run db:backup
```

The script writes timestamped files under `.backups/database/`, which is intentionally not a Git artifact. Encrypt and copy the output to a separate provider. Keep multiple retention points, including a recent daily backup and a monthly backup.

A PostgreSQL dump does not include:

- Supabase Storage files. Back up uploaded objects separately and keep a URL/object-path manifest.
- Files in `public/` or other repository assets. Git and an external release artifact cover these.
- `.env` values, Vercel settings, Resend configuration, cron secrets, domain/DNS settings, or admin account recovery details.
- External services such as Resend, cron-job.org, analytics, and webhook configuration.

## Restore runbook

1. Create a new Supabase project and record its project URL, anon key, database URL, and region.
2. Restore the PostgreSQL custom-format archive with `pg_restore` using the target database URL.
3. If a clean rebuild is required, apply `0000_baseline_schema.sql`, then ordered migrations, then approved seed data. Never restore customer data before the schema and RLS are verified.
4. Verify RLS is enabled on every application table and run every migration verification query.
5. Restore Storage buckets, objects, and bucket policies from the separate media backup.
6. Configure environment variables and external services from the deployment inventory. Rotate secrets if the incident involved credential exposure.
7. Deploy the application at the matching Git commit, run the build, and test public reads, anonymous write RPCs, admin login, admin CRUD, uploads, and queued email processing.
8. Record the restore date, source backup checksum, Git commit, migrations applied, validation results, and any known gaps.

A restore is not complete until it has been tested in a disposable project. A backup that has never been restored is only an assumption.
