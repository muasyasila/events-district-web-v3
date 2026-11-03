# Project Overview: Events District

## Project Name

**Events District**

---

# Product Summary

Events District's web platform is the marketing, quoting, and booking front end for a real, operating event design studio in Nairobi, Kenya (a dedicated brand of Shakeys Cakes & Events). It is not a SaaS product sold to other businesses - see `context/00-product-vision.md`.

The platform has two halves:

- A **public site** where a prospective client browses services and portfolio, and either picks a pre-built package or uses the **Build Your Own** quote tool for supported event types to assemble items into a custom, tier-based, guest-count-aware quote - saved against a private token and emailed to them. Picnic clients currently request a custom quote from the team.
- An **admin dashboard** (`/admin`) where staff manage the catalog (services, categories, items, packages), send newsletter campaigns, manage email templates, and handle consultation requests - the operational back office for the business.

Unlike a generic "AI receptionist" product, there is no AI/LLM feature anywhere in this codebase today, and no WhatsApp integration - communication with clients happens through the website (quote builder, contact/consultation form) and email (Resend).

---

## Product Summary Table

| Attribute            | Detail                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Product Name**     | Events District                                                                                                      |
| **Parent Brand**     | Shakeys Cakes & Events (est. 2015)                                                                                   |
| **Tagline**          | "We don't just decorate spaces - we compose experiences."                                                            |
| **Category**         | Marketing site + self-serve quote builder + internal admin back office                                               |
| **Target Market**    | Prospective event clients in Nairobi, Kenya (and Kenya generally)                                                    |
| **Primary Channels** | Web (public site, quote builder) and email (Resend)                                                                  |
| **Monetization**     | Not a subscription product - revenue comes from booked events; the site itself is a cost center that drives bookings |
| **Live domain**      | eventsdistrict.co.ke                                                                                                 |

---

# Product Goals

- Let a prospective client see real, computed pricing for their event without waiting on a human
- Turn a browsing visitor into a saved quote, and a saved quote into a booked event
- Give staff one place to manage the entire catalog (services/categories/items/packages) without touching code or Supabase directly
- Keep client communication (quote delivery, consultation replies, newsletters) reliable and on-brand
- Protect client PII and admin-only actions per the invariants in `AGENTS.md`
- Avoid scope creep into features this specific business doesn't need (see "Out of Scope" below)

---

# Target Market

This is not a multi-market SaaS play - Events District serves one metro area for one business. Every persona, currency (KES), and example below assumes Nairobi, Kenya.

## Primary Users

**Prospective event clients** researching or actively planning an event, most of whom reach the site before any direct contact with staff. Event types the catalog and marketing pages currently cover include weddings, birthdays, graduations, picnic dates, corporate events/galas, baby and bridal showers, anniversaries, engagement and surprise parties, and other private/corporate celebrations (per `src/app/layout.tsx` metadata and `src/app/services/page.tsx`). Dedicated quote experiences are available for wedding, birthday, graduation, picnic, and Traditional Ceremony (`src/app/quote/{wedding,birthday,graduation,picnic,traditional-ceremony}/page.tsx`); Picnic currently uses a custom-quote request rather than Build Your Own.

## Secondary Users

**Events District staff** - currently a small team (founder/creative director, marketing/set-design/IT, accounts & finance; see `context/00-product-vision.md`) who use `/admin` to run the catalog and communications side of the business.

---

# User Personas

## Primary Persona: A bride-to-be planning her wedding

**Context:**

- Comparing several Nairobi event designers before contacting any of them directly
- Wants to gauge cost and see real portfolio work before investing time in a conversation

**Pain Points:**

- Doesn't want to message multiple vendors just to learn rough pricing
- Worried a quote she gets over the phone won't match what she actually wants once she sees full pricing broken down by item

**Needs:**

- A portfolio that shows range and quality
- A wedding-specific "Build Your Own" flow with tiers (Essential / Signature / Luxury) she can adjust by guest count
- A saved quote she can revisit or share with her partner/family via a private link

**Success looks like:** She builds a quote, receives it by email with a link back to it, and reaches out to Events District already informed on pricing and scope.

---

## Secondary Persona: A parent organizing a graduation or birthday

**Context:** Time-constrained, often deciding close to the event date, budget-conscious.

**Pain Points:** Needs a fast, low-friction way to see what's included at a given budget without back-and-forth negotiation.

**Needs:** Pre-built packages as a starting point (`getPackagesForWedding`-style package data, per service), with the option to lightly customize.

**Success looks like:** Picks a package or adjusts it slightly, submits a consultation request, and hears back quickly.

---

## Staff Persona: Admin managing the catalog

**Context:** Non-technical or semi-technical staff member responsible for keeping services, items, and pricing current as the business's offerings change.

**Pain Points (pre-platform):** Pricing lived in someone's head or in scattered documents; every custom quote had to be manually recalculated.

**Needs:** A CRUD interface for services/categories/items/packages that immediately reflects on the live quote builder, without needing a developer.

**Success looks like:** Adds or reprices an item in `/admin/items`, and the change is live in the public quote builder immediately (data flows through `src/lib/data.ts`, no caching layer to bust).

---

# Core User Journeys

## Client Journey

### Flow 1: Quote Builder or Custom Quote Request

1. Client lands on `/quote` and picks wedding, birthday, graduation, or another event type; Picnic remains available through its direct custom-quote page but is not listed in the selector.
2. Picnic clients request a custom quote from the team. For wedding, birthday, and graduation, the client selects a pre-built package and may customize it in Build Your Own, or starts a build from scratch.
3. Within those builder flows, package customization preloads the package's included items, saved package quantities, setup, and package identity; the client can remove included items and add catalog items. A scratch build starts empty. Both paths allow guest-count adjustment.
4. Builder prices update live via `src/lib/quoteCalculations.ts`; `/api/save-quote` revalidates package membership, catalog prices, and quantities server-side before saving the immutable snapshot.
5. Builder clients enter name/email and save the quote - persisted via `/api/save-quote` and emailed via `/api/email/send-quote`. Picnic clients submit their details through `/api/save-custom-quote` for team follow-up.
6. Clients can return later via a private link for a saved builder quote (`/quote/build/[token]`).

### Flow 2: Consultation / Contact Request

1. Client submits the contact form (`/contact`) or a "request a consultation" CTA from a quote, with details like tier, guest count, and total (`/api/consultation/request`)
2. Input is validated (email format, required fields) before anything is sent or stored
3. Staff receive the request via email; there is currently no dedicated admin inbox/queue for these beyond email - see Open Questions

### Flow 3: Newsletter Subscribe / Unsubscribe

1. Client subscribes via a newsletter signup component (`/api/newsletter/subscribe`)
2. Unsubscribe requires a signed HMAC token (`src/lib/unsubscribeToken.ts`) present on both the emailed link (`GET`) and any unsubscribe form submission (`POST`) - there is no way to unsubscribe an address without that token

---

## Staff Journey

### Flow 1: Managing the Catalog

1. Staff log in at `/admin/login` (Supabase Auth session; real enforcement of admin role happens via RLS + `is_admin_secure()`, not the login page check - see `AGENTS.md` Invariant #1)
2. Navigate to Services, Categories, Items, or Packages
3. Create/edit/delete records directly against Supabase from the client component (the intentional admin CRUD pattern - no service layer here)
4. Changes are immediately reflected on the public quote builder, since it reads the same tables live

### Flow 2: Sending a Newsletter Campaign (rebuilt 2026-08-06)

1. Staff open `/admin/newsletter`, compose a campaign with the rich-text editor (or load a quick-start template), and save it as a draft or a scheduled send - a direct, admin-CRUD `newsletter_campaigns` write, not a Route Handler
2. "Send Now" calls the privileged `/api/newsletter/send` (`requireAdmin()`-gated), which queues one `email_queue` row per active subscriber rather than sending synchronously - actual delivery happens gradually as the same cron-driven queue processor used for the quote drip sequence drains it. A `scheduled` campaign is promoted into that same queue automatically once its `scheduled_for` time arrives - no separate action needed
3. Staff can view subscriber counts, sent/open counts, and per-recipient delivery status (`/api/newsletter/stats`, the Campaigns tab's report modal); unsubscribes go through `/api/newsletter/unsubscribe`'s signed-token link. Click tracking was deliberately not built

### Flow 3: Uploading Media

1. Staff use `ImageUpload.tsx` (e.g. when editing an item or package) to upload an image
2. Upload goes through `/api/upload`, gated by `requireAdmin()`, called via `adminFetch()` so the Bearer token attaches
3. Image lands in Supabase Storage and its URL is saved against the record

---

# Current Scope (What's Actually Live)

Unlike a pre-launch MVP, Events District's site is live in production (eventsdistrict.co.ke). This section reflects what's actually built today, not a target.

## Live and Functional

- **Public marketing site:** homepage, services catalog, portfolio, about/story, contact, terms, privacy
- **Quote Builder:** wedding/birthday/graduation/Traditional Ceremony flows with Build Your Own, tiers, guest-count pricing, save-to-token + email delivery, and saved-quote retrieval by token. Picnic currently offers a custom-quote request instead of Build Your Own. Traditional Ceremony uses its own active service catalog and requires migration `20261001_120000_expand_catalog_import_for_traditional_ceremony.sql` to be applied before production use.
- **Admin catalog management:** Services, Categories, Items, Packages - full CRUD, directly against Supabase, RLS-protected
- **Admin newsletter:** campaign creation, sending, open/unsubscribe tracking
- **Admin email templates:** template management for outbound email
- **Admin settings**
- **Email infrastructure:** Resend-backed queued sending (`src/lib/emailQueue.ts`), cron-driven processing (`/api/trigger-emails`, `/api/process-emails`, secured by `CRON_SECRET`)
- **Consultation request handling:** validated intake, emailed to staff
- **Image upload:** admin-only, Supabase Storage
- **Services CMS:** admin-managed public services catalog with categories, optimized card images, tags, pinning, publishing, ordering, and service-specific CTAs

## Built as UI Shell Only (Not Yet Functional)

- **`/admin/bookings`** - currently a "Coming Soon" placeholder (`src/app/admin/bookings/page.tsx`); no booking data model, calendar, or status tracking exists yet despite being referenced in `AGENTS.md` as an admin feature area
- **`/admin/users`** - also a "Coming Soon" placeholder (`src/app/admin/users/page.tsx`); no staff/subscriber user-management UI exists yet

**This is a meaningful gap between what `AGENTS.md` describes as the admin scope and what's actually implemented - worth a decision on priority before more work is planned around "bookings" as if the feature exists.**

---

# Functional Modules Detail

## 1. Authentication (Admin only)

- Supabase Auth session login at `/admin/login`
- No self-serve signup - staff accounts are provisioned directly in Supabase
- Session check at the layout level is a UX redirect, not the security boundary (RLS is)

## 2. Catalog (Services → Categories → Items/Packages)

- Services: top-level event types (wedding, birthday, graduation, picnic, etc.), `display_order`, `is_active`
- Categories: grouped per service (`service_id` foreign key)
- Items: individual bookable/decor items, each with a `source_tier` (essential/signature/luxury/standalone), `base_price`, `unit_type` (each/per_guest/set), optional `quantity_rule`/`max_capacity`
- Packages: pre-bundled sets of items per service, with per-item `quantity_included` and optional admin manual-quantity override (`is_manual_override`, `manual_quantity`)

## 3. Quote Builder

- Guest-count-aware, tier-based pricing calculated in `src/lib/quoteCalculations.ts` and/or `/api/quote-calculate`
- "Build Your Own" assembly UI plus package-based starting points for supported event types; picnic inquiries use the custom-quote request flow
- The admin-assisted quote builder supports quote-specific event names and mixed-service item selection; inline-created items are saved under an existing catalog service. Public quote flows remain service-scoped.
- Admins can start an assisted quote from an active package's setup-specific item selections; included quantities are kept while current catalog prices are used, and the resulting quote remains customizable.
- Save/email flow producing a token-addressable `SavedQuote` (`src/types/quote.ts`)

## 4. Consultation Requests

- Validated intake (`/api/consultation/request`) - required fields, email format
- Emailed to staff via `src/lib/emailSender.ts`

## 5. Newsletter

- Subscribe/unsubscribe with signed-token verification
- Campaign creation, sending, stats, per-recipient open/click tracking

## 6. Email Templates & Sending

- Templates in `src/lib/emailTemplates.ts` / `src/lib/emailStyles.ts`
- All sends go through `src/lib/emailSender.ts` / `emailQueue.ts` → Resend, queued and cron-processed
- HTML shown in admin previews is sanitized via `sanitizeEmailHtml()` before rendering

## 7. Media Upload

- Admin-only, Supabase Storage, `requireAdmin()`-gated

---

# Future Modules

Directional only - not committed scope, and each would need a real spec before implementation (per `AGENTS.md`'s workflow):

- 📅 Real bookings management (calendar view, status, staff assignment) - closing the current UI-shell gap
- 👥 Staff/user administration UI - closing the current UI-shell gap
- 📊 Quote-to-booking conversion reporting
- 🧮 A richer cross-service budget calculator - intentionally future work; the current CMS exposes existing quote-builder links and custom inquiry paths only
- 💳 Online payment/deposit collection
- 📱 A second client-facing channel (e.g. WhatsApp) if client demand shows it's needed - not assumed today
- 🗂️ Fuller client history across quotes and past events (short of a general CRM)

---

# Out of Scope

Consistent with `context/00-product-vision.md`, this platform will NOT include:

- ❌ Multi-tenancy - this is single-business software, not a platform for other event companies
- ❌ Online payment processing (not built today; would need an explicit architectural decision first)
- ❌ A general-purpose CRM or sales pipeline product
- ❌ A vendor/supplier marketplace
- ❌ AI/LLM-driven features of any kind - none exist in this codebase, and none are currently planned
- ❌ A native mobile app
- ❌ WhatsApp or SMS integration - not present today

---

# Product Principles

Every feature added should satisfy at least one of these (mirrors `context/00-product-vision.md`):

## Instant, Honest Pricing

Quotes reflect the real, current catalog - never a placeholder estimate.

## One Source of Truth for the Catalog

Services/categories/items/packages live in Supabase and drive both the public quote builder and admin UI - never duplicated in code.

## Reliability Over Novelty

A broken quote flow or failed confirmation email is a lost booking - correctness of the quote and email paths outranks new features.

## Staff Time Is Expensive

Automate pricing calculation, quote delivery, and newsletter sends so staff spend time on events, not repetitive admin work.

## Security and Privacy of Client Data

RLS, input validation, and `requireAdmin()` on privileged routes are non-negotiable - see `AGENTS.md`'s Project Invariants.

---

# Success Criteria

## What's Working Today

- ✅ A client can browse services/portfolio and get an accurate sense of the brand
- ✅ A client can build a custom quote or start from a package and see a real, computed price
- ✅ A client can save a quote and retrieve it later via a private token link
- ✅ Staff can manage the entire catalog without touching code
- ✅ Staff can send and track newsletter campaigns
- ✅ Consultation requests are validated and delivered to staff by email

## Known Gaps

- ⚠️ No functional booking management (calendar/status/assignment) - placeholder only
- ⚠️ No functional staff/user administration UI - placeholder only
- ⚠️ No reporting on quote-to-booking conversion

## Candidate Business Metrics (needs owner sign-off - not yet a decided target)

- Quote-to-booking conversion rate
- Time from quote submission to first staff follow-up
- Newsletter subscriber growth and open rate

---

# Constraints

- Single-business software - do not design for multi-tenancy
- No ORM - all data access goes through `@supabase/supabase-js` directly
- No shadcn/ui - reuse existing custom components in `src/components/ui`
- No service-role Supabase key exists - every `createClient()` call uses the anon key; Supabase-side protection is entirely RLS-dependent (`AGENTS.md` Invariant #8)
- No rate limiting anywhere in the codebase today - don't describe it as present
- Deployable on Vercel (already is, live at eventsdistrict.co.ke)
- Mobile-friendly (public site is client-facing on phones as much as desktop)

---

# Non-Functional Requirements

### Performance

- Quote calculation should feel instant as items/guest count change
- Admin catalog changes should be reflected on the public site with no caching delay (currently true - reads are live)

### Reliability

- No duplicate/lost quotes; saved quotes must be retrievable by token reliably
- Email sends must not silently fail - queue/cron processing exists specifically to make delivery durable

### Maintainability

- Feature-based organization (`src/app/<feature>`, `src/components/<feature>`)
- Business logic in `src/lib/*`, never in page/component files

### Extensibility

- Adding a new event type/service, tier, or item should require catalog data changes (via admin) and possibly a new quote route - not a rewrite of the pricing engine

---

# Development Phases

Framed against what already exists, not a from-scratch build:

### Phase 0: Foundation (Done)

- Next.js 16 / Supabase / Resend stack in place
- Public marketing site, portfolio, about, contact
- Admin auth (session-level) and RLS-backed CRUD for the catalog

### Phase 1: Quote & Email (Done, recently hardened)

- Quote builder (all four event-type flows) with tier/guest pricing
- Save-quote-by-token + email delivery
- Newsletter subscribe/unsubscribe (now token-verified) and campaigns
- 2026-08-04 security audit closed several gaps: unauthenticated `/api/upload`, unauthenticated cron trigger routes, unverified unsubscribe requests, and leftover debug routes (`test-email`, `test-db`) - see `context/current-issues.md`

### Phase 2: Close the Admin Gap (Not started)

- Real bookings management to replace the `/admin/bookings` placeholder
- Real staff/user administration to replace the `/admin/users` placeholder
- Needs a spec in `specs/` and explicit scope/approval before implementation (per `AGENTS.md`)

### Phase 3: Operational Depth (Future)

- Quote-to-booking conversion reporting
- Fuller client history across quotes and past events

_(These are directional groupings for planning discussion, not committed dates or sprints.)_

---

# Risks and Mitigations

| Risk                                                                                                    | Impact | Likelihood | Mitigation                                                                                                                           |
| ------------------------------------------------------------------------------------------------------- | ------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **No rate limiting on public write endpoints** (quote save, newsletter subscribe, consultation request) | Medium | Medium     | Would need `middleware.ts` or a rate-limit library - not built today; flag if abuse is observed                                      |
| **Admin "Coming Soon" pages create a false impression of feature completeness**                         | Medium | Low        | Documented explicitly here and should be corrected in any external-facing progress claims                                            |
| **RLS is the sole security boundary (no service-role key)**                                             | High   | Low        | Policy correctness matters enormously; any new anon write path needs a narrow RPC, not a broadened grant (`AGENTS.md` Invariant #2)  |
| **Email deliverability issues (Resend/DNS/spam)**                                                       | High   | Low        | Queue + cron retry model already mitigates transient failures; monitor `CRON_SECRET`/`UNSUBSCRIBE_SECRET` env vars are set in Vercel |
| **Catalog data entry errors (wrong price/tier) directly affect quotes**                                 | High   | Medium     | Staff-facing CRUD is the only place pricing changes - no code-level pricing overrides to keep in sync                                |

---

# Dependencies

### External Dependencies

- ✅ Supabase (Postgres, Auth, Storage, RLS)
- ✅ Resend (transactional + campaign email)
- ✅ Vercel (hosting, Analytics, Speed Insights)
- ✅ cron-job.org (external cron trigger for `/api/trigger-emails`)

### Internal Dependencies

- ✅ Next.js 16 (App Router)
- ✅ React 19
- ✅ TypeScript (strict, no `any`)
- ✅ Tailwind CSS (no shadcn/ui)
- ✅ Framer Motion
- ✅ DOMPurify (email HTML sanitization)

### Explicitly Not a Dependency

- ❌ No ORM/Prisma
- ❌ No AI provider (OpenAI/Claude/etc.) - no AI features exist in this product
- ❌ No WhatsApp Cloud API

---

# Definition of Done

Mirrors `AGENTS.md`:

- ✅ Specification/request implemented as scoped - no extra changes
- ✅ `npm run build` passes
- ✅ `npm run lint` passes
- ✅ No TypeScript errors
- ✅ Feature works end-to-end in the browser
- ✅ Documentation updated (`context/06-progress-tracker.md`, others if applicable)
- ✅ No architecture or invariant violations
- ✅ Ready for review

---

# Open Questions

| Question                                                                                                                   | Status | Notes                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Is there a `bookings` table already in Supabase (unused by any UI), or does booking management need a schema from scratch? | Open   | Cannot verify from this repo - no migrations checked in; ask or check the Supabase dashboard directly before speccing Phase 2   |
| Should consultation requests get a dedicated admin inbox/queue instead of relying on staff email?                          | Open   | Currently just an email side-effect with no stored record surfaced in `/admin`                                                  |
| What is `src/app/test/page.tsx`?                                                                                           | Open   | Appears to be a leftover test/debug page not referenced elsewhere; worth confirming with the owner whether it should be removed |
| Any plan to add staff roles beyond a single "admin" level?                                                                 | Open   | Relevant once `/admin/users` moves past its placeholder                                                                         |

---

# Assumptions

- Events District will continue to operate as a single business, not expand into serving other event companies
- Nairobi/Kenya remains the sole target market for the foreseeable future - no multi-currency or multi-locale requirement
- Staff accounts remain small in number and are provisioned manually in Supabase, not via self-serve signup
- The current lack of a functional bookings/users admin UI is a known, accepted gap rather than an oversight to silently work around

---

# Glossary

| Term                     | Meaning                                                                                                          |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Service**              | A top-level event type in the catalog (e.g. Wedding, Birthday, Graduation, Picnic)                               |
| **Category**             | A grouping of items within a service (e.g. florals, seating, lighting)                                           |
| **Item**                 | A single catalog entry with a price, unit type, and source tier, usable in Build Your Own or inside a package    |
| **Package**              | A pre-bundled set of items for a service, with optional admin quantity overrides per item                        |
| **Tier**                 | Essential, Signature, Luxury, or Standalone - the pricing/quality band an item belongs to                        |
| **Quote**                | A client's saved selection of items/packages plus guest count and computed total, addressable by a private token |
| **Token**                | The unique identifier used to retrieve a saved quote without requiring login                                     |
| **Consultation Request** | A client-submitted inquiry (from the contact form or a quote) emailed to staff                                   |
| **Campaign**             | A newsletter send tracked for opens/unsubscribes in `/admin/newsletter`                                          |
| **RLS**                  | Supabase Row-Level Security - the actual enforcement mechanism behind both admin and public data access          |

---

# References

- [Product Vision](./00-product-vision.md)
- [Current Issues](./current-issues.md)
- `AGENTS.md` (root) - engineering rules and invariants

---

**END OF PROJECT OVERVIEW**
