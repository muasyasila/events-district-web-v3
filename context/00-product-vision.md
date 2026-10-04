# Product Vision: Events District

## Project

**Events District** - the dedicated event design brand of Event decor.

---

# Vision Statement

Events District exists to give a premium event design studio in Nairobi the same digital presence and operational discipline as a much larger company - without the studio having to run one.

By combining a marketing site that shows the work, a self-serve quote builder that prices it instantly, and an admin back office that runs the business day to day, Events District turns a visitor's idea for a wedding, birthday, graduation, picnic, or corporate event into a priced, bookable proposal - and turns that proposal into an organized booking staff can actually deliver on.

Our vision is for eventsdistrict.co.ke to be the front door of the business: the place a prospective client forms trust in the brand, builds a quote without waiting on a phone call, and the place staff manage the catalog, bookings, and client communication without spreadsheets or guesswork.

---

# Mission

Our mission is to remove the friction between "I want to host an event" and "I have a priced plan and a confirmed booking."

Instead of a client emailing back and forth for a rough estimate, or staff manually recalculating pricing for every guest count and tier, Events District should let a client assemble their own package (or start from a pre-built one), see a real price immediately, and receive it by email as a saved quote they can return to. Staff should be able to manage everything that quote is built from - services, categories, items, packages, pricing - from one dashboard, and see bookings and subscriber activity without leaving it.

---

# The Problem

Event design and rental businesses in Nairobi (and similar markets) typically sell through informal channels - WhatsApp, phone calls, Instagram DMs - with pricing handled ad hoc per conversation.

This works at small scale but breaks down as the business grows:

- Prospective clients have no way to explore pricing without contacting someone first, so many drop off before a conversation even starts.
- Every custom quote (different guest count, different tier, different mix of items) has to be priced manually, which doesn't scale past a handful of inquiries a day.
- There's no single record of what was quoted, what a client agreed to, or what's booked for a given date - that context lives in someone's memory or a WhatsApp thread.
- Newsletter/announcement communication with past and prospective clients is manual, if it happens at all.

**The cost:** inquiries that would have converted with an instant, self-serve price estimate are lost to response delay, and staff time goes into repetitive pricing work instead of client experience and event delivery.

---

# Why a Generic Website Builder or Booking SaaS Falls Short

Generic solutions in this space tend to fall into two camps, both a poor fit:

- **Template website builders** (Squarespace, Wix) can show a portfolio, but have no concept of a structured catalog (services → categories → items/packages) or tiered, guest-count-aware pricing. Any "quote" is really just a contact form.
- **General booking/scheduling SaaS** (Calendly-style tools, generic CRM/booking platforms) assume a fixed menu of bookable slots or services at fixed prices - they aren't built for a client assembling a custom package from dozens of items across multiple tiers (Essential / Signature / Luxury) and getting a computed, guest-scaled price back instantly.

Events District isn't a product sold to other businesses - it's purpose-built for how this one business actually sells: a rich catalog, tiered pricing, and a "Build Your Own" flow that a template site or generic SaaS has no model for.

---

# Target Users

## Primary Audience

**Prospective clients planning an event**, browsing on desktop or mobile, most of whom are not yet in direct contact with the business.

### User Persona: A bride-to-be planning a wedding

- **Context:** Comparing several event designers before reaching out to any of them.
- **Pain points:** Doesn't want to message five vendors just to learn rough pricing; wants to see real work (portfolio) and get a sense of cost before committing time to a conversation.
- **Needs:** A portfolio that shows range and quality, a wedding-specific quote flow, and a saved quote she can revisit or share with her partner/family.
- **Success looks like:** She builds a quote, gets it by email with a link she can return to, and reaches out already informed on pricing.

### User Persona: A parent organizing a milestone graduation or birthday

- **Context:** Time-constrained, often deciding close to the event date.
- **Pain points:** Needs a fast, low-friction way to see what's included at a given budget without back-and-forth.
- **Needs:** Pre-built packages as a starting point, with the option to customize.
- **Success looks like:** Picks a package or lightly customizes one, submits, and hears back quickly.

## Secondary Audience

**Events District staff** (currently a small team: founder/creative director, marketing & set design, accounts & finance) who use the admin dashboard to run the operational side of the business - managing the catalog, reviewing bookings, sending newsletters/campaigns, and maintaining email templates.

---

# Core Product Principles

Every feature should support one or more of these principles.

## Trustworthy First Impression

The public site is often a prospective client's first real interaction with the brand. It needs to read as premium and considered - consistent with "We don't just decorate spaces - we compose experiences" - not as a generic template.

## Instant, Honest Pricing

A client should never have to wait on a human to find out roughly what something costs. The quote builder computes real pricing from the current catalog and tiers, not a placeholder estimate.

## One Source of Truth for the Catalog

Services, categories, items, packages, and their pricing live in one place (Supabase, managed through the admin dashboard) and drive both the public quote builder and any admin-side quote overrides - never duplicated or hardcoded in the UI.

## Reliability Over Novelty

A broken quote flow or a failed booking-confirmation email is a lost client and a lost booking. Correctness and uptime of the quote and email paths matter more than adding new features.

## Staff Time Is Expensive, Automate the Repetitive Parts

Pricing calculation, quote emails, newsletter sends, and campaign tracking should be automated wherever possible so staff spend time on event delivery and client relationships, not repetitive admin work.

## Security and Privacy of Client Data

Customer names, emails, guest counts, and quote details are real PII from real prospective clients. RLS, input validation, and admin-only access to privileged actions (sending email, uploading media, exporting subscriber data) are non-negotiable - see `AGENTS.md`'s Project Invariants.

---

# The Product Pillars

## 1. Marketing Site 🎨

- Homepage, services catalog, portfolio, and about/story pages that establish the brand
- SEO-tuned service pages covering the full range Events District serves (weddings, birthdays, graduations, picnics, corporate events, galas, baby/bridal showers, and more)
- Consistent visual identity (gold accents, editorial typography) reflecting a premium positioning

## 2. Quote Builder 🧾

- Service-specific quote flows (`/quote/wedding`, `/quote/birthday`, `/quote/graduation`, `/quote/picnic`, `/quote/traditional-ceremony`)
- "Build Your Own" assembly of catalog items by tier (Essential / Signature / Luxury / Standalone)
- Guest-count-aware, real-time price calculation (`src/lib/quoteCalculations.ts`)
- Save-and-email flow: a quote is persisted against a token and delivered to the client's inbox, with a private link back to it (`/quote/build/[token]`)

## 3. Admin Back Office 📊

- Catalog management: services, categories, items, packages
- Bookings visibility and management
- Newsletter campaigns with tracking (opens, unsubscribes) and a subscriber list
- Email template management for transactional and campaign email
- User/session management, all gated behind Supabase auth + RLS

## 4. Communication Layer ✉️

- Transactional email (quote delivery, booking confirmation) via Resend, queued and processed on a cron schedule
- Newsletter subscribe/unsubscribe with signed-token verification
- Consultation/contact requests routed to staff

---

# Product Evolution

## Phase 1: Convert Visitors, Run the Back Office (current)

**Focus:** A production-quality marketing site, a working self-serve quote builder across the core event types, and an admin dashboard staff can run the catalog, bookings, and email/newsletter communication from.

This is the platform as it exists today per `context/current-issues.md` and the current codebase - recently hardened by a security audit (admin route auth, cron secret, signed unsubscribe tokens). Not yet in place: a documented `01-project-overview.md` through `06-progress-tracker.md`, and any `specs/` feature specs - those should be filled in as the next step of getting this context directory to the standard `AGENTS.md` expects.

## Phase 2: Operational Depth

**Focus:** Deeper booking management (status tracking, calendar view if not already present), reminders around upcoming bookings, and richer reporting on quote-to-booking conversion.

## Phase 3: Client Relationship Continuity

**Focus:** A fuller picture of a client's history across quotes, bookings, and past events - useful for repeat clients and referrals - without becoming a general-purpose CRM (see "What We Are Not Building" below).

_(These phases are directional, not committed scope - they should be turned into real specs in `specs/` before implementation, per `AGENTS.md`'s workflow.)_

---

# Success Metrics

**Note:** the numeric targets below are placeholders pending input from the business owner - they should be replaced with real targets, not treated as decided.

## What Success Looks Like Today

A visitor can:

- ✅ Browse services and portfolio and come away with an accurate sense of the brand and range of work
- ✅ Build a custom quote or start from a package, see a real price, and receive it by email
- ✅ Return to a saved quote later via their private link

Staff can:

- ✅ Manage the entire catalog (services/categories/items/packages) without touching code
- ✅ See bookings and respond to consultation requests
- ✅ Send newsletter campaigns and track engagement

## Candidate Business Metrics (needs owner sign-off)

- Quote-to-booking conversion rate
- Time from quote submission to first staff follow-up
- Newsletter subscriber growth and open rate
- Repeat-client rate across events delivered

---

# What We Are NOT Building

Events District is NOT:

- ❌ A multi-tenant platform for other event businesses to run their own instance on - this is operational software for one business (see `AGENTS.md`)
- ❌ A general-purpose CRM - client/booking data stays scoped to what the admin dashboard needs to run events, not a full sales pipeline product
- ❌ A payments platform - no online payment processing exists in the codebase today; that would be a deliberate architectural decision to propose and approve first, not something to add incidentally
- ❌ A marketplace connecting multiple vendors/suppliers to clients
- ❌ A generic website template - every page is built around Events District's actual catalog, pricing model, and brand

---

# Guiding Philosophy

The site should never feel like a burden for staff to keep updated, and it should never make a prospective client wait to understand what something costs.

Every catalog change, quote calculation, and email send should be something staff can trust without double-checking - because a wrong price quoted or a booking confirmation that never arrives costs the business a real client, not just a bug report.

Design and engineering decisions should serve the same goal AGENTS.md sets: a fast, reliable, production-quality site that converts visitors into booked events and gives staff a dependable back office.

---

# Project Identity

**Brand Name:** Events District (a dedicated brand of Shakeys Cakes & Events, est. 2015; Events District launched 2025)

**Location:** Nairobi, Kenya

**Tagline:** "We don't just decorate spaces - we compose experiences."

**One-Liner:** Events District is a premium event design studio's marketing, quoting, and booking platform - letting clients build and price their own event and staff run the business from one dashboard.

**Founder / Creative Director:** Rodah Sila

---

# Brand Voice

- **Premium, not corporate:** editorial, considered language over generic marketing copy
- **Warm:** "we compose experiences," not "we provide event services"
- **Confident:** backed by a real track record (150+ events delivered, 10+ years across both brands)
- **Precise:** pricing and quotes are exact, not vague estimates

---

# Key Decisions Made

| Decision                                                                                 | Why                                                                                                                                             |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Single-business platform, not multi-tenant                                               | This is the operational software for one company, not a product sold to other event businesses                                                  |
| Public site uses a service layer (`src/lib/data.ts`); admin CRUD calls Supabase directly | Public site needs a consistent, testable data boundary; admin is internally trusted and relies on RLS instead (see `AGENTS.md` Invariant #1/#3) |
| "Build Your Own" quote builder over a fixed-price menu                                   | The actual catalog is deep (services → categories → items/packages) and clients want to customize by tier and guest count                       |
| Resend for all outbound email, queued via cron                                           | Reliable transactional delivery for quotes/confirmations plus newsletter campaigns, without building custom SMTP infrastructure                 |
| No service-role Supabase key; RLS is the real security boundary                          | Keeps the anon key's blast radius bounded by policy, not by trusting server code (see `AGENTS.md` Invariant #8)                                 |

---

# What This Document Enables

This product vision serves as:

1. **The "Why"** - grounds every future feature/spec in what the business actually needs, not a generic template
2. **Decision Filter** - new ideas (e.g. "should we add X") get measured against this scope, especially the "What We Are NOT Building" section
3. **Onboarding** - a new contributor (human or AI) can read this first and understand the business before touching code
4. **Foundation for the rest of `context/`** - `01-project-overview.md` through `06-progress-tracker.md` should build on the scope defined here

---

**END OF PRODUCT VISION**
