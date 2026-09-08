-- Run this once in the Supabase SQL editor before using the admin catalog importer.
-- The function is intentionally limited to the Birthday <-> Graduation transfer.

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
  source_category record;
  destination_category_id bigint;
  destination_item record;
  update_fields text[];
  added_count integer := 0;
  updated_count integer := 0;
  skipped_count integer := 0;
  category_count integer := 0;
begin
  if public.is_admin_secure() is not true then
    raise exception 'Admin access required';
  end if;

  select name into source_service_name from public.services where id = p_source_service_id and is_active = true;
  select name into destination_service_name from public.services where id = p_destination_service_id and is_active = true;

  if source_service_name is null or destination_service_name is null then
    raise exception 'Source or destination service not found';
  end if;

  if lower(source_service_name) not in ('birthday', 'graduation')
     or lower(destination_service_name) not in ('birthday', 'graduation')
     or lower(source_service_name) = lower(destination_service_name) then
    raise exception 'Only Birthday and Graduation transfers are supported';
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

    select * into destination_item
      from public.items i
     where i.service_id = p_destination_service_id
       and i.category_id = destination_category_id
       and lower(regexp_replace(trim(i.name), '\s+', ' ', 'g')) =
           lower(regexp_replace(trim(source_item.name), '\s+', ' ', 'g'))
     limit 1;

    if destination_item.id is null then
      insert into public.items (
        service_id, category_id, name, description, base_price, unit_type,
        source_tier, image_url, popular, is_active, quantity_rule, max_capacity
      ) values (
        p_destination_service_id, destination_category_id, source_item.name,
        source_item.description, source_item.base_price, source_item.unit_type,
        source_item.source_tier, source_item.image_url, source_item.popular,
        source_item.is_active, source_item.quantity_rule, source_item.max_capacity
      );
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
               max_capacity = case when 'max_capacity' = any(update_fields) then source_item.max_capacity else destination_item.max_capacity end
         where id = destination_item.id;
        updated_count := updated_count + 1;
      end if;
    end if;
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
