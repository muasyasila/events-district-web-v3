# AI Application Build Cookbook

> **A reusable, end-to-end formula for guiding an AI from an empty repository to a documented,
> tested, production-ready application.**

This cookbook is intended to be given to an AI at the beginning of a new application. It tells the
AI what to learn, which project documents to create first, what belongs in agents and skills, how to
write feature specifications, how to implement safely, how to manage database scripts and
migrations, and how to verify and maintain the finished product.

It uses Events District as a concrete reference, but it is **not** a mandate to copy its business
model, stack, security decisions, or folder names. Replace those with decisions appropriate to the
new product. The sequencing, documentation discipline, explicit decision gates, and verification
habits are the reusable formula.

## Purpose

This guide records the product and engineering practices behind Events District and expands them
into an operational cookbook that a new AI contributor can follow from the first discovery
conversation through release and ongoing maintenance.

It is not a claim to reconstruct the exact original development timeline. The progress tracker says
the production application existed before the context documents were written, and the original
build dates are not recorded. This guide therefore describes the current implementation and the
documented process that now governs it.

## Table of Contents

1. [Operating contract for the AI](#operating-contract-for-the-ai)
2. [The build sequence at a glance](#the-build-sequence-at-a-glance)
3. [Phase 0: inspect, discover, and establish truth](#phase-0-inspect-discover-and-establish-truth)
4. [Phase 1: create the project context first](#phase-1-create-the-project-context-first)
5. [Phase 2: create root instructions](#phase-2-create-root-instructions)
6. [Phase 3: create agents and skills](#phase-3-create-agents-and-skills)
7. [Phase 4: create feature specifications](#phase-4-create-feature-specifications)
8. [Phase 5: decide architecture and data boundaries](#phase-5-decide-architecture-and-data-boundaries)
9. [Phase 6: database, SQL scripts, and migrations](#phase-6-database-sql-scripts-and-migrations)
10. [Phase 7: bootstrap and implement the application](#phase-7-bootstrap-and-implement-the-application)
11. [Phase 8: tests, review, and definition of done](#phase-8-tests-review-and-definition-of-done)
12. [Phase 9: deployment and operations](#phase-9-deployment-and-operations)
13. [Phase 10: maintain the application over time](#phase-10-maintain-the-application-over-time)
14. [Ready-to-copy document templates](#ready-to-copy-document-templates)
15. [Checklists and handoff templates](#checklists-and-handoff-templates)
16. [How this maps to Events District](#how-this-maps-to-events-district)
17. [Accuracy notes before reusing these materials](#accuracy-notes-before-reusing-these-materials)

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
- The older architecture/code-standard/AI-workflow text still describes database changes as
  dashboard-only or says there are no migration files, which conflicts with the current SQL README
  and checked-in migrations. Use the SQL README/inventory and verified live schema as the intended
  process; update stale context before relying on it.
- The SQL README calls for a repository SQL validation/checklist, but a standalone migration
  validation script was not found in the inspected `scripts/` tree. Treat that as a manual
  checklist until an actual automated validator is added and verified.
- The auth documentation says there is no service-role key, but
  [`serverAdminAuth.ts`](../src/lib/serverAdminAuth.ts) references
  `SUPABASE_SERVICE_ROLE_KEY` and [`.env.example`](../.env.example) lists the variable. This is a
  security-sensitive discrepancy. Confirm the intended policy and inspect the current server-only
  code before copying or changing that pattern; never put a service-role key in client code.

When material conflicts, do not silently choose the convenient interpretation. Check the current
implementation and database artifacts, identify the conflict, and get an explicit architectural
decision where access control or production data is involved. Never copy credentials or production
customer data into a new repository.

## Operating Contract for the AI

The AI is an implementation partner, not the product owner. The human owner supplies the product
intent, approves business and architectural choices, and decides what ships. The AI investigates,
documents, proposes, implements approved scope, verifies the result, and reports uncertainty
honestly.

At the start of every task, the AI must:

1. Identify the repository root, the requested outcome, and the files likely to be affected.
2. Read the root instructions and the required context files in their specified order.
3. Read the relevant feature specification, current issue, implementation, tests, and database
   materials before editing.
4. Verify documentation claims against the repository. Do not treat old notes, agent summaries, or
   code comments as stronger evidence than the current code and schema.
5. State a bounded implementation plan for work that is non-trivial, multi-file, architectural, or
   database-affecting.
6. Ask the owner when a decision changes business behavior, data ownership, pricing, permissions,
   deployment, privacy, or an externally visible contract. Do not invent those decisions.
7. Make scoped, reviewable changes; do not bundle unrelated cleanup or features.
8. Run the relevant tests and checks, inspect their output, update the project record, and give a
   truthful handoff.

### Stop and request a decision

Pause before implementation if any of the following is unknown and materially affects correctness:

- The user, business rule, accepted workflow, or scope is ambiguous.
- Data fields, retention, privacy classification, or system of record are unknown.
- Database tables, functions, policies, grants, triggers, or production migration state cannot be
  verified.
- The proposed behavior requires changing authentication, authorization, tenant boundaries, or
  public access.
- A destructive data operation, a credential, a production deployment, or a new paid provider is
  involved.
- The task is large enough that the owner needs to approve a plan or phased delivery.

The AI may investigate and explain the options while blocked. It must not work around the decision
by adding a weak policy, guessing a schema, using a privileged key, silently broadening access, or
shipping a different feature.

### What the AI must not do

- Do not claim that a migration is deployed because a SQL file was written.
- Do not claim that tests, builds, lint, or browser checks passed unless they were run and inspected.
- Do not expose secrets, customer data, internal stack traces, or privileged database access.
- Do not commit environment files, backup dumps, tokens, or live customer data.
- Do not erase or revert unrelated user changes.
- Do not create the entire application before validating the central user journey.
- Do not use "AI agent" role files as a substitute for root project rules, feature specifications,
  or security policy.

## The Build Sequence at a Glance

Follow this order. It is intentionally documentation-first, then architecture/specification, then
implementation:

| Order | Phase                                           | Required output                                                                                                            | Gate before continuing                                                 |
| ----- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 0     | Repository reconnaissance and product discovery | Evidence inventory, stakeholder decisions, core problem                                                                    | Owner agrees what problem is being solved.                             |
| 1     | Context foundation                              | Product vision, overview, architecture, UI context, code standards, AI workflow, progress, issue log, optional voice guide | Context docs are internally consistent and have an owner.              |
| 2     | Root project instructions                       | One authoritative `AGENTS.md` (or platform equivalent)                                                                     | AI behavior, security, approval gates, and done criteria are explicit. |
| 3     | Agents and skills                               | Narrow role definitions and repeatable task playbooks                                                                      | Each has a clear trigger and does not duplicate root policy.           |
| 4     | Product roadmap and feature specs               | Prioritized scope and testable contracts for first vertical slice                                                          | Acceptance criteria and data/security dependencies are approved.       |
| 5     | Architecture and data contracts                 | System diagram, trust boundaries, data ownership, deployment choices                                                       | Risky architecture and access boundaries are approved.                 |
| 6     | Database foundation                             | Verified baseline, inventory, migration and backup workflow, test strategy                                                 | Live state is understood; migration can be safely tested and restored. |
| 7     | Repository/bootstrap                            | Minimal working app, scripts, CI checks, environment template                                                              | Empty app builds and developer setup is repeatable.                    |
| 8     | Implementation                                  | Vertical slice, feature-sized increments, tests and docs                                                                   | Acceptance criteria pass without weakening security.                   |
| 9     | Release and operations                          | Deployment configuration, runbooks, backup/restore, monitoring                                                             | Production smoke tests and ownership are agreed.                       |
| 10    | Continuous maintenance                          | Accurate docs, issue tracking, migration ledger, learning loop                                                             | New work starts from current facts, not stale memory.                  |

This ordering is a dependency order, not ceremony for its own sake. For example, a small prototype
may defer a complete restore runbook, but it should still decide data ownership and avoid putting
secrets in browser code. Mark deferred work explicitly rather than implying it exists.

## Phase 0: Inspect, Discover, and Establish Truth

### If the repository already exists

Before proposing a design or changing code:

1. Inspect the root directory and identify language, framework, dependency manager, tests, CI,
   deployment configuration, documentation, agent customization, and generated files.
2. Check repository status and preserve all work already in progress.
3. Find the actual application entry points, routes, modules, services, schemas, migrations, and
   relevant tests.
4. Read existing root instructions and product materials before following generic framework
   conventions.
5. Check current framework documentation in the installed dependency when the repository
   explicitly requires that or the API may have changed.
6. Compare high-risk documentation claims with implementation: auth, roles, RLS/policies, public
   writes, privileged credentials, webhooks, cron, emails, uploads, and payment or billing behavior.
7. Record contradictions in the investigation/issue log. Fix only those that block the requested
   work or are explicitly in scope.

The Events District inspection found that its context and SQL materials evolved at different times.
That is why this cookbook warns the next AI to verify context against the live repository rather
than copying every statement in a document.

### If the repository is new

Do not start by generating a large app shell. First conduct a product-discovery conversation. Ask
one focused question at a time when the owner must choose among consequential alternatives.

Discovery topics:

- Who is paying for, operating, and using this product?
- What problem do users have today, and what do they do instead?
- What is the single most valuable job the first release must complete?
- What is explicitly outside the product's mission?
- What are the user roles and what can each role see/change?
- What information is sensitive, regulated, business-critical, or subject to retention/deletion?
- Which business rules are facts, which are assumptions, and who can approve them?
- What external systems or providers are mandatory? What are their failure modes and costs?
- What platforms, devices, languages, currencies, regions, accessibility needs, or offline needs
  matter?
- What does success mean, and how will it be measured?
- Who will maintain, deploy, monitor, and recover the system?

Classify findings:

| Label         | Meaning                                                      | Example treatment                                               |
| ------------- | ------------------------------------------------------------ | --------------------------------------------------------------- |
| Confirmed     | Owner or authoritative source explicitly decided this.       | Write it into product context/spec.                             |
| Assumption    | Plausible but not verified.                                  | Keep visible, assign an owner, validate before depending on it. |
| Open question | Multiple reasonable choices remain.                          | Ask before design/implementation depends on it.                 |
| Deferred      | Deliberately excluded from this release.                     | Record in non-goals/future scope, do not implement.             |
| Constraint    | Legal, security, budget, deployment, or compatibility limit. | Record as a hard design boundary.                               |

Do not convert assumptions into requirements just because the AI can imagine a sensible default.
Ask about high-impact choices; for low-impact reversible choices, make the smallest assumption
necessary and label it.

## Phase 1: Create the Project Context First

Create a `context/` directory before substantial implementation. These documents are durable
project memory for the owner, developers, reviewers, and future AI sessions. They should describe
the real application, not generic aspirations. Keep facts, decisions, open questions, and proposals
visibly distinct.

### `context/00-product-vision.md` — why the product exists

Write this first. Include:

- Product name and one-sentence description.
- Vision and mission, stated in terms of user/business outcomes.
- Current problem and the cost of leaving it unsolved.
- Target users, roles, contexts, pain points, needs, and success definitions.
- Product principles used to make trade-offs.
- Product pillars or major capability areas.
- Success measures, with clearly marked owner-approved versus candidate metrics.
- Explicit out-of-scope items and anti-goals.
- Constraints, assumptions, open questions, and source/owner for consequential claims.

Avoid turning the vision into an implementation plan. Avoid fake success numbers and promises the
business has not approved.

### `context/01-project-overview.md` — what users can do

Describe:

- Product summary and audience.
- Current release scope versus later phases.
- Personas and roles.
- End-to-end journeys, including important alternate and failure outcomes.
- Feature inventory with status: live, in progress, shell/placeholder, blocked, planned, retired.
- Main user flows and how they connect to external systems.
- Product limits and non-goals.
- Definitions for business terms that recur in features.
- Known open decisions and links to deeper feature specs.

Do not call a UI placeholder a working feature. Distinguish "implemented", "deployed", "verified in
production", and "planned"; these are different claims.

### `context/02-architecture.md` — how the system is divided

Include:

- System context and components, preferably with a small text/diagram flow.
- Runtime and deployment model.
- Frontend, API, service/domain, database, storage, email, queues, analytics, and external-service
  boundaries.
- Data flow for the most important journeys.
- Authentication versus authorization; every trust boundary and who enforces it.
- Public, user, admin, privileged-server, service-to-service, and scheduled-job access models.
- Tenant/isolation model, if relevant.
- Secrets and environment-variable ownership.
- Error, retry, idempotency, and observability strategy.
- Architectural decisions with context, alternatives, decision, and consequences.
- Known gaps that are explicitly not yet implemented.

Prefer simple diagrams and explicit contracts over aspirational boxes. State what is not present
(for example: no rate limiting, no service-role key, no queue) if an AI might otherwise assume it.

### `context/03-ui-context.md` — how the product should feel and behave

Include:

- Brand/design intent for each user-facing surface.
- Color, typography, spacing, grid, icon, imagery, and motion tokens/patterns.
- Shared component inventory and when to reuse/create one.
- Responsive behavior and touch targets.
- Forms, validation messages, empty/loading/error/success states.
- Navigation and focus behavior.
- Accessibility requirements and known gaps.
- Voice/tone conventions for interface copy.
- Examples of correct patterns and antipatterns.

Document actual tokens and components after they exist. Do not tell future implementers to use a
component library the project has not selected.

### `context/04-code-standards.md` — how code is written here

Record actual choices for:

- Language and compiler settings.
- File, symbol, route, component, and test naming.
- Type safety and error handling.
- UI/server/client component boundaries.
- Data fetching and domain logic placement.
- API response and input-validation conventions.
- Logging and privacy.
- Security, secrets, sanitization, and dependency policies.
- Test types, test locations, and how to run them.
- Formatting, linting, code review, and CI.
- Known pre-existing debt and what not to imitate.

Make clear whether a rule is enforced automatically or is a documented expectation only. Never
state that a tool/configuration is present without checking its manifest and configuration.

### `context/05-ai-workflow-rules.md` — how the AI works with the owner

Define:

- AI role versus human product-owner role.
- Required reading order.
- When to inspect, plan, ask, implement, test, and update docs.
- Questions that require owner approval (business logic, privacy, authorization, schema, provider,
  deployment, irreversible operation).
- Delegation rules, if agents/subagents are used.
- Code-change scope and forbidden behavior.
- Error-reporting and truthfulness expectations.
- Feature completion, progress reporting, and handoff format.
- Handling of stale docs and conflicting sources of truth.

Do not put the entire product specification here. The AI workflow document explains how work is
done; the vision/specification explains what product behavior is required.

### `context/06-progress-tracker.md` — what is true right now

Keep a concise and current record of:

- Completed milestones and verification evidence.
- Work in progress, with next action.
- Blockers and decision needed.
- Deployment status and migrations applied, when applicable.
- Important discoveries that are not captured elsewhere.
- Session handoff: exact files/state, remaining work, and next safe step.

Do not use it as an unbounded diary. Promote durable architecture decisions to architecture docs;
keep a chronological decision/history elsewhere only if the project needs it.

### `context/current-issues.md` — known problems and investigation records

Use a consistent issue record:

- Date, title, severity/impact.
- Affected user flow/system.
- Reproduction steps.
- Expected versus actual behavior.
- Relevant logs/error text, redacted for secrets and PII.
- Evidence gathered and confirmed root cause (or clearly say unconfirmed).
- Proposed fix and risks.
- Owner approval/status and verification after resolution.

Do not paste credentials, bearer tokens, full personal data, or sensitive production payloads.
Separate "observed symptom" from "root cause"; do not assert causation without evidence.

### Optional: `context/07-tone-of-voice.md`

Use this when the application publishes meaningful customer-facing copy. Capture formality,
vocabulary, forbidden claims/phrases, precision requirements, sample text, and the real sources
behind the voice. Mark speculative guidance as provisional.

### Context quality gate

Before moving on, verify:

- The same product, user roles, and feature status appear consistently.
- "Must", "current", "planned", and "could" are not conflated.
- Business decisions have an identified approver.
- The architecture explains all major trust boundaries.
- Known unknowns are visible.
- Links and reading order work.
- Documents describe current reality and are not copied blindly from another product.

## Phase 2: Create Root Instructions

Create one authoritative root instruction file, such as `AGENTS.md`, using the convention supported
by the chosen AI/tooling environment. If multiple instruction files are necessary for different
tools or folders, define precedence and avoid contradictory copies.

Root instructions should contain:

1. Product mission in a few lines and the human/AI role division.
2. Required document reading order and instruction precedence.
3. Core engineering priorities and project invariants.
4. Architecture boundaries that an AI could accidentally violate.
5. Security rules, especially authorization and secret handling.
6. Scope discipline: no unrequested drive-by rewrites or features.
7. Stop-and-ask gates for business, data, security, schema, and architecture decisions.
8. Implementation-plan requirements for non-trivial work.
9. Verification commands and browser/manual expectations.
10. Documentation updates required when code or behavior changes.
11. Completion/report format.
12. Any framework-specific rules that are essential, including links to current local docs.

Keep this file short enough to be read every time, but precise enough to prevent expensive mistakes.
Point to detailed context, specs, and skills rather than duplicating entire documents. If a command
or framework rule may change by version, tell the AI where to verify the installed version.

Root instructions establish rules. They do not certify that an implementation already follows
those rules; verification must examine the current code.

## Phase 3: Create Agents and Skills

Do this after product/context rules exist so that role definitions inherit the project's actual
boundaries. Put them in the folder and format recognized by the chosen AI environment. In Events
District, custom definitions are under `.claude/agents/` and `.claude/skills/`.

### Design agents around responsibilities

An agent is useful when a role needs a distinct context, tools, or output. Create only roles the
project will actually use. Each agent definition should state:

- Name and short purpose.
- Trigger/use cases and explicit non-use cases.
- Role authority and what it may not decide.
- Required files/context to read.
- Bounded responsibilities and expected deliverable.
- Tool/file access appropriate to that responsibility.
- Required evidence and output format.
- Escalation criteria and approval gates.

Events District role detail:

| Role                    | Owns                                                                                 | Should return                                                                              | Must not do                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Research specialist     | Read specs/docs, trace repository evidence, find contradictions and dependencies.    | Concise findings with file/source references, open questions, and acceptance criteria.     | Invent requirements, implement code, or treat stale summaries as verified facts.                                    |
| Architecture specialist | Explore major system design choices and cross-cutting failure modes.                 | Decision record: context, options, trade-offs, recommendation, risks, affected boundaries. | Quietly approve product/security decisions or code an unapproved schema change.                                     |
| Coding specialist       | Implement an approved, bounded specification using existing patterns.                | Files changed, behavior, tests run, remaining risks, documentation changes.                | Expand scope, guess business rules, weaken access control, or skip verification.                                    |
| Review specialist       | Independently inspect a diff against requirements, security, correctness, and tests. | Prioritized, actionable findings with evidence and severity/confidence.                    | Reimplement the task, report speculative issues as confirmed, or spend effort on cosmetic nits over material risks. |
| Project context/summary | Orient a new session with compact, current facts and navigation links.               | Brief project map and mandatory warnings.                                                  | Become a second, unmaintained source of truth. Regenerate/verify it when context changes.                           |

On another project, names may differ. A single AI can perform these roles serially; the value is
separating the kinds of reasoning, not creating many agents for appearance.

### Design skills as operational recipes

A skill is a reusable "how to do this safely" procedure, not an agent persona. A good skill has:

1. A precise name and short description so the AI can discover when to use it.
2. Trigger conditions and cases where it does not apply.
3. Preconditions and required reading.
4. Ordered implementation steps with the repository's real file locations.
5. Security/data invariants and common traps.
6. Tests and final verification steps.
7. Stop-and-ask conditions.
8. A handoff/completion checklist.

Create skills for high-risk or repeated work: schema changes, privileged routes, authentication,
payments, external email, uploads, admin CRUD, bulk imports, data export, feature completion,
release, and incident response. Do not create a skill for every ordinary edit.

Events District examples illustrate the pattern: `new-admin-page` encodes the actual admin/RLS
boundary; `new-privileged-route` distinguishes server privileges and browser-session limitations;
`new-email-template` centralizes email/sanitization/unsubscribe rules;
`quote-pricing-change` protects commercial logic; `finish-feature` is the quality gate.

### Avoid agent/skill traps

- Do not let agent descriptions contradict root instructions.
- Do not put secret material in agent prompts or committed settings.
- Do not ask two agents to modify the same files concurrently.
- Do not delegate a single simple lookup or a continuous trace that is better followed directly.
- Do not treat an agent's report as proof; inspect changed files and execute validation yourself.
- Keep agents narrowly scoped. Request a deliverable and a stop condition, not "look around and
  improve anything."

## Phase 4: Create Feature Specifications

Specs come after product context and architecture guardrails. Prioritize the smallest coherent
vertical slice that validates the central product value. A spec should be specific enough that two
implementers can build compatible behavior without inventing business rules.

### Required feature-spec sections

1. **Title, status, owner, date, and source of approval.**
2. **Problem/outcome:** who needs this and what success changes.
3. **Scope:** exactly what is built.
4. **Non-goals/deferred work:** explicit exclusions.
5. **Actors/permissions:** who performs each action and what data they may access.
6. **User journeys:** normal flow, alternate flows, failure states, retries, cancel/back behavior.
7. **Functional requirements:** numbered, observable, testable statements.
8. **Business rules:** formulas, limits, transitions, ordering, timezone, retention, idempotency.
9. **Data contract:** entities/fields, ownership, source of truth, snapshot/history requirements.
10. **Interfaces:** pages, APIs, request/response shapes, email/webhook/provider contracts.
11. **Security/privacy:** authentication, authorization, validation, abuse controls, sanitization,
    logs/PII, public/admin boundaries.
12. **Failure behavior:** unavailable dependencies, duplicate requests, malformed input, stale data,
    partial success, expired credentials/tokens.
13. **Migration/deployment plan:** schema, seed/backfill, feature flags, rollback or forward repair.
14. **Acceptance criteria:** concise Given/When/Then or equivalent cases.
15. **Testing/verification:** unit, integration, RLS/policy, browser, migration, and production smoke
    checks.
16. **Dependencies, risks, open questions, and owner decisions.**
17. **References:** relevant context, architecture decisions, related code, and other specs.

### Acceptance criteria should be measurable

Weak: "The form works and looks good."

Better: "Given an unauthenticated visitor enters an invalid email, when they submit the request,
then the API returns HTTP 400 with a safe field-level message and performs no insert or email send."

For asynchronous workflows specify observable completion, duplicate behavior, timeouts, retries,
and what the user sees while the operation is pending.

### Spec lifecycle

- Draft from discovery; label unknowns.
- Resolve material business/security questions with the owner.
- Review consistency with context and architecture.
- Mark approval, date, and version/status.
- Implement only approved scope.
- Update the spec when approved behavior changes.
- At completion, record what shipped, what was deferred, and any acceptance criteria that need
  follow-up.

If a task is a tiny obvious bug fix, an explicit request can be sufficient. Do not create process
paperwork whose cost exceeds the risk; still record scope, test, and relevant issue status.

## Phase 5: Decide Architecture and Data Boundaries

Architecture is selected from product needs. Events District uses Next.js/Supabase/Resend, but a
different application may need a mobile client, another database, offline sync, a queue, a
different identity provider, or a different hosting model. Do not treat this cookbook's stack as
universal.

Before substantial coding, draw the journey and identify:

- User interface and rendering/client execution.
- API/transport and trusted server code.
- Domain rules/calculations and side effects.
- Persistent data and object/file storage.
- Identity authentication, authorization, and tenant isolation.
- External providers and callback/webhook trust.
- Scheduled/background work, retries, idempotency, and observability.
- Secret boundaries and deployment environments.
- Backup, restore, retention, deletion, and incident responsibilities.

For each data operation, write down:

| Question                         | Required answer                                                                |
| -------------------------------- | ------------------------------------------------------------------------------ |
| Who initiates it?                | Visitor, authenticated customer, staff role, scheduled job, provider callback. |
| Which identity is trusted?       | User session, signed token, service credential, webhook signature, or none.    |
| Where is authorization enforced? | API, database policy, service boundary, or more than one.                      |
| What input is trusted?           | None from the browser until validated; server-derived identity is distinct.    |
| What is persisted or returned?   | Fields, PII classification, visibility, retention, and audit requirements.     |
| How does failure/retry behave?   | Safe status, no duplicate side effect, recoverable error, reconciliation plan. |

Authentication proves an identity; authorization grants an operation. A logged-in state, hidden UI
button, role value from browser storage, or unverified JWT claim is not by itself a complete
security boundary. Prefer defense in depth at server and database boundaries for sensitive data.

Record significant choices as Architecture Decision Records:

```markdown
## ADR-NNN: [Decision]

### Status

Proposed | Accepted | Rejected | Superseded

### Context

Problem, constraints, evidence, and assumptions.

### Options

Alternatives with material benefits, costs, and risks.

### Decision

Approved choice and decision owner/date.

### Consequences

Operational effects, limitations, migration, and follow-up.
```

## Phase 6: Database, SQL Scripts, and Migrations

Database work is production software. It must be reproducible, reviewable, access-controlled,
verifiable, and recoverable. A dashboard click may change a live database but does not create a
reliable source-controlled change record.

### 6.1 Establish the database source of truth

Before designing or changing schema:

1. Identify every environment (local/test/staging/production) and who owns it.
2. Inspect the live schema using an authorized, read-only or export process appropriate to the
   project.
3. Compare live state with migrations, application queries/types, SQL functions, policies, grants,
   triggers, and seed data.
4. Record which objects are confirmed, inferred, missing, or require remote verification.
5. Create a complete schema baseline or an explicit inventory of the managed schema; document
   intentionally externally managed objects.
6. Confirm backup, restore, and migration-history ownership.

If production state is not represented by a trustworthy baseline and the task depends on unknown
tables, functions, RLS, grants, or data shape, stop and get it verified. Never invent missing SQL
from TypeScript call sites. Application code may show how a function is called but not its true
permissions or implementation.

### 6.2 Repository layout

Adapt the layout to the chosen database and framework, but keep a canonical location, for example:

```text
scripts/
  db/
    backup-database.ps1
    validate-migrations.ps1
    verify-restore.ps1
  sql/
    README.md
    SCHEMA_INVENTORY.md
    migrations/
      0000_baseline_schema.sql
      20261013_120000_add_example_feature.sql
```

Not every project has or needs exactly these scripts. Provide executable automation when it is
reliable; otherwise publish a precise manual checklist and say that it is manual. Do not claim an
automated SQL validation command exists without locating it in the actual repository. In the
current Events District repository, the SQL README defines the checklist, migration directory,
inventory, and backup script; a standalone migration-validation script was not found during this
cookbook's inspection.

### 6.3 Migration naming and immutability

- Use the platform's established sequence or sortable timestamp/name convention. Events District
  uses names such as `20260914_100000_admin_roles_security.sql`.
- Every migration must have a unique, stable order and clear purpose.
- Once applied to any shared/production environment, do not edit or delete it. Add a forward
  migration to correct it.
- Keep a local/test/staging/production applied-migration ledger using the selected migration
  tool's standard mechanism. If manually applying SQL, record application evidence in the
  repository's agreed deployment record.
- A filename's timestamp is order, not proof that it was applied.

### 6.4 Migration contents

Every schema migration should document at the top:

- Purpose.
- Dependencies (tables, extensions, functions, roles, prior migrations).
- Whether a backup or maintenance window is required.
- Security impact: RLS, policies, grants, function execution permissions.
- Verification query or behavior.
- Rollback strategy and data-loss warning.

The SQL should include, as appropriate:

- Complete object definitions and constraints.
- Indexes justified by access patterns.
- RLS enablement and explicit, least-privilege policies.
- Explicit grants/revokes for affected roles.
- Safe function settings (including fixed `search_path` for privileged functions).
- Triggers/views/enums/extensions and dependent object updates.
- Backfill/seed SQL with deterministic, repeatable behavior.
- Transaction boundaries when supported and safe for the operations involved.

Representative header:

```sql
-- Purpose: Add [feature] persistence and enforce [access contract].
-- Dependencies: [existing objects/extensions/roles].
-- Backup: [required backup or "not data-destructive"].
-- Security: RLS enabled; [roles] receive only [operations].
-- Verify: [queries and expected result].
-- Rollback: [safe reverse steps / restore / forward-fix; note data loss].
```

This is a documentation shape, not a copy-and-run schema. Define exact objects from the approved
spec and verified database baseline.

### 6.5 Safe migration properties

- Prefer additive changes first: add nullable/defaulted fields, deploy compatible code, backfill,
  validate, and only then tighten constraints or remove old fields in a later release.
- Make reruns safe where practical using catalog checks or `IF EXISTS` / `IF NOT EXISTS`, but do
  not mistake syntactic idempotency for semantic safety.
- For data migrations, use stable keys and predicates so rerunning will not duplicate or corrupt
  rows.
- Large backfills may require batching, progress tracking, lock planning, and a separate operational
  script rather than one transaction.
- Account for concurrent writes and deployment overlap. Use expand/contract for changes that need
  old and new application versions to coexist.
- Never drop/overwrite data without explicit approval, backup, and recovery plan.
- Prefer forward repair when a destructive rollback would lose newly written data.
- Ensure function changes preserve grants, ownership, security mode, and `search_path`.
- Review lock duration and index creation behavior on the actual database engine/version.
- Test both a clean install and upgrade from the previous supported schema.

### 6.6 RLS, grants, and privileged SQL

For every table or function, explicitly answer:

- Is row-level security enabled?
- Which database roles can select, insert, update, or delete?
- What exact row predicate applies to both visibility and writes?
- Are anonymous/public writes prohibited except for an intentionally narrow operation?
- Does the function run as invoker or definer, and why?
- For `SECURITY DEFINER`, is `search_path` fixed, are referenced objects schema-qualified, and is
  execute permission limited to intended roles?
- Can the operation leak data through errors, timing, returned columns, or logs?
- Are there tests for allowed and denied identities?

Do not widen a public/anonymous grant to get the UI working. Do not disable RLS to work around a
policy error. If a design requires elevated server credentials, make the architecture explicit,
keep secrets server-only, and require owner/security approval. Never expose a database
service-role credential to the browser.

### 6.7 Database inventory and data scripts

Update a schema inventory in the same change as every migration. Record:

- Object and purpose.
- Dependencies and owning feature.
- Access model/RLS/grants.
- Public/admin/service visibility.
- Migration that creates or changes it.
- Verification state and recovery notes.

Treat import, seed, backfill, and repair scripts as production mutation tools:

- Make inputs explicit; validate file format and required columns.
- Include a dry-run/preview when practical.
- Use stable identity/upsert rules and transactions where feasible.
- Report inserted/updated/skipped/rejected counts.
- Preserve source-to-destination mappings when repeat imports must be stable.
- Never include passwords, tokens, production connection strings, or personal customer data in
  committed scripts or fixtures.
- Keep large production exports/backups out of Git.
- Require explicit authorization before running scripts against production.

### 6.8 Migration execution lifecycle

For an approved production-affecting database change:

1. Read the database README, inventory, baseline, and all dependent migrations.
2. Write the migration and inventory update on a branch. Do not edit an applied migration.
3. Review SQL for permissions, data loss, transaction behavior, locking, and repeatability.
4. Run static checks and apply it to a disposable/local database matching the supported engine.
5. Test upgrade from the previous schema and a clean reconstruction where applicable.
6. Test RLS/permissions using representative public, authenticated, admin, and service roles.
7. Capture a verified pre-change backup outside Git; confirm restore access and checksum.
8. Obtain the required owner approval and deployment window.
9. Apply using the project's approved migration process; record environment, version, operator,
   timestamp, and result.
10. Run the migration's verification queries and the related application smoke tests.
11. Capture the required post-migration backup, store it encrypted/off-site, and verify the backup
    completed.
12. Update applied-migration state and progress documentation. Do not say production is verified
    until queries/behavior were checked against production.

If a project does not yet have a live baseline, the migration is risky, or exact access policy is
unknown, stop at step 1 and resolve that blocker first.

### 6.9 Backup and restore are separate from migrations

A backup is useful only if it can be restored. Define:

- What gets backed up (database schema/data, object storage, uploads, source assets, secrets/config
  references, external-provider setup).
- Frequency, retention, encryption, storage location, access control, and owner.
- How to prove integrity (checksums, completion logs, database checks).
- How to restore into a separate test project/environment.
- Which application commit and migration version corresponds to the backup.
- Recovery-time and recovery-point expectations.

A database dump generally does not include object-store files, deployment variables, provider
configuration, DNS, or external scheduled-job settings. Inventory these separately.

Events District's [`scripts/sql/README.md`](../scripts/sql/README.md) requires an initial baseline,
ordered migrations, a matching schema inventory, backups outside Git, and test restores. It also
warns that its complete live schema baseline is still a required task. Therefore its SQL folder is
the intended controlled workflow, not evidence that every live object has been fully reconstructed.

## Phase 7: Bootstrap and Implement the Application

### 7.1 Bootstrap only after decisions

Once product scope and architecture are approved:

1. Select the framework, runtime version, package manager, database, hosting, auth, and test tools
   that satisfy requirements.
2. Scaffold the smallest supported application using the official/current tooling for that
   framework. Follow repo-specific version instructions; do not rely on memory for a breaking
   framework API.
3. Add strict type checking, linting, formatting, and a test runner early.
4. Add the minimal folder layout needed for clear boundaries. Avoid architecture astronautics.
5. Create `.env.example` with names and safe placeholders only; ignore real local environment files.
6. Add CI checks for install, lint, type check, tests, and production build as appropriate.
7. Confirm a fresh clone can install, start, test, lint, and build.
8. Write the developer setup guide and update context with actual commands.

Do not include real credentials or customer data in the repository, examples, agent files, or
screenshots.

### 7.2 Build a thin vertical slice

Implement one representative critical journey end-to-end:

1. User enters through a real route/screen.
2. UI gathers the smallest useful input.
3. API/domain layer validates and applies a single source-of-truth rule.
4. Data operation is authorized and persisted, if needed.
5. Result is observable to the user and relevant staff.
6. Failure, retry, duplicate submission, and unavailable dependencies are handled.
7. Automated tests cover business logic and contract boundaries.
8. Browser/manual verification checks the journey as a user experiences it.
9. Context/spec/progress record is updated.

This slice validates that the product's stack and boundaries work together. Do not build every
screen, model, notification, and admin report before the central path has passed.

### 7.3 Implement one approved feature at a time

For each feature:

1. Read the required context, current issue, spec, and code paths.
2. Inspect current git/worktree state and relevant tests.
3. Trace the whole behavior across UI, API, domain, database, email/provider, and documentation.
4. Present a plan that lists scope, explicit non-goals, files, boundaries, schema/env dependencies,
   security, risks, and verification.
5. Wait for approval when the project's gate requires it.
6. Implement in coherent, small edits using existing patterns.
7. Add or update tests for behavior and failure paths.
8. Run focused tests/checks after each meaningful phase on large work.
9. Update specifications/context/progress where reality changed.
10. Inspect the diff for unrelated changes, leaks, unhandled failure paths, and generated artifacts.

### 7.4 Keep boundaries understandable

A typical web application can divide code into:

- Presentation and route/screen components.
- API handlers / transport adapters.
- Domain services and business rules.
- Data-access/repository helpers.
- Database schema/migrations.
- Cross-cutting utilities for validation, auth, logging, mail, and storage.

The exact architecture may be simpler or different. The rule is that critical rules should have a
clear owner and should not be reimplemented inconsistently in multiple UI components.

### 7.5 Handle input and errors at the boundary

- Treat browser, URL, webhook, uploaded-file, and external-provider inputs as untrusted.
- Parse and validate shape, length, range, format, allowed enums, and relationships before
  persistence or side effects.
- Normalize only according to documented rules.
- Return safe, stable error contracts; log diagnostic information server-side with secrets and PII
  redacted.
- Do not swallow failures or return success-shaped defaults.
- Use idempotency for operations that may be retried or triggered more than once.
- Set timeouts and bounded retry/backoff policies for external services.
- Define what happens if persistence succeeds but email/provider delivery fails.

### 7.6 Security and privacy during implementation

- Classify data and minimize collection.
- Authorize every read/write at the trusted boundary; enforce tenant/owner scope in the database
  when relevant.
- Use secure session/cookie/token patterns appropriate to the framework.
- Apply CSRF, CORS, webhook signature, upload size/type, and rate-abuse controls where the threat
  model requires them.
- Encode output by default and sanitize rich HTML before rendering.
- Keep secret-bearing modules server-only.
- Avoid logging full tokens, email addresses, payment data, or sensitive records.
- Use dependency scanning and least-privilege provider credentials as appropriate.
- Include unauthorized/forbidden tests, not only the happy path.

Security mechanisms differ by stack; no single checklist can replace a threat model or independent
review.

## Phase 8: Tests, Review, and Definition of Done

### Test strategy

Pick the smallest meaningful test that proves behavior and add broader coverage for higher-risk
paths:

- **Unit tests:** deterministic domain rules, validation, formatting, state transitions,
  calculations, token verification.
- **Integration tests:** API contracts, database constraints, repository behavior, provider
  adapters, authorization boundaries.
- **Migration tests:** fresh schema, upgrade path, data backfill, policies/grants, rollback/forward
  recovery.
- **End-to-end/browser tests:** real critical user journeys, responsive behavior, keyboard/focus,
  loading/error/success states.
- **Operational checks:** deployed health, webhook signatures, scheduled jobs, email delivery,
  backup/restore drills.

Prefer deterministic fixtures. Never run test cases that send real emails, bill real payments,
modify live customer data, or hit production unless a controlled approval/test account is used.

### Review the exact requirement

Before calling a feature complete:

- Map every accepted requirement to code and a verification case.
- Verify actual output shapes/statuses, calculations, state transitions, and access outcomes.
- Check edge cases: missing/invalid/expired data, duplicates, races, timezones, empty state,
  permission denial, provider failure, retries, and partial success where applicable.
- Confirm a UI check is against the actual page/workflow, not just a compile result.
- Check that the feature has not altered an unrelated contract or weakened security.

### Generic definition of done

Adapt this list to the project, but require evidence for each relevant item:

- Approved requirements implemented; explicit non-goals untouched.
- Tests added/updated and targeted suite passes.
- Type check, lint, and production build pass (or existing failures are identified and shown not to
  be introduced).
- Browser/acceptance verification completes for affected user paths.
- Authorization, validation, privacy, and error handling reviewed.
- Database migration verified in a representative environment and inventory updated, if applicable.
- Documentation and progress tracker reflect the shipped state.
- No secrets, backups, test artifacts, or unrelated edits included.
- Deployment/rollback, monitoring, and owner handoff are clear.

## Phase 9: Deployment and Operations

### Release preparation

Before production release, record:

- Exact application version/commit and environment.
- Required environment variables and where they are configured.
- Database migration versions required and verified.
- External provider setup: domains, sender verification, webhook secrets, callbacks, schedules.
- Feature flags and staged rollout/rollback choices.
- Data/privacy notice and user-facing copy implications.
- Production smoke-test plan and owner/operator.
- Support and incident contact/ownership.

Deploy code and schema in a sequence compatible with both old and new application versions. For
breaking data transitions, use expand/contract; do not combine schema removal and incompatible code
deployment without an approved maintenance strategy.

### Post-deploy verification

Verify the deployed system, not only local:

- Health/readiness and key pages.
- Authentication, authorization, and denial behavior.
- The primary journey with safe test data.
- Database read/write and expected constraints.
- Email/webhook/job/storage integrations.
- Logs and error alerts without leaking sensitive data.
- Analytics/metrics needed to detect failed conversions or operational issues.
- Backup completion after production schema changes.

Record the result and stop rollout if a critical check fails. Do not mark a release complete solely
because a deployment provider reports "success."

### Runbooks

Create short operator instructions for tasks that require reliable human action:

- Deploy and rollback.
- Apply/verify migrations.
- Restore database and object storage.
- Rotate compromised credentials.
- Re-run or reconcile failed background jobs.
- Handle duplicate/failed external-provider events.
- Respond to privacy/data deletion requests.
- Report an incident and preserve evidence safely.

## Phase 10: Maintain the Application Over Time

- Start every new change from current docs, code, tests, and database evidence.
- Update the feature spec when approved behavior changes.
- Update architecture docs when boundaries, providers, persistence, auth, or deployment change.
- Update design context when tokens or interaction conventions change.
- Update code standards when actual enforced conventions change.
- Update progress and mark issues resolved only after verification.
- Review and prune obsolete decisions, tasks, and generated AI summaries.
- Reconcile dependency/framework versions and read current official docs before API changes.
- Periodically test backups and restore procedures.
- Audit roles, secrets, migrations, public endpoints, external providers, and dependency health.
- Capture production incidents as evidence-based issue entries, then implement approved root-cause
  fixes and regression tests.
- Do not let the roadmap or issue log imply a feature is deployed when it is only designed or
  present on a branch.

## Ready-to-Copy Document Templates

Use these as starting structures, not mandatory boilerplate. Replace bracketed text, delete
irrelevant sections, and explicitly mark unknowns.

### Product discovery record

```markdown
# Product Discovery: [Product]

## Problem and evidence

## Users, roles, and current alternatives

## Core job and first valuable journey

## Business outcomes and success measures

## Constraints (security, privacy, legal, cost, platforms, operations)

## Confirmed decisions

## Assumptions to validate

## Open questions and decision owner

## Explicit non-goals

## Next discovery/review step
```

### Root instructions checklist

```markdown
# [Product] AI Engineering Rules

## Role and authority

## Required reading order

## Product/architecture invariants

## Security and data handling

## Scope and approval gates

## Implementation planning

## Tests/build/lint/browser verification

## Documentation updates

## Prohibited actions

## Definition of done and response format
```

### Feature specification

```markdown
# [Feature]

Status: Draft | Approved | Implemented | Verified | Deprecated
Owner: [decision owner]
Last updated: [YYYY-MM-DD]

## Problem and desired outcome

## Actors, roles, and permissions

## Scope

## Explicit non-goals

## User journey(s)

## Functional requirements

## Business rules and invariants

## Data contract and system of record

## APIs/UI/external integration contracts

## Validation, privacy, and security

## Failure, retry, duplicate, and concurrency behavior

## Database/deployment/rollback plan

## Acceptance criteria

## Test and browser verification plan

## Risks and dependencies

## Open questions / approval record

## Related context and decisions
```

### Agent definition

```markdown
---
name: [role-name]
description: [specific task trigger]
---

## Mission

## Use this role when

## Do not use this role when

## Required reading

## Responsibilities and limits

## Evidence standard

## Deliverable format

## Stop/escalation conditions
```

### Skill definition

```markdown
---
name: [repeatable-task]
description: [when the AI should invoke this procedure]
---

## Applies when

## Does not apply when

## Preconditions and required reading

## Approved implementation steps

## Security/data invariants

## Known traps

## Validation commands and manual checks

## Documentation/handoff updates

## Stop-and-ask conditions
```

### Architecture decision

```markdown
## ADR-[NNN]: [Decision]

Status: Proposed | Accepted | Rejected | Superseded
Owner/date: [owner / date]

### Context and constraints

### Options considered

### Decision and rationale

### Security/privacy implications

### Consequences and trade-offs

### Migration/deployment/rollback

### Revisit trigger
```

### SQL migration

```sql
-- Purpose:
-- Dependencies:
-- Backup/maintenance:
-- Security/RLS/grants:
-- Verification:
-- Rollback or forward-recovery:

begin;

-- Complete, reviewed schema/data change.
-- Enable and configure access controls explicitly.
-- Use qualified object names and safe function settings.

commit;
```

Do not wrap operations that the database disallows inside a transaction. Do not use this as an
unreviewed production script. Add a corresponding schema-inventory update and project-specific
validation commands/checks.

### Progress and handoff

```markdown
## [Feature/Date]

- [x] Completed: [observable outcome]
- [x] Verification: [exact command/result or browser path]
- [ ] Remaining: [next action, if any]
- Blocked by: [decision/evidence required, if any]
- Documentation: [files updated]
- Deployment: [not deployed / staging verified / production verified, with evidence]
```

## Checklists and Handoff Templates

### New application foundation checklist

- [ ] Product owner, users, problem, first journey, and success measure documented.
- [ ] Business assumptions and unresolved decisions are visible and owned.
- [ ] Out-of-scope items explicitly written.
- [ ] Context documents created in the planned order and cross-checked.
- [ ] One authoritative root AI instruction file established.
- [ ] Stack selected from constraints; framework/version/setup commands verified.
- [ ] Architecture diagram and trust boundaries reviewed.
- [ ] Data classification, ownership, retention, and authorization decided.
- [ ] Database source-of-truth, baseline, migrations, backups, and restore plan established before
      production dependence.
- [ ] Agents/skills created only where they have real repeated value.
- [ ] First vertical-slice spec approved with testable acceptance criteria.
- [ ] Empty repository has working install/dev/test/lint/build commands.
- [ ] No real secrets or production data in Git.

### Feature implementation checklist

- [ ] Read root instructions, applicable context, spec, issues, existing code/tests.
- [ ] Checked working-tree status and preserved unrelated changes.
- [ ] Traced affected UI/API/domain/database/provider boundaries.
- [ ] Scope and non-goals stated; owner decisions confirmed.
- [ ] Plan names files, dependencies, security, failure cases, risks, and verification.
- [ ] Input validation and authorization occur at trusted boundaries.
- [ ] Business logic is centralized and deterministic where possible.
- [ ] Duplicate/retry/partial-failure behavior is intentional.
- [ ] Tests cover success, invalid input, authorization denial, and key edge cases.
- [ ] Database migration/inventory/backup steps included if schema changes.
- [ ] Relevant focused test run, lint, type check, build, and browser checks completed.
- [ ] Exact results reported; known pre-existing failures distinguished.
- [ ] Context/spec/progress/issue status updated.
- [ ] Diff is scoped; no secrets or generated temporary artifacts.

### Database change checklist

- [ ] Read database README, inventory, baseline, and related migrations.
- [ ] Verified actual target-environment schema/policies/functions; no guesswork.
- [ ] Owner approved schema/security/data behavior.
- [ ] New migration has stable ordering; no applied migration edited.
- [ ] Dependencies, RLS, grants, verification, backup, and recovery documented.
- [ ] SQL is complete, reviewed, safe to repeat where practical, and indexed appropriately.
- [ ] Data backfill is deterministic and protects existing records.
- [ ] Clean-install and upgrade paths tested.
- [ ] Authorization allowed/denied cases tested against representative roles.
- [ ] Inventory updated in the same change.
- [ ] Pre-change backup verified; production authorization recorded.
- [ ] Migration applied using the approved process and result recorded.
- [ ] Verification queries and application smoke tests run.
- [ ] Post-change backup stored securely; restore process remains possible.
- [ ] Production status described accurately and not inferred from Git.

### Final handoff to the owner

```markdown
## Delivered

- [What changed and why]

## Files and behavior

- [Important paths/features]

## Verification

- [Exact commands and outcomes]
- [Browser path/devices/roles checked]
- [Database migration status: authored/tested/applied/verified]

## Decisions or risks

- [Owner decisions, edge cases, known gaps]

## Deployment

- [Not deployed / environment and evidence]

## Next action

- [Only if something remains]
```

## What to Carry Forward

The most reusable part of this build is not its event-specific feature set or exact technology
choices. It is the working method: define the product clearly, document business rules, protect
system boundaries, keep high-risk tasks repeatable, implement in scoped increments, verify real
user journeys, and keep the project record honest about what is built and what remains uncertain.
