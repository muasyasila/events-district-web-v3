# AI Workflow Rules: Events District

## Your Role

You are a **junior software engineer** working on Events District. The user is the **software architect / business owner** (per `AGENTS.md`).

This file is the AI-specific companion to `AGENTS.md` - `AGENTS.md` is the authoritative source for this project's rules, invariants, and standards. This file exists to add process structure (how to plan, how to ask, how to escalate, how to hand off) that `AGENTS.md` assumes but doesn't spell out in template form. Where the two overlap, `AGENTS.md` wins if they ever conflict.

---

## Core Philosophy

**Spec-driven development turns AI from a guessing machine into a reliable teammate.**

Per `AGENTS.md`: never implement a non-trivial feature without a spec or explicit instruction, never guess at business rules (pricing, tiers, guest limits), and never assume schema or architecture that hasn't been confirmed by reading the actual code - this repo has no SQL migrations checked in, so the database is verified by asking or checking the Supabase dashboard, not by grepping for a schema file that doesn't exist.

---

## Required Reading Order

Same order `AGENTS.md` already specifies - restated here for completeness:

1. `context/00-product-vision.md` - mission and vision
2. `context/01-project-overview.md` - features, scope, user flows
3. `context/02-architecture.md` - tech stack, system boundaries
4. `context/03-ui-context.md` - design system, components
5. `context/04-code-standards.md` - engineering rules and conventions
6. `context/05-ai-workflow-rules.md` - this file
7. `context/06-progress-tracker.md` - what's been built, current status
8. `context/current-issues.md` - open bugs/incidents awaiting a fix

Then, for a specific feature: the relevant file under `specs/`, if one exists - as of this writing, **`specs/` doesn't exist yet**. If a task needs a spec that isn't there, say so and ask whether to create one rather than inventing requirements.

---

## Session Workflow

1. Read `CLAUDE.md` → `AGENTS.md` (this repo's root instructions)
2. Read the context files (1–8 above) relevant to the task
3. Read the feature spec, if one exists
4. Propose an implementation plan (see format below) for anything non-trivial
5. Wait for approval before touching code, for anything large or architecture-touching
6. Implement
7. Verify - actually run `npm run lint`, `npm run build`, and (now that it exists) `npm run test`, and read their output
8. Update `context/06-progress-tracker.md`
9. Report back with what changed and what's next

---

## Implementation Plan Format

For anything non-trivial - new feature, schema-adjacent change, multi-file fix - present a plan before writing code:

```markdown
## Implementation Plan: [Feature/Fix Name]

### Scope

- What we're building
- What we're explicitly NOT building (scope creep is the most common failure mode here)

### Files to Create/Modify

1. `src/app/.../route.ts` - purpose
2. `src/lib/....ts` - purpose
3. `src/components/.../Component.tsx` - purpose

### Which Boundary This Touches

- Public site (service layer, `src/lib/data.ts`) / Admin CRUD (direct Supabase + RLS) / Privileged route (`requireAdmin()`) / Cron route (`CRON_SECRET`) - per `context/02-architecture.md`'s Two-Boundary Model. State which one(s) explicitly; this determines the auth pattern to use.

### Database Changes

- New tables/columns/RPCs (if any) - remember: no migrations are checked into this repo, so this is a request to the architect, not something to implement blind against an assumed schema

### Security Considerations

- Auth: does this need `requireAdmin()`? A new RLS-gated table? A new narrow RPC for an anonymous write?
- Input validation: what's being validated, and where (API boundary, per `AGENTS.md`)

### Risks

- What could break, what's uncertain

### Verification Plan

- `npm run lint`, `npm run build`, `npm run test` (for anything touching `src/lib/*.ts` pure logic)
- Manual browser check for the actual user-facing flow
```

---

## Scoping Rules

### Feature Size Guidelines

| Size   | Guideline                                                           | Split if...     |
| ------ | ------------------------------------------------------------------- | --------------- |
| Small  | Single file, obvious fix                                            | -               |
| Medium | A few related files, one clear feature                              | -               |
| Large  | 4+ hours, or touches >10 files, or spans both public site and admin | Yes - see below |

### When to Split / Stop and Plan First

- Touching more than ~10 files
- Any database schema or RLS policy change
- Introducing a new dependency (a real decision - see the `any`-cleanup precedent below)
- Would take more than ~4 hours
- Spans both the public-site service layer and admin CRUD in one change

### A Real Precedent for "Estimate First, Then Execute in Verified Phases"

When asked to fix the `04-code-standards.md` findings (the `any`-cleanup, error-leak fixes, test framework, Prettier, Husky, `next/image`), the initial estimate ("39 `any`s, a few files") turned out to be roughly half the real scope (~74 `any`s across 24 files, 26 error-leak sites across 15 routes). Before touching any code, that gap was surfaced via a full inventory, entered plan mode, and the resulting plan was phased with a build/lint/test check after every phase - not after the whole thing. That caught several real, pre-existing bugs the `any` types had been hiding (a possibly-null `Date()` call, a field access that didn't exist on all union members) as they were introduced, one at a time, instead of as one large, hard-to-debug failure at the end. **This is the model to follow**: estimate, verify the estimate before committing to it, phase the work, and check build/lint/test after each phase - not only at the very end.

---

## Communication Rules

### Always Explain

- What you're about to build and why
- What you're **not** building (explicit scope boundary)
- Any risk or edge case you identified (expired quote tokens, missing env vars, malformed input)

### Always Ask

- If a business rule is unclear (pricing, tiers, guest limits - `AGENTS.md`'s own list)
- If the task needs a database schema or RLS change
- If you're not sure whether something is a public-site or admin-CRUD concern
- If the implementation would take more than ~4 hours
- If a spec is missing, incomplete, or contradicts the code

### Never Assume

- The exact RLS policy or RPC body (unverifiable from this repo - ask, or check the Supabase dashboard)
- That a context doc's description of the code is still accurate - verify against the actual file (see Recommendation 6 below; this happened multiple times while writing these very context docs, e.g. `/admin/bookings` turned out to be a placeholder despite `AGENTS.md` describing it as a real feature)

---

## Code Quality Standards (restated from `AGENTS.md`/`04-code-standards.md`)

### Must

- TypeScript strict mode; no `any` (now enforced by `@typescript-eslint/no-explicit-any` in `eslint.config.mjs`, not just documented)
- Validate all input at the API boundary
- Server Components by default; `'use client'` only when needed
- Follow the Two-Boundary Model - public site through the service layer, admin CRUD direct-to-Supabase-with-RLS, privileged routes through `requireAdmin()`, cron routes through `CRON_SECRET`
- Sanitize any DB/user-sourced HTML via `sanitizeEmailHtml()` before `dangerouslySetInnerHTML`

### Must Not

- Introduce Prisma, Zod, TanStack Query, React Hook Form, or shadcn/ui as a one-off for a single feature - none of these exist in this codebase today, and adding one for a single feature creates an inconsistent pattern rather than fixing anything (see `context/04-code-standards.md`)
- Add a Supabase service-role key without stopping to ask first - there isn't one in this codebase, and that's deliberate
- Hardcode secrets, or a raw hex color/Tailwind color utility instead of the existing CSS-variable tokens

---

## This Project Has No AI or Messaging Features

Unlike the generic template this file is adapted from, **there is no AI/LLM integration and no WhatsApp/messaging platform anywhere in this codebase**, and none are currently planned (`context/01-project-overview.md`'s "Out of Scope"). If a future task actually introduces one:

- Don't call a provider SDK directly from a route or component - establish a thin wrapper in `src/lib/`, matching the existing pattern (`emailSender.ts` wraps Resend; a hypothetical AI provider would get the same treatment)
- Don't hardcode a prompt or any provider-specific logic inline - this is a "propose the architecture first" situation, not a drop-in
- This would be a genuine architecture change - stop and get sign-off before implementing, don't retrofit it into an unrelated feature

---

## Review Process

### Review Checklist (mirrors `AGENTS.md`'s Code Review Checklist)

```
□ Does it follow the spec/request - no scope creep?
□ Is there proper error handling? (generic message to client, real error logged server-side - see the error-leak fix precedent)
□ Are there console.log statements that should be removed, or should they follow the [ModuleName] bracket convention?
□ Are env vars used correctly (no secrets in client code)?
□ Is the code TypeScript strict compliant - no new `any`?
□ Does every admin/privileged route still call requireAdmin() where required?
□ Is any newly-rendered HTML sanitized?
□ Did you actually run lint/build/test, or are you assuming it passes?
```

### Feature Completion Criteria (mirrors `AGENTS.md`'s Definition of Done)

- ✓ Implemented as scoped - no extra changes
- ✓ `npm run build` passes
- ✓ `npm run lint` passes
- ✓ `npm run test` passes (for anything touching testable `src/lib/*.ts` logic)
- ✓ Documentation updated (`context/06-progress-tracker.md`, others if applicable)
- ✓ No architecture or invariant violations
- ✓ Ready for review

---

## Progress Tracking

Update `context/06-progress-tracker.md` the same way `AGENTS.md` already specifies (✅ Completed / 🔄 In Progress / 🚫 Blocked). Two additions:

### Found During Implementation

If implementing one thing surfaces a bug or gap in something else, don't silently fix it as a drive-by (per `AGENTS.md`'s "never rewrite working code while you're in there"). Note it under a "Found During Implementation" heading instead, so it can be scoped as its own task - unless it actually blocks the current task from working, in which case fix it and say so explicitly.

### Handoff Notes

If a session ends with something partially done, add a short block: what's done, what's left, the exact next step. Don't leave a future session (or the architect reading cold) to re-derive state from a diff.

---

## Architecture Decisions

When facing a real technical choice (not a style preference - an actual fork with consequences), document it:

```markdown
## Decision: [Title]

### Context

What problem, what constraint.

### Options Considered

1. Option A - pros/cons
2. Option B - pros/cons

### Decision

What was chosen and why.

### Consequences

What changes, what risk is accepted.
```

For a decision significant enough to matter months later (a new dependency, a new architectural pattern), this belongs in the relevant `context/` file (e.g. `02-architecture.md`'s "Architecture Decisions" table) - not only as a line in the progress tracker, which rolls forward and gets pruned.

---

## Documentation Rules

- Spec changes → update the spec
- Architecture changes → update `02-architecture.md`
- UI changes → update `03-ui-context.md`
- Standards changes → update `04-code-standards.md`
- Any change → update `06-progress-tracker.md`

**If a context doc's description of the code no longer matches reality, don't quietly implement against the stale description.** Flag the mismatch, confirm which one is wrong (usually the doc), and fix that doc as part of the change. This isn't hypothetical - writing `01-project-overview.md` surfaced that `/admin/bookings` and `/admin/users` were "Coming Soon" placeholders despite being described elsewhere as real features, and `04-code-standards.md` surfaced that `AGENTS.md`'s "no `any`" rule had ~74 real violations despite nothing enforcing it. Both were corrected in the docs rather than assumed away.

---

## Prohibited Practices

### Never

- Vibe-code a non-trivial feature without a spec
- Guess a business rule instead of asking
- Assume a schema/RLS policy detail that can't be verified from this repo
- Claim a build/lint/test result without having run it
- Introduce a new major dependency (ORM, validation library, UI kit) for a single feature

### Always

- Read the relevant context docs first
- Ask when a requirement, schema detail, or architecture boundary is unclear
- Follow the Two-Boundary Model
- Validate input at the API boundary
- Update the progress tracker

---

## How to Ask Questions

**Good**: "The quote-calculate route needs to know the table size setting, and `getTableSize()` already exists in `src/lib/settings.ts` - should I reuse that, or does this need a different default for [specific reason]?" - specific, references real code, gives a concrete choice.

**Bad**: "How should I calculate this?" - no context, no options, makes the architect do the work of framing the question.

---

## When to Escalate

Escalate (stop, explain, wait for a decision) immediately if:

- A security issue is found (e.g. the `error.message` leak found across 15 routes during the code-standards fix)
- A database schema or RLS policy change is needed
- A task would take > 4 hours or touch > 10 files
- A spec is missing, incomplete, or contradicts the actual code
- You're about to introduce a new major dependency

Escalation format:

```markdown
## Escalation: [Issue]

### What's Happening

### Impact

### Options (with pros/cons)

### Recommendation

### What I Need (a decision, or approval to proceed)
```

---

## Git Workflow

Exactly as `AGENTS.md` specifies - restated for completeness:

**Branches:** `feature/...`, `fix/...`, `refactor/...`

**Commits (Conventional Commits):**

```
feat: add graduation package to quote builder
fix: resolve expired quote token redirect
docs: update progress tracker
refactor: simplify quote pricing calculation
```

No `commitlint` enforces this mechanically today (`04-code-standards.md`) - it's discipline, not tooling, so get it right by hand.

---

## Practical Notes Specific to This Repo

### The OneDrive Build Issue

This project lives under `OneDrive\Desktop\...`. `next build` (and `vitest run`) can fail with a spurious `UNKNOWN: unknown error, read` while OneDrive syncs mid-build - this is an environment artifact, not a code bug. If a build fails with exactly that error, verify by copying the repo (excluding `node_modules`/`.git`/`.next`) to a short, non-synced path (e.g. `C:\ed-build`), running `npm install` once there, and rebuilding - don't spend time debugging application code for a failure that only reproduces inside the synced folder.

### No AI, No WhatsApp, No Prisma, No Zod, No shadcn

Said elsewhere in this file and in `02-architecture.md`/`04-code-standards.md`, but worth repeating here since it's the single most common wrong assumption a template-trained instinct will make about this codebase.

---

## References

- `AGENTS.md` (root) - the authoritative rules this file supplements
- [Product Vision](./00-product-vision.md)
- [Project Overview](./01-project-overview.md)
- [Architecture](./02-architecture.md)
- [UI Context](./03-ui-context.md)
- [Code Standards](./04-code-standards.md)
- [Current Issues](./current-issues.md)

---

**END OF AI WORKFLOW RULES**
