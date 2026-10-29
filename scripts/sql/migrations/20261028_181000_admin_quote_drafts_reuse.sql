-- Persist resumable admin quote drafts without exposing them through public quote tokens.
-- Dependencies: public.quotes, public.get_quote_by_token(text), public.get_quote_edit_state(text).
-- RLS/grants: preserves existing authenticated admin table policies and public RPC grants.
-- Verification: inspect the updated_at column/index and confirm draft tokens return no public quote.
-- Rollback: deploy the previous app first; retain draft rows, then remove the index/column only if
-- no saved draft data needs to be recovered.

alter table public.quotes
  add column if not exists updated_at timestamptz;

update public.quotes
   set updated_at = coalesce(created_at, now())
 where updated_at is null;

update public.quotes
   set status = 'draft',
       automation_status = 'paused',
       expires_at = null,
       updated_at = now()
 where created_by_type = 'admin'
   and source = 'admin_builder'
   and admin_email_status = 'not_sent'
   and status = 'active';

alter table public.quotes
  alter column updated_at set default now(),
  alter column updated_at set not null;

create index if not exists quotes_admin_drafts_updated_idx
  on public.quotes (updated_at desc)
  where status = 'draft' and created_by_type = 'admin';

comment on column public.quotes.updated_at is
  'Last saved time for admin quote drafts and updates.';

create or replace function public.get_quote_by_token(p_token text)
returns setof public.quotes
language sql
security definer
set search_path to 'public', 'pg_temp'
as $$
  select *
    from public.quotes
   where token = p_token
     and status is distinct from 'draft';
$$;

create or replace function public.get_quote_edit_state(p_token text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  result jsonb;
begin
  select jsonb_build_object(
    'client_edit_status', q.client_edit_status,
    'client_edit_expires_at', q.client_edit_expires_at,
    'current_revision_id', q.current_revision_id,
    'service_id', q.service_id
  )
    into result
    from public.quotes q
   where q.token = p_token
     and q.status is distinct from 'draft'
   limit 1;
  return coalesce(result, '{}'::jsonb);
end;
$$;

revoke all on function public.get_quote_by_token(text) from public;
grant execute on function public.get_quote_by_token(text) to anon, authenticated, service_role;

revoke all on function public.get_quote_edit_state(text) from public;
grant execute on function public.get_quote_edit_state(text) to anon, authenticated, service_role;

-- Verification queries:
-- select column_name, data_type, is_nullable, column_default
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'quotes' and column_name = 'updated_at';
-- select indexname, indexdef from pg_indexes
-- where schemaname = 'public' and indexname = 'quotes_admin_drafts_updated_idx';
-- select public.get_quote_by_token('<draft-token>'); -- must return zero rows for a draft.
-- select public.get_quote_edit_state('<draft-token>'); -- must return an empty JSON object for a draft.
