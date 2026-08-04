# Code Standards: Events District

## General Principles

- Write clean, maintainable code — this is a small, single-business codebase maintained by a small team, not a platform others build on
- TypeScript strict mode is enabled — `any` is disallowed by `AGENTS.md`, though see "Known Gap" below for where the codebase doesn't yet follow this
- Single responsibility for functions and components
- Comments explain "why," not "what" — see the actual comment style already used in `src/lib/adminAuth.ts`, `unsubscribeToken.ts`, `sanitizeHtml.ts`
- Small, focused functions — `src/lib/*.ts` files are each one concern (email sending, email queueing, email templates, and email styling are four separate files, not one "email utils")
- Clear naming that reveals intent

This document describes the standards **as actually practiced** in this codebase, not a generic Next.js/Prisma/Zod template — where a common convention doesn't apply here (Prisma, Zod, TanStack Query, React Hook Form, a test framework, Husky), that's called out explicitly rather than assumed.

---

## TypeScript

### Actual Configuration (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "strict": true,
    "esModuleInterop": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "jsx": "react-jsx",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

Just `strict: true` — **not** the extended flag set (`noUnusedLocals`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`, etc.) that a stricter template might enable. If tightening type-checking is ever wanted, that's a deliberate decision to propose (it will surface real pre-existing violations — see "Known Gap" below), not a drop-in config change.

### The "No `any`" Rule vs. Reality — a Known Gap

`AGENTS.md` states "Never use `any` in TypeScript" as a hard rule. As of this writing, `any` appears **39 times across 18 files** in `src/`, mostly in `.ts` service files (`emailSender.ts`, `emailValidation.ts`, `emailTemplates.ts`, `data.ts`, several API routes) — for example:

```typescript
// src/lib/emailSender.ts — real code
interface SendEmailResult {
  success: boolean
  error?: any
  data?: any
  message?: string
}
```

**This document does not paper over that.** The rule is correct and should be followed for all new code; existing `any` usage is a pre-existing debt, not a pattern to imitate. Don't add a new `any` because you found one nearby — replace it with a real type if you're already touching that code, but don't go on an unrelated cleanup sweep either (per `AGENTS.md`'s "don't rewrite working code while you're in there").

### Naming Conventions (as actually used)

| Element                       | Style                                   | Real example                                                                                    |
| ----------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Interfaces                    | PascalCase                              | `BuildableItem`, `CartItem`, `SavedQuote` (`src/types/quote.ts`)                                |
| Types                         | PascalCase                              | `QuoteCalculationResult`                                                                        |
| Functions                     | camelCase                               | `getServices`, `calculateItemQuantity`, `requireAdmin`                                          |
| Variables                     | camelCase                               | `formattedEmail`, `packageItems`                                                                |
| Lib/service files             | camelCase                               | `adminAuth.ts`, `emailQueue.ts`, `quoteCalculations.ts`, `unsubscribeToken.ts`                  |
| Components                    | PascalCase                              | `AdminSidebar.tsx`, `ConfirmDialog.tsx`, `BuildYourOwn.tsx`                                     |
| Hooks                         | camelCase with `use` prefix             | `useGold.ts`, `useConfirm.tsx`                                                                  |
| Route-local component folders | `_components/` (Next.js private folder) | `src/app/admin/items/_components/{ItemCard,ItemsTable,ItemFormModal,ItemsSkeleton,types}.ts(x)` |
| Route folders (dynamic)       | `[param]`                               | `quote/build/[token]`, `newsletter/track/[campaignId]/[subscriberId]`                           |

There is no `.types.ts` suffix convention and no kebab-case file naming anywhere observed — every `.ts`/`.tsx` file in `src/` uses camelCase (lib/hooks) or PascalCase (components), never `user-service.ts` style.

**Route-local types, not always centralized:** `src/types/` currently holds only `quote.ts`. Feature-specific types (e.g. the admin Items page's `Item`, `Category`, `Package`, `ItemFormData`) live colocated in that route's `_components/types.ts`, not in `src/types/`. Follow whichever precedent the code you're touching already uses — don't unify them into one central file as an unrelated cleanup.

---

## React / Next.js

### Server vs Client Components

Same rule as any modern Next.js app: **default to Server Components**; add `'use client'` only for interactivity, hooks, or browser APIs. In practice, every admin CRUD page and every quote-builder page is a Client Component (`'use client'` at the top) because they're all stateful, form-heavy, and call Supabase directly from the browser — that's expected here, not a smell.

### Real Component Structure (from `src/app/admin/items/page.tsx`)

```typescript
'use client'

// 1. External libraries (React, lucide-react, sonner)
import { useState, useEffect } from 'react'
import { Plus, Search, X } from 'lucide-react'
import { toast } from 'sonner'

// 2. Hooks
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'

// 3. Shared components
import { EmptyState } from '@/components/admin/EmptyState'
import { Pagination } from '@/components/admin/Pagination'

// 4. Route-local components and types (relative imports)
import { ItemCard } from './_components/ItemCard'
import { Category, Item, ItemFormData } from './_components/types'

export default function AdminItemsPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()

  // 5. State — grouped, often with a comment banner separating concerns
  const [items, setItems] = useState<Item[]>([])
  // ─── Search and Filter States ──────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('')

  // 6. Derived/computed values (plain filter/map, not useMemo — see Performance below)
  const filteredItems = items.filter(/* ... */)

  // 7. Effects
  useEffect(() => {
    /* fetch on mount / on dependency change */
  }, [])

  // 8. Handlers, then the render
}
```

Real, observed conventions worth keeping:

- Import order is external → hooks → shared components → route-local (relative) imports → types, which is what to match in new files
- Section comment banners (`// ─── Label ──────`) are used to break up long components into readable chunks — a real, existing style, not something to introduce fresh
- `useMemo`/`useCallback` are **not** a widely-used pattern here — filtering/derived values are computed directly on every render (see Performance below for when this might matter)

### Props

```typescript
// ✅ Real pattern — explicit, small interface
interface ComingSoonProps {
  icon: LucideIcon
  title: string
  description: string
}

// ❌ Don't introduce a catch-all props bag
interface ComingSoonProps {
  [key: string]: any
}
```

---

## Data Fetching

There are **two genuinely different, sanctioned patterns** — see `context/02-architecture.md`'s "Two-Boundary Model." Don't unify them.

### Public Site: Service Layer, No Client-Side Fetching Library

```typescript
// ✅ Real pattern — src/lib/data.ts, called from a Server Component or Route Handler
export async function getServices() {
  const { data, error } = await supabase.from('services').select('*').eq('is_active', true)
  if (error) throw error
  return data
}
```

There is **no TanStack Query, no SWR** anywhere in this codebase. Client-side data needs (e.g. the quote builder adjusting live as guest count changes) are handled with plain `useState`/`useEffect` and direct `fetch()`/`supabase` calls, not a query-caching library. Don't introduce one for a single feature — it would be a new dependency and a new pattern alongside the existing one, not a fix.

### Admin CRUD: Direct Supabase Calls from the Client

```typescript
// ✅ Real pattern — every admin CRUD page
useEffect(() => {
  async function fetchItems() {
    const { data, error } = await supabase.from('items').select('*')
    if (error) {
      toast.error('Failed to load items')
      return
    }
    setItems(data)
  }
  fetchItems()
}, [])
```

This is intentional (`AGENTS.md` Invariant #1/#3), not a shortcut waiting to be replaced with a service layer.

---

## Forms

**No React Hook Form. No Zod.** Every form in this codebase is a controlled-input form backed by `useState`, submitted via a plain `onSubmit` handler:

```typescript
// ✅ Real pattern — admin item form (paraphrased from src/app/admin/items/_components)
const [formData, setFormData] = useState<ItemFormData>({
  service_id: 1,
  name: '',
  base_price: 0 /* ... */,
})

async function handleSubmit(e: React.FormEvent) {
  e.preventDefault()
  const { error } = await supabase.from('items').insert(formData)
  if (error) {
    toast.error('Failed to save item')
    return
  }
  toast.success('Item saved')
}
```

Client-side validation, where it exists, is ad hoc (HTML `required`/`type` attributes, simple conditionals) — the real validation boundary is server-side, at the API route (`src/lib/emailValidation.ts`'s pattern), per `AGENTS.md`'s Input Validation rule. Introducing Zod + a resolver for one form would be a new dependency and a new pattern for a codebase that doesn't have either today — don't do it without discussing scope first.

---

## API Routes (Route Handlers)

```typescript
// ✅ Real pattern — src/app/api/consultation/request/route.ts (paraphrased)
export async function POST(request: Request) {
  try {
    const { name, email, tier } = await request.json()

    if (!name || !email || !tier) {
      return NextResponse.json(
        { error: 'Missing required fields: name, email, and tier are required' },
        { status: 400 }
      )
    }

    const emailValidation = validateAndFormatEmail(email)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      return NextResponse.json({ error: emailValidation.error, field: 'email' }, { status: 400 })
    }

    // ... business logic, then a success response
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
```

Rules, matching `AGENTS.md`:

- Validate required fields and formats before touching Supabase or Resend
- Privileged routes call `requireAdmin(request)` first and return immediately on a non-null result
- Cron-only routes check `CRON_SECRET` instead

### A Real, Known Deviation: Don't Leak `error.message`

At least one route (`src/app/api/save-quote/route.ts`) returns the raw caught error to the client:

```typescript
// ❌ As currently written — leaks internal error detail (flagged in context/02-architecture.md too)
} catch (error: any) {
  console.error('API error:', error)
  return NextResponse.json({ error: error.message }, { status: 500 })
}
```

New routes should return a generic message (`'Something went wrong'`) on unexpected errors and log the real one server-side via `console.error`, per `AGENTS.md`'s API Rules — don't copy the `error.message` pattern into new code just because it exists elsewhere.

---

## Database (Supabase, No ORM)

There is no Prisma, no `withUserContext()`, no multi-tenant transaction context — none of that machinery exists or is needed here (`context/02-architecture.md`). The two real patterns:

```typescript
// ✅ Public-site read — through the service layer
// src/lib/data.ts
export async function getCategoriesForService(serviceId: number) {
  const { data, error } = await supabase.from('categories').select('*').eq('service_id', serviceId)
  if (error) throw error
  return data
}

// ✅ Admin CRUD — direct, from the client component, RLS-protected
const { data, error } = await supabase.from('categories').insert(newCategory)

// ✅ Anonymous write — through the one narrow SECURITY DEFINER RPC
const { data, error } = await supabase.rpc('create_quote', { p_data: {/* ... */} })

// ❌ Never grant anon a direct INSERT/UPDATE to work around a policy
```

There are no SQL migration files in this repo — schema and RLS policy changes happen directly against the remote Supabase project and should be proposed/discussed first, per `AGENTS.md`'s Database Rules ("Schema changes are architectural — propose them and wait for approval").

---

## Validation

No Zod. The established pattern is a small, focused validator function returning a consistent shape, per `src/lib/emailValidation.ts`:

```typescript
// ✅ The pattern to follow for new validation
export function validateAndFormatEmail(email: string): {
  valid: boolean
  formattedEmail?: string
  error?: string
} {
  // ...
}

// Usage at the API boundary
const emailValidation = validateAndFormatEmail(customer_email)
if (!emailValidation.valid || !emailValidation.formattedEmail) {
  return NextResponse.json({ error: emailValidation.error, field: 'email' }, { status: 400 })
}
```

Validation rules (from `AGENTS.md`):

- All input from the quote builder, contact/consultation forms, and newsletter subscribe/unsubscribe must be validated at the API boundary
- Reject with a clear 400, don't let bad data reach Supabase or Resend

---

## Error Handling

### The Real Pattern: `try`/`catch` + Bracketed `console.error`

There's no structured logger and no Sentry. Logging is `console.log`/`console.error`, consistently prefixed with a bracketed module tag — this is a genuine, existing convention worth continuing:

```typescript
// ✅ Real pattern, seen throughout src/lib/emailQueue.ts, save-quote/route.ts, etc.
console.log(`[emailQueue] ✅ Queued ${emailData.email_type} for ${emailData.customer_email}`)
console.error('[SaveQuote] ❌ Email error:', emailError)
```

Use a `[ModuleName]` prefix matching the file/feature when adding a new log line, and prefer this over an unlabeled `console.log('done')` that's hard to trace back to its source in Vercel's function logs.

### What's Genuinely Missing

- No error tracking service (no Sentry) — an unhandled exception in production is visible only in Vercel's logs, not actively surfaced. See Recommendations.
- No React error boundaries observed around any part of the tree — an unexpected render error in one component can take down more of the page than necessary.

---

## Logging Rules

- Never log full customer email addresses unnecessarily beyond what's already the convention (existing code does log emails in `console.log` for debugging — e.g. `emailSender.ts`'s debug block — this is a real, mild PII-in-logs practice worth being aware of, not one to expand)
- Use the `[ModuleName]` bracket-prefix convention for new log lines
- Never log secrets (`RESEND_API_KEY`, `CRON_SECRET`, `UNSUBSCRIBE_SECRET`)

---

## Testing

**There is no test framework configured in this project** — no Jest, no Vitest, no Playwright, no React Testing Library, no `__tests__` directories, no `*.test.ts`/`*.spec.ts` files anywhere in `src/`. `AGENTS.md`'s Testing Rules are, in practice, "build passes, lint passes, manual verification in the browser" — not automated coverage.

This is a real gap, not a hidden feature — see Recommendations for a proportionate way to start closing it, but don't assume a test suite exists or write tests expecting an existing runner/config to pick them up.

---

## Git Workflow

Mirrors `AGENTS.md` exactly — restated here for completeness, not redefined:

**Branch naming:** `feature/...`, `fix/...`, `refactor/...`

**Commit messages** (Conventional Commits):

```
feat: add graduation package to quote builder
fix: resolve expired quote token redirect
docs: update progress tracker
refactor: simplify quote pricing calculation
```

There is no commit-message linter (`commitlint`) enforcing this mechanically — it's a documented convention followed by discipline, not tooling. See Recommendations.

---

## Styling (Tailwind CSS)

Full detail lives in `context/03-ui-context.md` — summarized here:

- No shadcn/ui, no `bg-primary`/semantic-token-per-color-role system beyond `background`/`foreground`/`foreground-muted`/`danger`(added — see below)/the `gold-*` set
- Pill-shaped buttons (`rounded-full`), uppercase tracked micro-copy, gold-accent CTAs via `useGold()` — not a blue/indigo default palette
- Colors always via CSS variable / Tailwind token, never a raw hex in a component (with the one now-fixed exception documented in `context/03-ui-context.md`)

```tsx
// ✅ Real pattern
<button style={{ background: 'var(--gold-metallic)' }} className="rounded-full ...">

// ❌ Don't hardcode a hex or introduce bg-blue-600/bg-red-500 for a new destructive/status treatment
<button className="bg-red-500 ...">
```

### Dark Mode

Class-based via `next-themes` (`darkMode: 'class'` in `tailwind.config.js`), not a `dark:` media-query-only approach. See `context/03-ui-context.md`'s Theming section.

### `next/image` Usage Is Inconsistent — a Real Gap

Only 3 files use `next/image` (`about/page.tsx`, `Hero.tsx`, `EventShowcase.tsx`); most images elsewhere (including the About page's own team photos, a few lines below its `next/image` usage) are plain `<img>` tags. This means most images aren't getting Next.js's automatic optimization/lazy-loading. Not something to mass-fix as a drive-by change, but worth knowing before assuming `next/image` is the default — check what the specific file you're touching already does.

---

## Environment Variables

No Zod-validated env schema. The real pattern is a manual check with a helpful thrown error, at the point of use:

```typescript
// ✅ Real pattern — src/lib/supabase.ts
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
if (!supabaseUrl) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL environment variable.\n' +
      'Please check your .env.local file and ensure it contains:\n' +
      'NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co'
  )
}
```

Other required vars (`RESEND_API_KEY`, `CRON_SECRET`, `UNSUBSCRIBE_SECRET`) are read directly via `process.env.X` at the point of use, sometimes with a fallback (`UNSUBSCRIBE_SECRET` falls back to `RESEND_API_KEY`) rather than a hard throw. Follow whichever style (hard throw vs. soft fallback) matches the risk — a missing Supabase URL should fail loudly and immediately; a missing secondary secret with a safe fallback can degrade gracefully, as `unsubscribeToken.ts` already does.

**Rules:**

- Never commit `.env.local` — `.env.example` documents the shape (already exists in this repo)
- `NEXT_PUBLIC_*` only for values safe in client code; everything else stays server-only (`AGENTS.md` Invariant #8)

---

## Performance

- **Server Components by default**, `'use client'` only where needed (established above)
- **No `useMemo`/`useCallback`** as a general pattern — derived values are recomputed per render across the admin pages reviewed. This is fine at current data volumes; if an admin list grows large enough to matter, that's a targeted fix for that specific component, not a blanket rule to add memoization everywhere
- **`next/image` is inconsistently applied** — see above
- **No caching layer** in front of Supabase reads (`context/02-architecture.md`) — this is a deliberate simplicity trade-off today, not an oversight, but worth knowing if a page ever needs to reduce redundant reads

---

## Security

Covered in full in `context/02-architecture.md`'s Security Model — the standards that apply at the code level:

```typescript
// ✅ Validate at the boundary
const emailValidation = validateAndFormatEmail(customer_email)
if (!emailValidation.valid) return NextResponse.json({ error: emailValidation.error }, { status: 400 })

// ✅ Privileged routes check requireAdmin() first
const authError = await requireAdmin(request)
if (authError) return authError

// ✅ Sanitize before rendering DB-sourced HTML
<div dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(template.html) }} />

// ❌ Never grant a public write path directly against a table — use a narrow RPC
// ❌ Never introduce a Supabase service-role key without stopping to ask first
```

**No rate limiting exists anywhere in this codebase** (no `middleware.ts`) — don't write code that assumes it, and see Recommendations if you want to close this gap.

---

## Code Organization

### Import Order (as actually practiced)

```typescript
// 1. External libraries
import { useState, useEffect } from 'react'
import { toast } from 'sonner'

// 2. Hooks (@/hooks)
import { useGold } from '@/hooks/useGold'

// 3. Shared lib/components (@/lib, @/components)
import { supabase } from '@/lib/supabase'
import { EmptyState } from '@/components/admin/EmptyState'

// 4. Route-local, relative imports
import { ItemCard } from './_components/ItemCard'

// 5. Types (often mixed in with #3/#4 rather than a separate final block)
```

There's no ESLint import-order rule enforcing this — it's the pattern most files already follow; match it in new code rather than inventing a different order.

### File Naming (restated from TypeScript section)

```
✅ Real convention
adminAuth.ts, emailQueue.ts        # lib files — camelCase
AdminSidebar.tsx, ConfirmDialog.tsx  # components — PascalCase
useGold.ts, useConfirm.tsx           # hooks — camelCase, `use` prefix
_components/, [token]/               # Next.js private/dynamic route folders

❌ Not used in this codebase
user-service.ts     # kebab-case — not the convention here
types.ts as a single global dump — feature-local types.ts under _components/ instead
```

---

## Dependencies

`package.json` mixes exact and range versions — **not** a strict "always exact" policy:

```json
"next": "16.2.4",              // exact — no caret
"react": "19.2.4",             // exact
"@supabase/supabase-js": "^2.105.3",  // caret range — most dependencies are like this
```

Match the existing style for the package you're touching rather than imposing exact-pinning across the board as an unrelated change.

---

## Linting & Formatting

### Real ESLint Config (`eslint.config.mjs`, flat config)

```javascript
import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
])
```

That's it — no custom rules, no `no-explicit-any: error`, no `eslint-plugin-jsx-a11y` added on top of whatever `core-web-vitals` already includes. `npm run lint` currently passes clean, but that's partly because nothing in this config would catch the `any` usage flagged above — see Recommendations.

### No Prettier, No Husky

There is no `.prettierrc` in this project (formatting is whatever each file already has — largely 2-space indent, single quotes, no semicolons in most `.ts` files, though not mechanically enforced) and no `.husky/` directory — no pre-commit hooks run lint/format/typecheck automatically. Discipline is manual today.

---

## Recommendations

Observations from reviewing the real codebase, not requirements — flagged for the owner to prioritize.

### 1. `@typescript-eslint/no-explicit-any: 'error'` Would Catch Future Violations

The rule against `any` is stated in `AGENTS.md` but nothing enforces it, and 39 existing instances suggest it hasn't been consistently followed. Adding this single ESLint rule (initially with the 39 known offenders `eslint-disable`d line-by-line, or accepted as pre-existing warnings) would stop the count from growing without requiring a full retroactive cleanup.

### 2. A Thin Smoke-Test Layer for the Two Highest-Stakes Flows

No test framework exists today. Rather than introducing a full suite, a small Playwright smoke test covering (a) submitting a Build Your Own quote end-to-end and (b) an admin CRUD create/edit/delete cycle would catch the regressions that actually cost a booking, without requiring a large new investment in tooling and maintenance.

### 3. Fix the `error.message` Leak Where You're Already Touching That Code

Don't do a repo-wide sweep for this (out of scope per `AGENTS.md`), but when a task legitimately touches `save-quote/route.ts` or a similar handler, replace the raw `error.message` response with a generic message, per the API Rules.

### 4. Consider Error Tracking Before Scaling Traffic

Vercel Analytics/Speed Insights measure traffic, not exceptions. If unhandled errors in the quote flow or email sending become a recurring support issue, a lightweight Sentry integration (free tier) would surface them proactively instead of relying on someone noticing a failed booking.

### 5. `next/image` Consistency, Opportunistically

Not a mass migration, but when adding or editing an image-heavy component, prefer `next/image` over a plain `<img>` to get automatic optimization — matching the 3 files that already do this rather than the majority that don't.

### 6. Rate Limiting on the Public Write Endpoints

`quote-calculate`, `save-quote`, `consultation/request`, and `newsletter/subscribe` have no rate limiting. If abuse is ever observed, Vercel's own Edge Middleware rate-limiting or a lightweight IP-based check would close this without a new paid dependency — see `context/02-architecture.md`'s Risks table.

---

## References

- [Product Vision](./00-product-vision.md)
- [Project Overview](./01-project-overview.md)
- [Architecture](./02-architecture.md)
- [UI Context](./03-ui-context.md)
- `AGENTS.md` (root) — Coding Rules, Code Review Checklist

---

**END OF CODE STANDARDS**
