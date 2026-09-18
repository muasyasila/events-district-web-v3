-- Assisted quote requests
-- Dependencies: custom_quote_requests, quotes, clients, and is_admin_secure().
-- Apply after a fresh database backup. This migration enriches the existing custom-request queue.
-- Verification: inspect the new columns/indexes, then submit a public assisted request and
-- open the linked request from the admin dashboard into the quote builder.

alter table public.custom_quote_requests
  add column if not exists request_kind text not null default 'custom_quote';
alter table public.custom_quote_requests
  add column if not exists source text;
alter table public.custom_quote_requests
  add column if not exists quote_token text;
alter table public.custom_quote_requests
  add column if not exists linked_quote_id bigint references public.quotes(id) on delete set null;
alter table public.custom_quote_requests
  add column if not exists preferred_channel text not null default 'email';
alter table public.custom_quote_requests
  add column if not exists requested_items_snapshot jsonb not null default '[]'::jsonb;
alter table public.custom_quote_requests
  add column if not exists admin_notes text;

alter table public.custom_quote_requests drop constraint if exists custom_quote_requests_kind_check;
alter table public.custom_quote_requests add constraint custom_quote_requests_kind_check
  check (request_kind in ('custom_quote', 'assisted_quote'));

alter table public.custom_quote_requests drop constraint if exists custom_quote_requests_channel_check;
alter table public.custom_quote_requests add constraint custom_quote_requests_channel_check
  check (preferred_channel in ('email', 'phone', 'whatsapp'));

create index if not exists custom_quote_requests_kind_idx
  on public.custom_quote_requests (request_kind, status, created_at desc);
create index if not exists custom_quote_requests_quote_token_idx
  on public.custom_quote_requests (quote_token);
create index if not exists custom_quote_requests_linked_quote_idx
  on public.custom_quote_requests (linked_quote_id);

comment on column public.custom_quote_requests.request_kind is 'custom_quote for a general custom request, assisted_quote when staff should build the proposal.';
comment on column public.custom_quote_requests.requested_items_snapshot is 'Optional client-selected item context; never treated as approved pricing.';
comment on column public.custom_quote_requests.linked_quote_id is 'Quote created by staff from this request.';

-- Verification queries:
-- select column_name, data_type, column_default from information_schema.columns where table_schema = 'public' and table_name = 'custom_quote_requests' and column_name in ('request_kind', 'source', 'quote_token', 'linked_quote_id', 'preferred_channel', 'requested_items_snapshot', 'admin_notes') order by ordinal_position;
-- select indexname, indexdef from pg_indexes where schemaname = 'public' and tablename = 'custom_quote_requests' and indexname like 'custom_quote_requests_%_idx';
-- select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.custom_quote_requests'::regclass and conname like 'custom_quote_requests_%_check';
