-- Quote email pause, resume, and permanent cancellation semantics.
-- Dependencies: public.quotes, public.email_queue, public.quote_activity, public.is_admin_secure().
-- Apply after a fresh database backup. This replaces the existing automation RPC;
-- it does not change table structure or Row-Level Security policies.
-- Verification:
--   1. Confirm this function is SECURITY DEFINER and executable by authenticated only.
--   2. As an admin, pause a quote and confirm all pending rows (including due rows) become paused.
--   3. Resume after one or more scheduled times have passed; confirm overdue rows become skipped
--      and only future, pre-deadline rows become pending.
--   4. Cancel a quote and confirm every pending/paused row becomes cancelled; a later resume fails.
--   5. Confirm the cron worker's email-row eligibility RPC returns false after pause, skip, or cancel.
-- Rollback: restore the prior set_quote_automation_status definition from
--   20260922_120000_client_email_conversations.sql only after considering its weaker queue behavior.

create or replace function public.set_quote_automation_status(
  p_quote_id bigint,
  p_status text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_status text;
  quote_token_value text;
  changed_count integer := 0;
  skipped_count integer := 0;
begin
  if not public.is_admin_secure() then
    raise exception 'Admin access required';
  end if;

  if p_status not in ('active', 'paused', 'cancelled') then
    raise exception 'Invalid automation status';
  end if;

  select automation_status, token
    into current_status, quote_token_value
    from public.quotes
   where id = p_quote_id
   for update;

  if not found then
    raise exception 'Quote not found';
  end if;

  if current_status = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'Cancelled quote automation cannot be resumed';
  end if;

  if current_status = 'completed' and p_status <> 'cancelled' then
    raise exception 'Completed quote automation cannot be resumed';
  end if;

  if p_status = 'active' and current_status = 'active' then
    return jsonb_build_object(
      'status', p_status,
      'changed_queue_rows', 0,
      'skipped_queue_rows', 0
    );
  end if;

  if p_status = 'active' and current_status <> 'paused' then
    raise exception 'Only paused quote automation can be resumed';
  end if;

  update public.quotes
     set automation_status = p_status,
         updated_at = now()
   where id = p_quote_id;

  if p_status = 'paused' then
    update public.email_queue
       set status = 'paused'
     where (quote_id = p_quote_id or quote_token = quote_token_value)
       and status = 'pending';
    get diagnostics changed_count = row_count;
  elsif p_status = 'active' then
    update public.email_queue
       set status = 'skipped'
     where (quote_id = p_quote_id or quote_token = quote_token_value)
       and status in ('pending', 'paused')
       and (
         scheduled_for <= now()
         or (event_deadline is not null and scheduled_for >= event_deadline)
       );
    get diagnostics skipped_count = row_count;

    update public.email_queue
       set status = 'pending'
     where (quote_id = p_quote_id or quote_token = quote_token_value)
       and status = 'paused'
       and scheduled_for > now()
       and (event_deadline is null or scheduled_for < event_deadline);
    get diagnostics changed_count = row_count;
    changed_count := changed_count + skipped_count;
  else
    update public.email_queue
       set status = 'cancelled'
     where (quote_id = p_quote_id or quote_token = quote_token_value)
       and status in ('pending', 'paused');
    get diagnostics changed_count = row_count;
  end if;

  insert into public.quote_activity (quote_id, client_id, activity_type, metadata)
  select q.id,
         q.client_id,
         'automation_' || p_status,
         jsonb_build_object(
           'changed_queue_rows', changed_count,
           'skipped_queue_rows', skipped_count
         )
    from public.quotes q
   where q.id = p_quote_id;

  return jsonb_build_object(
    'status', p_status,
    'changed_queue_rows', changed_count,
    'skipped_queue_rows', skipped_count
  );
end;
$$;

create or replace function public.is_due_pending_email_queue_row(p_id integer)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.email_queue
     where id = p_id
       and status = 'pending'
       and scheduled_for <= now()
  );
$$;

revoke all on function public.set_quote_automation_status(bigint, text) from public, anon, service_role;
grant execute on function public.set_quote_automation_status(bigint, text) to authenticated;
revoke all on function public.is_due_pending_email_queue_row(integer) from public;
grant execute on function public.is_due_pending_email_queue_row(integer) to anon, authenticated, service_role;

-- Confirm no email_queue status constraint rejects the new 'skipped' state.
-- The checked-in baseline defines this column as text without a status check constraint.
-- select conname from pg_constraint where conrelid = 'public.email_queue'::regclass and contype = 'c';
-- select routine_name, security_type from information_schema.routines
--  where routine_schema = 'public' and routine_name in ('set_quote_automation_status', 'is_due_pending_email_queue_row');
