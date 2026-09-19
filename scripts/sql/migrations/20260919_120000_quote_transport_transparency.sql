-- Explicit transport status and pricing for saved quotes.
-- Dependencies: public.quotes, public.create_quote(), public.get_quote_by_token().
-- Apply after a fresh database backup. This migration is additive and rerunnable.
-- RLS/grants: no policy changes; existing quote policies and token-scoped RPCs remain
-- the access boundary. The create_quote RPC must preserve these quote fields from p_data.
-- Verification: inspect the columns/constraints, create one quote in each flow, and
-- retrieve it by token to confirm the transport fields survive the RPC boundary.

alter table public.quotes
  add column if not exists transport_status text not null default 'not_included';

alter table public.quotes
  add column if not exists transport_amount numeric(12, 2) not null default 0;

alter table public.quotes
  add column if not exists transport_note text;

alter table public.quotes drop constraint if exists quotes_transport_status_check;
alter table public.quotes add constraint quotes_transport_status_check
  check (transport_status in ('not_included', 'pending', 'quoted', 'included'));

alter table public.quotes drop constraint if exists quotes_transport_amount_check;
alter table public.quotes add constraint quotes_transport_amount_check
  check (transport_amount >= 0);

create index if not exists quotes_transport_status_idx
  on public.quotes (transport_status);

comment on column public.quotes.transport_status is
  'Transport treatment for this quote: not_included, pending, quoted, or included.';
comment on column public.quotes.transport_amount is
  'Standalone transport amount in KES when transport_status is quoted or included.';
comment on column public.quotes.transport_note is
  'Client-facing transport context such as venue distance or delivery notes.';

-- Verification queries:
-- select column_name, data_type, is_nullable, column_default
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'quotes'
--   and column_name in ('transport_status', 'transport_amount', 'transport_note')
-- order by ordinal_position;
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conrelid = 'public.quotes'::regclass
--   and conname in ('quotes_transport_status_check', 'quotes_transport_amount_check');
-- select q.token, q.transport_status, q.transport_amount, q.transport_note
-- from public.quotes q
-- order by q.created_at desc nulls last
-- limit 5;
