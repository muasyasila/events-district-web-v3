-- Portfolio seed data: migrates the 6 real projects that were previously
-- hardcoded in src/app/portfolio/page.tsx into the new portfolio_projects /
-- portfolio_images tables, so the public portfolio page isn't empty the
-- moment the code switches over to reading from the database.
--
-- Run this ONCE, after portfolio_schema.sql (which must already have been
-- applied - this script assumes portfolio_categories/portfolio_projects/
-- portfolio_images exist and the 3 categories are seeded).
--
-- Image files are left exactly where they already are, under
-- public/images/portfolio/<slug>/ - these are Next.js static assets served
-- from the public folder, so there is no upload step; we just point the new
-- rows at the same paths the old hardcoded array used.
--
-- NOTE: "Grand Birthday Celebration" below references public/images/
-- portfolio/social-2/ - that folder does not exist on disk (verified before
-- writing this script). Its images were already broken on the live site
-- before this migration; this script faithfully carries that over rather
-- than silently dropping the project. Fix by adding the missing image files,
-- or re-point hero_image_url / re-upload a gallery via /admin/portfolio.

-- 1. Timeless Elegance Wedding (Weddings)
with proj as (
  insert into public.portfolio_projects
    (category_id, title, location, guest_count, event_date_label, description, highlights, hero_image_url, display_order, is_published)
  select id, 'Timeless Elegance Wedding', 'Nairobi, Kenya', 280, 'March 2024',
    'A breathtaking fusion of classic romance and modern sophistication. Crystal chandeliers, cascading florals, and a custom gold-accented stage created an unforgettable atmosphere for this 280-guest celebration.',
    array[
      'Custom floral installations with 2000+ fresh roses',
      'LED dance floor with synchronized lighting',
      'Live 10-piece band performance',
      'Gourmet 5-course plated dinner'
    ],
    '/images/portfolio/wedding-1/hero.webp', 0, true
  from public.portfolio_categories
  where name = 'Weddings'
    and not exists (select 1 from public.portfolio_projects where title = 'Timeless Elegance Wedding')
  returning id
)
insert into public.portfolio_images (project_id, image_url, display_order)
select proj.id, '/images/portfolio/wedding-1/' || n || '.webp', n - 1
from proj, generate_series(1, 69) as n;

-- 2. The Makini Awards (Corporate)
with proj as (
  insert into public.portfolio_projects
    (category_id, title, location, guest_count, event_date_label, description, highlights, hero_image_url, display_order, is_published)
  select id, 'The Makini Awards', 'Nairobi, Kenya', 300, 'March 2025',
    'The Makini Awards is the premier event hosted by Nafisika Trust, a non-profit organization in Kenya that partners with the Kenya Prisons Service to rehabilitate inmates and build capacity for correctional officers. The awards recognize excellence, innovation, and unwavering commitment to prison reforms across Kenya.',
    array[
      'Awards presented to outstanding correctional officers and prison institutions',
      'Categories include "Most Effective Education Center" and more',
      'High-ranking government and business officials in attendance',
      'Supporting rehabilitation and economic empowerment programs',
      'Recognizing excellence in prison reforms across Kenya'
    ],
    '/images/portfolio/corporate-makini-awards/hero.webp', 1, true
  from public.portfolio_categories
  where name = 'Corporate'
    and not exists (select 1 from public.portfolio_projects where title = 'The Makini Awards')
  returning id
)
insert into public.portfolio_images (project_id, image_url, display_order)
select proj.id, '/images/portfolio/corporate-makini-awards/' || n || '.webp', n - 1
from proj, generate_series(1, 11) as n;

-- 3. Luxury Picnic Experience (Social Events)
with proj as (
  insert into public.portfolio_projects
    (category_id, title, location, guest_count, event_date_label, description, highlights, hero_image_url, display_order, is_published)
  select id, 'Luxury Picnic Experience', 'Karen, Nairobi', 50, 'February 2024',
    'Redefining outdoor luxury with bespoke picnic setups. Persian rugs, velvet cushions, gold flatware, and gourmet dining under the African sky.',
    array[
      'Bespoke picnic setup with premium furnishings',
      'Gourmet grazing platter by private chef',
      'Professional photographer on-site',
      'Champagne bar with premium selections'
    ],
    '/images/portfolio/ngasia-1/hero.webp', 2, true
  from public.portfolio_categories
  where name = 'Social Events'
    and not exists (select 1 from public.portfolio_projects where title = 'Luxury Picnic Experience')
  returning id
)
insert into public.portfolio_images (project_id, image_url, display_order)
select proj.id, '/images/portfolio/ngasia-1/' || n || '.webp', n - 1
from proj, generate_series(1, 14) as n;

-- 4. Grand Birthday Celebration (Social Events) - see NOTE above re: missing image folder
with proj as (
  insert into public.portfolio_projects
    (category_id, title, location, guest_count, event_date_label, description, highlights, hero_image_url, display_order, is_published)
  select id, 'Grand Birthday Celebration', 'Nairobi, Kenya', 200, 'January 2024',
    'A milestone birthday transformed into an immersive wonderland. Custom themed decor, interactive experiences, and unforgettable moments.',
    array[
      'Custom theme development and execution',
      '360-degree photo booth',
      'Fireworks display',
      'Personalized party favors for all guests'
    ],
    '/images/portfolio/social-2/hero.webp', 3, true
  from public.portfolio_categories
  where name = 'Social Events'
    and not exists (select 1 from public.portfolio_projects where title = 'Grand Birthday Celebration')
  returning id
)
insert into public.portfolio_images (project_id, image_url, display_order)
select proj.id, '/images/portfolio/social-2/' || n || '.webp', n - 1
from proj, generate_series(1, 8) as n;

-- 5. Ultra-Luxury Wedding (Weddings)
with proj as (
  insert into public.portfolio_projects
    (category_id, title, location, guest_count, event_date_label, description, highlights, hero_image_url, display_order, is_published)
  select id, 'Ultra-Luxury Wedding', 'Mombasa, Kenya', 350, 'October 2024',
    'A magnificent multi-day wedding celebration set against the stunning Indian Ocean coastline. This ultra-luxury wedding featured custom floral installations, an oceanfront ceremony at sunset, and a reception under a canopy of stars. Every detail was meticulously curated to create an unforgettable experience for the couple and their 350 guests.',
    array[
      'Oceanfront ceremony setup with panoramic views',
      'Multi-day event coordination across 3 days',
      'International catering team serving global cuisine',
      'Custom furniture and luxury lounge areas',
      'Fireworks display over the ocean',
      'Traditional and modern fusion decor'
    ],
    '/images/portfolio/wedding-2/hero.webp', 4, true
  from public.portfolio_categories
  where name = 'Weddings'
    and not exists (select 1 from public.portfolio_projects where title = 'Ultra-Luxury Wedding')
  returning id
)
insert into public.portfolio_images (project_id, image_url, display_order)
select proj.id, '/images/portfolio/wedding-2/' || n || '.webp', n - 1
from proj, generate_series(1, 15) as n;

-- 6. University Graduation Ceremony (Social Events)
with proj as (
  insert into public.portfolio_projects
    (category_id, title, location, guest_count, event_date_label, description, highlights, hero_image_url, display_order, is_published)
  select id, 'University Graduation Ceremony', 'Nairobi, Kenya', 500, 'June 2025',
    'A grand graduation ceremony celebrating academic excellence. The event featured a magnificent stage design, branded backdrops, and elegant decor that honored the graduates and their achievements.',
    array[
      'Custom stage design with university branding',
      'Photo backdrops for graduate portraits',
      'Elegant floral arrangements throughout the venue',
      'Directional signage and wayfinding',
      'VIP lounge area for faculty and families'
    ],
    '/images/portfolio/university-graduation/hero.webp', 5, true
  from public.portfolio_categories
  where name = 'Social Events'
    and not exists (select 1 from public.portfolio_projects where title = 'University Graduation Ceremony')
  returning id
)
insert into public.portfolio_images (project_id, image_url, display_order)
select proj.id, '/images/portfolio/university-graduation/' || n || '.webp', n - 1
from proj, generate_series(1, 42) as n;
