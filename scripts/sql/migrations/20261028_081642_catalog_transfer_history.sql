-- Migration: 20261028_081642_catalog_transfer_history
-- Depends on: 0000_baseline_schema, public.admin_audit_log, public.audit_admin_change(),
-- public.import_catalog_items(bigint, bigint, jsonb),
-- public.import_catalog_packages(bigint, bigint), and public.current_admin_role().
-- Purpose: Allow catalog transfers between any two active services and expose audited
-- item/package history, including historical catalog rows already present in admin_audit_log.
-- Access/RLS: Keep admin_audit_log RLS unchanged. History RPCs require Owner/Admin and are
-- executable only by authenticated users. Import RPCs still require an active admin and
-- remain unavailable to anon.
-- Verification: inspect function definitions/ACLs and the audit index; test item and package
-- transfers between arbitrary active services as Owner/Admin; verify inserts and updates record
-- actor, old/new snapshots, source/destination metadata, and Nairobi-displayable timestamps.
-- Rollback: restore the two importer functions and audit trigger function from the preceding
-- migration/baseline and drop the two history RPCs and index. Retain audit rows already written.

begin;

create index if not exists admin_audit_log_catalog_history_idx
  on public.admin_audit_log (resource_type, resource_id, created_at desc, id desc)
  where resource_type in ('items', 'packages', 'package_items');

create or replace function public.audit_admin_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  old_record jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end;
  new_record jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end;
  target_id uuid := null;
  resource_id_value text := null;
  transfer_context jsonb := null;
  audit_details jsonb;
begin
  if tg_table_name = 'admin_roles' then
    target_id := coalesce((to_jsonb(new)->>'user_id')::uuid, (to_jsonb(old)->>'user_id')::uuid);
    resource_id_value := target_id::text;
  elsif tg_table_name = 'package_items' then
    resource_id_value := coalesce(to_jsonb(new)->>'package_id', to_jsonb(old)->>'package_id');
  elsif tg_table_name in ('items', 'packages', 'settings') then
    resource_id_value := coalesce(to_jsonb(new)->>'id', to_jsonb(old)->>'id');
  end if;

  transfer_context := nullif(current_setting('app.catalog_transfer_context', true), '')::jsonb;
  audit_details := jsonb_build_object('old', old_record, 'new', new_record);
  if transfer_context is not null then
    audit_details := audit_details || jsonb_build_object('catalog_transfer', transfer_context);
  end if;

  insert into public.admin_audit_log (
    actor_user_id,
    target_user_id,
    action,
    resource_type,
    resource_id,
    details
  ) values (
    auth.uid(),
    target_id,
    lower(tg_op),
    tg_table_name,
    resource_id_value,
    audit_details
  );

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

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
  destination_match_count integer;
  update_fields text[];
  has_changes boolean;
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

  if jsonb_typeof(coalesce(p_selections, '[]'::jsonb)) <> 'array' then
    raise exception 'Selections must be an array';
  end if;

  for selection in
    select * from jsonb_array_elements(coalesce(p_selections, '[]'::jsonb))
  loop
    select i.*, c.name as category_name, c.icon as category_icon,
           c.display_order as category_display_order, c.is_active as category_is_active
      into source_item
      from public.items i
      left join public.categories c on c.id = i.category_id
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
       where id = v_destination_item_id
         and service_id = p_destination_service_id;
    else
      select count(*) into destination_match_count
        from public.items i
       where i.service_id = p_destination_service_id
         and lower(regexp_replace(trim(i.name), '\s+', ' ', 'g')) =
             lower(regexp_replace(trim(destination_name), '\s+', ' ', 'g'))
         and lower(trim(coalesce(i.source_tier, ''))) =
             lower(trim(coalesce(source_item.source_tier, '')));

      if destination_match_count > 1 then
        raise exception 'Multiple destination items match "%"; resolve the duplicate before importing',
          destination_name;
      end if;

      select * into destination_item
        from public.items i
       where i.service_id = p_destination_service_id
         and lower(regexp_replace(trim(i.name), '\s+', ' ', 'g')) =
             lower(regexp_replace(trim(destination_name), '\s+', ' ', 'g'))
         and lower(trim(coalesce(i.source_tier, ''))) =
             lower(trim(coalesce(source_item.source_tier, '')));
      v_destination_item_id := destination_item.id;
    end if;

    if destination_item.id is null then
      destination_category_id := null;
      if source_item.category_name is not null then
        select count(*) into destination_match_count
          from public.categories
         where service_id = p_destination_service_id
           and lower(regexp_replace(trim(name), '\s+', ' ', 'g')) =
               lower(regexp_replace(trim(source_item.category_name), '\s+', ' ', 'g'));

        if destination_match_count > 1 then
          raise exception 'Multiple destination categories match "%"; resolve the duplicate before importing',
            source_item.category_name;
        end if;

        select id into destination_category_id
          from public.categories
         where service_id = p_destination_service_id
           and lower(regexp_replace(trim(name), '\s+', ' ', 'g')) =
               lower(regexp_replace(trim(source_item.category_name), '\s+', ' ', 'g'));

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
      end if;

      perform set_config(
        'app.catalog_transfer_context',
        jsonb_build_object(
          'transfer_type', 'item',
          'source_service_id', p_source_service_id,
          'source_service_name', source_service_name,
          'destination_service_id', p_destination_service_id,
          'destination_service_name', destination_service_name,
          'source_item_id', source_item.id,
          'source_item_name', source_item.name,
          'source_item_snapshot', to_jsonb(source_item),
          'destination_item_name', destination_name
        )::text,
        true
      );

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
      perform set_config('app.catalog_transfer_context', '', true);
      added_count := added_count + 1;
    else
      if jsonb_typeof(coalesce(selection->'update_fields', '[]'::jsonb)) <> 'array' then
        raise exception 'Item update fields must be an array';
      end if;

      update_fields := array(
        select distinct jsonb_array_elements_text(coalesce(selection->'update_fields', '[]'::jsonb))
      );

      if exists (
        select 1
          from unnest(update_fields) as selected_field(value)
         where value <> all (array[
           'description', 'base_price', 'unit_type', 'source_tier', 'image_url',
           'popular', 'is_active', 'quantity_rule', 'max_capacity',
           'default_auto_calculate'
         ]::text[])
      ) then
        raise exception 'A selected item field cannot be updated';
      end if;

      has_changes :=
        ('description' = any(update_fields) and source_item.description is distinct from destination_item.description)
        or ('base_price' = any(update_fields) and source_item.base_price is distinct from destination_item.base_price)
        or ('unit_type' = any(update_fields) and source_item.unit_type is distinct from destination_item.unit_type)
        or ('source_tier' = any(update_fields) and source_item.source_tier is distinct from destination_item.source_tier)
        or ('image_url' = any(update_fields) and source_item.image_url is distinct from destination_item.image_url)
        or ('popular' = any(update_fields) and source_item.popular is distinct from destination_item.popular)
        or ('is_active' = any(update_fields) and source_item.is_active is distinct from destination_item.is_active)
        or ('quantity_rule' = any(update_fields) and source_item.quantity_rule is distinct from destination_item.quantity_rule)
        or ('max_capacity' = any(update_fields) and source_item.max_capacity is distinct from destination_item.max_capacity)
        or ('default_auto_calculate' = any(update_fields) and source_item.default_auto_calculate is distinct from destination_item.default_auto_calculate);

      if coalesce(has_changes, false) then
        perform set_config(
          'app.catalog_transfer_context',
          jsonb_build_object(
            'transfer_type', 'item',
            'source_service_id', p_source_service_id,
            'source_service_name', source_service_name,
            'destination_service_id', p_destination_service_id,
            'destination_service_name', destination_service_name,
            'source_item_id', source_item.id,
            'source_item_name', source_item.name,
            'source_item_snapshot', to_jsonb(source_item),
            'destination_item_id', destination_item.id,
            'destination_item_name', destination_item.name,
            'updated_fields', to_jsonb(update_fields)
          )::text,
          true
        );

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
        perform set_config('app.catalog_transfer_context', '', true);
        updated_count := updated_count + 1;
      else
        skipped_count := skipped_count + 1;
        insert into public.admin_audit_log (
          actor_user_id,
          action,
          resource_type,
          resource_id,
          details
        ) values (
          auth.uid(),
          'transfer',
          'items',
          destination_item.id::text,
          jsonb_build_object(
            'old', to_jsonb(destination_item),
            'new', to_jsonb(destination_item),
            'catalog_transfer', jsonb_build_object(
              'transfer_type', 'item',
              'source_service_id', p_source_service_id,
              'source_service_name', source_service_name,
              'destination_service_id', p_destination_service_id,
              'destination_service_name', destination_service_name,
              'source_item_id', source_item.id,
              'source_item_name', source_item.name,
              'source_item_snapshot', to_jsonb(source_item),
              'destination_item_id', destination_item.id,
              'destination_item_name', destination_item.name,
              'updated_fields', to_jsonb(update_fields)
            )
          )
        );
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

  perform set_config('app.catalog_transfer_context', '', true);

  return jsonb_build_object(
    'added_count', added_count,
    'updated_count', updated_count,
    'skipped_count', skipped_count,
    'category_count', category_count
  );
end;
$$;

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
  destination_package_snapshot jsonb;
  destination_package_created boolean;
  destination_match_count integer;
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

  for source_package in
    select id, name, description, display_order, is_active, source_tier, base_price
      from public.packages
     where service_id = p_source_service_id and is_active = true
     order by display_order, id
  loop
    v_destination_package_id := null;
    destination_package_created := false;
    select package_map.destination_package_id into v_destination_package_id
      from public.catalog_package_import_map as package_map
     where source_service_id = p_source_service_id
       and source_package_id = source_package.id
       and destination_service_id = p_destination_service_id;

    if v_destination_package_id is null then
      select count(*) into destination_match_count
        from public.packages
       where service_id = p_destination_service_id
         and lower(trim(name)) = lower(trim(source_package.name))
         and source_tier is not distinct from source_package.source_tier;

      if destination_match_count > 1 then
        raise exception 'Multiple destination packages match "%"; resolve the duplicate before importing',
          source_package.name;
      end if;

      select id into v_destination_package_id
        from public.packages
       where service_id = p_destination_service_id
         and lower(trim(name)) = lower(trim(source_package.name))
         and source_tier is not distinct from source_package.source_tier;

      if v_destination_package_id is null then
        perform set_config(
          'app.catalog_transfer_context',
          jsonb_build_object(
            'transfer_type', 'package',
            'source_service_id', p_source_service_id,
            'source_service_name', source_service_name,
            'destination_service_id', p_destination_service_id,
            'destination_service_name', destination_service_name,
            'source_package_id', source_package.id,
            'source_package_name', source_package.name,
            'source_package_snapshot', to_jsonb(source_package)
          )::text,
          true
        );

        insert into public.packages (
          service_id, name, description, display_order, is_active, source_tier, base_price
        ) values (
          p_destination_service_id, source_package.name, source_package.description,
          source_package.display_order, source_package.is_active, source_package.source_tier,
          source_package.base_price
        ) returning id into v_destination_package_id;
        perform set_config('app.catalog_transfer_context', '', true);
        package_count := package_count + 1;
        destination_package_created := true;
      end if;

      insert into public.catalog_package_import_map (
        source_service_id, source_package_id, destination_service_id, destination_package_id
      ) values (
        p_source_service_id, source_package.id, p_destination_service_id, v_destination_package_id
      )
      on conflict (source_service_id, source_package_id, destination_service_id)
      do update set destination_package_id = excluded.destination_package_id;
    end if;

    if not destination_package_created then
      select to_jsonb(package_row) into destination_package_snapshot
        from public.packages as package_row
       where package_row.id = v_destination_package_id;

      insert into public.admin_audit_log (
        actor_user_id,
        action,
        resource_type,
        resource_id,
        details
      ) values (
        auth.uid(),
        'transfer',
        'packages',
        v_destination_package_id::text,
        jsonb_build_object(
          'old', destination_package_snapshot,
          'new', destination_package_snapshot,
          'catalog_transfer', jsonb_build_object(
            'transfer_type', 'package',
            'source_service_id', p_source_service_id,
            'source_service_name', source_service_name,
            'destination_service_id', p_destination_service_id,
            'destination_service_name', destination_service_name,
            'source_package_id', source_package.id,
            'source_package_name', source_package.name,
            'source_package_snapshot', to_jsonb(source_package),
            'destination_package_id', v_destination_package_id
          )
        )
      );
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
        perform set_config(
          'app.catalog_transfer_context',
          jsonb_build_object(
            'transfer_type', 'package_item',
            'source_service_id', p_source_service_id,
            'source_service_name', source_service_name,
            'destination_service_id', p_destination_service_id,
            'destination_service_name', destination_service_name,
            'source_package_id', source_package.id,
            'source_package_name', source_package.name,
            'destination_package_id', v_destination_package_id,
            'source_item_id', source_package_item.item_id,
            'destination_item_id', v_destination_item_id,
            'source_package_item_snapshot', to_jsonb(source_package_item),
            'setup_type', source_package_item.setup_type
          )::text,
          true
        );

        insert into public.package_items (
          package_id, item_id, quantity_included, setup_type,
          is_manual_override, manual_quantity
        ) values (
          v_destination_package_id, v_destination_item_id, source_package_item.quantity_included,
          source_package_item.setup_type, source_package_item.is_manual_override,
          source_package_item.manual_quantity
        );
        perform set_config('app.catalog_transfer_context', '', true);
        setup_item_count := setup_item_count + 1;
      end if;
    end loop;
  end loop;

  perform set_config('app.catalog_transfer_context', '', true);

  return jsonb_build_object(
    'packages_added', package_count,
    'setup_items_added', setup_item_count
  );
end;
$$;

create or replace function public.get_latest_catalog_price_history(
  p_resource_type text,
  p_record_ids integer[]
)
returns table (
  record_id integer,
  action text,
  created_at timestamptz,
  previous_price integer,
  current_price integer,
  actor_email text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(public.current_admin_role(), '') not in ('owner', 'admin') then
    raise exception 'Catalog price history access requires Owner or Admin';
  end if;

  if p_resource_type is null or p_resource_type not in ('items', 'packages') then
    raise exception 'Unsupported catalog record type';
  end if;

  if p_record_ids is null or cardinality(p_record_ids) = 0 then
    return;
  end if;

  return query
  with audit_rows as (
    select
      a.id as audit_id,
      a.action as audit_action,
      a.created_at as audit_created_at,
      a.actor_user_id,
      case
        when coalesce(a.details->'new'->>'id', a.details->'old'->>'id', a.resource_id) ~ '^[0-9]+$'
          then coalesce(a.details->'new'->>'id', a.details->'old'->>'id', a.resource_id)::integer
        else null
      end as catalog_record_id,
      case
        when a.details->'old'->>'base_price' ~ '^-?[0-9]+$'
          then (a.details->'old'->>'base_price')::integer
        else null
      end as old_price,
      case
        when a.details->'new'->>'base_price' ~ '^-?[0-9]+$'
          then (a.details->'new'->>'base_price')::integer
        else null
      end as new_price
    from public.admin_audit_log as a
    where a.resource_type = p_resource_type
      and a.action in ('insert', 'update')
  ),
  price_events as (
    select *
      from audit_rows
     where catalog_record_id = any(p_record_ids)
       and (audit_action = 'insert' or old_price is distinct from new_price)
  ),
  latest_events as (
    select distinct on (catalog_record_id)
      catalog_record_id,
      audit_action,
      audit_created_at,
      old_price,
      new_price,
      actor_user_id
    from price_events
    order by catalog_record_id, audit_created_at desc, audit_id desc
  )
  select
    latest_events.catalog_record_id,
    latest_events.audit_action,
    latest_events.audit_created_at,
    latest_events.old_price,
    latest_events.new_price,
    auth_user.email::text
  from latest_events
  left join auth.users as auth_user on auth_user.id = latest_events.actor_user_id;
end;
$$;

create or replace function public.get_catalog_audit_history(
  p_record_type text,
  p_record_id integer
)
returns table (
  id bigint,
  action text,
  resource_type text,
  details jsonb,
  created_at timestamptz,
  actor_email text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(public.current_admin_role(), '') not in ('owner', 'admin') then
    raise exception 'Catalog history access requires Owner or Admin';
  end if;

  if p_record_type is null or p_record_type not in ('item', 'package') then
    raise exception 'Unsupported catalog history type';
  end if;

  if p_record_id is null then
    raise exception 'Catalog record id is required';
  end if;

  return query
  select
    a.id,
    a.action,
    a.resource_type,
    a.details,
    a.created_at,
    auth_user.email::text
  from public.admin_audit_log as a
  left join auth.users as auth_user on auth_user.id = a.actor_user_id
  where (
    p_record_type = 'item'
    and a.resource_type = 'items'
    and (
      a.resource_id = p_record_id::text
      or a.details->'old'->>'id' = p_record_id::text
      or a.details->'new'->>'id' = p_record_id::text
    )
  ) or (
    p_record_type = 'package'
    and (
      (
        a.resource_type = 'packages'
        and (
          a.resource_id = p_record_id::text
          or a.details->'old'->>'id' = p_record_id::text
          or a.details->'new'->>'id' = p_record_id::text
        )
      )
      or (
        a.resource_type = 'package_items'
        and (
          a.resource_id = p_record_id::text
          or a.details->'old'->>'package_id' = p_record_id::text
          or a.details->'new'->>'package_id' = p_record_id::text
        )
      )
      or (
        a.resource_type = 'items'
        and (
          a.action = 'insert'
          or a.details->'old'->>'base_price' is distinct from a.details->'new'->>'base_price'
        )
        and coalesce(a.details->'new'->>'id', a.details->'old'->>'id', a.resource_id) in (
          select package_item.item_id::text
            from public.package_items as package_item
           where package_item.package_id = p_record_id
          union
          select coalesce(history.details->'new'->>'item_id', history.details->'old'->>'item_id')
            from public.admin_audit_log as history
           where history.resource_type = 'package_items'
             and (
               history.resource_id = p_record_id::text
               or history.details->'old'->>'package_id' = p_record_id::text
               or history.details->'new'->>'package_id' = p_record_id::text
             )
        )
      )
    )
  )
  order by a.created_at desc, a.id desc;
end;
$$;

revoke all on function public.import_catalog_items(bigint, bigint, jsonb) from public, anon;
grant execute on function public.import_catalog_items(bigint, bigint, jsonb) to authenticated;

revoke all on function public.import_catalog_packages(bigint, bigint) from public, anon;
grant execute on function public.import_catalog_packages(bigint, bigint) to authenticated;

revoke all on function public.get_latest_catalog_price_history(text, integer[]) from public, anon;
grant execute on function public.get_latest_catalog_price_history(text, integer[]) to authenticated;

revoke all on function public.get_catalog_audit_history(text, integer) from public, anon;
grant execute on function public.get_catalog_audit_history(text, integer) to authenticated;

commit;

-- Verification queries:
-- select pg_get_functiondef('public.import_catalog_items(bigint,bigint,jsonb)'::regprocedure);
-- select pg_get_functiondef('public.import_catalog_packages(bigint,bigint)'::regprocedure);
-- select pg_get_functiondef('public.audit_admin_change()'::regprocedure);
-- select p.proname, p.proacl from pg_proc p where p.oid in (
--   'public.import_catalog_items(bigint,bigint,jsonb)'::regprocedure,
--   'public.import_catalog_packages(bigint,bigint)'::regprocedure,
--   'public.get_latest_catalog_price_history(text,integer[])'::regprocedure,
--   'public.get_catalog_audit_history(text,integer)'::regprocedure
-- );
-- select resource_type, resource_id, action, created_at, details
--   from public.admin_audit_log
--  where resource_type in ('items', 'packages', 'package_items')
--  order by created_at desc, id desc limit 25;
