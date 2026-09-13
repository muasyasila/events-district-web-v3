-- Homepage hero photography CMS: exactly four editable slide slots.
-- Run once in the Supabase SQL editor before using /admin/hero.
-- Existing local image paths remain the public fallback until a slot is saved.

create table if not exists public.site_hero_slides (
  slot integer primary key check (slot between 1 and 4),
  tagline text not null,
  title text not null,
  subtitle text not null,
  description text not null,
  cta_text text not null,
  cta_link text not null,
  secondary_cta text not null,
  secondary_link text not null,
  tertiary_cta text not null,
  tertiary_link text not null,
  features jsonb not null default '[]'::jsonb,
  stats jsonb not null default '[]'::jsonb,
  desktop_image_url text not null,
  mobile_image_url text not null,
  alt_text text not null,
  updated_at timestamptz not null default now()
);

alter table public.site_hero_slides add column if not exists tagline text not null default '';
alter table public.site_hero_slides add column if not exists title text not null default '';
alter table public.site_hero_slides add column if not exists subtitle text not null default '';
alter table public.site_hero_slides add column if not exists description text not null default '';
alter table public.site_hero_slides add column if not exists cta_text text not null default '';
alter table public.site_hero_slides add column if not exists cta_link text not null default '/quote/wedding?build=true';
alter table public.site_hero_slides add column if not exists secondary_cta text not null default '';
alter table public.site_hero_slides add column if not exists secondary_link text not null default '/quote/wedding';
alter table public.site_hero_slides add column if not exists tertiary_cta text not null default '';
alter table public.site_hero_slides add column if not exists tertiary_link text not null default '/contact';
alter table public.site_hero_slides add column if not exists features jsonb not null default '[]'::jsonb;
alter table public.site_hero_slides add column if not exists stats jsonb not null default '[]'::jsonb;

alter table public.site_hero_slides enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'site_hero_slides'
      and policyname = 'Public can read hero slides'
  ) then
    create policy "Public can read hero slides"
      on public.site_hero_slides for select
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'site_hero_slides'
      and policyname = 'Admins can insert hero slides'
  ) then
    create policy "Admins can insert hero slides"
      on public.site_hero_slides for insert
      with check (is_admin_secure());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'site_hero_slides'
      and policyname = 'Admins can update hero slides'
  ) then
    create policy "Admins can update hero slides"
      on public.site_hero_slides for update
      using (is_admin_secure());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'site_hero_slides'
      and policyname = 'Admins can delete hero slides'
  ) then
    create policy "Admins can delete hero slides"
      on public.site_hero_slides for delete
      using (is_admin_secure());
  end if;
end
$$;

insert into public.site_hero_slides (
  slot, tagline, title, subtitle, description,
  cta_text, cta_link, secondary_cta, secondary_link, tertiary_cta, tertiary_link,
  features, stats, desktop_image_url, mobile_image_url, alt_text
)
values
  (1, 'Event Design, Nairobi, Kenya', 'Plan Your Event.', 'Effortlessly.', 'Design your perfect event with our instant quote tool. Choose what you want, see pricing in real-time, and book with confidence.', 'Build Your Quote', '/quote/wedding?build=true', 'View Packages', '/quote/wedding', 'Free Consultation', '/contact', '[{"label":"2-Minute Quotes","description":"Instant pricing, no waiting"},{"label":"Transparent Pricing","description":"No hidden fees, ever"},{"label":"Nationwide","description":"We deliver across Kenya"}]'::jsonb, '[{"value":"10+","label":"Years Experience"},{"value":"150+","label":"Events Delivered"},{"value":"30+","label":"Event Types"}]'::jsonb, '/images/hero/desktop/dslide1.webp', '/images/hero/mobile/mslide1.webp', 'Events District event planning and decor in Nairobi'),
  (2, 'Plan Your Event in Minutes', 'Build Your Own', 'Quote in 2 Minutes.', 'Choose exactly what you want. Adjust quantities. See your price change in real time. No emails, no waiting, just instant, transparent event pricing.', 'Build Your Quote', '/quote/wedding?build=true', 'View Packages', '/quote/wedding', 'Free Consultation', '/contact', '[{"label":"2-Minute Quotes","description":"Instant pricing, no waiting"},{"label":"Transparent Pricing","description":"No hidden fees, ever"},{"label":"Nationwide","description":"We deliver across Kenya"}]'::jsonb, '[{"value":"4.9","label":"From 150+ happy clients"},{"value":"10+","label":"Years"},{"value":"150+","label":"Events"}]'::jsonb, '/images/hero/desktop/dslide2.webp', '/images/hero/mobile/mslide2.webp', 'Custom event quote planning with Events District'),
  (3, 'Live Pricing, No Surprises', 'Packages That', 'Fit Your Budget.', 'Choose from Essential, Signature, or Luxury tiers. Adjust guest count and see your exact price update instantly. No hidden fees, no fine print.', 'Build Your Quote', '/quote/wedding?build=true', 'View Packages', '/quote/wedding', 'Free Consultation', '/contact', '[{"label":"2-Minute Quotes","description":"Instant pricing, no waiting"},{"label":"Transparent Pricing","description":"No hidden fees, ever"},{"label":"Nationwide","description":"We deliver across Kenya"}]'::jsonb, '[{"value":"4.9","label":"From 150+ happy clients"},{"value":"10+","label":"Years"},{"value":"150+","label":"Events"}]'::jsonb, '/images/hero/desktop/birthdayhorizontal.webp', '/images/hero/mobile/birthdayvertical.webp', 'Birthday event decor by Events District'),
  (4, 'Designed by You, Delivered by Us', '30+ Event Types.', 'One Platform.', 'Weddings, corporate galas, graduations, birthdays, picnics, and more. Build your perfect event with our online tool, then let us handle the execution.', 'Build Your Quote', '/quote/wedding?build=true', 'View Packages', '/quote/wedding', 'Free Consultation', '/contact', '[{"label":"2-Minute Quotes","description":"Instant pricing, no waiting"},{"label":"Transparent Pricing","description":"No hidden fees, ever"},{"label":"Nationwide","description":"We deliver across Kenya"}]'::jsonb, '[{"value":"4.9","label":"From 150+ happy clients"},{"value":"10+","label":"Years"},{"value":"150+","label":"Events"}]'::jsonb, '/images/hero/desktop/jphorizontal.webp', '/images/hero/mobile/jpvertical.webp', 'Event design and decor across Kenya')
on conflict (slot) do update set
  tagline = case when public.site_hero_slides.tagline = '' then excluded.tagline else public.site_hero_slides.tagline end,
  title = case when public.site_hero_slides.title = '' then excluded.title else public.site_hero_slides.title end,
  subtitle = case when public.site_hero_slides.subtitle = '' then excluded.subtitle else public.site_hero_slides.subtitle end,
  description = case when public.site_hero_slides.description = '' then excluded.description else public.site_hero_slides.description end,
  cta_text = case when public.site_hero_slides.cta_text = '' then excluded.cta_text else public.site_hero_slides.cta_text end,
  cta_link = case when public.site_hero_slides.cta_link = '/quote/wedding?build=true' then excluded.cta_link else public.site_hero_slides.cta_link end,
  secondary_cta = case when public.site_hero_slides.secondary_cta = '' then excluded.secondary_cta else public.site_hero_slides.secondary_cta end,
  secondary_link = case when public.site_hero_slides.secondary_link = '/quote/wedding' then excluded.secondary_link else public.site_hero_slides.secondary_link end,
  tertiary_cta = case when public.site_hero_slides.tertiary_cta = '' then excluded.tertiary_cta else public.site_hero_slides.tertiary_cta end,
  tertiary_link = case when public.site_hero_slides.tertiary_link = '/contact' then excluded.tertiary_link else public.site_hero_slides.tertiary_link end,
  features = case when public.site_hero_slides.features = '[]'::jsonb then excluded.features else public.site_hero_slides.features end,
  stats = case when public.site_hero_slides.stats = '[]'::jsonb then excluded.stats else public.site_hero_slides.stats end,
  updated_at = now();
