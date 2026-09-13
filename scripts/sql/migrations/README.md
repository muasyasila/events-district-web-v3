# Ordered Database Migrations

This directory is the canonical source for future Supabase schema changes.

## File naming

Use UTC timestamps and a short description:

```text
YYYYMMDD_HHMMSS_short_description.sql
```

Do not reuse a timestamp or edit a migration after it has been applied to any shared environment.

## Required migration header

Every migration begins with:

```sql
-- Migration: 20260913_120000_example_change
-- Depends on: 0000_baseline_schema
-- Purpose: One sentence describing the change.
-- Access/RLS: Explain public, authenticated, admin, and service boundaries.
-- Verification: List the exact SQL checks to run after applying.
-- Rollback: Explain the safe rollback or state why it is forward-only.
```

## Required contents

Include the complete SQL for tables, columns, constraints, indexes, functions, triggers, views,
policies, grants, and approved seed rows touched by the migration. Use `create ... if not exists`
or guarded `alter` statements when that is safe, but do not hide incompatible changes behind
broad exception handling. Keep security changes explicit and reviewable.

Update `SCHEMA_INVENTORY.md` in the same change. Add a deployment note to the migration comment or
the project release record after it has actually been applied. A migration file is not deployed
just because it was committed.

## Baseline

`0000_baseline_schema.sql` and any corresponding data baseline must be generated from the live
Supabase database. They are intentionally not fabricated from application queries. Until that
capture is completed, `scripts/sql/README.md` must be treated as a recovery gap.
