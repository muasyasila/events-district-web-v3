-- Allow admin-created proposals to be shared when a client has no email address.
-- Dependencies: public.quotes and 20261028_181000_admin_quote_drafts_reuse.sql.
-- RLS/grants: no changes; authenticated admin quote access and token RPC access are unchanged.
-- Verification: confirm quotes.customer_email is nullable and create an admin quote with NULL email.
-- Rollback: only restore NOT NULL after all NULL-email quotes are given a real email or removed.

alter table public.quotes
  alter column customer_email drop not null;

comment on column public.quotes.customer_email is
  'Optional for admin-created link-only proposals; public self-service quote creation still requires a validated email.';

-- Verification queries:
-- select is_nullable
-- from information_schema.columns
-- where table_schema = 'public'
--   and table_name = 'quotes'
--   and column_name = 'customer_email'; -- must be YES
-- select id, token, customer_name, customer_email, status, expires_at
-- from public.quotes
-- where created_by_type = 'admin' and customer_email is null
-- order by created_at desc
-- limit 10;
