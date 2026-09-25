-- Admin quote extra services
-- Dependencies: public.quotes and public.quote_revisions.
-- Apply after a fresh database backup. This migration is additive and rerunnable.
-- RLS/grants: no policy changes; existing admin quote policies and token-scoped RPCs remain
-- the access boundary. The create_quote RPC does not need this field because extra services
-- are currently an admin-assisted quote feature.
-- Verification: inspect both JSONB columns, create an admin quote with multiple services,
-- save/approve a revision, and retrieve the token quote to confirm the snapshot survives.

alter table public.quotes
  add column if not exists extra_services jsonb not null default '[]'::jsonb;

alter table public.quote_revisions
  add column if not exists extra_services jsonb not null default '[]'::jsonb;

alter table public.quotes drop constraint if exists quotes_extra_services_array_check;
alter table public.quotes add constraint quotes_extra_services_array_check
  check (jsonb_typeof(extra_services) = 'array');

alter table public.quote_revisions drop constraint if exists quote_revisions_extra_services_array_check;
alter table public.quote_revisions add constraint quote_revisions_extra_services_array_check
  check (jsonb_typeof(extra_services) = 'array');

comment on column public.quotes.extra_services is
  'Admin-entered client-facing services priced as repeatable name, quantity, and unit price rows.';
comment on column public.quote_revisions.extra_services is
  'Immutable extra-service snapshot for this quote revision.';

-- Verification queries:
-- select table_name, column_name, data_type, column_default
-- from information_schema.columns
-- where table_schema = 'public' and table_name in ('quotes', 'quote_revisions')
--   and column_name = 'extra_services';
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conname in ('quotes_extra_services_array_check', 'quote_revisions_extra_services_array_check');