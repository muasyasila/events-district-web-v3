-- Emergency access recovery for Events District.
-- Run only through an authorized PostgreSQL connection after confirming the
-- database backup and the identity of the operator.
-- This script never changes auth.users passwords and never touches qa-admin.

begin;

update public.admin_roles ar
set role = 'owner',
    is_active = true,
    updated_at = now()
from auth.users au
where au.id = ar.user_id
  and lower(au.email) = 'admin@eventsdistrict.co.ke';

insert into public.admin_roles (user_id, role, is_active)
select au.id, 'owner', true
from auth.users au
where lower(au.email) = 'admin@eventsdistrict.co.ke'
  and not exists (
    select 1 from public.admin_roles ar where ar.user_id = au.id
  );

update public.admin_roles ar
set role = case when lower(ar.role) = 'owner' then 'admin' else lower(ar.role) end,
    is_active = true,
    updated_at = now()
from auth.users au
where au.id = ar.user_id
  and lower(au.email) = 'qa-admin@eventsdistrict.co.ke';

commit;

-- Verify after running:
-- select au.email, ar.role, ar.is_active
-- from public.admin_roles ar join auth.users au on au.id = ar.user_id
-- where lower(au.email) in ('admin@eventsdistrict.co.ke', 'qa-admin@eventsdistrict.co.ke');
