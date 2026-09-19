-- Prevent duplicate delivery of the same approved quote revision.
-- Dependencies: public.quote_revisions, public.quotes, public.email_queue, public.is_admin_secure().
-- Apply after a fresh database backup. This migration is additive and rerunnable.
-- RLS/grants: preserves the existing authenticated admin-only quote_revisions policies.
-- Verification: concurrently attempt to claim one approved revision; exactly one request
-- must transition it to sending, then verify sent/failed state and timestamps.

alter table public.quote_revisions
  add column if not exists send_started_at timestamptz;

alter table public.quote_revisions
  add column if not exists send_error text;

alter table public.quotes
  add column if not exists admin_email_status text not null default 'not_sent';

alter table public.quotes
  add column if not exists admin_email_started_at timestamptz;

alter table public.quotes
  add column if not exists admin_email_sent_at timestamptz;

alter table public.quotes
  add column if not exists admin_email_error text;

alter table public.quote_revisions drop constraint if exists quote_revisions_status_check;
alter table public.quote_revisions add constraint quote_revisions_status_check
  check (status in ('draft', 'pending_review', 'approved', 'sending', 'sent', 'failed', 'rejected', 'superseded'));

alter table public.quotes drop constraint if exists quotes_admin_email_status_check;
alter table public.quotes add constraint quotes_admin_email_status_check
  check (admin_email_status in ('not_sent', 'sending', 'sent', 'failed'));

-- Existing admin sends were recorded in email_queue before this guard existed.
-- Preserve that history so an already-delivered quote cannot be sent again after migration.
update public.quotes q
   set admin_email_status = 'sent',
       admin_email_sent_at = coalesce(q.admin_email_sent_at, sent.sent_at, now())
  from (
    select distinct on (quote_id) quote_id, sent_at
      from public.email_queue
     where email_type = 'quote_ready'
       and status = 'sent'
       and quote_id is not null
     order by quote_id, sent_at desc nulls last
  ) sent
 where q.id = sent.quote_id
   and q.admin_email_status = 'not_sent';

create index if not exists quote_revisions_delivery_idx
  on public.quote_revisions (quote_id, status, revision_number desc);

comment on column public.quote_revisions.send_started_at is
  'When an admin claimed this revision for email delivery.';
comment on column public.quote_revisions.send_error is
  'Safe delivery error shown to admins when the send failed.';
comment on column public.quotes.admin_email_status is
  'Original admin quote email lifecycle: not_sent, sending, sent, or failed.';
comment on column public.quotes.admin_email_error is
  'Safe delivery error shown to admins when the original quote email failed.';

-- Verification queries:
-- select id, quote_id, revision_number, status, send_started_at, sent_at, send_error
-- from public.quote_revisions
-- order by created_at desc
-- limit 20;
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conrelid = 'public.quote_revisions'::regclass
--   and conname = 'quote_revisions_status_check';
-- select id, admin_email_status, admin_email_started_at, admin_email_sent_at, admin_email_error
-- from public.quotes
-- order by created_at desc nulls last
-- limit 20;