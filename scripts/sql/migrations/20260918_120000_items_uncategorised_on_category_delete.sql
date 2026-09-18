-- Preserve quote-builder items when an admin deletes their category.
-- Dependencies: public.categories and public.items from the live catalog baseline.
-- Apply after confirming the existing items.category_id foreign key in Supabase.
-- Verification:
--   select column_name, is_nullable from information_schema.columns
--   where table_schema = 'public' and table_name = 'items' and column_name = 'category_id';
--   select conname, pg_get_constraintdef(oid) from pg_constraint
--   where conrelid = 'public.items'::regclass and contype = 'f';

alter table public.items
  alter column category_id drop not null;

do $$
declare
  constraint_name text;
begin
  select con.conname
    into constraint_name
    from pg_constraint con
    join pg_attribute child_column
      on child_column.attrelid = con.conrelid
     and child_column.attnum = any(con.conkey)
    join pg_class parent_table
      on parent_table.oid = con.confrelid
    join pg_namespace parent_schema
      on parent_schema.oid = parent_table.relnamespace
   where con.conrelid = 'public.items'::regclass
     and con.contype = 'f'
     and child_column.attname = 'category_id'
     and parent_schema.nspname = 'public'
     and parent_table.relname = 'categories'
   limit 1;

  if constraint_name is not null then
    execute format('alter table public.items drop constraint %I', constraint_name);
  end if;
end $$;

alter table public.items
  add constraint items_category_id_fkey
  foreign key (category_id)
  references public.categories(id)
  on delete set null;
