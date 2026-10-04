-- Allow Traditional Ceremony catalog transfers through the existing admin importer.
-- Dependencies: services, categories, items, and public.is_admin_secure().
-- RLS/grants: no table policy changes; SECURITY DEFINER still checks is_admin_secure(),
-- and EXECUTE remains limited to authenticated users.
-- Seeds the Traditional Ceremony service row if neither canonical name nor slug exists.
-- Apply after a fresh database backup. This replaces the function from catalog_import.sql.
-- Rollback: reapply the prior function body from scripts/sql/catalog_import.sql.
-- Verification: inspect the function definition/ACL, then test an allowed Traditional Ceremony
-- transfer, an existing Birthday/Graduation transfer, and rejection of an unrelated pair.

insert into public.services (
  name, slug, description, has_packages, has_build_your_own, has_custom_quote,
  display_order, is_active
)
select
  'Traditional Ceremony', 'traditional-ceremony',
  'Traditional ceremony decor and event styling', false, true, true,
  coalesce((select max(display_order) + 1 from public.services), 1), true
where not exists (
  select 1
    from public.services
   where lower(trim(name)) in ('traditional ceremony', 'traditional ceremonies')
      or slug = 'traditional-ceremony'
);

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

    select * into destination_item
      from public.items i
     where i.service_id = p_destination_service_id
       and lower(regexp_replace(trim(i.name), '\s+', ' ', 'g')) =
           lower(regexp_replace(trim(source_item.name), '\s+', ' ', 'g'))
     limit 1;

    if destination_item.id is null then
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
        p_destination_service_id, destination_category_id, source_item.name,
        source_item.description, source_item.base_price, source_item.unit_type,
        source_item.source_tier, source_item.image_url, source_item.popular,
        source_item.is_active, source_item.quantity_rule, source_item.max_capacity,
        source_item.default_auto_calculate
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
               max_capacity = case when 'max_capacity' = any(update_fields) then source_item.max_capacity else destination_item.max_capacity end,
               default_auto_calculate = case when 'default_auto_calculate' = any(update_fields) then source_item.default_auto_calculate else destination_item.default_auto_calculate end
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

-- Verification queries:
-- select pg_get_functiondef('public.import_catalog_items(bigint,bigint,jsonb)'::regprocedure);
-- select p.proacl from pg_proc p where p.oid = 'public.import_catalog_items(bigint,bigint,jsonb)'::regprocedure;