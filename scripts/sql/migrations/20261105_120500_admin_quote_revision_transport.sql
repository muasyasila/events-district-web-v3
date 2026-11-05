-- Preserve transport details in each quote revision, including client-submitted revisions.
-- Dependencies: public.quotes, public.quote_revisions, and the six-argument
-- submit_client_quote_revision(text, jsonb, jsonb, integer, date, text) RPC.
-- RLS/grants: no policy changes; the existing quote_revisions RLS and RPC grants remain.
-- Verification: inspect the new columns, submit a client edit, and confirm the revision
-- snapshots the quote's current transport fields; approve an admin revision and inspect quotes.
-- Rollback: dropping these columns discards transport history for revisions created after
-- this migration. Do not roll back after such revisions have been created.

alter table public.quote_revisions
  add column if not exists transport_status text,
  add column if not exists transport_amount numeric(12, 2),
  add column if not exists transport_note text;

alter table public.quote_revisions
  drop constraint if exists quote_revisions_transport_status_check;
alter table public.quote_revisions
  add constraint quote_revisions_transport_status_check
  check (
    transport_status is null
    or transport_status in ('not_included', 'pending', 'quoted', 'included')
  );

alter table public.quote_revisions
  drop constraint if exists quote_revisions_transport_amount_check;
alter table public.quote_revisions
  add constraint quote_revisions_transport_amount_check
  check (transport_amount is null or transport_amount >= 0);

comment on column public.quote_revisions.transport_status is
  'Transport treatment captured for this revision; NULL identifies revisions created before transport snapshots were added.';
comment on column public.quote_revisions.transport_amount is
  'Transport amount in KES captured for this revision.';
comment on column public.quote_revisions.transport_note is
  'Client-facing transport context captured for this revision.';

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
    transport_status, transport_amount, transport_note, guest_count, total_price,
    event_date, client_note, expires_at
  )
  values (
    quote_row.id, next_revision, 'client', 'pending_review', p_items_snapshot, safe_extra_services,
    quote_row.transport_status, quote_row.transport_amount, quote_row.transport_note,
    p_guest_count, quote_row.total_price, p_event_date, p_client_note, quote_row.expires_at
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

-- Verification queries:
-- select column_name, data_type, is_nullable
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'quote_revisions'
--   and column_name in ('transport_status', 'transport_amount', 'transport_note')
-- order by ordinal_position;
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conrelid = 'public.quote_revisions'::regclass
--   and conname in ('quote_revisions_transport_status_check', 'quote_revisions_transport_amount_check');
-- select r.id, r.transport_status, r.transport_amount, r.transport_note,
--        q.transport_status, q.transport_amount, q.transport_note
-- from public.quote_revisions r
-- join public.quotes q on q.id = r.quote_id
-- order by r.created_at desc
-- limit 10;
