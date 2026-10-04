-- Preserve source item identities and import complete package setup variants.
-- Dependencies: services, categories, items, packages, package_items,
-- public.is_admin_secure(), and the import_catalog_items function.
-- RLS/grants: mapping tables have RLS and authenticated-admin SELECT only;
-- SECURITY DEFINER RPCs check is_admin_secure() and are EXECUTABLE only by authenticated.
-- Apply after a fresh database backup. This replaces the importer from the
-- preceding Traditional Ceremony migration without editing an applied migration.
-- Rollback: restore the function from 20261001_120000 and drop the two import-map tables.
-- Verification: inspect table RLS/ACLs and function definitions, then import duplicate-tier
-- items and all packages; confirm both setup variants point to mapped destination items.

create table if not exists public.catalog_item_import_map (
  source_service_id bigint not null references public.services(id) on delete cascade,
  source_item_id bigint not null references public.items(id) on delete cascade,
  destination_service_id bigint not null references public.services(id) on delete cascade,
  destination_item_id bigint not null references public.items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (source_service_id, source_item_id, destination_service_id),
  check (source_service_id <> destination_service_id)
);

create table if not exists public.catalog_package_import_map (
  source_service_id bigint not null references public.services(id) on delete cascade,
  source_package_id bigint not null references public.packages(id) on delete cascade,
  destination_service_id bigint not null references public.services(id) on delete cascade,
  destination_package_id bigint not null references public.packages(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (source_service_id, source_package_id, destination_service_id),
  check (source_service_id <> destination_service_id)
);

alter table public.catalog_item_import_map enable row level security;
alter table public.catalog_package_import_map enable row level security;

drop policy if exists catalog_item_import_map_admin_select on public.catalog_item_import_map;
create policy catalog_item_import_map_admin_select on public.catalog_item_import_map
  for select to authenticated using (public.is_admin_secure());
drop policy if exists catalog_package_import_map_admin_select on public.catalog_package_import_map;
create policy catalog_package_import_map_admin_select on public.catalog_package_import_map
  for select to authenticated using (public.is_admin_secure());

revoke all on table public.catalog_item_import_map from public, anon, authenticated;
revoke all on table public.catalog_package_import_map from public, anon, authenticated;
grant select on table public.catalog_item_import_map to authenticated;
grant select on table public.catalog_package_import_map to authenticated;

create or replace function public.import_catalog_items(
  p_source_service_id bigint,
  p_destination_service_id bigint,
  p_selections jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  source_service_name text;
  destination_service_name text;
  selection jsonb;
  source_item record;
  destination_category_id bigint;
  destination_item record;
  v_destination_item_id bigint;
  destination_name text;
  update_fields text[];
  added_count integer := 0;
  updated_count integer := 0;
  skipped_count integer := 0;
  category_count integer := 0;
begin
  if public.is_admin_secure() is not true then
    raise exception 'Admin access required';
  end if;

  if p_source_service_id = p_destination_service_id then
    raise exception 'Source and destination services must be different';
  end if;

  select name into source_service_name
    from public.services
   where id = p_source_service_id and is_active = true;
  select name into destination_service_name
    from public.services
   where id = p_destination_service_id and is_active = true;

  if source_service_name is null or destination_service_name is null then
    raise exception 'Source or destination service not found';
  end if;

  if not (
    lower(trim(source_service_name)) in ('traditional ceremony', 'traditional ceremonies')
    or lower(trim(destination_service_name)) in ('traditional ceremony', 'traditional ceremonies')
    or (
      lower(trim(source_service_name)) in ('birthday', 'graduation')
      and lower(trim(destination_service_name)) in ('birthday', 'graduation')
      and lower(trim(source_service_name)) <> lower(trim(destination_service_name))
    )
  ) then
    raise exception 'This service transfer is not supported';
  end if;

  for selection in select * from jsonb_array_elements(coalesce(p_selections, '[]'::jsonb)) loop
    select i.*, c.name as category_name, c.icon as category_icon,
           c.display_order as category_display_order, c.is_active as category_is_active
      into source_item
      from public.items i
      join public.categories c on c.id = i.category_id
     where i.id = (selection->>'source_item_id')::bigint
       and i.service_id = p_source_service_id;

    if source_item.id is null then
      raise exception 'A selected source item no longer exists';
    end if;

    destination_name := coalesce(nullif(trim(selection->>'destination_name'), ''), source_item.name);
    v_destination_item_id := null;

    select map.destination_item_id into v_destination_item_id
      from public.catalog_item_import_map as map
     where source_service_id = p_source_service_id
       and source_item_id = source_item.id
       and destination_service_id = p_destination_service_id;

    if v_destination_item_id is not null then
      select * into destination_item
        from public.items
       where id = v_destination_item_id and service_id = p_destination_service_id;
    else
      select * into destination_item
        from public.items i
       where i.service_id = p_destination_service_id
         and lower(regexp_replace(trim(i.name), '\s+', ' ', 'g')) =
             lower(regexp_replace(trim(destination_name), '\s+', ' ', 'g'))
         and lower(trim(i.source_tier)) = lower(trim(source_item.source_tier))
       limit 1;
      v_destination_item_id := destination_item.id;
    end if;

    if destination_item.id is null then
      destination_category_id := null;
      select id into destination_category_id
        from public.categories
       where service_id = p_destination_service_id
         and lower(regexp_replace(trim(name), '\s+', ' ', 'g')) =
             lower(regexp_replace(trim(source_item.category_name), '\s+', ' ', 'g'))
       limit 1;

      if destination_category_id is null then
        insert into public.categories (service_id, name, icon, display_order, is_active)
        values (
          p_destination_service_id,
          source_item.category_name,
          source_item.category_icon,
          source_item.category_display_order,
          source_item.category_is_active
        )
        returning id into destination_category_id;
        category_count := category_count + 1;
      end if;

      insert into public.items (
        service_id, category_id, name, description, base_price, unit_type,
        source_tier, image_url, popular, is_active, quantity_rule, max_capacity,
        default_auto_calculate
      ) values (
        p_destination_service_id, destination_category_id, destination_name,
        source_item.description, source_item.base_price, source_item.unit_type,
        source_item.source_tier, source_item.image_url, source_item.popular,
        source_item.is_active, source_item.quantity_rule, source_item.max_capacity,
        source_item.default_auto_calculate
      ) returning id into v_destination_item_id;
      select * into destination_item from public.items where id = v_destination_item_id;
      added_count := added_count + 1;
    else
      update_fields := array(select jsonb_array_elements_text(coalesce(selection->'update_fields', '[]'::jsonb)));

      if cardinality(update_fields) is null or cardinality(update_fields) = 0 then
        skipped_count := skipped_count + 1;
      else
        update public.items
           set description = case when 'description' = any(update_fields) then source_item.description else destination_item.description end,
               base_price = case when 'base_price' = any(update_fields) then source_item.base_price else destination_item.base_price end,
               unit_type = case when 'unit_type' = any(update_fields) then source_item.unit_type else destination_item.unit_type end,
               source_tier = case when 'source_tier' = any(update_fields) then source_item.source_tier else destination_item.source_tier end,
               image_url = case when 'image_url' = any(update_fields) then source_item.image_url else destination_item.image_url end,
               popular = case when 'popular' = any(update_fields) then source_item.popular else destination_item.popular end,
               is_active = case when 'is_active' = any(update_fields) then source_item.is_active else destination_item.is_active end,
               quantity_rule = case when 'quantity_rule' = any(update_fields) then source_item.quantity_rule else destination_item.quantity_rule end,
               max_capacity = case when 'max_capacity' = any(update_fields) then source_item.max_capacity else destination_item.max_capacity end,
               default_auto_calculate = case when 'default_auto_calculate' = any(update_fields) then source_item.default_auto_calculate else destination_item.default_auto_calculate end
         where id = destination_item.id;
        updated_count := updated_count + 1;
      end if;
    end if;

    insert into public.catalog_item_import_map (
      source_service_id, source_item_id, destination_service_id, destination_item_id
    ) values (
      p_source_service_id, source_item.id, p_destination_service_id, v_destination_item_id
    )
    on conflict (source_service_id, source_item_id, destination_service_id)
    do update set destination_item_id = excluded.destination_item_id;
  end loop;

  return jsonb_build_object(
    'added_count', added_count,
    'updated_count', updated_count,
    'skipped_count', skipped_count,
    'category_count', category_count
  );
end;
$$;

revoke all on function public.import_catalog_items(bigint, bigint, jsonb) from public;
grant execute on function public.import_catalog_items(bigint, bigint, jsonb) to authenticated;

create or replace function public.import_catalog_packages(
  p_source_service_id bigint,
  p_destination_service_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  source_service_name text;
  destination_service_name text;
  source_package record;
  source_package_item record;
  v_destination_package_id bigint;
  v_destination_item_id bigint;
  package_count integer := 0;
  setup_item_count integer := 0;
begin
  if public.is_admin_secure() is not true then
    raise exception 'Admin access required';
  end if;

  if p_source_service_id = p_destination_service_id then
    raise exception 'Source and destination services must be different';
  end if;

  select name into source_service_name
    from public.services where id = p_source_service_id and is_active = true;
  select name into destination_service_name
    from public.services where id = p_destination_service_id and is_active = true;

  if source_service_name is null or destination_service_name is null then
    raise exception 'Source or destination service not found';
  end if;

  if not (
    lower(trim(source_service_name)) in ('traditional ceremony', 'traditional ceremonies')
    or lower(trim(destination_service_name)) in ('traditional ceremony', 'traditional ceremonies')
    or (
      lower(trim(source_service_name)) in ('birthday', 'graduation')
      and lower(trim(destination_service_name)) in ('birthday', 'graduation')
      and lower(trim(source_service_name)) <> lower(trim(destination_service_name))
    )
  ) then
    raise exception 'This service transfer is not supported';
  end if;

  for source_package in
    select id, name, description, display_order, is_active, source_tier, base_price
      from public.packages
     where service_id = p_source_service_id and is_active = true
     order by display_order, id
  loop
    v_destination_package_id := null;
    select package_map.destination_package_id into v_destination_package_id
      from public.catalog_package_import_map as package_map
     where source_service_id = p_source_service_id
       and source_package_id = source_package.id
       and destination_service_id = p_destination_service_id;

    if v_destination_package_id is null then
      select id into v_destination_package_id
        from public.packages
       where service_id = p_destination_service_id
         and lower(trim(name)) = lower(trim(source_package.name))
         and source_tier is not distinct from source_package.source_tier
       limit 1;

      if v_destination_package_id is null then
        insert into public.packages (
          service_id, name, description, display_order, is_active, source_tier, base_price
        ) values (
          p_destination_service_id, source_package.name, source_package.description,
          source_package.display_order, source_package.is_active, source_package.source_tier,
          source_package.base_price
        ) returning id into v_destination_package_id;
        package_count := package_count + 1;
      end if;

      insert into public.catalog_package_import_map (
        source_service_id, source_package_id, destination_service_id, destination_package_id
      ) values (
        p_source_service_id, source_package.id, p_destination_service_id, v_destination_package_id
      )
      on conflict (source_service_id, source_package_id, destination_service_id)
      do update set destination_package_id = excluded.destination_package_id;
    end if;

    for source_package_item in
      select item_id, quantity_included, setup_type, is_manual_override, manual_quantity
        from public.package_items
       where package_id = source_package.id
       order by setup_type, item_id
    loop
      select item_map.destination_item_id into v_destination_item_id
        from public.catalog_item_import_map as item_map
       where source_service_id = p_source_service_id
         and source_item_id = source_package_item.item_id
         and destination_service_id = p_destination_service_id;

      if v_destination_item_id is null then
        raise exception 'Import all package items before importing packages';
      end if;

      if not exists (
        select 1 from public.package_items
         where package_id = v_destination_package_id
           and item_id = v_destination_item_id
           and setup_type = source_package_item.setup_type
      ) then
        insert into public.package_items (
          package_id, item_id, quantity_included, setup_type,
          is_manual_override, manual_quantity
        ) values (
          v_destination_package_id, v_destination_item_id, source_package_item.quantity_included,
          source_package_item.setup_type, source_package_item.is_manual_override,
          source_package_item.manual_quantity
        );
        setup_item_count := setup_item_count + 1;
      end if;
    end loop;
  end loop;

  return jsonb_build_object(
    'packages_added', package_count,
    'setup_items_added', setup_item_count
  );
end;
$$;

revoke all on function public.import_catalog_packages(bigint, bigint) from public;
grant execute on function public.import_catalog_packages(bigint, bigint) to authenticated;

-- Verification queries:
-- select pg_get_functiondef('public.import_catalog_items(bigint,bigint,jsonb)'::regprocedure);
-- select pg_get_functiondef('public.import_catalog_packages(bigint,bigint)'::regprocedure);
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('catalog_item_import_map','catalog_package_import_map');
-- select p.proacl from pg_proc p where p.oid in ('public.import_catalog_items(bigint,bigint,jsonb)'::regprocedure, 'public.import_catalog_packages(bigint,bigint)'::regprocedure);