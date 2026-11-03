-- Store custom event names on admin-assisted quotes that combine catalog items across services.
-- Dependencies: public.quotes and its existing authenticated-admin RLS policies.
-- RLS/grants: no changes; service_id remains nullable and existing quote table policies apply.
-- Verification: inspect the event_type column/constraint, quotes RLS state, and token RPC result.
-- Rollback: deploy the previous app first; retain custom event names for reference before dropping
-- the column or constraint.

alter table public.quotes
  add column if not exists event_type text;

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conrelid = 'public.quotes'::regclass
       and conname = 'quotes_event_type_length_check'
  ) then
    alter table public.quotes
      add constraint quotes_event_type_length_check
      check (
        event_type is null
        or char_length(trim(both from event_type)) between 1 and 120
      );
  end if;
end;
$$;

comment on column public.quotes.event_type is
  'Optional custom event label for admin-assisted quotes; null means use the linked service name.';

-- get_quote_by_token(text) returns SETOF public.quotes, so the new column is included without
-- changing its signature or widening its token-scoped access.
-- Verification queries:
-- select column_name, data_type, is_nullable
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'quotes' and column_name = 'event_type';
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conrelid = 'public.quotes'::regclass and conname = 'quotes_event_type_length_check';
-- select relrowsecurity from pg_class where oid = 'public.quotes'::regclass;
-- select pg_get_function_result('public.get_quote_by_token(text)'::regprocedure);