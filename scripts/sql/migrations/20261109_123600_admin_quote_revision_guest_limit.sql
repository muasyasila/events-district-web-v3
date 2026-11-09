-- Align admin quote revision guest counts with the existing 10,000-guest admin limit.
-- Dependencies: public.quote_revisions and quote_revisions_guest_count_check.
-- RLS/grants: no policy or grant changes; existing authenticated admin access is unchanged.
-- Client-submitted revisions remain capped at 500 by submit_client_quote_revision validation.
-- Verification: inspect the constraint definition and save an admin revision with 10,000 guests.
-- Rollback: restore the 500-guest check only if no revision has more than 500 guests.

alter table public.quote_revisions
  drop constraint if exists quote_revisions_guest_count_check;

alter table public.quote_revisions
  add constraint quote_revisions_guest_count_check
  check (guest_count > 0 and guest_count <= 10000);

-- Verification query:
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conrelid = 'public.quote_revisions'::regclass
--   and conname = 'quote_revisions_guest_count_check';
