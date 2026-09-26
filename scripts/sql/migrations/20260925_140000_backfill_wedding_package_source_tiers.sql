-- Backfill the stable tier key used to connect wedding packages to the quote builder.
-- Dependencies: existing public.packages rows for the Wedding service (service_id = 1).
-- This is data repair only; it does not change RLS, grants, or table structure.
-- Verification:
--   select id, service_id, name, source_tier, base_price
--   from public.packages
--   where service_id = 1
--   order by display_order;
-- Rollback (only if the previous values are known): restore source_tier from a backup.

update public.packages
set source_tier = lower(trim(name))
where service_id = 1
  and source_tier is null
  and lower(trim(name)) in ('essential', 'signature', 'luxury');

-- Prevent duplicate tier assignments within the Wedding service after the backfill.
create unique index if not exists packages_wedding_source_tier_unique
  on public.packages (service_id, source_tier)
  where service_id = 1 and source_tier is not null;
