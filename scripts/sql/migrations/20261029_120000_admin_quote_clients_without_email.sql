-- Link every admin-builder proposal to a client profile, including link-only proposals.
-- Dependencies: public.clients, public.quotes, public.quote_activity, and
-- 20261028_214000_admin_link_only_quotes.sql.
-- RLS/grants: no changes; existing authenticated admin RLS remains the access boundary.
-- Verification: confirm clients.email is nullable, its nonblank constraint permits NULL,
-- the email index excludes NULL values, and no admin-builder quote remains unlinked.
-- Rollback: back up first; don't restore NOT NULL until every email-less client is assigned an
-- email or removed and all link-only quotes are re-linked or removed.

alter table public.clients
  alter column email drop not null;

alter table public.clients
  drop constraint if exists clients_email_not_blank;

alter table public.clients
  add constraint clients_email_not_blank
  check (email is null or length(trim(both from email)) > 3);

drop index if exists public.clients_email_unique_idx;

create unique index if not exists clients_email_unique_idx
  on public.clients (lower(trim(both from email)))
  where email is not null;

update public.clients
   set preferred_channel = 'phone'
 where email is null
   and phone is not null
   and preferred_channel = 'email';

do $$
declare
  quote_row record;
  matched_client_id uuid;
  quote_email text;
  quote_phone text;
begin
  for quote_row in
    select q.id, q.customer_name, q.customer_email, q.customer_phone, q.created_at
      from public.quotes q
     where q.created_by_type = 'admin'
       and q.source = 'admin_builder'
       and q.client_id is null
     order by q.created_at, q.id
  loop
    quote_email := nullif(lower(trim(both from quote_row.customer_email)), '');
    quote_phone := nullif(trim(both from quote_row.customer_phone), '');
    matched_client_id := null;

    if quote_email is not null then
      select c.id
        into matched_client_id
        from public.clients c
       where lower(trim(both from c.email)) = quote_email
       limit 1;
    elsif quote_phone is not null then
      select c.id
        into matched_client_id
        from public.clients c
        where nullif(trim(both from c.phone), '') = quote_phone
       order by c.last_activity_at desc
       limit 1;
    end if;

    if matched_client_id is null then
      insert into public.clients (
        email,
        name,
        phone,
        preferred_channel,
        first_seen_at,
        last_activity_at
      )
      values (
        quote_email,
        quote_row.customer_name,
        quote_phone,
        case when quote_email is null and quote_phone is not null then 'phone' else 'email' end,
        coalesce(quote_row.created_at, now()),
        coalesce(quote_row.created_at, now())
      )
      returning id into matched_client_id;
    end if;

    update public.quotes
       set client_id = matched_client_id
     where id = quote_row.id;

    update public.quote_activity
       set client_id = matched_client_id
     where quote_id = quote_row.id
       and client_id is null;
  end loop;
end;
$$;

comment on column public.clients.email is
  'Optional for admin-created client profiles; public quote submission still requires a validated email.';

-- Verification queries:
-- select is_nullable
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'clients' and column_name = 'email';
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conrelid = 'public.clients'::regclass and conname = 'clients_email_not_blank';
-- select indexname, indexdef from pg_indexes
-- where schemaname = 'public' and indexname = 'clients_email_unique_idx';
-- select count(*)
-- from public.quotes
-- where created_by_type = 'admin' and source = 'admin_builder'
--   and client_id is null; -- must be zero
