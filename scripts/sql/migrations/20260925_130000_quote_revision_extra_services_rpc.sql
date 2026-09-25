-- Preserve admin extra-service snapshots when a client submits an edit request.
-- Dependencies: 20260918_150000_quote_revisions_and_client_editing.sql.
-- This adds a six-argument overload; the existing five-argument RPC remains available.
-- Verification: submit a client edit for a quote with extra_services and inspect the revision.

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

  insert into public.quote_revisions (quote_id, revision_number, revision_source, status, items_snapshot, extra_services, guest_count, total_price, event_date, client_note, expires_at)
  values (quote_row.id, next_revision, 'client', 'pending_review', p_items_snapshot, safe_extra_services, p_guest_count, quote_row.total_price, p_event_date, p_client_note, quote_row.expires_at)
  returning * into revision_row;

  update public.quotes set client_edit_status = 'pending_review', client_edit_submitted_at = now(), automation_status = 'paused' where id = quote_row.id;
  insert into public.quote_activity (quote_id, client_id, activity_type, metadata) values (quote_row.id, quote_row.client_id, 'client_edit_submitted', jsonb_build_object('revision_id', revision_row.id, 'revision_number', next_revision));
  return jsonb_build_object('revision_id', revision_row.id, 'status', revision_row.status);
end;
$$;

grant execute on function public.submit_client_quote_revision(text, jsonb, jsonb, integer, date, text) to anon, authenticated;