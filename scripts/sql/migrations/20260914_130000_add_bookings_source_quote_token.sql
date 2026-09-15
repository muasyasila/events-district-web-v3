-- Add the public quote token to bookings so the original saved quote can be reopened from the booking record.
-- Dependency: public.bookings already exists from 20260914_120000_bookings.sql.
-- Verification: inspect public.bookings.source_quote_token and confirm quote conversion retains the token.

begin;

alter table public.bookings
  add column if not exists source_quote_token text;

create index if not exists bookings_source_quote_token_idx
  on public.bookings (source_quote_token);

comment on column public.bookings.source_quote_token is 'Public token of the originating saved quote so the private quote link can be reopened from the booking.';

commit;
