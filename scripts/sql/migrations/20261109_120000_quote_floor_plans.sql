-- Add optional floor-plan images to admin-assisted quotes and their revisions.
-- Dependencies: public.quotes, public.quote_revisions, and the six-argument
-- submit_client_quote_revision(text, jsonb, jsonb, integer, date, text) RPC.
-- RLS/grants: no table policy or grant changes; the public token RPC remains scoped to one token.
-- Verification: inspect both columns/checks, RLS state, and confirm client revisions retain the
-- current floor-plan URL while admin-approved revisions update the quote row.
-- Rollback: dropping these columns discards floor-plan references from quotes and revisions.
-- Remove the floor-plan UI and upload use before rolling back.

alter table public.quotes
  add column if not exists floor_plan_url text;

alter table public.quote_revisions
  add column if not exists floor_plan_url text;

alter table public.quotes
  drop constraint if exists quotes_floor_plan_url_check;
alter table public.quotes
  add constraint quotes_floor_plan_url_check
  check (
    floor_plan_url is null
    or (
      char_length(trim(both from floor_plan_url)) between 1 and 2048
      and floor_plan_url ~ '^https://[^[:space:]]+$'
    )
  );

alter table public.quote_revisions
  drop constraint if exists quote_revisions_floor_plan_url_check;
alter table public.quote_revisions
  add constraint quote_revisions_floor_plan_url_check
  check (
    floor_plan_url is null
    or (
      char_length(trim(both from floor_plan_url)) between 1 and 2048
      and floor_plan_url ~ '^https://[^[:space:]]+$'
    )
  );

comment on column public.quotes.floor_plan_url is
  'Optional public Storage URL for the 16:9 floor plan shown on this active quote token.';
comment on column public.quote_revisions.floor_plan_url is
  'Optional floor-plan URL captured with this quote revision.';

create or replace function public.submit_client_quote_revision(
  p_token text,
  p_items_snapshot jsonb,
  p_extra_services jsonb,
  p_guest_count integer,
  p_event_date date,
  p_client_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  quote_row public.quotes%rowtype;
  next_revision integer;
  revision_row public.quote_revisions%rowtype;
  safe_extra_services jsonb := case when jsonb_typeof(p_extra_services) = 'array' then p_extra_services else '[]'::jsonb end;
begin
  if p_token is null or length(trim(p_token)) < 8 then raise exception 'Invalid quote token'; end if;
  if p_items_snapshot is null or jsonb_typeof(p_items_snapshot) <> 'array' or jsonb_array_length(p_items_snapshot) = 0 then raise exception 'Quote items are required'; end if;
  if p_guest_count is null or p_guest_count < 1 or p_guest_count > 500 then raise exception 'Invalid guest count'; end if;
  if jsonb_array_length(safe_extra_services) > 20 then raise exception 'Too many extra services'; end if;

  select * into quote_row from public.quotes where token = p_token for update;
  if not found or quote_row.client_edit_status <> 'open' or quote_row.client_edit_expires_at is null or quote_row.client_edit_expires_at <= now() then raise exception 'Client editing is not open'; end if;
  select coalesce(max(revision_number), 0) + 1 into next_revision from public.quote_revisions where quote_id = quote_row.id;

  insert into public.quote_revisions (
    quote_id, revision_number, revision_source, status, items_snapshot, extra_services,
    transport_status, transport_amount, transport_note, floor_plan_url, guest_count, total_price,
    event_date, client_note, expires_at
  )
  values (
    quote_row.id, next_revision, 'client', 'pending_review', p_items_snapshot, safe_extra_services,
    quote_row.transport_status, quote_row.transport_amount, quote_row.transport_note,
    quote_row.floor_plan_url, p_guest_count, quote_row.total_price, p_event_date, p_client_note,
    quote_row.expires_at
  )
  returning * into revision_row;

  update public.quotes
     set client_edit_status = 'pending_review',
         client_edit_submitted_at = now(),
         automation_status = 'paused'
   where id = quote_row.id;
  insert into public.quote_activity (quote_id, client_id, activity_type, metadata)
  values (
    quote_row.id,
    quote_row.client_id,
    'client_edit_submitted',
    jsonb_build_object('revision_id', revision_row.id, 'revision_number', next_revision)
  );
  return jsonb_build_object('revision_id', revision_row.id, 'status', revision_row.status);
end;
$$;

grant execute on function public.submit_client_quote_revision(text, jsonb, jsonb, integer, date, text)
  to anon, authenticated;

-- get_quote_by_token(text) returns SETOF public.quotes, so its existing token-scoped query
-- includes floor_plan_url without widening table access or changing the RPC signature.
-- Verification queries:
-- select table_name, column_name, data_type, is_nullable
-- from information_schema.columns
-- where table_schema = 'public'
--   and table_name in ('quotes', 'quote_revisions')
--   and column_name = 'floor_plan_url'
-- order by table_name;
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conname in ('quotes_floor_plan_url_check', 'quote_revisions_floor_plan_url_check');
-- select relname, relrowsecurity
-- from pg_class
-- where oid in ('public.quotes'::regclass, 'public.quote_revisions'::regclass);
-- select pg_get_function_result('public.get_quote_by_token(text)'::regprocedure);
