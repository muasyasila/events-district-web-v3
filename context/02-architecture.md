# Architecture: Events District

## Project

**Events District**

---

# Architecture Overview

Events District is a **single-tenant** web application for one event design business — not a multi-tenant SaaS platform. There is no `business_id`/tenant column anywhere in the schema, no AI layer, no WhatsApp/messaging integration, no Prisma/ORM, and no Zod — all of which a generic SaaS architecture template would normally include. This document deliberately does not carry those sections forward; where a template concept doesn't apply here, it's called out explicitly rather than silently omitted.

The system is a Next.js 16 (App Router) app with Supabase (Postgres) as the only datastore, split into two genuinely different data-access patterns depending on which half of the app you're in — see "The Two-Boundary Model" below. This split is intentional and documented in `AGENTS.md`'s Invariants #1 and #3; it is not something to "fix" by unifying the two patterns.

## Core Architectural Goals

- Reliability of the quote and email paths (a broken quote or a lost confirmation email costs a real booking)
- Security of client PII and admin-only actions, enforced primarily by Supabase RLS
- Simplicity — no abstraction layers (ORM, service-role client, multi-provider AI) that this single-business product doesn't need
- Maintainability by a small team, without a dedicated backend engineer

## Database Recovery and Change Control

Supabase remains the production datastore, but the repository is the canonical record of how the
schema is built. Planned database changes are ordered migrations in `scripts/sql/migrations/`, with
the object inventory and recovery notes in `scripts/sql/SCHEMA_INVENTORY.md`. The existing
feature-specific SQL files are retained as legacy deployment material and are documented in
`scripts/sql/README.md`.

`npm run db:backup` creates a timestamped PostgreSQL custom-format backup plus readable schema and
data dumps. Backups must be encrypted, stored outside Git and off-site, and periodically restored
into a separate Supabase project. The database dump does not include Supabase Storage files,
`public/` assets, environment variables, or third-party service configuration; those are separate
recovery assets documented alongside the SQL workflow.

There is no technically reliable way for a Git repository to automatically discover and commit a
change made manually in the Supabase dashboard. Therefore dashboard-only schema changes are
forbidden for planned work: apply checked-in migrations, then capture a fresh backup and update the
inventory. The first live baseline dump is a required one-time setup task because this repository
does not currently contain the complete remote schema.

---

# High-Level Architecture

```
Prospective Client                          Admin Staff
       │                                          │
       ▼                                          ▼
  Public Site                              Admin Dashboard
(src/app/(marketing), quote/**)          (src/app/admin/**)
       │                                          │
       ▼                                          ▼
 src/lib/data.ts                    supabase.from(...) directly
 (service layer)                     (client component, admin session)
       │                                          │
       └───────────────┬──────────────────────────┘
                        ▼
                 Supabase (Postgres)
                 RLS + is_admin_secure()
                 SECURITY DEFINER RPCs
                        │
                        ▼
              Resend (outbound email)
              via src/lib/emailSender.ts /
              emailQueue.ts, cron-driven
```

## Detailed System Architecture

```
┌───────────────────────────────────────────────────────────────────────────┐
│                         Public Site (no auth)                             │
│  Homepage · Services · Portfolio · About · Contact · Quote Builder        │
│                                                                             │
│  Pages/components → src/lib/data.ts / Route Handlers (never Supabase       │
│  directly — AGENTS.md Invariant #3)                                       │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────────────┐
│  - /api/save-quote                     - /api/newsletter/export           │
## Booking Operations Boundary

Bookings are an admin-only operational record created from saved quotes. The booking row stores
the customer/event fields needed for delivery plus an immutable JSON snapshot of the source quote,
so later catalog changes cannot rewrite what was agreed. `booking_status_history` records every
lifecycle transition through database triggers. Both tables use active-admin RLS and are never
read or written by the public site.

The first booking workspace lives in `/admin/bookings` and follows the existing admin CRUD
boundary: the authenticated client uses the Supabase browser client directly and the database
enforces access. Date conflict detection is an administrative warning, not a database exclusion
constraint, because the business may intentionally accept overlapping events after review. Event
times are interpreted in `Africa/Nairobi`; payments, customer accounts, staff assignment, and
client collaboration remain outside this phase.
│  - /api/save-custom-quote                                                 │
│  - /api/consultation/request           - /api/email/send-direct           │
│  - /api/newsletter/subscribe           - /api/upload                     │
│  - /api/newsletter/unsubscribe                                            │
│  - /api/newsletter/track/[..]          Cron-secret gated (not admin):     │
│  - /api/newsletter/stats               - /api/trigger-emails             │
│  - /api/email/incoming (webhook)       - /api/process-emails             │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                       Service Layer (src/lib/*.ts)                       │
│                                                                             │
│  data.ts (public reads) · quoteCalculations.ts · emailValidation.ts       │
│  emailSender.ts · emailQueue.ts · emailTemplates.ts / emailStyles.ts      │
│  sanitizeHtml.ts · unsubscribeToken.ts · adminAuth.ts · adminFetch.ts     │
│  settings.ts · seo.ts · urgency.ts · theme.ts · adminNav.ts               │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                     Supabase (Postgres) — anon key only                  │
│                                                                             │
│  Row-Level Security on every table, gated on is_admin_secure()           │
│  SECURITY DEFINER RPCs for anon reads/writes: create_quote,              │
│  is_admin_secure, subscribe_to_newsletter, unsubscribe_from_newsletter,   │
│  claim_campaign_for_sending, admin_update_campaign,                       │
│  record_campaign_recipient, mark_campaign_email_opened,                   │
│  get_active_subscribers_for_sending, queue_newsletter_emails,             │
│  get_due_pending_emails, update_email_queue_status,                      │
│  count_pending_campaign_emails, get_newsletter_subscriber_stats,          │
│  get_campaign_recipient_totals                                            │
│  No service-role key anywhere in this codebase (AGENTS.md Invariant #8)  │
│                                                                             │
│  services · marketing_service_categories · marketing_services · categories · items · packages · package_items · quotes      │
│  email_queue · newsletter subscribers/campaigns (exact schema: remote    │
│  only — no migrations checked into this repo, see note below)           │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                    Admin Dashboard (src/app/admin/**)                    │
│  Session-gated at layout (UX redirect only, not the security boundary)   │
│  CRUD pages call supabase.from(...) directly — RLS is what actually      │
│  protects the data (AGENTS.md Invariant #1)                              │
│  Services · Categories · Items · Packages · Newsletter · Email Templates │
│  · Settings — Bookings and Users are UI-shell placeholders, not wired    │
│  to any table yet (see context/01-project-overview.md)                   │
└─────────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
                    Resend (hello@eventsdistrict.co.ke)
              cron-job.org → /api/trigger-emails → /api/process-emails
```

---

# Technology Stack

| Layer                 | Technology                                                                   | Purpose                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Framework**         | Next.js 16 (App Router)                                                      | Full-stack React framework — breaking changes vs older Next.js; check `node_modules/next/dist/docs/` before assuming behavior |
| **Language**          | TypeScript (strict, no `any` per rule)                                       | Type safety                                                                                                                   |
| **Styling**           | Tailwind CSS                                                                 | Utility-first styling — **no shadcn/ui**, no other component library                                                          |
| **UI Components**     | Custom, hand-built (`src/components/ui`, `home`, `admin`, `quote`, `layout`) | Reused before adding anything new                                                                                             |
| **Animation**         | Framer Motion                                                                | Interaction/animation on marketing pages                                                                                      |
| **Database**          | PostgreSQL via Supabase                                                      | The only datastore — **no ORM/Prisma**                                                                                        |
| **Data Access**       | `@supabase/supabase-js` (anon key only)                                      | Direct queries from both the service layer and admin client components                                                        |
| **Authentication**    | Supabase Auth                                                                | Admin session login only — no public-facing user accounts                                                                     |
| **Email**             | Resend                                                                       | All outbound transactional + campaign email                                                                                   |
| **HTML Sanitization** | DOMPurify                                                                    | Sanitizes any DB/user-sourced HTML before `dangerouslySetInnerHTML`                                                           |
| **File Storage**      | Supabase Storage                                                             | Catalog, portfolio, blog, and hero images, via `/api/upload` only                                                             |
| **Validation**        | Hand-written helpers (`src/lib/emailValidation.ts`)                          | **No Zod** — validation is explicit per-field checks, not a schema library                                                    |
| **Deployment**        | Vercel                                                                       | Hosting; live at eventsdistrict.co.ke                                                                                         |
| **Monitoring**        | Vercel Analytics + Speed Insights                                            | The only monitoring currently wired up — **no Sentry, no PostHog, no custom logger**                                          |
| **Scheduled Jobs**    | cron-job.org (external) → `/api/trigger-emails` → `/api/process-emails`      | Not Vercel Cron, not a queue provider like QStash                                                                             |

### Explicitly Not Present (common in similar templates, absent here)

- ❌ AI/LLM provider of any kind
- ❌ WhatsApp Cloud API or any messaging platform integration
- ❌ Multi-tenancy / `business_id` scoping
- ❌ Prisma or any ORM
- ❌ Zod or any schema-validation library
- ❌ shadcn/ui
- ❌ A Supabase service-role key
- ❌ `middleware.ts` / rate limiting of any kind
- ❌ Sentry, PostHog, or a structured logger — errors go to `console.log`/`console.error` only

---

# Architectural Principles

## 1. The Two-Boundary Model (not a single Separation of Concerns rule)

This is the single most important thing to understand before touching this codebase, and it deliberately breaks the "one consistent pattern everywhere" instinct:

**Public site** (`src/app/(marketing pages)`, `src/app/quote/**`): pages/components never call Supabase directly. They go through `src/lib/data.ts` or a Route Handler. This is a real service-layer boundary.

**Admin CRUD** (`src/app/admin/{categories,items,packages,services,settings,newsletter,email-templates}`): client components call `supabase.from(...)` directly, using the logged-in admin's session. There is no service layer here — the actual security boundary is the Supabase RLS policy on the table, gated on `is_admin_secure()`. `admin/layout.tsx` only checks that _a_ session exists; it does not re-verify admin role. Treat that as a UX redirect, not a security control.

**Do not retrofit a service layer onto admin CRUD** — that would be an architecture change, not a bug fix, and isn't wanted (`AGENTS.md` Invariant #3).

## 2. Privileged Server Actions Get a Third Path

Anything that needs server-side authority — calling Resend, touching Supabase Storage, or returning data the anon key wouldn't otherwise be allowed to see — is a Route Handler that calls `requireAdmin(request)` first (`src/lib/adminAuth.ts`). Client code calling one of these uses `adminFetch()` (`src/lib/adminFetch.ts`), not plain `fetch()`, or the Bearer token never attaches and `requireAdmin()` rejects the request.

```typescript
// src/lib/adminAuth.ts — the actual implementation
export async function requireAdmin(request: Request): Promise<NextResponse | null> {
  const token = /* Bearer token from the Authorization header */
  if (!token) return NextResponse.json({ error: 'Missing authorization' }, { status: 401 })

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: userData, error: userError } = await supabase.auth.getUser(token)
  if (userError || !userData?.user) return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })

  const { data: isAdmin, error: rpcError } = await supabase.rpc('is_admin_secure')
  if (rpcError || isAdmin !== true) return NextResponse.json({ error: 'Admin access required' }, { status: 403 })

  return null // caller proceeds
}
```

As of this writing that's `newsletter/send`, `newsletter/export`, `email/send-direct`, and `upload`.

**Trap found and fixed 2026-08-06, worth knowing before adding a new one of these:** `requireAdmin()` only verifies _who's calling_ — it creates its own short-lived, token-scoped Supabase client internally just to check the caller's identity and admin status, then returns `null` to let the route proceed. The route's actual database work still goes through the plain anon-key `supabase` singleton (`src/lib/supabase.ts`), not the token-scoped client `requireAdmin()` used. That's fine for calling Resend or Storage (not gated by Postgres RLS at all), but a plain **table INSERT/UPDATE/DELETE inside a `requireAdmin()`-gated route that's gated by `is_admin_secure()` in RLS will fail** — the anon-key client has no admin session attached, so the policy can never pass, regardless of how thoroughly `requireAdmin()` already confirmed the caller is a real admin. This is exactly what broke newsletter campaign creation (a former `newsletter/create-campaign` route, since deleted): `requireAdmin()` passed, but the subsequent `supabase.from('newsletter_campaigns').insert(...)` was still running as anon and got rejected by RLS. The fix was to do that write directly from the admin's browser session instead (the normal admin-CRUD pattern, Invariant #1) rather than through a Route Handler. If a future privileged route needs to write to an `is_admin_secure()`-gated table, either do that specific write client-side instead, or don't assume `requireAdmin()` alone makes a table write from that route succeed.

## 3. A Fourth Path Exists for Cron, Not Admin Sessions

`/api/trigger-emails` and `/api/process-emails` are driven by an external cron service (cron-job.org), not a logged-in admin — there's no session to check. They're gated on a shared `CRON_SECRET` (`?secret=` or Bearer) instead of `requireAdmin()`. Don't merge this into the admin auth path; the caller genuinely isn't a browser session.

## 4. Anonymous Writes Go Through a Narrow RPC, Never a Table Grant

The public quote builder needs to insert a `quotes` row without any login. Rather than granting the anon role `INSERT` on `quotes` directly, the write goes through `create_quote`, a `SECURITY DEFINER` RPC:

```typescript
// src/app/api/save-quote/route.ts
const { data: rpcData, error } = await supabase
  .rpc('create_quote', {
    p_data: { token, customer_email, guest_count, items_snapshot, total_price /* ... */ },
  })
  .single()
```

Any future anonymous write path (a new public form, say) should follow this same shape — a new narrow RPC, not a broadened grant (`AGENTS.md` Invariant #2).

## 5. No Multi-Tenancy, By Design

There is no tenant/business scoping anywhere in this schema. Every table belongs to the one business. Do not introduce a `business_id`/tenant column or design a feature as if this were a platform other companies would use — see `context/00-product-vision.md`'s explicit "What We Are NOT Building."

---

# Folder Ownership

## `src/app/`

Routing, layouts, pages, Route Handlers. No business logic beyond input validation and calling into `src/lib/`.

```
src/app/
├── (marketing pages)         # page.tsx, about, portfolio, services, contact, terms, privacy
├── quote/
│   ├── page.tsx               # service picker
│   ├── wedding|birthday|graduation|picnic/page.tsx
│   └── build/[token]/page.tsx # saved-quote retrieval by token
├── admin/
│   ├── layout.tsx              # session check only (UX redirect, not the real boundary)
│   ├── login/
│   ├── dashboard/
│   ├── services|categories|items|packages/   # real CRUD, direct-to-Supabase
│   ├── newsletter|email-templates/            # real CRUD + privileged sends
│   ├── settings/
│   ├── bookings/               # UI shell only — "Coming Soon" placeholder
│   └── users/                  # UI shell only — "Coming Soon" placeholder
└── api/
    ├── quote-calculate, save-quote, save-custom-quote
    ├── consultation/request
    ├── newsletter/{subscribe,unsubscribe,send,export,stats,track/[..]}
    ├── email/{send-quote,send-direct,incoming}
    ├── upload
    └── trigger-emails, process-emails   # cron-secret gated
```

## `src/components/`

Feature-organized, matching the public/admin split: `home/`, `quote/`, `admin/`, `layout/`, and a shared `ui/`. No direct Supabase calls inside a public-site component (admin components are the sanctioned exception, per the Two-Boundary Model).

## `src/lib/`

All business logic, data access helpers, and integrations. Every file here is small and single-purpose — there is no `services/` vs `lib/` split like a larger template might have; `src/lib/` is both.

```
src/lib/
├── data.ts               # public-site Supabase reads (catalog and marketing services)
├── supabase.ts            # the one Supabase client (anon key)
├── adminAuth.ts           # requireAdmin() — server-side privileged-route guard
├── adminFetch.ts          # client-side fetch() wrapper that attaches the Bearer token
├── quoteCalculations.ts   # tier/guest-count pricing logic
├── emailValidation.ts     # hand-written email format validation
├── emailSender.ts         # Resend wrapper — the only place that calls the Resend SDK
├── emailQueue.ts          # queue table CRUD + the quote drip-email schedule
├── emailTemplates.ts      # email HTML builders
├── emailStyles.ts         # shared email layout/brand wrapper
├── sanitizeHtml.ts        # DOMPurify wrapper for admin-rendered HTML
├── unsubscribeToken.ts    # HMAC sign/verify for unsubscribe links
├── settings.ts, seo.ts, urgency.ts, theme.ts, adminNav.ts
```

## `src/types/`

Currently just `quote.ts` — `BuildableItem`, `CartItem`, `SavedQuote`, `PackageItem`, `QuoteCalculationResult`, `PackageWithItems`. There is no central `database.ts`; Supabase row shapes are typed inline or implicitly at the call site. If this grows, keep the existing convention of one focused interface file per domain rather than one giant types file.

## `context/`

Engineering documentation (this directory). Never imported into application code.

## `specs/`

Does not exist yet. Per `AGENTS.md`, non-trivial features should get a spec here before implementation — currently nothing has one.

---

# Authentication Model

**Provider:** Supabase Auth, admin-only (no public user accounts — clients never log in; a quote is retrieved by token, not by account).

**Two distinct checks, often confused:**

1. **Session exists** — checked by `admin/layout.tsx` via `supabase.auth.getSession()`. Redirects to `/admin/login` if absent. This is a UX gate, not authorization.
2. **User is an admin** — checked by the database via RLS policies gated on `is_admin_secure()`, and explicitly by `requireAdmin()` for the handful of privileged Route Handlers. This is the real authorization boundary.

A client-side `user_metadata.role === 'admin'` check exists on the login page, but it only runs once, at login — never trust it as an ongoing authorization signal.

## Authorization Flow (Admin CRUD)

1. Admin logs in → Supabase session stored client-side
2. Admin CRUD page queries `supabase.from('items').select(...)` etc. directly
3. Supabase evaluates the table's RLS policy, which calls `is_admin_secure()`
4. Query succeeds or returns empty/error based on that policy — the app code has no say in this

## Authorization Flow (Privileged Route Handler)

1. Client calls `adminFetch('/api/newsletter/send', ...)` → attaches `Authorization: Bearer <access_token>`
2. Route Handler calls `requireAdmin(request)` first
3. `requireAdmin` verifies the token via `supabase.auth.getUser(token)`, then calls the `is_admin_secure` RPC
4. Returns a 401/403 `NextResponse` immediately on failure — the handler's real logic never runs

---

# Database Model

**Note on verifiability:** there are no SQL migration files checked into this repo. Table columns and RLS policy bodies below are inferred from how application code calls them (`src/lib/data.ts`, `src/types/quote.ts`, the various API routes) — treat this as the _contract the application assumes_, not something you can grep to confirm. If a task depends on the exact policy or RPC definition, check the Supabase dashboard directly rather than assuming from this document.

## Known Tables (inferred from application code)

```
services          — top-level event types (id, name, service-level fields, display_order, is_active)
categories         — service_id FK, groups items per service
items              — service_id FK, source_tier (essential|signature|luxury|standalone),
                      base_price, unit_type (each|per_guest|set), quantity_rule, max_capacity,
                      default_auto_calculate, image_url, popular, is_active
packages           — service_id FK, base_price, display_order, is_active
package_items      — package_id + item_id, quantity_included, setup_type,
                      is_manual_override, manual_quantity
quotes             — written only via create_quote RPC; token, customer_name/email/phone,
                      service_id, package_id, quote_type, guest_count, items_snapshot,
                      total_price, setup_type, expires_at
email_queue        — quote_token, customer_email/name, email_type, scheduled_for, status
                      (pending|sent|failed|paused|cancelled), subject, html_content
newsletter (subscribers/campaigns/tracking) — exact shape not confirmed from this repo;
                      accessed via /api/newsletter/* routes
```

## Row-Level Security (RLS)

RLS must stay enabled on every table (`AGENTS.md` Invariant #2). The two enforcement points that matter in practice:

- **Admin tables** (`services`, `categories`, `items`, `packages`, `package_items`, newsletter tables): policies gated on `is_admin_secure()` — this is what actually stops a non-admin from reading/writing them, not any application code. This includes mutations on `newsletter_campaigns`/`campaign_recipients` — which is exactly why any server-side write to those tables (a Route Handler, or the cron-driven queue processor) has to go through a RPC rather than a plain `.update()`/`.insert()` (see the "Trap found and fixed 2026-08-06" callout above, and Newsletter Campaigns below).
- **`quotes`**: anon has no direct grant; the only anon write path is the `create_quote` `SECURITY DEFINER` RPC. Reads for a specific quote happen via a token lookup (likely another RPC, e.g. `get_quote_by_token` — referenced in `context/current-issues.md` but not directly inspected here).

**Never widen an anon grant to work around a policy that seems inconvenient — fix the RPC or policy instead.** There is no service-role key in this codebase to fall back on if RLS is wrong; every `createClient()` call (`src/lib/supabase.ts`, `src/lib/adminAuth.ts`, `src/app/api/upload/route.ts`) uses the anon key (`AGENTS.md` Invariant #8).

---

# Quote Pricing Engine

Guest-count-aware, tier-based pricing lives in `src/lib/quoteCalculations.ts`, used both client-side (live price updates as a client adjusts guest count/items) and server-side via `/api/quote-calculate`.

```typescript
// src/lib/quoteCalculations.ts — priority order, real implementation
export async function calculateItemQuantity(context: CalculationContext): Promise<number> {
  // Fixed and unknown rules use the saved package quantity.
  if (!isScalableQuantityRule(context.item.quantity_rule)) {
    return context.fixedQuantity ?? 1
  }
  // Manual overrides are supported only for recognized scalable rules.
  if (context.isManualOverride && context.manualQuantity && context.manualQuantity > 0) {
    return context.manualQuantity
  }
  // With auto-calculation disabled use the package quantity; otherwise apply
  // the scalable rule using guest, table, and capacity settings.
}
```

`/api/quote-calculate` and `/api/save-quote` use the shared quantity-rule resolver. Package line pricing, including Admin previews, homepage tier pricing, quote API responses, and the PDF export, uses `calculatePackageItem()` in `src/lib/quoteCalculations.ts`. Fixed and unknown rules use the package's saved included quantity. A scalable item uses its rule, unless its package-specific override is active; if `default_auto_calculate` is false, the saved package quantity is used unless an explicit scalable-rule override is active. The resolver returns the quantity, line total, mode, and explanation. Pre-built package totals are item-derived; `packages.base_price` is retained only for legacy schema compatibility and is not entered or used as the customer-facing price. Wedding package previews default to 100 guests, while clients' live totals use their selected guest count.

The Admin Packages workspace is service-aware, shows the resolved quantity, calculation explanation, and line price for each setup at a selectable guest count, and supports inactive-draft duplication. Copying setup rows is additive: it inserts only item IDs missing from the destination setup and never changes existing target quantities. New packages start inactive; activation requires included items and, for Wedding, a unique assigned tier. Admin Items previews projected package/setup totals at the shared 100-guest reference and warns about multiple affected combinations and quantity-rule/capacity changes. Package integrity warnings flag unavailable/inactive catalog references, duplicate package-item/setup rows, missing tier assignments, and duplicate active tier assignments. Existing database audit triggers in `20260914_100000_admin_roles_security.sql` record catalog/package mutations; the UI relies on that audit log rather than writing a second history. The protected package PDF route accepts optional service, package, setup, and guest-count filters, while an unfiltered service export includes all active packages and both setups.

The wedding quote tier's **Customize this package** action seeds Build Your Own with the current setup's package rows. The package ID is passed to `/api/save-quote`; the route verifies that the package is active for the selected service, reads package-item rows for the selected setup, and uses database-owned package quantity/override values for linked rows. Added catalog items use server-loaded catalog prices and rules. The saved quote snapshot contains only the customer's final selection and server-calculated values. Package-seeded quantities are locked in the client; customers can remove included items or add catalog items, but cannot submit forged package quantities or overrides.

Admin quote drafts use the existing `quotes` table and authenticated admin RLS, with `status = 'draft'` and `updated_at` for resumable progress. The public `get_quote_by_token` and `get_quote_edit_state` security-definer RPCs exclude drafts, and `/api/admin/quotes/send` activates a draft only during an explicit admin delivery attempt; a rejected send leaves it private and resumable. Reusing an existing quote creates a separate quote for the new client, copies editable composition and charges, reprices active catalog items from current system prices, and records the source quote and historical system-price comparison in staff-only `quote_activity` metadata. It never copies client identity, consent, client-facing note, event date, token, or revision history.

Admin-assisted quotes may use a standard service or a quote-specific custom `event_type`. Custom quotes keep `service_id` null and store the event label in `quotes.event_type`; their builder and revision catalog queries may load active items from every service. Each item snapshot retains its source service name for staff/client context. Inline-created items still belong to one explicitly selected existing service and optional category. The migration `20261102_120000_admin_custom_event_quotes.sql` adds the bounded label column without changing RLS, grants, the public `create_quote` flow, or public pricing behavior.

Admins may also create a link-only proposal in the same builder when no email is available. `quotes.customer_email` and `client_id` are null for this case; `clients.email` remains required, and no placeholder client or email record is created. After a confirmation, the quote is active for its 15-day token validity, automation remains paused, and no email or follow-up is queued. Recent active link-only proposals are listed in the builder for link retrieval; they are not discoverable through the email-keyed client history.

Public quote categories preserve their `categories.display_order`. Within a category, package rows and Build Your Own items use `src/lib/catalogOrdering.ts`: item names are normalized by removing tier prefixes, punctuation, case, and diacritics, then sorted deterministically. No additional manual item-position field is required; exact normalized-name matches align naturally across tiers, with stable lexical/ID tie-breakers.

**Do not scatter pricing logic into components.** Any new tier, item type, or calculation rule belongs in `quoteCalculations.ts`, not in `BuildYourOwn.tsx` or a quote page (`AGENTS.md` Architecture Rules).

---

# Email Architecture

All outbound email goes through `src/lib/emailSender.ts`, which wraps the Resend SDK — nothing else in the codebase should call Resend directly (`AGENTS.md` Email Rules). `DEFAULT_FROM` is hardcoded to `Events District <hello@eventsdistrict.co.ke>`.

## Immediate Send + Drip Queue

Saving a quote (`/api/save-quote`, `/api/save-custom-quote`) does two things:

1. **Sends the "quote ready" email immediately**, synchronously, via `sendEmail()`
2. **Schedules a drip sequence** into the `email_queue` table via `scheduleQuoteEmails()` (`src/lib/emailQueue.ts`) — but only if the quote is valid for **15+ days**:

| Day           | Email type         | Purpose           |
| ------------- | ------------------ | ----------------- |
| 0 (immediate) | `quote_ready`      | The quote itself  |
| 3             | `check_in`         | Midpoint check-in |
| 7             | `halfway_reminder` | Halfway to expiry |
| 9             | `nudge`            | Light nudge       |
| 12            | `reminder`         | Reminder          |
| 14            | `final_warning`    | Expires tomorrow  |
| 15            | `expired`          | Expiry notice     |

If a quote expires in under 15 days, only `quote_ready` is scheduled — there's no point queuing a day-14 email against a 10-day quote.

## Processing the Queue

Nothing in this app runs on a timer inside the Node process — serverless functions don't persist state between invocations. Instead:

1. **cron-job.org** (external) hits `GET /api/trigger-emails?secret=...` on a schedule
2. `trigger-emails` validates `CRON_SECRET`, then calls `/api/process-emails` (also secret-gated)
3. `process-emails` first promotes any due (`scheduled_for <= now`) `scheduled` newsletter campaign into the queue (see Newsletter Campaigns below), then pulls due (`scheduled_for <= now`, `status = 'pending'`) rows from `email_queue` — quote-drip, direct, and newsletter rows all mixed together, oldest-scheduled first — via the `get_due_pending_emails()` RPC, and sends them via `emailSender.ts`, updating each row's status via `update_email_queue_status()`

Queued email delivery is restricted to 09:00–17:00 in `Africa/Nairobi`, except for `quote_ready`
messages. Due non-quote-ready rows remain pending when the cron processor runs outside that window
and are picked up on a later cron tick. The immediate quote-ready email remains sent synchronously
when the client requests their quote. Since there is no in-process scheduler, cron-job.org must run
at least once during the daytime window for queued messages to be delivered that day.

**Found 2026-08-06:** step 3's `email_queue` read/write both used to be plain `.select()`/`.update()` calls, which run as the anon role here and silently return zero rows under RLS instead of erroring. This means the quote drip sequence (check-ins, reminders, expiry notices) likely never actually got delivered by this processor for as long as it's existed — not something the newsletter rebuild broke, but something it surfaced while debugging why newsletter sends weren't landing. Both now go through `SECURITY DEFINER` RPCs. Worth a deliberate re-test of the quote drip sequence given this fix's blast radius is larger than newsletters alone.

`emailQueue.ts` also exposes admin controls (`pauseQuoteEmails`, `resumeQuoteEmails`, `cancelQuoteEmails`, `getQuoteEmailStatus`) for staff to intervene on a specific quote's drip sequence.

## Newsletter Campaigns (rebuilt 2026-08-06)

Newsletter sends reuse the same `email_queue` + cron-drain machinery as the quote drip queue, rather than sending synchronously — a synchronous loop over every subscriber inside one HTTP request would time out on Vercel for any real list size, which is exactly what the previous implementation did.

- **Composing/scheduling** (`/admin/newsletter`, `CampaignEditorModal.tsx`): plain admin-CRUD, direct-to-Supabase from the browser session (Invariant #1) — creating, editing, cancelling, and duplicating a `newsletter_campaigns` row is not a Route Handler concern.
- **Sending** (`src/lib/newsletterCampaigns.ts`'s `enqueueCampaignSend()`): claims the campaign via the `claim_campaign_for_sending(p_campaign_id)` RPC (`draft`/`scheduled` → `sending`, atomically, so it can't be double-enqueued by "Send Now" and a cron promotion racing each other), fetches active subscribers via `get_active_subscribers_for_sending()` (a plain `SELECT` against `newsletter_subscribers` from this context returns zero rows, not an error — RLS silently filters them out), then bulk-inserts one `email_queue` row per active subscriber via `queue_newsletter_emails(p_rows jsonb)` (`campaign_id`, `subscriber_id`, fully-rendered `subject`/`html_content` — placeholders substituted, wrapped in `wrapInEmailTemplate()`, a real signed unsubscribe link guaranteed, and a tracking pixel embedded; a plain insert here hits the same RLS wall as everything else, just with a different error — `42501` on this specific row shape, since quote-drip inserts apparently satisfy whatever the policy checks and these don't). This is called from two places: `/api/newsletter/send` (`requireAdmin()`-gated, "Send Now") and `/api/process-emails` (promoting a `scheduled` campaign whose time has arrived — no separate cron job needed).
- **Delivery**: happens exactly like any other queued email, via the cron-driven drain above.
- **Bookkeeping**: after each newsletter-type row sends (or fails), `process-emails` calls `record_campaign_recipient(p_campaign_id, p_subscriber_id, p_status)` (inserts a `campaign_recipients` row) then `finalizeCampaignIfComplete()`, which — once no `pending` `email_queue` rows remain for the campaign — tallies the results and calls `admin_update_campaign(p_campaign_id, p_status, p_sent_count)` to flip the campaign to `sent`/`sent_with_errors`.
- **Tracking**: opens hit `/api/newsletter/track/[campaignId]/[subscriberId]`, which calls `mark_campaign_email_opened(p_campaign_id, p_subscriber_id)` — flips the recipient to `opened` at most once and increments `newsletter_campaigns.open_count` exactly once per recipient, atomically. No click tracking (deliberately dropped — would need rewriting every link in admin-authored HTML through a redirect route).
- **Why 6 RPCs instead of plain table reads/writes**: every one of these operations happens either from a `requireAdmin()`-gated Route Handler (which verifies the _caller_ but doesn't forward that session into the Supabase client actually doing the work — see the "Trap" callout above) or from unattended cron / a public tracking-pixel hit with no session at all. From any of those contexts, a plain write runs as anon and gets rejected outright by RLS; a plain read runs as anon and just silently returns zero rows (no error) if RLS filters everything out — both failure modes showed up in practice (`newsletter_subscribers` reads, `newsletter_campaigns`/`campaign_recipients`/`email_queue` writes). `claim_campaign_for_sending`, `admin_update_campaign`, `record_campaign_recipient`, `mark_campaign_email_opened`, `get_active_subscribers_for_sending`, and `queue_newsletter_emails` are all `SECURITY DEFINER`, mirroring `create_quote`/`subscribe_to_newsletter` — same accepted tradeoff: technically callable by anyone with the anon key, not just through the app's own buttons. **Don't assume a table's RLS shape from one working call site** — this table's policies turned out to be inconsistent across operations (some `email_queue` inserts are anon-open, this specific row shape isn't; `newsletter_campaigns` reads are open, `newsletter_subscribers` reads aren't) — verify directly or route through an RPC from the start rather than assuming.
- **Placeholder substitution** is shared (`src/lib/emailPlaceholders.ts`) across the newsletter send path, `process-emails`, and `email/send-direct` — previously three near-identical copies.

## Unsubscribe

Unsubscribe requires a signed token — a deterministic HMAC of the email (`src/lib/unsubscribeToken.ts`), so no extra DB lookup is needed to generate or verify it:

```typescript
export function generateUnsubscribeToken(email: string): string {
  return createHmac('sha256', getSecret()).update(email.trim().toLowerCase()).digest('hex')
}
```

Required on **both** the `GET` (the actual link a recipient clicks) and `POST` (a form submission) — don't add a new unsubscribe path that skips `verifyUnsubscribeToken()`, or anyone who knows an address can unsubscribe it. `getSecret()` falls back to `RESEND_API_KEY` if `UNSUBSCRIBE_SECRET` isn't set, so nothing breaks immediately without it, but a dedicated secret is preferable (see `context/current-issues.md`).

---

# Security Model

## Security Layers Actually In Place

1. **Application layer:** Supabase Auth (admin session), `requireAdmin()` on privileged routes, `CRON_SECRET` on cron routes, hand-written input validation at API boundaries
2. **Database layer:** Row-Level Security, `SECURITY DEFINER` RPCs for the one anonymous write path (`create_quote`)
3. **Rendering layer:** `sanitizeEmailHtml()` (DOMPurify) before any DB-sourced HTML hits `dangerouslySetInnerHTML`

## Explicitly Not In Place

- **No rate limiting anywhere** — no `middleware.ts`, no rate-limit library. Don't describe or assume it exists (`AGENTS.md` Invariant #7).
- **No service-role key** — RLS correctness is 100% of the database-side security story (`AGENTS.md` Invariant #8).
- **No WAF/CDN-level protection** beyond whatever Vercel provides by default.

## Never Trust

- Browser-submitted data (validate at the API boundary — `src/lib/emailValidation.ts` is the existing pattern)
- A client-side "is admin" flag — always re-verify via `is_admin_secure()` / `requireAdmin()`
- Any HTML sourced from the database or a user — sanitize before rendering

## Observed Deviation Worth Flagging

`AGENTS.md`'s API Rules say to never expose internal errors (Supabase error details, stack traces) to the response body. At least one route returns the raw error message to the client:

```typescript
// src/app/api/save-quote/route.ts (as written today)
} catch (error: any) {
  console.error('API error:', error)
  return NextResponse.json({ error: error.message }, { status: 500 })
}
```

This is a real gap between the documented rule and current code — noted here rather than silently fixed, since fixing it wasn't the scope of writing this document. Worth a follow-up task if you want it addressed.

---

# Validation Strategy

There is no schema library (no Zod). Validation is hand-written, per field, at the API boundary — the established pattern is `src/lib/emailValidation.ts`'s `validateAndFormatEmail()`:

```typescript
const emailValidation = validateAndFormatEmail(customer_email)
if (!emailValidation.valid || !emailValidation.formattedEmail) {
  return NextResponse.json({ error: emailValidation.error, field: 'email' }, { status: 400 })
}
```

New input validation should follow this shape (a small, focused function returning `{ valid, error?, formatted? }`) rather than introducing Zod or another schema library as a one-off.

---

# API Design

Route Handlers under `src/app/api/**`, one action per route. Response shape is consistently `{ error: string }` on failure (per `AGENTS.md`), `{ success: true, ... }` or the raw resource on success — though this isn't enforced by any shared helper, just convention across the existing routes.

## Route Categories

| Category               | Guard                 | Examples                                                                                       |
| ---------------------- | --------------------- | ---------------------------------------------------------------------------------------------- |
| Public, validated      | Input validation only | `quote-calculate`, `save-quote`, `consultation/request`, `newsletter/subscribe`                |
| Public, token-verified | Signed token required | `newsletter/unsubscribe` (GET+POST both need `verifyUnsubscribeToken`)                         |
| Privileged             | `requireAdmin()`      | `newsletter/send`, `newsletter/export`, `email/send-direct`, `upload`, `admin/packages/export` |
| Cron-only              | `CRON_SECRET`         | `trigger-emails`, `process-emails`                                                             |

---

# File Storage

**Provider:** Supabase Storage, via `/api/upload` only (`requireAdmin()`-gated, called through `adminFetch()` from `ImageUpload.tsx`). Don't add a second upload path.

The live upload path runs every accepted image through `sharp`, never upscales it, resizes it according to the requested preset, and stores a WebP derivative. One-off local scripts (`convert-images.js`, `rename-and-convert.js`, `optimize-hero-images.js`) remain available for existing files on disk, but are not part of request handling.

---

# SEO & Analytics

`src/app/layout.tsx` carries real, working SEO: per-page `Metadata` exports (via `src/lib/seo.ts` helpers), Open Graph/Twitter Card tags, and `LocalBusiness`/`Organization`/`WebSite`/`BreadcrumbList`/`FAQPage` JSON-LD. `public/robots.txt` and `public/sitemap.xml` are hand-maintained static files, not generated — a new page or a newly-published portfolio project won't appear in the sitemap unless someone edits it.

**No analytics/ad-tracking is currently live.** `@vercel/analytics` and `@vercel/speed-insights` are real and wired up. Google Analytics, Meta Pixel, Microsoft Clarity, and every search-console verification code (Google/Yandex/Bing/Facebook/Pinterest) were placeholder IDs shipping to every visitor and were **removed** (2026-08-06, see `context/06-progress-tracker.md`) rather than left in as dead code with fake IDs. If a future task needs real tracking, it needs real account IDs from the business owner first — don't reintroduce a placeholder ID "for now."

The `Organization`/`LocalBusiness` schema's `sameAs` list, founder, founding date, and employee count must match reality (`about/page.tsx`, `context/00-product-vision.md`) — this was found out of sync once already (wrong founding year, fabricated awards, an unsourced `aggregateRating`) and fixed; don't let a future edit drift it again without checking against those two sources first.

---

# Deployment

**Hosting:** Vercel, live at eventsdistrict.co.ke.

**Database:** Supabase (managed Postgres).

**Scheduled jobs:** cron-job.org (external, free), not Vercel Cron.

## Environment Variables in Use

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_BASE_URL=          # defaults to https://eventsdistrict.co.ke if unset
RESEND_API_KEY=                 # server-only
CRON_SECRET=                    # server-only — required for /api/trigger-emails, /api/process-emails
UNSUBSCRIBE_SECRET=              # server-only — falls back to RESEND_API_KEY if unset
```

No `SUPABASE_SERVICE_ROLE_KEY` — there isn't one in this project (see Security Model above).

---

# Performance

- **Server Components by default**, Client Components only where interactivity/hooks/browser APIs require it
- **No caching layer** in front of Supabase reads today — admin catalog changes are reflected on the public quote builder immediately, which is a deliberate simplicity trade-off, not an oversight
- **Broader CMS migration is intentionally phased** — the hero editor is the current CMS surface; homepage, about, services, contact, footer, navigation, SEO, theme, and full draft/publish workflows remain future phases rather than being partially wired into individual components

---

# Monitoring

Vercel Analytics and Speed Insights are the only monitoring in place. There is no error tracking service (no Sentry), no product analytics (no PostHog), and no structured logger — errors are `console.error`'d and, in server contexts, land in Vercel's function logs. If better observability is needed, that's a decision to propose, not something to assume already exists.

---

# Invariants

Mirrors `AGENTS.md`'s Project Invariants — restated here as architecture-level rules that must never be violated:

1. Public-site pages/components never call Supabase directly — always through `src/lib/data.ts` or a Route Handler.
2. Admin CRUD pages calling Supabase directly is intentional — don't retrofit a service layer.
3. Every privileged Route Handler (Resend, Storage, or RLS-bypassing reads) calls `requireAdmin()` first.
4. Client code calling a `requireAdmin()`-guarded route uses `adminFetch()`, never plain `fetch()`.
5. RLS stays enabled on every table; anonymous writes go through a narrow `SECURITY DEFINER` RPC, never a broadened grant.
6. No `any` in TypeScript (noting the codebase currently has a few pre-existing exceptions — don't add new ones).
7. Any HTML from a database record or user input is sanitized via `sanitizeEmailHtml()` before `dangerouslySetInnerHTML`.
8. No service-role Supabase key is introduced without stopping to ask first — it would bypass RLS entirely.
9. No rate limiting exists; don't claim otherwise, and don't build a feature that assumes it's there.
10. No multi-tenancy; don't add a `business_id`/tenant column or design around one.

---

# Architecture Decisions

| Decision                                                                                                 | Rationale                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two different data-access patterns (service layer vs. direct-to-Supabase) instead of one uniform pattern | Public site needs a testable, consistent boundary; admin is internally trusted and RLS already does the enforcement work — unifying them would be a real rewrite for no security gain |
| No ORM (`@supabase/supabase-js` directly)                                                                | Single small schema, no cross-database portability need, avoids an extra abstraction layer for a small team to maintain                                                               |
| No AI/LLM layer                                                                                          | Not a feature this business needs — the product is priced-catalog quoting, not conversational automation                                                                              |
| No WhatsApp/messaging integration                                                                        | Client communication happens via the website and email; no evidence this needs to change                                                                                              |
| `SECURITY DEFINER` RPC (`create_quote`) instead of an anon table grant                                   | Keeps the one anonymous write path narrow and auditable, per `AGENTS.md` Invariant #2                                                                                                 |
| Cron-job.org + secret-gated routes instead of Vercel Cron                                                | Works on Vercel's free tier without needing a paid cron feature                                                                                                                       |
| No service-role key                                                                                      | Keeps 100% of the database attack surface behind RLS instead of trusting server code — deliberate, not an oversight                                                                   |

---

# Future Architecture

Directional only, matching `context/01-project-overview.md`'s Future Modules — none of this is committed scope, and each needs a real spec before implementation:

- A real data model and admin UI for bookings (replacing the current placeholder)
- A real data model and admin UI for staff/user management (replacing the current placeholder)
- Possibly a dedicated logger/error-tracking service if the team decides visibility into production errors is worth the added dependency

Any of the above should extend this architecture (new tables, new Route Handlers, new admin pages following the existing CRUD pattern) rather than requiring a rewrite of what's already here.

---

# References

- [Product Vision](./00-product-vision.md)
- [Project Overview](./01-project-overview.md)
- [Current Issues](./current-issues.md)
- `AGENTS.md` (root) — engineering rules and invariants

---

**END OF ARCHITECTURE**
