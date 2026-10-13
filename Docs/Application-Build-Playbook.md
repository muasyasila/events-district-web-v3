# How Events District Was Built

## Purpose

This guide records the product and engineering practices behind Events District so they can be
reused when building another application. It is both a map of this repository's build materials and
a practical playbook for applying the same disciplined approach to a different product.

It is not a claim to reconstruct the exact original development timeline. The progress tracker says
the production application existed before the context documents were written, and the original
build dates are not recorded. This guide therefore describes the current implementation and the
documented process that now governs it.

## The Application in One Paragraph

Events District is a single-business marketing and operations application for an event design
studio. Visitors discover the brand and catalog, assemble event-specific quotes, see calculated
pricing, and save quotes they can reopen through a private link. Staff use an admin area to maintain
the catalog and manage communications. The product is designed around the real workflow of this
business; it is not a multi-tenant SaaS product.

## Where the Build Knowledge Lives

The application was shaped by several kinds of repository material. Read them in this order when
starting work on this project or using the process as a model:

1. **Project instructions — [`AGENTS.md`](../AGENTS.md)**  
   The main operating contract: product boundaries, security invariants, coding standards,
   required workflow, and definition of done. For a new app, create this early and keep it
   authoritative.
2. **Product and engineering context — [`context/`](../context/)**  
   The persistent explanation of the product, user journeys, architecture, design language,
   coding conventions, AI workflow, and project status.
3. **Feature specifications — [`specs/`](../specs/)**  
   Approved feature scope, behavior, constraints, deferred work, and verification expectations.
   A spec is where a feature's detailed contract lives; it is not a substitute for the product
   vision or architecture.
4. **Agents and skills — [`.claude/agents/`](../.claude/agents/) and
   [`.claude/skills/`](../.claude/skills/)**  
   Focused role definitions and repeatable task recipes. These files use Claude Code conventions;
   their responsibilities and workflows can be translated to whichever agent framework the next
   project uses.
5. **Developer and user manuals — [`Docs/DeveloperDocs.md`](./DeveloperDocs.md) and
   [`Docs/UserDocs.md`](./UserDocs.md)**  
   Operational setup, technical overview, and end-user instructions. These are supporting manuals,
   not a substitute for checking the current implementation.
6. **Database change and recovery materials — [`scripts/sql/README.md`](../scripts/sql/README.md),
   [`scripts/sql/SCHEMA_INVENTORY.md`](../scripts/sql/SCHEMA_INVENTORY.md), and
   [`scripts/sql/migrations/`](../scripts/sql/migrations/)**  
   The intended source-controlled process for database changes, verification, and recovery.
7. **The implementation itself — [`src/`](../src/), configuration, and tests**  
   The final evidence for what actually runs. Documentation can lag behind code, so verify
   important claims against these files.

### Context documents

| Document                                                        | What it contributes                                                                                 |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [`00-product-vision.md`](../context/00-product-vision.md)       | Mission, business problem, audience, product principles, and what not to build.                     |
| [`01-project-overview.md`](../context/01-project-overview.md)   | Product scope, personas, journeys, current features, and roadmap framing.                           |
| [`02-architecture.md`](../context/02-architecture.md)           | System boundaries, service/data flow, database practices, and major architecture decisions.         |
| [`03-ui-context.md`](../context/03-ui-context.md)               | Brand expression, public/admin design differences, tokens, reusable UI patterns, and accessibility. |
| [`04-code-standards.md`](../context/04-code-standards.md)       | Existing conventions, actual tool configuration, testing patterns, and known technical debt.        |
| [`05-ai-workflow-rules.md`](../context/05-ai-workflow-rules.md) | How an AI contributor researches, plans, asks for decisions, implements, and verifies work.         |
| [`06-progress-tracker.md`](../context/06-progress-tracker.md)   | Current state, completed work, blockers, and known historical limits.                               |
| [`07-tone-of-voice.md`](../context/07-tone-of-voice.md)         | Practical brand-writing guidance for public and customer-facing copy.                               |
| [`current-issues.md`](../context/current-issues.md)             | Investigation notes and bug history; read it before changing a reported behavior.                   |

### Feature specifications

- [`catalog-browse-and-item-build.md`](../specs/catalog-browse-and-item-build.md) defines discovery,
  service-specific selections, the quote-builder handoff, explicit non-goals, and verification.
- [`booking-system.md`](../specs/booking-system.md) records booking lifecycle rules, date-conflict
  behavior, security boundaries, and deferred work.
- [`admin-assisted-quotes.md`](../specs/admin-assisted-quotes.md) is the contract for staff-assisted
  quote work.

For another application, create specifications only for features that need detailed acceptance
criteria. Write down scope, user journeys, data dependencies, security boundaries, failure cases,
and verification steps before implementing non-trivial work.

## Agent Roles and Skills

The repository's custom definitions are stored in `.claude/`, not in root-level `agents/` and
`skills/` directories. Agents describe **who handles a type of work**; skills describe **how to
perform a repeatable task safely**.

### Agents

| Definition                                                         | Intended role                                                                                                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| [`architecture-agent.md`](../.claude/agents/architecture-agent.md) | Principal-architect perspective for cross-cutting design, system boundaries, major refactors, and difficult debugging.                           |
| [`coding-agent.md`](../.claude/agents/coding-agent.md)             | Implementation specialist for scoped, spec-led coding tasks and appropriate tests.                                                               |
| [`research-agent.md`](../.claude/agents/research-agent.md)         | Documentation/spec researcher that extracts requirements, dependencies, and gaps.                                                                |
| [`review-agent.md`](../.claude/agents/review-agent.md)             | Independent quality reviewer for specification adherence, security, performance, and test coverage.                                              |
| [`project-summary.md`](../.claude/agents/project-summary.md)       | Compact project orientation/context, rather than a specialist implementation role. Verify its facts against the repository before relying on it. |

The reusable lesson is to define a small number of clear responsibilities and when each is
appropriate. Do not delegate simple work that can be completed directly, and keep a delegated task
bounded with a concrete deliverable.

### Skills

| Skill                                                                     | Repeatable guardrail                                                                                                 |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`finish-feature`](../.claude/skills/finish-feature/SKILL.md)             | Final lint/build/browser checks, documentation updates, scope check, and invariant review.                           |
| [`new-admin-page`](../.claude/skills/new-admin-page/SKILL.md)             | Admin CRUD conventions and the requirement to verify database RLS before relying on it.                              |
| [`new-email-template`](../.claude/skills/new-email-template/SKILL.md)     | Centralized templates, approved sender/queue path, sanitization, and unsubscribe safety.                             |
| [`new-privileged-route`](../.claude/skills/new-privileged-route/SKILL.md) | Authentication, validation, and safe handling for routes that send email, access storage, or expose restricted data. |
| [`quote-pricing-change`](../.claude/skills/quote-pricing-change/SKILL.md) | Pricing ownership, API validation, and stop-and-ask rules for business or schema changes.                            |

For a new project, add a skill when an important task has recurring, easy-to-miss constraints.
Keep the recipe close to the code it governs and include the specific checks needed before calling
the task done.

## Product and Architecture Choices That Shaped This App

### Start with a real business outcome

The product mission focuses on removing friction between event planning and a priced proposal.
That led to a public discovery experience, instant quote calculation, save-and-return links, and a
staff back office. The guiding question was not "what features does a typical SaaS have?" but
"what must this particular business and its customers be able to do?"

For another application, identify:

- The business or user problem being solved.
- The primary and secondary users.
- The most important end-to-end user journey.
- How success can be observed.
- Explicit exclusions that prevent the project becoming a generic platform.

### Use a small full-stack stack

The current package manifests describe Next.js 16 with the App Router, React 19, strict
TypeScript, Tailwind CSS, Supabase/Postgres, Resend, Vitest, and ESLint. The interface uses
hand-built components, Lucide icons, Framer Motion, and theme tokens. There is no ORM; Supabase is
the datastore and `@supabase/supabase-js` is the database client.

The stack is useful because the public experience, admin application, and API routes share one
codebase, while Supabase provides the persistence, authentication, and row-level access boundary.
The general principle is to choose the smallest stack that supports the product's real requirements,
then avoid adding dependencies for a one-off feature without a clear reason.

### Keep public and admin data access intentional

This app uses two different patterns on purpose:

- **Public pages** use `src/lib/data.ts` or API Route Handlers; public UI does not query Supabase
  directly. This keeps data access and business rules out of the presentation layer.
- **Admin CRUD screens** commonly use the authenticated browser Supabase client directly, with
  Supabase RLS as the data security boundary. The admin layout's session redirect is a UX guard,
  not proof of admin authorization.
- **Privileged server routes** use a server-side authorization check before performing operations
  such as sending email or accessing storage. Client calls to guarded routes use the shared
  authenticated fetch helper.
- **Public writes** are validated at the API boundary and use narrow database operations/RPCs
  where required, rather than broad anonymous table permissions.

The important lesson is not that every project should copy these exact boundaries. Decide the
security model for each kind of data access, document it, and apply it consistently. Verify the
database policy itself; a client-side role flag or a logged-in session check is not sufficient
authorization.

### Centralize business logic and side effects

- Quote price and quantity calculations belong in `src/lib/quoteCalculations.ts`, not scattered
  through screens.
- Public data reads are organized in `src/lib/data.ts`.
- Email content, shared styles, sending, and queueing are separated into focused modules.
- Validation and HTML sanitization use shared helpers.
- API Route Handlers validate inputs and return consistent error responses.

This makes the most business-sensitive rules easier to test and keeps pages focused on user
interaction.

### Treat visual design as product behavior

The public site and admin interface have different jobs but share design tokens. The public
experience is editorial and restrained; the admin is calm, clear, and usable with real operational
data. The UI context documents typography, spacing, themes, loading states, dialogs, accessibility,
and feedback conventions.

For a new application, record design principles, tokens, interaction patterns, and accessibility
expectations before building many pages. Reuse project components rather than introducing an
unrelated UI kit for one feature.

### Treat database operations as part of the product

The repository uses ordered SQL migrations, a schema inventory, verification queries, backup
procedures, and restore notes. A migration is not considered deployed just because it exists in
Git. Production changes need to be applied and verified, and backups belong outside Git in encrypted
off-site storage.

Before applying this to another product, establish the database's actual current schema and access
policies. Here, the SQL documentation notes that a full live baseline still needs to be captured;
the checked-in migration history is not a complete dump of every production object.

## How to Reuse the Build Process for Another Application

1. **Discover the business, not just the feature request.** Interview the owner/users; document the
   problem, users, constraints, business rules, and desired outcome.
2. **Write the product brief.** State the mission, primary journeys, measurable success criteria,
   and what the product will not do.
3. **Map user journeys and features.** Describe each key flow from entry through success and
   failure states. Separate current scope from later phases.
4. **Choose the architecture from the requirements.** Identify UI, API, business logic, data,
   auth, external services, and trust boundaries. Record why each boundary exists.
5. **Set the data and recovery contract.** Define ownership, validation, access policies,
   migrations, seed data, backups, and restore verification before production data depends on them.
6. **Record the design system.** Capture brand voice, visual principles, shared tokens, accessibility,
   responsive behavior, and reusable components.
7. **Create contributor instructions.** Keep one authoritative project instruction file. Add an
   ordered reading list, implementation rules, escalation points, and definition of done.
8. **Define specialist agents and skills only where useful.** Give agents narrow responsibilities;
   turn recurring high-risk tasks into step-by-step skills.
9. **Write feature specs before substantial implementation.** Include scope, acceptance criteria,
   dependencies, data changes, security, edge cases, and test/browser checks.
10. **Build a thin vertical slice.** Complete one critical user journey end to end before expanding
    into secondary features.
11. **Verify at the right level.** Run focused tests first, then lint and production build; manually
    exercise the actual customer/admin workflow when UI or integrations change.
12. **Update the record as the product changes.** Keep architecture, progress, issues, specs, and
    user/developer manuals aligned with the implementation.
13. **Deploy and verify deliberately.** Check environment configuration, migrations, external
    services, and real production-like journeys; record what was applied and tested.

## Definition of Done Used Here

The repository's feature checklist expects a scoped implementation, passing lint and build,
relevant tests, a browser check for affected user flows, updated progress documentation, and a final
review for security invariants and unrelated changes. Database work has additional migration,
backup, inventory, and remote verification requirements. Documentation-only work does not need a
code build unless the repository defines a documentation test.

In this repository the basic commands are defined by [`package.json`](../package.json):

```text
npm run dev       Start the local development server
npm run test      Run Vitest tests
npm run lint      Run ESLint
npm run build     Create the production build
npm run db:backup Run the database backup script
```

The test configuration includes `src/**/*.test.ts`. Run the focused test files relevant to a
change first, then use the broader checks required by the feature's risk and the project's
definition of done.

## Accuracy Notes Before Reusing These Materials

Repository documentation is useful, but it is not perfectly synchronized. At the time this guide
was written:

- [`project-summary.md`](../.claude/agents/project-summary.md) says the context documents and
  `specs/` do not exist, although both directories and those files are present.
- Some workflow/product context still says there are no checked-in SQL migrations; the repository
  now has `scripts/sql/migrations/` and a database inventory.
- The auth documentation says there is no service-role key, but
  [`serverAdminAuth.ts`](../src/lib/serverAdminAuth.ts) references
  `SUPABASE_SERVICE_ROLE_KEY` and [`.env.example`](../.env.example) lists the variable. This is a
  security-sensitive discrepancy. Confirm the intended policy and inspect the current server-only
  code before copying or changing that pattern; never put a service-role key in client code.

When material conflicts, do not silently choose the convenient interpretation. Check the current
implementation and database artifacts, identify the conflict, and get an explicit architectural
decision where access control or production data is involved. Never copy credentials or production
customer data into a new repository.

## What to Carry Forward

The most reusable part of this build is not its event-specific feature set or exact technology
choices. It is the working method: define the product clearly, document business rules, protect
system boundaries, keep high-risk tasks repeatable, implement in scoped increments, verify real
user journeys, and keep the project record honest about what is built and what remains uncertain.
