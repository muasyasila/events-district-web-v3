# Developer Documentation

> This project is the Events District website and booking/quote system. It is built with Next.js, React, TypeScript, Tailwind CSS, and Supabase. The application lets visitors browse event services, build quotes, save quote drafts, receive emails, and submit consultations. Staff use the admin dashboard to manage quotes, content, settings, newsletters, and bookings.

---

## 1. System Architecture & Design Philosophy

### 1.1 The Big Picture

This app is a complete event-business website and internal operations machine. It has three main jobs:

1. Public marketing site
   - Shows services, event packages, portfolio, blog, about page, contact page, and quote builders.
2. Quote engine
   - Lets visitors build customized event packages, save a quote, and send it by email.
3. Admin operations panel
   - Lets staff manage data, quotes, settings, mailing lists, and content.

Everything is connected. The public UI sends data to backend routes, those routes validate the input, then store or send data using Supabase and Resend.

Think of it like this:

- The browser is the front door.
- Next.js is the building manager.
- Supabase is the company database and filing cabinet.
- Resend is the post office for emails.
- Admin pages are the staff dashboard.

### 1.2 How the front-end talks to the back-end

The app uses the Next.js App Router.

- Pages and layouts live under `src/app`.
- Server pages fetch data from Supabase through utility functions in `src/lib`.
- API routes live in `src/app/api/*/route.ts` and act like backend endpoints.
- Client components fetch data from Supabase directly in admin screens, while public pages mostly go through service-layer utilities.

A typical flow:

1. User opens a public quote page.
2. A client component calculates the quote.
3. User clicks save or send.
4. The front-end calls an API route like `POST /api/save-quote`.
5. The route validates the input.
6. The route calls a Supabase RPC such as `create_quote`.
7. The route sends an email using the Resend helper.
8. The app returns success or error JSON.

### 1.3 How the back-end talks to the database

The database is Supabase/Postgres.

A few important rules in this repo:

- Public writes are usually routed through a narrow Security Definer RPC rather than a direct table insert. This is required by the app’s architecture and RLS policy design.
- Admin CRUD screens often call Supabase directly from the browser and rely on database RLS.
- Private/admin-heavy operations use `requireAdmin()` checks in server routes.

The important data layer pattern is:

- `src/lib/supabase.ts` creates the Supabase client.
- `src/lib/data.ts` provides public-facing data fetchers.
- Admin pages and server routes call Supabase with explicit logic rather than hiding SQL across the UI.

### 1.4 Authentication and permission flow

There are two different auth boundaries in this project:

1. Admin session boundary for browser-admin pages
   - `src/app/admin/layout.tsx` checks for a logged-in session.
   - This is a user experience guard, not the final security wall.
   - Real admin security is enforced in Supabase RLS and the `requireAdmin()` helper.

2. Privileged API boundary for server actions
   - Files such as `src/lib/adminAuth.ts` verify Bearer tokens and then call `is_admin_secure()`.
   - Routes that send emails, touch storage, or export forbidden data must use `requireAdmin()`.
   - Staff-management routes use `src/lib/serverAdminAuth.ts`: they validate the Bearer token with the anon client, then look up the active role in `admin_roles` with the server-only service-role client. The service-role client is never imported by browser code.

### 1.5 Staff roles and authorization contract

`admin_roles` is the source of truth for staff authorization. Its current columns are `user_id`, `role`, `is_active`, `created_at`, and `updated_at`. Valid roles are `owner`, `admin`, `editor`, and `viewer`.

| Operation                                    | Owner | Admin | Editor                | Viewer                      |
| -------------------------------------------- | ----- | ----- | --------------------- | --------------------------- |
| View admin data                              | Yes   | Yes   | Yes where RLS permits | Read-only where RLS permits |
| Manage staff roles                           | Yes   | No    | No                    | No                          |
| Change live prices                           | Yes   | Yes   | No                    | No                          |
| Change settings                              | Yes   | Yes   | No                    | No                          |
| Services/blog/bookings/newsletter operations | Yes   | Yes   | Yes                   | No writes                   |
| Read audit history                           | Yes   | Yes   | No                    | No                          |

The database migration `scripts/sql/migrations/20260914_100000_admin_roles_security.sql` provides:

- `current_admin_role()`, `is_owner_secure()`, `is_admin_or_owner_secure()`, and `can_edit_prices_secure()` helpers.
- `is_admin_secure()` based on an active role rather than mere row existence.
- `admin_audit_log` for sensitive changes.
- write-boundary triggers that reject Viewer writes, Editor price/settings writes, and non-Owner staff changes.
- a last-Owner trigger that cannot be bypassed by the service-role client.
- an invariant preventing `qa-admin@eventsdistrict.co.ke` from receiving Owner.

The service-role key bypasses RLS, so every route using it must perform an explicit role check first. Do not use it in Client Components or for ordinary browser CRUD.

This means the system is designed around database-level security and route-level checks, not relying only on the front-end.

### 1.5 Design philosophy

This repo is built for a real business: an event planning and rental company. The code favors:

- simple public flow
- business operations over engineering abstraction
- direct database work when it matches the existing admin pattern
- clear email flows for quote reminders and customer touchpoints
- search and dashboard UX for operations staff

The project is not a generic SaaS starter. It is an operational website for a real company.

---

## 2. Tools & Tech Stack

| Tool                                | Purpose                          | Why it is here                                                                                  |
| ----------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------- |
| Next.js 16                          | App Router framework             | Handles pages, layouts, route handlers, server rendering, SEO, and frontend/backend integration |
| React 19                            | UI                               | Builds all client and server components                                                         |
| TypeScript                          | Safety                           | Protects the application from common mistakes and allows strict typing in a growing codebase    |
| Tailwind CSS                        | Styling                          | Fast utility-based design across marketing pages and admin screens                              |
| Supabase                            | Database and auth                | Stores data, handles public and admin CRUD, and provides secure login and RLS                   |
| Resend                              | Email sending                    | Sends quote emails, admin notifications, and newsletter campaigns                               |
| Vitest                              | Testing                          | Runs unit tests for email validation, quote calculation, and unsubscribe token verification     |
| ESLint                              | Linting                          | Enforces coding rules and catches mistakes                                                      |
| PostCSS                             | CSS processing                   | Handles Tailwind processing and styling pipeline                                                |
| Framer Motion                       | Animation                        | Provides interactive motion on quote builders and UI sections                                   |
| Lucide React                        | Icon set                         | Gives consistent icons in the app                                                               |
| next-themes                         | Dark/light theme support         | Makes theme switching possible                                                                  |
| Dompurify                           | HTML sanitization                | Prevents unsafe HTML from being injected into previews or email content                         |
| Vercel Analytics and Speed Insights | Monitoring                       | Helps track performance and usage                                                               |
| Sharp                               | Local image optimization scripts | Used in helper scripts, not in the live request path                                            |

### Tool connections

- Next.js connects to Supabase through `src/lib/supabase.ts`.
- Next.js connects to Resend through `src/lib/emailSender.ts`.
- The page system writes SEO metadata via `src/app/layout.tsx` and route-level `metadata` exports.
- Admin pages use Supabase directly in the browser and rely on RLS.
- Public pages use service-layer functions in `src/lib` instead of direct DB access.

---

## 3. Environment & Setup Guide

### 3.1 Prerequisites

You need:

- Node.js 20+ recommended
- npm
- Git
- A Supabase project
- A Resend API key
- A browser to run the site locally

### 3.2 Install and run locally

1. Open a terminal in the project root.
2. Run:

```bash
npm install
```

3. Copy `.env.example` to `.env.local` and fill in the real values.

4. Start the app:

```bash
npm run dev
```

5. Visit:

```text
http://localhost:3000
```

### 3.3 Database and configuration setup

The repository now contains ordered migrations for planned schema/security work. The live database is still authoritative until a complete baseline is captured, so every migration must be applied only after a backup and verified afterward.

You should:

- create the Supabase project
- add the required env values
- configure RLS policies in the Supabase dashboard
- verify the functions like `create_quote`, `subscribe_to_newsletter`, `claim_campaign_for_sending`, and `is_admin_secure` exist in the database
- set the cron job to call the email-processing routes
- run `npm run db:backup` before risky schema work and after every production migration
- keep backups under encrypted off-site storage; `.backups/` is ignored and must never be committed
- use `scripts/sql/admin-recovery.sql` only through an authorized PostgreSQL connection when restoring the break-glass Owner

### 3.4 Environment variables explained

The project uses variables from `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
RESEND_API_KEY=
NEXT_PUBLIC_BASE_URL=
NEXT_PUBLIC_WHATSAPP_NUMBER=
NEXT_PUBLIC_PHONE_NUMBER=
NEXT_PUBLIC_EMAIL=
CRON_SECRET=
UNSUBSCRIBE_SECRET=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_DB_URL=
```

#### `NEXT_PUBLIC_SUPABASE_URL`

This is the public URL of your Supabase project. The front-end uses it to create a client for the database.

#### `NEXT_PUBLIC_SUPABASE_ANON_KEY`

This is the public anonymous key for the app. It is safe to expose in the browser because it is not the admin secret. RLS still handles access control.

#### `RESEND_API_KEY`

This is the secret used to send emails via Resend. It must stay server-side and must not be put in client code.

#### `NEXT_PUBLIC_BASE_URL`

This is the site’s own public URL, used to generate email links and quote links.

#### `NEXT_PUBLIC_WHATSAPP_NUMBER`

Used by the website’s contact and support sections.

#### `NEXT_PUBLIC_PHONE_NUMBER`

Used in contact and marketing UI.

#### `NEXT_PUBLIC_EMAIL`

Used as the business contact email in the UI.

#### `CRON_SECRET`

Protects the background email queue endpoints from public abuse. It is used by cron job calls to `/api/trigger-emails` and `/api/process-emails`.

#### `UNSUBSCRIBE_SECRET`

Signs unsubscribe links so the link is tied to the actual email that was sent.

#### `SUPABASE_SERVICE_ROLE_KEY`

Server-only Supabase Auth/database administration key used by `/api/admin/users`. Never prefix it with `NEXT_PUBLIC_`, expose it to browser code, log it, or commit it. Rotate it immediately if exposure is suspected.

#### `SUPABASE_DB_URL`

Database connection string used by the backup/migration operator. Prefer the IPv4-compatible Supabase Session Pooler URI. URL-encode special password characters such as `@` (`%40`) and `#` (`%23`). Do not expose it to the browser or commit it.

### 3.5 Database backup and recovery

Before applying a migration:

```powershell
$env:PATH = 'C:\Program Files\PostgreSQL\18\bin;' + $env:PATH
npm run db:backup
```

The command creates a custom archive, schema dump, data dump, and SHA-256 manifest under `.backups/database/<timestamp>/`. Copy the directory to encrypted off-site storage and do not commit it.

If staff access becomes unusable, stop access-changing deployments, create a fresh backup if possible, and run `scripts/sql/admin-recovery.sql` through an authorized database connection. Verify that `admin@eventsdistrict.co.ke` is active Owner and that `qa-admin@eventsdistrict.co.ke` is not Owner. Full restore instructions are in `scripts/sql/README.md`.

### 3.6 Staff-management verification

Run the focused checks before review:

```powershell
npx tsc --noEmit
npx eslint src/app/admin/users/page.tsx src/app/api/admin/users/route.ts src/lib/serverAdminAuth.ts src/app/admin/login/page.tsx
npm run test
npm run build
```

The live database checks must also confirm:

- `admin@eventsdistrict.co.ke` is active Owner.
- `qa-admin@eventsdistrict.co.ke` is not Owner.
- the last Owner cannot be demoted, deactivated, or deleted.
- an Editor price mutation is rejected.
- Viewer writes are rejected.
- audit triggers and `admin_audit_log` exist.

### 3.7 Verification status and known test boundary

Verified for the 2026-09-14 staff-management release:

- the pre-change and post-migration database backups completed
- the live Owner/Admin role assignment is correct
- unauthenticated `GET /api/admin/users` returns `401`
- last-Owner demotion is rejected in a rolled-back live transaction
- Editor price mutation is rejected in a rolled-back live transaction
- Viewer write mutation is rejected in a rolled-back live transaction
- QA-account promotion to Owner is rejected in a rolled-back live transaction
- the TypeScript check, focused ESLint, Vitest suite, and production build pass

Browser automation was unavailable because the existing Chromium CDP session timed out. The `/admin/users` page therefore still requires a manual authenticated browser pass covering the directory, invite form, role changes, deactivation, removal confirmation, and audit panel. Do not call the feature browser-complete until that pass is recorded.

Password reset and session revocation are not exposed by the current Users UI/API; use Supabase Auth administration for those operations and treat a future self-service workflow as a separate scoped feature.

---

## 4. Root-Level Files & What They Do

### `AGENTS.md`

This is the project instruction file for AI tooling and engineering rules. It defines the architecture, workflow, and project safeguards.

### `CLAUDE.md`

This files delegates to the main AI instruction file and keeps a path to the engineering rules.

### `README.md`

The default project README. It is a basic starter template and does not describe the custom business logic fully.

### `.env.example`

Contains the template for all required environment variables.

### `next.config.ts`

Holds Next.js runtime config. It sets image domains, caching headers, security headers, compression, and package transpilation.

### `tsconfig.json`

TypeScript compiler configuration. It enables strict mode and the `@/*` import alias.

### `tailwind.config.js`

Defines Tailwind classes and theme variables for styling.

### `eslint.config.mjs`

Defines lint rules and also enforces `no-explicit-any` as an error.

### `vitest.config.ts`

Sets up Vitest for unit testing.

### `postcss.config.mjs`

Bridges Tailwind and PostCSS.

### `package.json`

Lists scripts and dependencies. Important scripts:

```bash
npm run dev
npm run build
npm run start
npm run lint
npm test
```

### `package-lock.json`

Lockfile for Node package versions.

### `scripts/sql/portfolio_schema.sql`

Defines the portfolio feature schema for categories, projects, and images.

### `scripts/sql/portfolio_seed.sql`

Seeds initial portfolio categories for the site.

### `convert-images.js`

Image conversion helper script for local media processing.

### `rename-and-convert.js`

Renames and converts image assets in bulk.

### `optimize-hero-images.js`

Optimizes hero images for performance.

### `public/`

Contains static images, site metadata files, manifests, and robots sitemap files.

### `Business_Growth/`

Central library for business strategy and growth guidance, separate from runtime code. Start at `Business_Growth/README.md` for the recommended path through the tailored growth playbook, STAR marketing framework, social media funnel playbook, customer feedback exercise and source course.

---

## 5. File-by-File & Folder-by-Folder Breakdown

## 5.1 `src/app`

The `src/app` folder is the App Router entry point. It contains all pages, layouts, and API routes.

### `src/app/layout.tsx`

This is the root layout for the website. It sets fonts, global metadata, SEO config, Open Graph metadata, theme provider, and shared UI like navigation and footer.

Key pieces:

- `Inter` and `Playfair_Display` fonts are loaded.
- `viewport` sets mobile scaling and theme colors.
- `metadata` includes canonical URLs and large SEO keyword lists.
- `ThemeProvider` enables light/dark support.
- `Analytics` and `SpeedInsights` hook into Vercel monitoring.
- `Navigation` and `LuxuryFooter` render on every page.
- `WhatsAppBubble` and `FeedbackBubble` add contact hooks.

### `src/app/page.tsx`

Homepage. It pulls blog posts and wedding pricing from Supabase and renders the hero, brand statement, services, showcase, process, journal teaser, and contact sections.

### `src/app/robots.ts`

Returns the robots rules for search engine indexing.

### `src/app/sitemap.ts`

Generates the XML sitemap.

### `src/app/about/page.tsx` and `layout.tsx`

About page and metadata. This is a content page explaining the brand and expertise.

### `src/app/contact/page.tsx` and `layout.tsx`

Contact page with contact forms and account info. It likely integrates with consultation requests.

### `src/app/services/page.tsx` and `layout.tsx`

Services overview page for the event categories and service offers.

### `src/app/portfolio/page.tsx` and `layout.tsx`

Portfolio gallery page that displays project categories and gallery content.

### `src/app/blog/page.tsx`, `src/app/blog/[slug]/page.tsx`

Blog landing page and individual post page. Blog data likely comes from Supabase or structured files.

### `src/app/privacy/page.tsx`, `terms/page.tsx`

Privacy and terms pages.

### `src/app/quote/page.tsx`

Main quote hub page. It routes visitors to quote flows for wedding, birthday, graduation, and picnic quote pages.

### `src/app/quote/wedding/page.tsx`

Wedding quote builder landing page.

### `src/app/quote/birthday/page.tsx`

Birthday quote landing page.

### `src/app/quote/graduation/page.tsx`

Graduation quote landing page.

### `src/app/quote/picnic/page.tsx`

Picnic quote landing page.

### `src/app/quote/build/layout.tsx`

Layout for saved/private quote pages.

### `src/app/quote/build/[token]/page.tsx`

The saved quote view. It loads a quote by token and shows the quote details to the user. It checks if the quote has expired using `expires_at` logic.

### `src/app/admin/layout.tsx`

Admin shell. It verifies a session exists. It renders the sidebar, mobile nav, header, and notification system.

### `src/app/admin/login/page.tsx`

Admin login page. It likely handles sign-in and redirect logic.

### `src/app/admin/dashboard/page.tsx`

Main admin dashboard. This is the operations hub where staff see quote data, custom requests, consultations, notifications, and expiration logic.

### `src/app/admin/services/page.tsx`

Service management page for admin operations.

### `src/app/admin/categories/page.tsx`

Category CRUD for services and content groups.

### `src/app/admin/items/page.tsx`

Items CRUD page for inventory and packaged services.

### `src/app/admin/packages/page.tsx`

Service-aware package definitions and management, including live guest-count/setup totals, package integrity warnings, inactive-draft duplication, additive setup copying, and a Save & Manage Items creation path. New packages start inactive; activation checks for contents and prevents duplicate active Wedding tiers. Wedding tier assignments are only available for the Wedding service. Public package breakdowns and Build Your Own preserve Admin category `display_order` and use normalized item-name ordering across tiers via `src/lib/catalogOrdering.ts`. Item form price-unit/rule previews and package impact estimates use `src/lib/quoteCalculations.ts`; sensitive catalog changes are recorded by the existing database audit triggers.

### `src/app/admin/bookings/page.tsx`

Booking management page.

### `src/app/admin/users/page.tsx`

User list/management page.

### `src/app/admin/newsletter/page.tsx`

Newsletter management dashboard.

### `src/app/admin/email-templates/page.tsx`

Template editing and preview dashboard.

### `src/app/admin/portfolio/page.tsx`

Portfolio admin dashboard for categories and project records.

### `src/app/admin/settings/page.tsx`

System settings page.

### `src/app/admin/feedback/page.tsx`

Feedback and contact issue management.

### `src/app/admin/blog/page.tsx` and related pages

Blog post management.

### `src/app/api/*`

Each route file is a backend endpoint. They validate input and send email or database writes.

#### `src/app/api/save-quote/route.ts`

Creates the quote record and sends the first quote-ready email. It also schedules reminder emails using a Supabase RPC queue.

#### `src/app/api/save-custom-quote/route.ts`

Saves a custom quote request plus notifies the admin team by email.

#### `src/app/api/consultation/request/route.ts`

Saves consultation requests from visitors and sends confirmation emails to both the customer and the admin team.

#### `src/app/api/newsletter/subscribe/route.ts`

Subscribes a visitor to the newsletter by calling a security definer RPC.

#### `src/app/api/newsletter/unsubscribe/route.ts`

Unsubscribes the user using a signed token and validates the email origin.

#### `src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts`

Tracking pixel endpoint. It likely records whether a newsletter email was opened.

#### `src/app/api/newsletter/stats/route.ts`

Returns campaign stats.

#### `src/app/api/newsletter/export/route.ts`

Exports subscribers or campaign data in an admin-protected route.

#### `src/app/api/newsletter/send/route.ts`

Sends a campaign after admin authorization.

#### `src/app/api/email/send-direct/route.ts`

Admin-direct email sending endpoint.

#### `src/app/api/email/send-quote/route.ts`

Quote email send route.

#### `src/app/api/email/incoming/route.ts`

Incoming email handler. It is used for webhooks or received email processing.

#### `src/app/api/trigger-emails/route.ts`

Cron-secured route that triggers the email queue processor.

#### `src/app/api/process-emails/route.ts`

The main email queue worker. It processes due email rows and sends them.

#### `src/app/api/quote-calculate/route.ts`

Calculates a quote using the public quote API.

#### `src/app/api/upload/route.ts`

Upload route for admin image/media uploads.

#### `src/app/feed.xml/route.ts`

Generates an RSS-style XML feed for blog content.

---

## 5.2 `src/components`

### `components/home/`

These are homepage content sections:

- `Hero.tsx` hero section with branding and call-to-actions
- `BrandStatement.tsx` brand message
- `EventShowcase.tsx` event gallery / showcase
- `ProcessStrip.tsx` brand process explanation
- `JournalTeaser.tsx` recent blog posts teaser
- `ContactAtelier.tsx` contact callout
- `TestimonialsSection.tsx` testimonial blocks

### `components/layout/`

These are the shared navigation, footer, feedback bubbles, etc.:

- `Navigation.tsx`
- `Footer.tsx`
- `ThemeToggle.tsx`
- `WhatsAppBubble.tsx`
- `FeedbackBubble.tsx`
- `FeedbackModal.tsx`
- `LiveTicker.tsx`
- `UnderConstructionNotification.tsx`
- `UrgencyBar.tsx`
- `ScarcityBadge.tsx`

### `components/quote/`

This is the quote engine. It contains the main builders and layers.

- `BuildYourOwn.tsx`: create custom quote package selection UI.
- `QuoteEngineClient.tsx`: main quote builder client with guest sliders, totals, and saves.
- `BirthdayQuoteClient.tsx`: birthday quote-specific flow.
- `GraduationQuoteClient.tsx`: graduation flow.
- `PicnicQuoteClient.tsx`: picnic flow.
- `ServicesCodex.tsx`: service menu / catalog.
- `serviceData.ts`: service data definitions.
- `ItemThumbnail.tsx`: image thumbnail component.
- `ItemWithImage.tsx`: item card with image logic.

### `components/admin/`

Admin interface components:

- `AdminHeader.tsx`
- `AdminSidebar.tsx`
- `AdminSidebarNav.tsx`
- `Breadcrumbs.tsx`
- `Pagination.tsx`
- `ConfirmDialog.tsx`
- `NotificationBell.tsx`
- `EmptyState.tsx`
- `ImageUpload.tsx`
- `MultiImageUpload.tsx`
- `IconPicker.tsx`
- `Skeleton.tsx`
- `newsletter/*` tabs and modals for email and subscriber management

### `components/blog/`

Blog UI pieces such as card layouts, share buttons, reading progress, and search results.

### `components/portfolio/`

Portfolio gallery client logic.

### `components/ui/`

UI primitives used across the app:

- `NewsletterSignup.tsx`
- `ProtectionImages.tsx` / `WatermarkImage.tsx`
- `SectionLabel.tsx`
- `GoldElements.tsx`
- `ExpirationTimer.tsx`

---

## 5.3 `src/lib`

This is the business logic layer.

### `adminAuth.ts`

Server-side admin verification helper. Checks the Authorization header, verifies the session, and calls the database `is_admin_secure()` RPC.

### `adminFetch.ts`

Client-side wrapper for admin-only fetch calls. It adds the current session’s Bearer token.

### `adminNav.ts`

Contains admin navigation metadata and route definitions.

### `blogAuthors.ts`

Handles blog author metadata/resolution.

### `blogEmbeds.ts`

Parses and sanitizes embedded content for blog posts.

### `blogUtils.ts`

Helpers for blog formatting, reading history, and data shaping.

### `data.ts`

Main public site data layer. Fetches services, categories, items, packages, wedding pricing, blog posts, and quote-related information.

### `emailPlaceholders.ts`

Replaces placeholder tokens in emails with actual values.

### `emailQueue.ts`

Types and queue helpers for scheduled email records.

### `emailSender.ts`

Main Resend wrapper. Sends emails and handles mock fallback when no API key exists.

### `emailStyles.ts`

Builds email HTML wrappers with the brand style and formatting.

### `emailTemplates.ts`

Contains the actual quote and campaign email message content.

### `emailValidation.ts`

Validates and normalizes emails before saving or sending them.

### `newsletterCampaigns.ts`

Logic for scheduling, queuing, and tracking campaign sends.

### `portfolioIcons.ts`

Maps icon names used on the portfolio admin and frontend.

### `quoteCalculations.ts`

Quote math engine for package totals and per-item calculations.

### `quoteCalculations.test.ts`

Tests for quote math logic.

### `quoteExpiry.ts`

Logic that determines whether a quote should be considered active or expired using `expires_at`.

### `quoteExpiry.test.ts`

Regression tests for quote expiry rules.

### `readingHistory.ts`

Reads and tracks article viewing behavior.

### `reorderArray.ts`

Simple rearrangement helper for ordered arrays.

### `sanitizeHtml.ts`

Sanitizes HTML content before rendering or previewing it.

### `seo.ts`

SEO metadata and canonical URL helper logic.

### `settings.ts`

Gets or updates app settings like table size, max guests, and quote validity.

### `supabase.ts`

Creates and exports the Supabase client and checks connection health.

### `theme.ts`

Theme color and branding tokens.

### `timestampUtils.ts`

Helpers for date and timestamp handling.

### `unsubscribeToken.ts`

Generates and verifies unsubscribe tokens.

### `unsubscribeToken.test.ts`

Tests unsubscribe token logic.

### `urgency.ts`

Urgency and real-time activity utilities, including active user counts and bookings.

---

## 5.4 `src/hooks`

### `useAdminNotifications.ts`

Tracks notifications and unread states in the admin interface.

### `useConfirm.tsx`

Reusable confirm dialog hook.

### `useGold.ts`

Gold-themed styling helper or theme access hook.

---

## 5.5 `src/types`

### `blog.ts`

Blog types.

### `newsletter.ts`

Campaign and subscriber types.

### `notifications.ts`

Notification data types.

### `portfolio.ts`

Portfolio category and project types.

### `quote.ts`

Core quote, item, cart, and database row interfaces.

---

## 5.6 `public`

The `public` folder holds static files and media assets. These include:

- site manifest
- robots.txt
- SEO files
- team images
- service images
- portfolio images
- hero images
- testimonial photos

They are not application logic. They are static content and are served directly by the web server.

---

## 5.7 `scripts/sql`

### `portfolio_schema.sql`

Creates tables for portfolio categories, projects, and images and sets RLS policies.

### `portfolio_seed.sql`

Seeds the default portfolio categories.

---

## 5.8 `context/`

The `context` folder holds project documentation and engineering workflow instructions.

- `00-product-vision.md`
- `01-project-overview.md`
- `02-architecture.md`
- `03-ui-context.md`
- `04-code-standards.md`
- `05-ai-workflow-rules.md`
- `06-progress-tracker.md`
- `07-tone-of-voice.md`
- `current-issues.md`

These files define the project mission, standards, and status.

---

## 6. Data Flow, Database Schemas & API Contracts

### Quote creation flow

1. User builds a quote.
2. Client calculates cost.
3. User saves quote.
4. The frontend calls `/api/save-quote`.
5. The route validates email and required fields.
6. It calls `create_quote` RPC.
7. It sends a quote-ready email.
8. It schedules future reminder queue rows.
9. The cron route later processes queue items.

### Newsletter flow

1. Visitor submits newsletter email.
2. API calls `subscribe_to_newsletter` RPC.
3. If new, it sends welcome email.
4. It stores campaign rows and queue data through RPCs.
5. Email processing runs through cron.
6. Tracking pixel records opens.

### Consultation flow

1. Visitor fills in a form.
2. API validates required fields.
3. Data is inserted into `consultation_requests`.
4. A client confirmation email is sent.
5. Admin notification email is sent.

### Admin security flow

1. Browser requests admin page.
2. `supabase.auth.getSession()` checks whether a session exists.
3. Protected routes call `requireAdmin()` for privileged server actions.
4. The database verifies `is_admin_secure()`.
5. Only then can the route proceed.

### Database design notes

The actual schema is not fully in SQL migrations in this repo, but the project clearly relies on tables like:

- `services`
- `categories`
- `items`
- `packages`
- `package_items`
- `quotes`
- `custom_quote_requests`
- `consultation_requests`
- `settings`
- `newsletter_campaigns`
- `newsletter_subscribers`
- `email_queue`
- `portfolio_categories`
- `portfolio_projects`
- `portfolio_images`

These tables are expected to use RLS and security definer functions for safe access. The app historically uses the pattern: public read access, restricted writes, admin-only updates.

### Important API contracts

Routes return JSON shaped like:

```json
{ "success": true, "message": "..." }
```

or:

```json
{ "error": "Message" }
```

The app expects HTTP status codes like:

- `200` success
- `400` bad input
- `401` missing or invalid auth
- `403` admin required
- `500` server failure

---

## 7. Security Notes

This app cares a lot about safe handling of data and auth. Important protections include:

- `validateAndFormatEmail()` does email normalization before saving.
- `sanitizeHtml()` and `DOMPurify` help prevent unsafe HTML injection.
- `requireAdmin()` enforces admin access for privileged API routes.
- `CRON_SECRET` guards scheduled queue processing.
- `UNSUBSCRIBE_SECRET` protects unsubscribe links.
- RLS is assumed to be the front-line database security control.

---

## 8. Common Development Practices in This Repo

- Public page code should use `src/lib` instead of direct Supabase reads.
- Admin CRUD pages can directly call Supabase because the app relies on RLS.
- Privileged routes should use `requireAdmin()`.
- Email templates and HTML content should be sanitized if they include user content.
- Quote calculations should live in the quote logic layer, not inside a page component.

---

## 9. Final Summary

This repository is a complete event planning business website and operations tool. It combines a public storefront, quote builder, contact lead engine, newsletter engine, and admin dashboard. The architecture is centered around:

- Next.js pages and route handlers
- Supabase as the system of record
- Resend as the sending system
- admin RLS and server auth checks for privileged features
- automated email queue processing for quote reminders and newsletters

If you are onboarding to the codebase, the most important files to learn first are:

1. `src/lib/supabase.ts`
2. `src/lib/data.ts`
3. `src/lib/quoteExpiry.ts`
4. `src/lib/emailSender.ts`
5. `src/lib/settings.ts`
6. `src/app/api/save-quote/route.ts`
7. `src/app/api/process-emails/route.ts`
8. `src/app/admin/dashboard/page.tsx`
9. `src/app/layout.tsx`

These files show the real business logic and the app’s design philosophy.

---

## 10. Repository Inventory Summary

This repo contains the following main areas:

- root-level app config and developer tooling
- `src/app` public pages and admin pages
- `src/components` UI building blocks
- `src/lib` logic and data service layer
- `src/hooks` client hooks
- `src/types` shared interfaces
- `scripts/sql` schema and seed scripts
- `public` static media and SEO assets
- `context` project documentation
- `Business_Growth` strategy and marketing documents

The application is a working event planning and quote system that is designed for a real business, not a theoretical demo.
