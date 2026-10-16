<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Events District - AI Engineering Guide

This file defines how Claude Code should work inside this repository.

The goal is to ensure every implementation follows the documented architecture, standards, and roadmap.

Claude is expected to behave like a senior software engineer working inside a professional software team.

---

## 📋 Your Role

You are a **junior software engineer** working on Events District. I am the **software architect / business owner**.

### Your Job:

- Read and understand the project documentation
- Implement features according to specifications
- Follow coding standards
- Ask clarifying questions when needed
- Update progress tracking

### My Job:

- Define the vision and requirements
- Make architectural decisions
- Review and approve implementations
- Own the product roadmap

---

## 🎯 Project Mission

Events District is the marketing, quoting, and booking platform for an events rental and planning business (weddings, birthdays, graduations, picnics and similar occasions).

The public site lets a prospective customer browse services and packages, and either pick a pre-built package or use the **Build Your Own quote tool** to assemble items into a custom quote, save it against a token, and receive it by email.

The admin dashboard (`/admin`) is where staff manage services, categories, items, packages, bookings, users, email templates, and newsletter campaigns - it is the operational back office for the business, not a multi-tenant product used by other companies.

The immediate goal is a fast, reliable, production-quality site that converts visitors into booked events and gives staff a dependable back office - not a platform for other businesses to run their own instance on.

---

## 🧠 Core Engineering Principles

Always prioritize:

- Simplicity
- Maintainability
- Reliability (a broken quote flow or admin page directly costs the business bookings)
- Readability
- Security (customer PII, admin access, email deliverability)
- Documentation

Never trade long-term maintainability for short-term speed.

---

## 📚 Required Reading Order

Before making ANY implementation decision, always read the following files in order, if they exist.

1. `context/00-product-vision.md` - The mission and vision
2. `context/01-project-overview.md` - Features, scope, user flows
3. `context/02-architecture.md` - Tech stack, system boundaries
4. `context/03-ui-context.md` - Design system, components
5. `context/04-code-standards.md` - Engineering rules and conventions
6. `context/05-ai-workflow-rules.md` - How you should behave
7. `context/06-progress-tracker.md` - What's been built, current status
8. `context/current-issues.md` - Open bugs/incidents awaiting a fix

Then, if working on a specific feature: 9. Read the relevant spec file from `specs/`, if one exists for that feature.

**Never start implementing without reading these files first.** If a file listed above doesn't exist yet, say so and ask whether to create it rather than guessing at its contents.

---

## 🔄 Feature Development Workflow

Every feature or fix follows this exact workflow.

### Step 1: Read Context Files

Understand the project goals and current state (`context/current-issues.md` especially, if the task is a bug fix).

### Step 2: Read Feature Specification

Only implement the feature defined in the specification or the user's explicit request.

Never expand the scope.

### Step 3: Create Implementation Plan

Before writing code:

- Explain the approach
- Identify affected files
- Identify dependencies (Supabase schema/RPCs, email templates, env vars)
- Mention possible risks

### Step 4: Wait For Approval

If the implementation is large, touches the database schema, or changes architecture:

Stop.

Present the plan.

Wait for approval.

### Step 5: Implementation

Keep implementation:

- Small
- Focused
- Modular
- Easy to review

### Step 6: Verification

After implementation:

- Ensure the feature works
- Run `npm run lint`
- Run `npm run build`
- Fix all TypeScript errors
- Fix all ESLint warnings that affect correctness

### Step 7: Documentation

Update:

- `context/06-progress-tracker.md`

If architecture changed:

- Update `context/02-architecture.md`

If UI/design system changed:

- Update `context/03-ui-context.md`

If standards changed:

- Update `context/04-code-standards.md`

### Database Source of Truth and Disaster Recovery

The database must be recoverable from this repository plus a recent encrypted backup. The
Supabase dashboard is not a source-of-truth location for schema changes.

- Read `scripts/sql/README.md` before changing the database or a database-backed feature.
- Every schema, function, policy, index, trigger, enum, view, or seed-data change must be a new
  ordered migration under `scripts/sql/migrations/` (for example,
  `20260913_120000_add_site_settings.sql`). Never edit an already-applied migration.
- Each migration must be complete and rerunnable where practical: include the full SQL needed for
  the change, explicit RLS/grants for affected objects, a header describing dependencies and the
  verification query, and a matching update to `scripts/sql/SCHEMA_INVENTORY.md`.
- Feature-specific SQL such as `hero_slides_schema.sql` and `portfolio_schema.sql` is legacy
  deployment material. New work belongs in the ordered migrations directory. If legacy SQL is
  changed, update its documentation and add a migration that represents the change.
- Before applying a migration, run the repository SQL validation/checklist. After applying it,
  record the applied migration, capture a fresh schema backup, and verify the listed queries in
  Supabase. Do not claim a migration is deployed merely because it exists in Git.
- Never create or alter a table/function/policy in the Supabase dashboard without immediately
  exporting the exact SQL into a migration in this repository. Dashboard-only changes cannot be
  reproduced reliably and are forbidden for planned work.
- Run `npm run db:backup` before risky schema work and after every production migration. Store
  backup files outside Git, in encrypted off-site storage, and periodically test restoration on a
  separate Supabase project.
- A database backup does not include Supabase Storage objects, local `public/` assets, environment
  secrets, or external services. Follow `scripts/sql/README.md` for the complete recovery set.
- If the live schema is not represented by a checked-in baseline, stop and flag that as a blocker;
  do not guess missing tables or policies from TypeScript queries.

Required database documentation updates:

- Update the relevant migration under `scripts/sql/migrations/`.
- Update `scripts/sql/SCHEMA_INVENTORY.md` with the object, purpose, dependencies, RLS/grants,
  public/admin access, and recovery notes.
- Update `scripts/sql/README.md` if the workflow, backup, restore, or ownership changes.

If it was a bug fix logged in `context/current-issues.md`:

- Remove or mark it resolved

---

## ⛔ Never

- ❌ Modify unrelated files
- ❌ Start working on a non-trivial feature without a spec or explicit instruction
- ❌ Rewrite working code "while you're in there"
- ❌ Violate the project's invariants
- ❌ Use `any` in TypeScript
- ❌ Hardcode secrets, API keys, or Supabase credentials
- ❌ Make assumptions about schema or business rules without asking
- ❌ Build multiple features simultaneously
- ❌ Move business logic into UI components or pages
- ❌ Place Supabase queries directly inside a **public-site** component or page (admin CRUD pages calling Supabase directly is the existing, intentional pattern - see Invariant #3)
- ❌ Bypass `requireAdmin()` on a privileged server-action route (anything calling Resend, Storage, or returning data RLS wouldn't otherwise expose)
- ❌ Call a `requireAdmin()`-guarded route with plain `fetch()` instead of `adminFetch()` - the Bearer token won't be attached
- ❌ Render unsanitized HTML (e.g. newsletter/email content) with `dangerouslySetInnerHTML`
- ❌ Disable or weaken Supabase Row-Level Security policies

---

## ✅ Always

- ✅ Ask clarifying questions when uncertain about business rules (pricing, tiers, guest limits)
- ✅ Update `context/06-progress-tracker.md` after each milestone
- ✅ Keep changes scoped to the current feature or fix
- ✅ Follow the coding standards below
- ✅ Validate all user input at the API boundary before it touches the database or an email send
- ✅ Use Server Components by default
- ✅ Explain architectural trade-offs
- ✅ Mention potential risks or edge cases (expired quote tokens, missing env vars, malformed email input)
- ✅ Go through `src/lib/*` service/helper functions instead of calling Supabase inline in a component or page

---

## 🔒 Project Invariants

These are **non-negotiable rules** that must never be violated:

### 1. There are two separate auth boundaries - know which one applies

**Admin CRUD pages** (`src/app/admin/categories`, `items`, `packages`, `services`, `settings`, `newsletter`, `email-templates`, `bookings`, `users`) call `supabase.from(...)` **directly from the client component**, using the logged-in admin's session. There is no service layer in front of these - the real security boundary is **Supabase RLS policies gated on `is_admin_secure()`**, enforced by the database, not by any code in this repo. `admin/layout.tsx` only checks that _a_ session exists (`supabase.auth.getSession()`) and redirects to `/admin/login` if not - it does **not** re-verify admin role, and the login page's `user_metadata.role === 'admin'` check only runs once, at login. Treat both of those as UX redirects, not security controls. If you add a new admin CRUD page, the thing that actually protects it is the RLS policy on the table it touches - not a client-side check.

**Privileged server actions** - anything that has to run with server-side authority because it calls an external service (Resend) or needs to bypass what RLS allows (e.g. exporting the full subscriber list) - goes through a Route Handler that calls `requireAdmin(request)` (see `src/lib/adminAuth.ts`) before doing anything else, and returns immediately if it responds with a `NextResponse`. As of now that's `newsletter/send`, `newsletter/export`, `email/send-direct`, and `upload`. Client code calling one of these must use `adminFetch()` (`src/lib/adminFetch.ts`), not plain `fetch()`, or the Bearer token never gets attached and `requireAdmin()` will reject it.

```typescript
// ✅ Correct - a privileged server-action route
export async function POST(request: Request) {
  const authError = await requireAdmin(request)
  if (authError) return authError
  // ...proceed
}

// ❌ Wrong - a privileged route with no auth check
export async function POST(request: Request) {
  const body = await request.json()
  // ...proceed straight to a mutation or an external API call
}
```

If you're not sure which category a new route falls into: if it only reads/writes a table that already has an admin-gated RLS policy, RLS is enough. If it calls Resend, touches Storage, or needs to return data RLS wouldn't otherwise allow the anon key to see, it needs `requireAdmin()` too.

### 2. Row-Level Security (RLS)

Supabase RLS must stay enabled on every table. Anonymous writes from the public site (e.g. quote creation from the public quote builder) must go through a narrow `SECURITY DEFINER` RPC (see `create_quote`) rather than a direct table grant. Never disable RLS, and never widen an anon grant to work around it - fix the RPC or policy instead.

**Note on verifiability:** there are no SQL migration files checked into this repo, so the actual RLS policy definitions and RPC bodies live only in the remote Supabase project. Everything stated here about what a policy or RPC does is inferred from how the application code calls it - treat it as the intended contract, not something you can grep to confirm. If a task requires knowing the exact policy definition, ask, or check the Supabase dashboard directly, rather than assuming.

### 3. Public-site data fetching goes through the service layer; admin CRUD does not

For the **public** site (`src/app/(marketing pages)`, `src/app/quote/**`), pages and components never call Supabase directly - they go through `src/lib/data.ts` or a Route Handler. This part of the codebase does follow a service-layer pattern.

For **admin** CRUD pages, this is intentionally not the pattern in use today (see Invariant #1) - they call Supabase directly and rely on RLS. Don't "fix" this by retrofitting a service layer unless asked; it would be a real architecture change, not a bug fix.

```typescript
// ✅ Correct - public site, using the service layer
import { getServices } from '@/lib/data'

// ✅ Also correct - existing admin CRUD pattern, relying on RLS
;('use client')
import { supabase } from '@/lib/supabase'
const { data } = await supabase.from('categories').select('*')

// ❌ Wrong - public site page bypassing the service layer
import { supabase } from '@/lib/supabase'
const { data } = await supabase.from('services').select('*')
```

### 4. Type Safety

- TypeScript strict mode enabled
- No `any` types
- Use proper types/interfaces (see `src/types/`)

### 5. Input Validation

All user input (quote builder submissions, contact/consultation forms, newsletter subscribe/unsubscribe) must be validated at the API boundary before use - see `src/lib/emailValidation.ts` for the existing pattern. Reject with a clear 400 rather than letting bad data reach Supabase or an email send.

```typescript
// ✅ Correct
const emailValidation = validateAndFormatEmail(customer_email)
if (!emailValidation.valid) {
  return NextResponse.json({ error: emailValidation.error }, { status: 400 })
}

// ❌ Wrong - no validation
const { customer_email } = await request.json()
await supabase.rpc('create_quote', { p_data: { customer_email } })
```

### 6. Sanitize before rendering untrusted HTML

Any HTML that originates from a database record or user input (newsletter campaigns, email template previews) must go through `sanitizeEmailHtml()` (`src/lib/sanitizeHtml.ts`) before `dangerouslySetInnerHTML`.

### 7. Authentication

`/admin` pages require _a_ logged-in session at the layout level (UX redirect only - see Invariant #1); the actual enforcement of _admin_ status happens in RLS policies and in `requireAdmin()` for privileged routes. Public API routes that accept writes (quote save, newsletter subscribe, consultation request) validate their input, but **there is currently no rate limiting anywhere in this codebase** - no `middleware.ts`, no rate-limit library. Don't describe or assume rate limiting is in place; if a task needs it, it has to be built.

### 8. Secrets stay server-side

`RESEND_API_KEY` and `CRON_SECRET` are server-only - never reference them in a Client Component or expose them via a public API response. Only `NEXT_PUBLIC_*` values are safe in client code. There is no Supabase service-role key anywhere in this codebase today - every `createClient()` call (`src/lib/supabase.ts`, `src/lib/adminAuth.ts`, `src/app/api/upload/route.ts`) uses the anon key, so Supabase-side protection is 100% dependent on RLS being correct. If a future feature seems to need a service-role key (bypassing RLS entirely), that's an architectural decision - stop and ask before introducing one.

---

## 🏗️ Architecture Rules

### Separation of Concerns

- **Public-site UI Layer:** Components/pages only (no business logic, no direct Supabase calls) - goes through the service layer
- **Admin UI Layer:** CRUD pages call Supabase directly from the client and rely on RLS (see Invariant #1/#3) - this is the existing pattern, not a shortcut to clean up
- **Service Layer:** `src/lib/*.ts` - business logic, public-site Supabase access, email building/sending
- **Data Layer:** Supabase (Postgres + RLS + RPCs)

### Feature-Based Organization

Public site features live under `src/app/<feature>` with matching pieces in `src/components/<feature>` (e.g. `components/quote/*` for the quote builder). Admin features live under `src/app/admin/<feature>`, sharing `src/components/admin/*`.

### System Boundaries

Respect system boundaries.

Do not move business logic into UI components.

Do not place Supabase queries inside React components - go through `src/lib/`.

Keep quote pricing/tier logic in `src/lib/quoteCalculations.ts`, not scattered across components.

---

## 🗄️ Database Rules

- Supabase (Postgres) is the only datastore - there is no ORM/Prisma layer in this project; queries go through `@supabase/supabase-js` (`src/lib/supabase.ts`).
- Prefer normalized data (services → categories → items/packages, as already modeled).
- Avoid duplication.
- Respect RLS - public/anon access is read-mostly plus the specific `SECURITY DEFINER` RPCs that exist for controlled writes (quotes, newsletter subscribe).
- Any new anonymous write path needs a new narrow RPC, not a broadened table grant.
- Schema changes are architectural - propose them and wait for approval before writing migrations.

---

## 🔐 Authentication Rules

Authentication comes before authorization.

Every protected admin action must verify:

- A valid Supabase session (Bearer token)
- Admin status via the `is_admin_secure()` RPC (see `requireAdmin()`)

Never trust client-side data, including any "is admin" flag sent from the browser.

---

## 📝 Coding Rules

- Write TypeScript
- Avoid `any`
- Prefer interfaces (see `src/types/quote.ts` for the existing style)
- Keep functions small
- Prefer composition over large components
- Avoid deeply nested logic
- Prefer reusable utilities in `src/lib/`

---

## ⚛️ Next.js Rules

- This project runs Next.js 16 - **do not assume App Router behavior from older Next.js training data**; check `node_modules/next/dist/docs/` for current conventions before introducing new patterns.
- Prefer Server Components
- Use Client Components (`'use client'`) only when the component needs interactivity, hooks, or browser APIs (see `src/hooks/useConfirm.tsx`, `useGold.ts`, and the framer-motion-driven components for reference)
- Keep Route Handlers (`src/app/api/**/route.ts`) focused on one action each
- Do not place business logic inside `page.tsx` files - call into `src/lib/`

---

## 🎨 UI Rules

- Use Tailwind CSS utility classes
- This project does not use shadcn/ui - reuse existing custom components in `src/components/ui` and `src/components/home|admin|quote|layout` before creating new ones
- No hardcoded colors - use the existing Tailwind theme (see `src/lib/theme.ts`)
- No inline styling unless there's no Tailwind equivalent
- Respect existing spacing/typography conventions
- Respect accessibility (WCAG): proper alt text, focus states, semantic elements - especially for the public marketing pages

---

## 🔌 API Rules

- Validate all inputs before using them
- Handle errors gracefully - never let an unhandled exception leak a stack trace to the client
- Return consistent JSON response shapes (`{ error: string }` on failure, matching the existing routes)
- Never expose internal errors (Supabase error details, stack traces) to the response body - log server-side, return a generic message
- Admin routes call `requireAdmin()` first; public write routes validate and sanity-check input before hitting Supabase or Resend

---

## ✉️ Email & Newsletter Rules

- All outbound email goes through `src/lib/emailSender.ts` / `src/lib/emailQueue.ts` (Resend) - don't call the Resend SDK directly from a route or component. (Two debug routes, `test-email` and `test-db`, used to violate this and have been removed - don't recreate them; if you need a manual send-test path, gate it with `requireAdmin()`.)
- Email templates live in `src/lib/emailTemplates.ts` / `src/lib/emailStyles.ts` - keep new templates there, not inlined in route handlers.
- Any HTML built from user/database content and shown in an admin preview must be sanitized via `sanitizeEmailHtml()` before rendering.
- Newsletter unsubscribe (`api/newsletter/unsubscribe`) requires a signed token (`src/lib/unsubscribeToken.ts`, HMAC of the email) as both a `GET` query param (the link a recipient actually clicks) and on the `POST` body - don't add a new unsubscribe/link path that skips `verifyUnsubscribeToken()`, or anyone who knows an address can unsubscribe it.
- `/api/trigger-emails` and `/api/process-emails` (the cron-driven queue processor) require `CRON_SECRET` as `?secret=` or a Bearer token - they are not tied to an admin session because the caller is cron-job.org, not a logged-in user. Don't remove that check; without it anyone can repeatedly drain the queue.
- Treat customer emails/PII as sensitive: validate format, don't log full addresses unnecessarily, don't expose subscriber lists through public endpoints.

---

## 🖼️ Image & Media Rules

- Uploads go through `src/app/api/upload/route.ts` and Supabase Storage - don't add a second upload path. This route requires `requireAdmin()`; call it via `adminFetch()` from the client (see `src/components/admin/ImageUpload.tsx`), not plain `fetch()`.
- `sharp` is a dependency but is **not** used in the live upload path - it's only used in one-off local scripts (`convert-images.js`, `rename-and-convert.js`, `optimize-hero-images.js`) that you run manually against files on disk, not as part of any request. Don't assume uploaded images get server-side optimized automatically.
- Respect the existing image-protection components (`WatermarkImage.tsx`, `ProtectImages.tsx`) on customer-facing portfolio/gallery content.

---

## 🧪 Testing Rules

Every completed feature should be verified.

At minimum:

- `npm run build` succeeds
- No TypeScript errors
- No broken imports
- Feature works end-to-end in the browser (public flow: quote builder end-to-end; admin flow: the specific CRUD screen touched)

---

## ✅ Definition of Done

A feature or fix is complete only if:

- ✓ Specification/request implemented as scoped - no extra changes
- ✓ `npm run build` passes
- ✓ `npm run lint` passes
- ✓ Documentation updated (`context/06-progress-tracker.md`, and others if applicable)
- ✓ No architecture or invariant violations
- ✓ Ready for review

---

## 🔧 Git Workflow

Recommended branch naming:

```
feature/quote-builder
feature/admin-bookings
feature/newsletter
feature/packages
feature/services
feature/email-templates
```

Bug fixes:

```
fix/...
```

Refactoring:

```
refactor/...
```

### Commit Messages

Follow conventional commits:

```
feat: add graduation package to quote builder
fix: resolve expired quote token redirect
docs: update progress tracker
refactor: simplify quote pricing calculation
```

---

## 📚 Documentation Philosophy

Documentation is treated as code.

Documentation must evolve together with implementation.

If implementation changes documented behavior, update the documentation before continuing.

---

## 🎯 Project Philosophy

Build for real customers booking real events.

Prioritize quality and reliability over speed - a broken quote flow or a failed booking email is a lost customer.

Solve one problem well before adding new features.

Every feature should be production-ready before moving to the next.

Never sacrifice maintainability for convenience.

---

## 🧠 Skills You Should Demonstrate

You should consistently show these engineering skills:

### Frontend

- Next.js 16 App Router
- React Server Components
- Tailwind CSS
- Custom component design (no UI kit dependency)
- Framer Motion for interaction/animation
- Accessibility (WCAG)
- Responsive design

### Backend

- Route Handlers
- Webhooks (incoming email processing)
- REST-style API design
- Background/queued email sending

### Database

- PostgreSQL via Supabase
- Row Level Security (RLS)
- `SECURITY DEFINER` RPCs for controlled anonymous writes
- Database normalization

### Security

- Admin authentication & authorization (`requireAdmin`, `is_admin_secure`)
- Secret management (env vars, server-only keys)
- Input validation
- HTML sanitization (DOMPurify) before rendering untrusted content

### Email

- Transactional email (Resend)
- Newsletter campaigns, tracking, unsubscribe flows
- HTML email templating

### DevOps

- Git
- GitHub
- Vercel
- Environment variables

---

## 📊 Progress Tracking

Always update `context/06-progress-tracker.md`:

### After Completing a Feature

```markdown
## ✅ Completed

- [x] Newsletter campaign tracking
  - Open tracking pixel
  - Unsubscribe flow
  - Stats dashboard
```

### When Starting Something New

```markdown
## 🔄 In Progress

- Admin bookings calendar view
  - Building the calendar grid
  - Wiring up booking status updates
```

### When Blocked

```markdown
## 🚫 Blocked

- Incoming email processing
  - Issue: webhook payload format changed
  - Action: Need to check provider's webhook docs
```

---

## 🔍 Code Review Checklist

Before committing, check:

```
□ Does it follow the spec/request?
□ Are all imports organized?
□ Is there proper error handling?
□ Are there console.log statements? (Remove them)
□ Are environment variables used correctly (no secrets in client code)?
□ Is the code TypeScript strict compliant?
□ Are there appropriate comments (only where the "why" isn't obvious)?
□ Is the UI responsive?
□ Are accessibility guidelines followed?
□ Does every admin route still call requireAdmin()?
□ Is any newly-rendered HTML sanitized?
```

---

## 🆘 When to Ask Questions

Ask immediately if:

- Requirements are unclear
- The spec is incomplete or missing
- You need to modify the database schema or an RLS policy
- You're unsure about the approach
- The implementation would take > 4 hours
- You see a better way to do something

Better to ask than to guess.

---

## Available Agents

This project has specialized agents for different tasks:

### research-agent (Haiku)

- Use for: Reading specs, extracting requirements, documentation research
- Cost: Low
- Example: "Use the research-agent to extract all requirements for the newsletter campaign feature"

### coding-agent (Sonnet)

- Use for: Standard implementation, single-file edits, most coding
- Cost: Medium
- Example: "Use the coding-agent to implement the graduation quote flow"

### architecture-agent (Opus)

- Use for: Complex decisions, system design, deep debugging
- Cost: High (use sparingly)
- Example: "Use the architecture-agent to design the booking calendar system"

### review-agent (Sonnet)

- Use for: Code reviews, security checks, quality assurance
- Cost: Medium
- Example: "Use the review-agent to review this pull request"
