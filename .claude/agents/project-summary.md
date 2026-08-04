# Events District - Project Summary

Events District is the marketing, quoting, and booking platform for an events rental and planning business (weddings, birthdays, graduations, picnics and similar occasions). The public site lets prospective customers browse services/packages and use the "Build Your Own" quote tool to assemble a custom quote and receive it by email. The admin dashboard (`/admin`) is the operational back office for staff (services, categories, items, packages, bookings, users, email templates, newsletter) — it is not a multi-tenant product.

## Tech Stack

Next.js 16 (App Router), TypeScript (strict), Tailwind CSS, Supabase (Postgres + Row-Level Security + `SECURITY DEFINER` RPCs), Resend for transactional/newsletter email.

No Prisma, no ORM of any kind. No shadcn/ui (custom components in `src/components/ui` and friends). No OpenAI/AI provider integration. No service-role Supabase key anywhere — every client uses the anon key, so RLS is the only backstop.

## Key Files

- Project rules (source of truth): `AGENTS.md` (root)
- `context/` required reading order per `AGENTS.md` — checked against the repo, only the following currently exists on disk:
  - `context/current-issues.md` — open bugs/incidents awaiting a fix (available)
  - `context/00-product-vision.md`, `01-project-overview.md`, `02-architecture.md`, `03-ui-context.md`, `04-code-standards.md`, `05-ai-workflow-rules.md`, `06-progress-tracker.md` are referenced in `AGENTS.md`'s reading order but do **not** yet exist in `context/` — don't assume their contents, ask before creating them.
- Service layer / business logic: `src/lib/*.ts` (e.g. `data.ts`, `quoteCalculations.ts`, `adminAuth.ts`, `adminFetch.ts`, `emailSender.ts`, `emailQueue.ts`, `emailTemplates.ts`, `emailValidation.ts`, `sanitizeHtml.ts`, `unsubscribeToken.ts`)
- Public site: `src/app/(marketing pages)`, `src/app/quote/**`
- Admin dashboard: `src/app/admin/**`, `src/components/admin/**`

## Current Work

There is no fake roadmap to track here — open work is tracked in `context/current-issues.md`. Per `AGENTS.md`, completed/in-progress milestones should be logged in `context/06-progress-tracker.md`, which does not exist yet in this repo.

## Architecture Decisions

- **Two separate auth boundaries** (see `AGENTS.md` Invariant #1):
  - Admin CRUD pages (`categories`, `items`, `packages`, `services`, `settings`, `newsletter`, `email-templates`, `bookings`, `users`) call `supabase.from(...)` directly from the client, using the logged-in admin's session. The real security boundary is the RLS policy on that table, gated on `is_admin_secure()` — not any code in this repo. `admin/layout.tsx` only checks that _a_ session exists and is a UX redirect, not a security control.
  - Privileged server actions (anything calling Resend, touching Storage, or returning data RLS wouldn't otherwise expose) go through a Route Handler that calls `requireAdmin(request)` (`src/lib/adminAuth.ts`) first. Client code must call these via `adminFetch()` (`src/lib/adminFetch.ts`), not plain `fetch()`.
- **Public-site data fetching goes through the service layer** (`src/lib/data.ts` or a Route Handler); **admin CRUD intentionally does not** — it calls Supabase directly and relies on RLS. This split is deliberate, not a bug to "fix."
- **Anonymous writes only via narrow `SECURITY DEFINER` RPCs** (e.g. `create_quote`) — never a direct/broadened table grant.
- **Server Components by default**; Client Components only for interactivity/hooks/browser APIs.
- **No rate limiting anywhere** in the codebase yet (no `middleware.ts`, no rate-limit library) — don't assume or describe it as existing.
- **No Supabase service-role key** anywhere — only the anon key, in `src/lib/supabase.ts`, `src/lib/adminAuth.ts`, and `src/app/api/upload/route.ts`.
