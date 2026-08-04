---
name: new-admin-page
description: Scaffold a new admin CRUD screen under src/app/admin/<feature> (services, categories, items, packages, bookings, users, newsletter, email-templates, settings, or a new one).
---

## 📋 Pattern

Admin CRUD pages are **client components that call `supabase.from(...)` directly**, using the
logged-in admin's session. There is no service layer in front of these (that's intentional — see
`AGENTS.md` Invariant #3). Do not retrofit `src/lib/data.ts` or a Route Handler in front of a plain
CRUD screen unless asked.

## 🔒 Security boundary — read before assuming it's safe

- The thing that actually protects the page is the **RLS policy on the table it touches, gated on
  `is_admin_secure()`** — not anything client-side.
- `admin/layout.tsx` only checks that _a_ Supabase session exists
  (`supabase.auth.getSession()`) and redirects to `/admin/login` if not. That is a **UX redirect
  only** — it does not re-verify admin role. Do not treat it as a security control.
- **If the table you're building this screen for doesn't already have an RLS policy that allows
  admin access (or doesn't have RLS-gated admin write access at all), that is a schema/policy
  change.** Per `AGENTS.md`, schema/RLS changes are architectural — stop, explain what policy is
  needed, and get the user's approval before writing anything. Never widen a grant or disable RLS
  to make the page "work."

## ✅ Steps

1. Confirm the target table already has an admin-gated RLS policy (ask the user / check the
   Supabase dashboard if unsure — there are no migration files in this repo to grep).
2. Create `src/app/admin/<feature>/page.tsx` (and subpages as needed) as a client component
   (`'use client'`).
3. Import `supabase` from `src/lib/supabase.ts` and call `.from('<table>').select/insert/update/delete`
   directly in the component — this matches the existing pattern in `admin/categories`, `items`,
   `packages`, etc.
4. Reuse existing shared admin components from `src/components/admin/*` before building new ones.
5. Validate any user input client-side for UX, but remember the real enforcement is the RLS policy
   — don't skip validation just because RLS exists.
6. If the feature needs something RLS can't do safely (bulk export, calling Resend, Storage
   writes) — that's a **privileged route**, not a CRUD page. Use the `new-privileged-route` skill
   instead.
7. Run the `finish-feature` skill checklist before calling it done.
