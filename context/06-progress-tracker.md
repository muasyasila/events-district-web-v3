# Progress Tracker: Events District

## A Note on What This Tracker Actually Tracks

Unlike a pre-launch project starting from zero, **Events District is a live, production site** (eventsdistrict.co.ke) with a substantial amount of real functionality already built before this tracker existed. There is no sprint calendar or phase-gated rollout in this project's history — this file starts from the real, current state (as established by writing `context/00-05` and doing a security/code-quality remediation pass, all in this same documentation effort) and tracks forward from here.

Where a build date for existing functionality isn't knowable (no changelog or commit-dated feature log exists for the original build), it's marked **"pre-existing — build date not tracked"** rather than guessed.

---

## Project Status Overview

Mirrors `context/01-project-overview.md`'s Product Evolution phases.

| Phase                                                 | Status                   | Progress |
| ----------------------------------------------------- | ------------------------ | -------- |
| Phase 1: Convert Visitors, Run the Back Office        | 🟡 Live, with known gaps | ~80%     |
| Phase 2: Operational Depth (real bookings, reporting) | ⏳ Not started           | 0%       |
| Phase 3: Client Relationship Continuity               | ⏳ Not started           | 0%       |

"Phase 1 at ~80%" reflects that the public site, quote builder, and most of the admin back office are live and working, but two admin sections described as in-scope (`/admin/bookings`, `/admin/users`) are still "Coming Soon" placeholders — see Technical Debt.

---

## Completed

### Public Site (pre-existing — build date not tracked)

- [x] Homepage, services catalog, portfolio, about/story, contact, terms, privacy pages
- [x] Quote Builder — wedding/birthday/graduation/picnic flows, "Build Your Own" with tier (Essential/Signature/Luxury/Standalone) and guest-count-aware pricing
- [x] Save-quote-by-token + email delivery, saved-quote retrieval via private link (`/quote/build/[token]`)
- [x] Newsletter subscribe (public-facing signup component)
- [x] Consultation/contact request intake, validated and emailed to staff

### Admin Back Office (pre-existing — build date not tracked)

- [x] Services, Categories, Items, Packages — full CRUD, RLS-protected, direct-to-Supabase
- [x] Newsletter campaigns — creation, sending, open/unsubscribe tracking, stats
- [x] Email templates management
- [x] Settings
- [x] Admin auth (Supabase session + `is_admin_secure()` RLS gating)
- [x] Image upload (Supabase Storage, `requireAdmin()`-gated)

### Security & Data-Integrity Audit — 2026-08-04

- [x] `/api/upload` was public/unauthenticated — added `requireAdmin()`, client now calls via `adminFetch()`
- [x] `/api/trigger-emails` and `/api/process-emails` were public unauthenticated `GET` routes — added `CRON_SECRET` shared-secret check
- [x] `/api/test-email` and `/api/test-db` were unauthenticated debug routes (one sent real Resend emails to a hardcoded address) — deleted both
- [x] Newsletter unsubscribe had no token verification — added `src/lib/unsubscribeToken.ts` (HMAC-signed), required on both `GET` and `POST`
- [x] `AGENTS.md` corrected to match verified reality (admin CRUD's real security boundary is RLS, not `requireAdmin()`; no rate limiting exists; `sharp` isn't in the live upload path)

### Context Documentation Set — 2026-08-04

- [x] `context/00-product-vision.md` — mission, brand, product pillars, explicit non-goals (not multi-tenant, not a CRM, not a payments platform)
- [x] `context/01-project-overview.md` — real feature scope, personas, user journeys; surfaced that `/admin/bookings` and `/admin/users` are placeholders despite being described as real elsewhere
- [x] `context/02-architecture.md` — the Two-Boundary Model, quote pricing engine, email architecture (including the real drip-email schedule), security model, flagged the `error.message` leak in `save-quote`
- [x] `context/03-ui-context.md` — real design tokens (`--gold-*`, `--background`/`--foreground`), component inventory (`GoldElements`, `ConfirmDialog`, `EmptyState`, `Pagination`), flagged the missing semantic status tokens and missing `prefers-reduced-motion` handling
- [x] `context/04-code-standards.md` — real conventions (no Zod/Prisma/shadcn/TanStack Query, `[ModuleName]` console-log bracket convention), flagged `any` usage (initially estimated 39, verified count ~74) and the `error.message` leak pattern across more routes than the one originally known
- [x] `context/05-ai-workflow-rules.md` — process rules for future AI-assisted sessions on this repo, using this session's own `any`-cleanup as the worked precedent for "estimate, verify the estimate, phase the work"
- [x] `context/06-progress-tracker.md` — this file

### Two Findings From `03-ui-context.md`, Fixed — 2026-08-04

- [x] Added `--danger`/`--danger-hover`/`--danger-foreground` semantic CSS variables (matching the existing `--background`/`--foreground` RGB-triplet convention) and Tailwind mappings; `ConfirmDialog.tsx`'s danger variant now uses them instead of hardcoded `red-500`/`red-600`
- [x] Added a global `@media (prefers-reduced-motion: reduce)` CSS override, and wrapped the app in Framer Motion's `<MotionConfig reducedMotion="user">` in `layout.tsx` — every existing `motion.*` usage now respects the OS setting automatically, no per-component changes needed
- [x] Verified via lint + a full build from a non-OneDrive-synced copy (see Technical Debt re: the OneDrive build issue)

### Code-Standards Remediation — 2026-08-04

Full inventory-then-phased-execution pass fixing every finding from `context/04-code-standards.md`:

- [x] **Error-message leaks** — 26 sites across 15 API routes replaced with generic client-facing messages + `console.error` (or the existing `[ModuleName]` bracket convention) server-side. Routes touched: `save-quote`, `save-custom-quote`, `consultation/request`, `quote-calculate`, `newsletter/{send,create-campaign,subscribe,unsubscribe,stats}`, `process-emails`, `email/{incoming,send-quote,send-direct}`, `upload`, `trigger-emails`
- [x] **`any` cleanup** — real count was ~74 across 24 files (verified inventory; the original 39-file grep undercounted, missing `admin/dashboard/page.tsx`, the three quote-wizard components, `BuildYourOwn.tsx`, `QuoteEngineClient.tsx`). Added shared types to `src/types/quote.ts` (`CategoryRow`, `ItemRow`, `QuoteRow`, `PlaceholderData`; widened `PackageItem`/`PackageWithItems` to match what specific queries actually select). Fixed several real latent bugs the `any` types had been hiding along the way — see Bugs Found During This Pass below
- [x] **`@typescript-eslint/no-explicit-any: 'error'`** added to `eslint.config.mjs` — the rule is now enforced, not just documented. Confirmed clean (zero violations) immediately after the cleanup
- [x] **Vitest** — `vitest.config.ts`, `npm run test` script, 63 unit tests across `quoteCalculations.test.ts`, `emailValidation.test.ts`, `unsubscribeToken.test.ts`, covering the edge cases identified during research (manual-override priority, per-table/per-capacity math, email typo-correction, token normalization/case-sensitivity)
- [x] **Prettier** — `.prettierrc.json`, `.prettierignore`, `format`/`format:check` scripts. Deliberately did **not** run a repo-wide reformat (would have produced a huge, unrelated diff on top of files already mid-edit) — see Technical Debt
- [x] **Husky + lint-staged** — `.husky/pre-commit` running `lint-staged` (`eslint --fix` + `prettier --write` on staged files), verified firing correctly (manually invoked with nothing staged, got the expected "no staged files" response)
- [x] **`next/image`** — added `remotePatterns` for `images.unsplash.com` and the Supabase Storage host; converted the 3 safe, static, fixed-size cases (`TestimonialsSection.tsx`'s two avatars, `about/page.tsx`'s team photos). The other 33 `<img>` usages were deliberately left alone — see Technical Debt
- [x] Full verification: `npm run build`, `npm run lint`, and `npm run test` all pass clean (build/test run from a non-OneDrive-synced copy — see Technical Debt)

### Item Detail Modal — Square Image + Description — 2026-08-04

- [x] `ItemWithImage.tsx` (package breakdown rows) and `BuildYourOwn.tsx`'s `ImageModal` (Build Your Own grid/cart) both displayed the expanded item image in a fixed-height landscape box with `object-cover`, cropping the top/bottom off admin-uploaded square images. Both now render the image in an `aspect-square` container instead
- [x] Neither modal showed the item's `description`, and the public quote-fetch paths didn't even carry it: `items.description` wasn't selected in the packages query in `QuoteEngineClient.tsx` (`package_items.items(...)`) or mapped into `InventoryItem`/`BuildableItem`. Added `description` to the select, to `InventoryItem`, `BuildableItem`'s row-mapping, `ItemRow`, and `PackageItem.items` (`src/types/quote.ts`) — both modals now show image, description, and price together

### Services Codex — Live Wedding Tier Pricing — 2026-08-05

- [x] The "Services Codex" section (`src/components/quote/ServicesCodex.tsx`, rendered on the homepage and `/quote`) showed Wedding Essential/Signature/Luxury tier prices and a "from X" tagline from a hardcoded `MOCK_PRICING` table that had drifted from the real numbers on `/quote/wedding` (`QuoteEngineClient.tsx`), which computes each tier's total dynamically per-item (guest count x quantity rule) from Supabase
- [x] Added `calculatePackageItemCost()` / `calculatePackageTierTotal()` to `src/lib/quoteCalculations.ts`, reproducing `QuoteEngineClient.tsx`'s `getItemTotalCost()`/`calculateTierTotal()` logic exactly (manual override > per_guest > per_table > per_capacity > fixed), plus `formatPriceShort()` (floors to the nearest thousand, e.g. 90,670 -> `"90K"`, so a "from" price never overstates)
- [x] Added `getWeddingPackageTierPricing(pax = 150, setup = 'theater')` to `src/lib/data.ts` — fetches the wedding service's active packages/items with the same nested select `QuoteEngineClient.tsx` uses and returns `{ essential, signature, luxury }`
- [x] `src/app/page.tsx` and `src/app/quote/page.tsx` are now `async`, fetch live wedding pricing server-side (try/catch, logs and falls back to `undefined` on error) and pass it to `<ServicesCodex weddingPricing={...} />`
- [x] `ServicesCodex` now takes an optional `weddingPricing` prop and merges it over `MOCK_PRICING`'s `'Wedding Decor'` entry via `useMemo`, so it still renders sensibly if the live fetch ever fails; Birthday/Graduation/Picnic remain on `MOCK_PRICING` untouched (those quote flows have no `packages` table / tiers to reconcile against)
- [x] Both the mini tier-card price and the "from X" tagline now use `formatPriceShort()` instead of ad-hoc `(price / 1000).toFixed(0) + 'K'`

### Services Codex / Services Page — Untracked Inquiry Forms Fixed — 2026-08-05

The business owner noticed a "Just a quick question?" submission from Services Codex never showed up anywhere in `/admin`. Investigation found this was one of five separate forms across the public site that collected a name/email and then went nowhere:

- [x] `ServicesCodex.tsx`'s `ServiceDrawer` — both "Request Custom Quote" (`handleConsultSubmit`) and "Just a quick question?" (`handleChatSubmit`) only called `alert(...)` and closed the drawer. Nothing was ever saved or emailed.
- [x] `src/app/services/page.tsx`'s `ServiceModal` had the exact same two fake handlers (this page is real and linked from `Navigation.tsx`, not a dead duplicate).
- [x] `src/app/services/page.tsx`'s "no results" lead-capture form (shown when a site search matches no service) had **uncontrolled** inputs (no `value`/`onChange`) and a fake `setTimeout`-based "✓ Request Sent!" — it never read what the visitor typed, let alone sent it anywhere.
- [x] `ContactAtelier.tsx` — the homepage's main two-step "Start your legacy" inquiry form (the site's primary contact CTA) posted to `/api/contact/inquiry`, **a route that does not exist anywhere in this repo**. Every submission silently failed (caught by the `catch` block, showing "Network error. Please try again."). This was the highest-impact of the five, since it's the most prominent contact form on the site, and had no test coverage or admin-side symptom that would have surfaced it.
- [x] Two WhatsApp deep-links were also broken while touching this code: `ServicesCodex.tsx`'s quick-question footer showed a hardcoded placeholder number (`+254 700 000 000`, not clickable) instead of the real business number (`+254 768 842 000`) used everywhere else in the codebase; `services/page.tsx`'s no-results WhatsApp link had `${encodeURIComponent(searchTerm)}` inside a plain string literal (not a template literal), so it was sent to WhatsApp as the literal text `${encodeURIComponent(searchTerm)}` instead of the actual search term.

**Fix approach** — reused the existing, already-RLS-approved `consultation_requests` table and `/api/consultation/request` route (already live and already surfaced in `/admin/dashboard`'s Consultations tab) instead of introducing a new anonymous write path or schema change:

- [x] `/api/consultation/request/route.ts`: `tier`/`tierLabel` are no longer required (only `name`+`email` are) — added two sentinel tiers, `'general'` (custom/consultation inquiries with no package) and `'question'` (quick questions), for callers with no wedding-tier package to report. Client/admin email HTML now branches on whether real package details (total/guests/setup) exist, instead of always showing "Total: KES 0" / "Guests: 0" for non-tier inquiries.
- [x] All four broken forms now `POST` to `/api/consultation/request` with an appropriate `source` (`services_codex`, `services_page`, `services_no_results`, `contact_form`) and `tier` (`'general'` or `'question'`), with per-form loading state (`disabled` + "Sending…") and error handling.
- [x] Replaced every `alert()` in these forms with `sonner` `toast.success()`/`toast.error()` — the same toast library already used in `QuoteEngineClient.tsx`, `BuildYourOwn.tsx`, and the birthday/graduation/picnic quote flows, mounted via a `<Toaster position="top-center" richColors />` added to `ServicesCodex` and `ServicesPage` (neither had one before, since neither previously needed it).
- [x] Admin dashboard's Consultations tab (`admin/dashboard/page.tsx`) now visually distinguishes the three kinds of row: a real wedding-tier consultation (unchanged), a `💬 Quick Question`, or a `📋 Custom Inquiry` — table badge, list-row subtext, and the detail modal all adapt (hides Guests/Setup/Total when not applicable, retitles the modal header, relabels "Package" as "Regarding").
- [x] Follow-up same day: the business owner asked whether the admin could see _which feature_ (source page) each inquiry came from, to know what's actually being used. Added a `Source` column to the Consultations table, a `Source` field in the detail modal, a `sourceFilter` dropdown (alongside the existing status/date/tier filters, reset by "Clear Filters"), and a clickable "By source: X (n) · Y (n)" breakdown bar above the table (toggles `sourceFilter` on click) so the business owner can see which lead-capture surface drives the most inquiries without opening every row. `SOURCE_LABELS` maps the raw `source` column values (`wedding_quote_engine`, `services_codex`, `services_page`, `services_no_results`, `contact_form`) to human-readable names.

**Not done / open question:** the business owner asked about auto-forwarding a quick question straight to a business WhatsApp number. That needs a real WhatsApp Business Platform integration (Meta Cloud API or a reseller like Twilio) — business verification, a registered sender number, and either an active 24-hour customer conversation window or an approved message template — it's a distinct integration decision (cost + verification lead time), not a quick code change, so it wasn't implemented in this pass. See Open Questions below.

### RLS Bug — Every Anonymous Public-Site Write Was Silently Rejected — 2026-08-05

While verifying the Services Codex fix above, the business owner hit "Failed to save your consultation request" testing it live. That led to a much bigger discovery: `consultation_requests`, `custom_quote_requests`, `quote_requests`, and `newsletter_subscribers` **all** had an INSERT policy shaped `WITH CHECK (email = auth.email())` — a pattern that only works for a logged-in customer with their email in a Supabase Auth session. This site has no customer login system (only admin login), so every public-site form submission is genuinely anonymous, `auth.email()` is always `NULL`, and the check can never pass. RLS itself was correctly enabled on all four tables — this was purely a bad policy definition (confirmed via `pg_policies`; ruled out CHECK constraints via `pg_constraint` and enum types via `information_schema.columns` — both empty/plain-text).

- [x] Real-world impact, predating this session's work: newsletter subscribe has never worked for a real anonymous visitor; newsletter unsubscribe links have always returned "Email not found" (the existence check hits the same wall) regardless of actual subscription status; consultation/custom-quote requests never saved; quote-request logging failed silently (didn't block the email send, so invisible to customers, but the admin `quote_requests` tab has likely always been empty). The only exception is the main "save my quote" flow, which goes through the `create_quote` `SECURITY DEFINER` RPC rather than a direct table insert, so it was never exposed to this bug.
- [x] Fix (SQL provided to the business owner to run in Supabase — no service-role key exists in this repo, so it can't be applied from code): INSERT policies on all four tables changed from `WITH CHECK (email = auth.email())` to `WITH CHECK (true)` for `anon, authenticated`. SELECT/UPDATE policies untouched (still admin-gated via `is_admin_secure()`).
- [x] Newsletter subscribe/unsubscribe needed more than the INSERT fix, since both also do a check-existing `SELECT` and a status `UPDATE` that hit the identical wall. Rather than widen `SELECT`/`UPDATE` to `true` (which would let anyone enumerate the entire subscriber list by guessing emails), added two `SECURITY DEFINER` functions — `subscribe_to_newsletter()` and `unsubscribe_from_newsletter()` — mirroring the existing `create_quote` pattern. `src/app/api/newsletter/subscribe/route.ts` and `.../unsubscribe/route.ts` now call these RPCs instead of querying the table directly; same external behavior/response shapes, `npm run build` verified clean.
- [x] **Business owner ran the SQL** — confirmed via a follow-up `pg_policies` query that all four INSERT policies now show `with_check: true`. The database-side fix is live.

### Consultation Request Still Failing After the RLS Fix — Second Root Cause Found — 2026-08-05

After the INSERT-policy fix above was confirmed live, the business owner reported "Failed to save your consultation request" was **still** happening, and that "Book Consultation" (the wedding quote engine's consult modal — same `/api/consultation/request` route as Quick Question) also wasn't working. Newsletter subscribe was confirmed working at this point.

- [x] Root cause: several insert call sites chained `.select().single()` to read the just-inserted row back immediately, e.g. `supabase.from('consultation_requests').insert([...]).select().single()`. That trailing `.select()` runs under the same anon-role RLS context as the insert — but SELECT on these tables is (correctly) still admin-gated via `is_admin_secure()`. So even with `WITH CHECK (true)` now allowing the insert itself, the immediate read-back was blocked, PostgREST returned "0 rows" for `.single()`, and the route surfaced that as a 500 — reproducing the identical user-facing error the RLS fix was supposed to resolve.
- [x] Fixed by dropping the trailing `.select()`/`.single()` in every affected call site (none of the callers used the returned row): `src/app/api/consultation/request/route.ts` (`consultation_requests` — the route both Quick Question and Book Consultation hit), `src/app/api/save-custom-quote/route.ts` (`custom_quote_requests`), `src/lib/data.ts`'s unused `saveCustomQuoteRequest()` helper (same table, fixed for consistency), and `src/app/api/save-quote/route.ts`'s `queueEmail()` (`email_queue` — used to schedule the 6 future drip emails after a quote save; this one failed silently, caught and logged server-side only, so the drip emails were likely never actually being queued without ever showing a customer-facing error).
- [x] Also found and fixed in the same pass: `src/app/contact/page.tsx`'s main `ContactForm` (the `/contact` page's "Send us a message" form) was posting to `/api/contact/inquiry` — the same nonexistent route found in `ContactAtelier.tsx` on the earlier 2026-08-05 pass, but this separate file was missed in that sweep. Repointed to `/api/consultation/request`.
- [x] `npm run build` and `npm run lint` both clean on all changed files.
- [ ] **Not yet confirmed live:** the business owner hasn't yet re-tested consultation/book-consultation submission since this fix deployed.
- [ ] Open: `email_queue`'s own RLS policy shape hasn't been directly verified (the `.select()` was removed defensively regardless, since it was unused) — and separately, `/api/process-emails`/`/api/trigger-emails` authenticate via `CRON_SECRET` rather than a Supabase Auth session, so if `email_queue`'s SELECT policy is admin-gated the same way, the queue processor itself may be unable to read pending rows. Worth checking directly in Supabase if scheduled drip emails are confirmed not to be sending.
- [x] **Business owner confirmed live**: consultation/book-consultation now save correctly and show up in `/admin`; newsletter subscribe confirmed working too.

### Consultation Data Quality & Form UX — 2026-08-05

Once submissions were confirmed working, the business owner flagged the data itself was confusing/incomplete:

- [x] Quick Question no longer auto-tags a `tierLabel` with whatever service drawer happened to be open (`ServicesCodex.tsx`, `services/page.tsx`) — it made every quick question look like it was about a specific selected package, when the visitor hadn't picked anything. `tierLabel` is now only set for the genuine "Request Custom Quote" flow.
- [x] Introduced a third request-kind sentinel, `tier: 'custom_quote'`, distinct from `'general'` — previously both a real "Request Custom Quote" click and a plain "send us a message" contact form landed on `tier: 'general'` and were indistinguishable in `/admin/dashboard` beyond opening each row. Now three distinct badges: 💬 Quick Question, 🎁 Custom Quote Request, 📩 General Message (`REQUEST_KIND_LABELS` map in `admin/dashboard/page.tsx`, used in the table, filter dropdown, and detail modal).
- [x] Phone made a required field (client `required` attribute + client-side check + server-side 400 validation) across every form that reaches `/api/consultation/request` or `/api/save-custom-quote` — previously optional or entirely absent (both Quick Question chat forms had no phone input at all; the no-results lead-capture form had none either).
- [x] Removed "We typically reply within 10 minutes" / "Reply in 10 min" wording everywhere it appeared (Quick Question forms + confirmation email) — replaced with non-time-committal wording, since the business owner isn't always available to reply that fast.
- [x] Renamed a few internally-inconsistent labels found while in this code: `ServicesCodex.tsx`'s custom-quote form header ("Book Consultation" → "Request Custom Quote"), its submit button ("Confirm Consultation" → "Send Request"), and a footer toggle link ("Book consultation" → "Request custom quote", since it just switches to the same form).
- [x] `npm run build` and `npm run lint` clean (pre-existing warnings only, no new errors).
- [ ] Not yet confirmed live by the business owner since this fix deployed.
- [ ] Open: rows saved before this fix (old "Request Custom Quote" submissions using `tier: 'general'` + a service-name `tierLabel`) will still display as "📩 General Message" — the distinction didn't exist in the data yet at the time they were saved. Only matters if historical reporting on request kind is ever needed.

### WhatsApp Bubble + Client Feedback Bubble — 2026-08-05

Business owner request: a way for site visitors to reach him directly outside business hours, plus a lightweight channel to collect post-launch pain-point feedback, reviewed later rather than reacted to in real time.

- [x] `src/components/layout/WhatsAppBubble.tsx` — floating bottom-right button, `wa.me/254768842000` click-to-chat with a prefilled generic greeting (same number already hardcoded across `ServicesCodex.tsx`, `services/page.tsx`, the quote flows). Hidden on `/admin` routes (matches `Navigation.tsx`/`Footer.tsx`'s existing `usePathname().startsWith('/admin')` pattern).
- [x] `src/components/layout/FeedbackBubble.tsx` + `FeedbackModal.tsx` — floating bottom-left button opening a modal: 6 preset category chips (bug / confusing / slow / missing feature / pricing / other) plus a required free-text field and optional name/email. Posts to `/api/feedback`. Also hidden on `/admin`.
- [x] `src/app/api/feedback/route.ts` — validates `category` (must be one of the 6 preset values), `message` (3–2000 chars trimmed), optional `email` (via `validateAndFormatEmail`, same as `consultation/request`), optional `name`/`pageUrl`. Calls a `submit_feedback` Postgres RPC. No Resend email is sent — deliberately DB-only, per the business owner's choice to review feedback in batches on the new admin page rather than get a notification per submission.
- [x] `src/app/admin/feedback/page.tsx` + `src/lib/adminNav.ts` nav entry — new admin CRUD screen, direct-to-Supabase like every other admin page (RLS is the security boundary, no `requireAdmin()`). Category/status filters, text search, inline status change (New/Reviewed/Resolved), delete with `useConfirm()`.
- [x] `npm run build` and `npm run lint` clean (same pre-existing `react-hooks/set-state-in-effect` fetch-on-mount pattern already present in `admin/items/page.tsx` and 10 other admin pages — not a new issue).
- [ ] **Manual step required before this works end-to-end**: the `feedback_submissions` table and `submit_feedback()` `SECURITY DEFINER` RPC don't exist yet — there are no migration files in this repo, so the business owner needs to run the provided SQL directly in the Supabase SQL editor. Anonymous inserts go through the RPC only (no direct anon INSERT policy on the table), matching the `create_quote`/newsletter-subscribe RPC precedent rather than the `consultation_requests` direct-insert pattern.
- [ ] Not yet confirmed live by the business owner (both the SQL step and an end-to-end browser check are still pending).

### Portfolio Migrated From Hardcoded Array to Supabase-Backed CMS — 2026-08-06

The public `/portfolio` page previously rendered from a ~900-line hardcoded `PORTFOLIO_ITEMS` array in `src/app/portfolio/page.tsx` (6 projects, categories, and per-project gallery arrays baked into the component). Staff had no way to add, edit, publish/unpublish, or reorder a project without a code change. This work (started in a prior session interrupted by a power outage, finished this session) replaces that with real tables and an admin CRUD screen, following the existing public-site-service-layer / admin-direct-Supabase pattern (Invariant #1/#3).

- [x] **Schema** (`scripts/sql/portfolio_schema.sql`, run by the business owner in the Supabase SQL editor — no migrations exist in this repo, per the established pattern): `portfolio_categories`, `portfolio_projects`, `portfolio_images`. RLS mirrors `items`/`categories` — public `SELECT` open to everyone, `INSERT`/`UPDATE`/`DELETE` gated to `is_admin_secure()`. Seeds the 3 categories the public site already used (Weddings, Corporate, Social Events).
- [x] **Types** (`src/types/portfolio.ts`) and **service layer** (`src/lib/data.ts`'s `getPortfolioCategories()` / `getPortfolioProjects()`) — public site fetches through these, not direct Supabase calls, per Invariant #3.
- [x] **Public page rebuilt** (`src/app/portfolio/page.tsx` now an async Server Component + `src/components/portfolio/PortfolioClient.tsx`) — same visual design/UX as the old hardcoded page (category tabs, project modal, full-gallery lightbox, keyboard/touch navigation), now reading live data.
- [x] **Admin CRUD** (`/admin/portfolio`, nav entry added to `src/lib/adminNav.ts`): a Projects tab (`ProjectsList.tsx` — publish/unpublish toggle, delete, links to an edit page) and a Categories tab (`CategoriesManager.tsx` — create/edit/delete/activate, icon picker). `/admin/portfolio/[id]` (`new` for create) is the project form — title/category/location/guest count/date/description/highlights, a single hero image (`ImageUpload`), and an ordered gallery (`MultiImageUpload.tsx`, new — multi-file select, reorder, remove, all through the existing `requireAdmin()`-gated `/api/upload` via `adminFetch()`). Direct-to-Supabase, RLS-protected — the existing admin CRUD pattern, not a new architecture.
- [x] **Category icons** (`src/lib/portfolioIcons.ts` + `src/components/admin/IconPicker.tsx`, new) — a curated `lucide-react` icon set stored by name (string) in `portfolio_categories.icon`, resolved to a component on both the admin picker and the public category tabs. No emoji anywhere in this feature.
- [x] **Data migration** (`scripts/sql/portfolio_seed.sql`, idempotent — guarded with `not exists` checks so re-running it is a no-op): ports the 6 real projects (Timeless Elegance Wedding, The Makini Awards, Luxury Picnic Experience, Grand Birthday Celebration, Ultra-Luxury Wedding, University Graduation Ceremony) and their gallery image rows into the new tables. Images were **not** re-uploaded to Supabase Storage — the rows just point at the same `public/images/portfolio/<slug>/...` static paths the old hardcoded array used, since those files were already in place.
- [x] **Verified**: `npm run build` and `npm run lint` both pass with no new errors/warnings beyond pre-existing project-wide patterns already documented elsewhere in this file (the `set-state-in-effect` fetch-on-mount pattern, `react/no-unescaped-entities` on copy carried over verbatim from the old page). Browser-verified the public `/portfolio` page end-to-end with a Playwright-driven headless Chromium session against the dev server: all 6 real projects render, category filtering works, the project modal opens with correct title/category/gallery count, hero images load. No console/page errors.
- [x] **Admin CRUD browser-verified** (2026-08-06, later session) — using a dedicated `qa-admin@eventsdistrict.co.ke` test account, drove `/admin/portfolio` end-to-end via a Playwright-driven headless Chromium session: Projects list, Categories tab, and the project edit/gallery form all work. See the reorder feature entry below for the `is_admin_secure()` / `admin_roles` discovery this surfaced.
- [x] **Pre-existing bug found, not introduced by this work**: `public/images/portfolio/social-2/` (the "Grand Birthday Celebration" project's image folder) doesn't exist on disk at all — confirmed via the Playwright check, which caught the exact expected 404 on `social-2/hero.webp` and no others. This project's images have been broken since before this migration; the seed script faithfully carried the reference over rather than silently dropping the project. See Technical Debt.

### Portfolio Admin: Drag-to-Reorder for Projects, Categories, and Gallery Images — 2026-08-06

Admin had no way to reorder portfolio projects at all, and category/gallery reordering was clunky (a raw `display_order` number field, or one-step-at-a-time chevrons). Added drag-and-drop plus one-click jump controls, and fixed a real bug found along the way in the gallery uploader.

- [x] `src/lib/reorderArray.ts` (new) — small `reorderArray(items, from, to)` helper shared by all three reorder UIs.
- [x] `ProjectsList.tsx` — project cards are now `draggable`; dropping one on another reorders the grid and persists new `display_order` values to `portfolio_projects` via `Promise.all`. Added "First"/"Last" one-click buttons per card for the disconnect-jump case (e.g. move item 5 to position 1) without dragging across the whole grid.
- [x] `CategoriesManager.tsx` — same drag + "move to top/bottom" treatment for category rows, persisted to `portfolio_categories`. The manual numeric "Display Order" field stays in the create/edit modal per the business owner's explicit request (not removed).
- [x] `MultiImageUpload.tsx` (gallery images within a project) — replaced one-step chevron-only reordering with full drag-to-any-position (native HTML5 drag/drop, no new dependency). Also fixed a real bug: the overlay's move/delete buttons were `opacity-0` (hover-reveal only) but **not** `pointer-events-none`, so on touch devices — which have no hover state — a stray tap anywhere near the center of a thumbnail could hit an invisible delete button. Fixed by making the controls always-visible and always-clickable below the `sm` breakpoint, hover-gated (with matching `pointer-events` toggling) above it, and by adding a confirm-before-delete step (`useConfirm`) so an accidental tap can no longer silently destroy a photo.
- [x] `PortfolioClient.tsx` (public site) — separately found and fixed: `PortfolioCard`'s title/location/guest-count caption was `translate-y-full group-hover:translate-y-0`, i.e. hidden until hover. Since touch devices have no hover, the project title was invisible on mobile/tablet. Now always visible below the `md` breakpoint; the hover-reveal slide-up is preserved on desktop.
- [x] `npm run lint` and `npx tsc --noEmit` both clean, no new errors from this work. (`npm run build` currently fails in this sandbox for an unrelated, pre-existing reason — `next/font/google` in `src/app/layout.tsx` can't reach `fonts.googleapis.com` with no outbound network access here; not caused by this change.)
- [x] **Browser-verified end-to-end** via a Playwright-driven headless Chromium session against the dev server, using a dedicated `qa-admin@eventsdistrict.co.ke` test account (desktop + a 375px touch-emulated viewport): project drag reorder, "First"/"Last" buttons, category drag + move-to-top/bottom, gallery drag-to-any-position, the always-visible mobile gallery controls, the confirm-before-delete step, and the public portfolio card's mobile title fix all work and persist correctly across a page reload. 21/21 checks passed.
- [x] **Discovered along the way — worth recording since it isn't derivable from this repo's code**: `is_admin_secure()` does _not_ check `auth.users.user_metadata.role`. Its actual body (read via `select pg_get_functiondef(oid) from pg_proc where proname = 'is_admin_secure'` in the Supabase SQL editor, since no migrations exist here) is `RETURN EXISTS (SELECT 1 FROM public.admin_roles WHERE user_id = auth.uid())`. A user can pass the `/admin/login` page's client-side gate (which only checks `user_metadata.role === 'admin'`) while `is_admin_secure()` still returns `false` for them — RLS then silently no-ops every write (Supabase/PostgREST returns success with zero rows affected, no error) rather than throwing, which looks exactly like "it worked" until you check the DB or reload. Any future test/QA admin account needs a row in `admin_roles` (`user_id`, `role` defaults to `'admin'`), not just auth metadata. This is a sharper, concrete version of Invariant #1's warning that the login page's role check is a UX redirect, not a security control.

### Bugs Found During the `any`-Cleanup Pass (Fixed, Not Just Typed Around)

- [x] `admin/dashboard/page.tsx`'s status-change modal read `editingItem.customer_name || editingItem.name` — only correct for 2 of the 4 record types it could hold. Fixed with an `'customer_name' in editingItem` narrowing check
- [x] `quote/build/[token]/page.tsx` had two `new Date(possiblyUndefinedString)` calls that would have produced `Invalid Date` silently (masked by the field being typed `any` before). Added explicit fallbacks (`?? 0` treating a missing `expires_at` as already-expired; `|| Date.now()` for a missing `createdAt` display date)
- [x] `QuoteEngineClient.tsx` assigned a Supabase query result straight into `useState<PackageWithItems[]>` with no cast at all — worked by accident only because the value was implicitly `any`. Making the type explicit surfaced that Supabase's `.select('col1, col2, nested(...)')` calls (as opposed to `.select('*')`) actually produce a real structural type, not `any` — a genuinely useful discovery for future work in this codebase (see Lessons Learned)

---

## In Progress

- [ ] Nothing is currently mid-implementation. The two most recent efforts (context documentation, code-standards remediation) both reached a fully-verified, clean stopping point in this session.

## Blocked

- **Feedback bubble / admin Feedback page** — code is complete and builds clean, but the `feedback_submissions` table and `submit_feedback()` RPC don't exist in Supabase yet. Business owner needs to run the SQL provided 2026-08-05 (see WhatsApp Bubble + Client Feedback Bubble entry above) in the Supabase SQL editor before the feature works end-to-end.

---

## Decisions Log

| Date       | Decision                                                                                                                                                              | Rationale                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-08-04 | Corrected `AGENTS.md`'s description of the codebase to match verified reality rather than leaving the doc aspirational                                                | A research-agent audit found the doc described `requireAdmin()` as the security boundary for admin CRUD, when RLS is what actually enforces it; described rate limiting that doesn't exist; and referenced `sharp` as part of the live upload path when it isn't                                                                                                                           |
| 2026-08-04 | Test framework: Vitest, not Playwright                                                                                                                                | No browser-automation tool was available in-session to verify E2E tests visually; Vitest needs no browser for the pure-logic unit tests that were actually in scope, and is fast/ESM-native alongside the existing Next 16 + TS setup                                                                                                                                                      |
| 2026-08-04 | No repo-wide Prettier reformat when adding the tool                                                                                                                   | The working tree already had unrelated uncommitted changes; a mass reformat now would have mixed unrelated formatting churn into files already mid-edit and made the actual diff unreviewable. Formatting takes effect going forward via the Husky hook instead                                                                                                                            |
| 2026-08-04 | `next/image` migration scoped to 3 of 36 `<img>` usages, not all of them                                                                                              | The other 33 need either `fill` layout for dynamically-sized/animated containers, a rework of one DOM-mutation-based `onError` fallback pattern, or careful preservation of drag-prevention/watermark behavior — none of which could be visually verified in this environment. Converting them blind risked introducing exactly the kind of silent regression this pass was meant to avoid |
| 2026-08-04 | Added a `--danger` semantic color token set rather than a full `success`/`warning`/`info` system                                                                      | Only `ConfirmDialog`'s danger variant actually needed a token today; the fuller set is deferred until a real feature (e.g. booking status badges) needs it, per the project's stated bias against building for hypothetical future requirements                                                                                                                                            |
| 2026-08-04 | `default_auto_calculate` added to `BuildableItem` as an optional field, but not wired through from the database                                                       | Needed to remove an `any` cast in `BuildYourOwn.tsx` without changing behavior — the field is still never populated by any row-mapping function today, so it stays `undefined` exactly as before. Actually wiring it through would be a functional change outside the cleanup's scope — flagged as Technical Debt instead                                                                  |
| 2026-08-04 | `PackageWithItems`/`PackageItem` (in `src/types/quote.ts`) widened with several optional fields, and one cast in `QuoteEngineClient.tsx` goes through `unknown` first | The specific query in `QuoteEngineClient.tsx` doesn't select every column these shared types originally declared as required. Confirmed via grep that these types have exactly one real consumer before widening them, so this was a safe, low-risk change                                                                                                                                 |

---

## Open Questions

Carried over from `context/01-project-overview.md`:

| Question                                                                                                                   | Status  | Notes                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Is there a `bookings` table already in Supabase (unused by any UI), or does booking management need a schema from scratch? | 🔄 Open | No migrations are checked into this repo — ask, or check the Supabase dashboard directly, before speccing real booking management                                                                                                                                                                                                                                                                                       |
| Should consultation requests get a dedicated admin inbox/queue instead of relying on staff email?                          | 🔄 Open | Superseded by the 2026-08-05 fix below — `consultation_requests` is stored and surfaced in `/admin/dashboard`'s Consultations tab (was already true for the wedding-quote-engine flow; now also true for Services Codex, the services page, and the homepage contact form)                                                                                                                                              |
| What is `src/app/test/page.tsx`?                                                                                           | 🔄 Open | Looks like a leftover debug/test page, not linked from anywhere in the app. Typed correctly during the `any`-cleanup pass rather than deleted, since deleting it wasn't in scope — still worth confirming with the business owner whether it should be removed                                                                                                                                                          |
| Any plan to add staff roles beyond a single "admin" level?                                                                 | 🔄 Open | Relevant once `/admin/users` moves past its placeholder                                                                                                                                                                                                                                                                                                                                                                 |
| Should a Quick Question / Custom Inquiry auto-forward to a business WhatsApp number?                                       | 🔄 Open | Raised 2026-08-05. Requires WhatsApp Business Platform (Meta Cloud API, or a reseller like Twilio) — business verification, a registered sender number, and either an active 24h conversation window or an approved message template. Every existing WhatsApp link in the codebase is `wa.me` click-to-chat (customer-initiated); real automatic sending needs a provider/verification decision before it can be speced |

---

## Feature Status

| Feature                                                 | Status                                    | Notes                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public marketing site                                   | ✅ Live                                   | Home, services, portfolio, about, contact, legal pages                                                                                                                                                                                                                                                                   |
| Quote Builder (wedding/birthday/graduation/picnic)      | ✅ Live                                   | Build Your Own + package-based flows, guest-count pricing                                                                                                                                                                                                                                                                |
| Save-quote + email delivery                             | ✅ Live                                   | Token-addressable, drip-email sequence for quotes valid 15+ days                                                                                                                                                                                                                                                         |
| Newsletter (subscribe/unsubscribe/campaigns)            | ✅ Live                                   | Signed-token-verified (2026-08-04 audit); RLS bug (2026-08-05) fixed and confirmed live via SQL run by business owner; subscribe confirmed working in `/admin/dashboard`                                                                                                                                                 |
| Consultation/contact requests                           | 🟡 Fix applied, pending live confirmation | Now surfaced in `/admin/dashboard`'s Consultations tab with source tracking (2026-08-05); RLS INSERT-policy bug fixed and confirmed via SQL, but a second bug (`.select()` after insert blocked by admin-gated SELECT policy) was found and fixed the same day — not yet re-confirmed working live by the business owner |
| Admin catalog CRUD (services/categories/items/packages) | ✅ Live                                   | Direct-to-Supabase, RLS-protected                                                                                                                                                                                                                                                                                        |
| Admin newsletter & email templates                      | ✅ Live                                   |                                                                                                                                                                                                                                                                                                                          |
| Admin image upload                                      | ✅ Live                                   | `requireAdmin()`-gated (2026-08-04 audit)                                                                                                                                                                                                                                                                                |
| Admin bookings                                          | ⏳ Placeholder only                       | "Coming Soon" UI shell, no data model, no booking logic                                                                                                                                                                                                                                                                  |
| Admin users/staff management                            | ⏳ Placeholder only                       | "Coming Soon" UI shell                                                                                                                                                                                                                                                                                                   |
| Automated test coverage                                 | 🟡 Started                                | 63 unit tests on pure logic (`quoteCalculations`, `emailValidation`, `unsubscribeToken`); no integration or E2E tests                                                                                                                                                                                                    |
| Context documentation (`context/00`–`06`)               | ✅ Complete                               | All 7 files written and verified against the actual codebase                                                                                                                                                                                                                                                             |
| `specs/` feature specifications                         | ⏳ Not started                            | Directory doesn't exist yet — no feature has a written spec                                                                                                                                                                                                                                                              |
| WhatsApp click-to-chat bubble                           | ✅ Live                                   | Built 2026-08-05; no DB dependency, works as soon as it is deployed                                                                                                                                                                                                                                                      |
| Client feedback bubble + admin Feedback page            | 🟡 Code complete, pending SQL step        | Built 2026-08-05; blocked on the business owner running the `feedback_submissions`/`submit_feedback()` SQL in Supabase — see Blocked                                                                                                                                                                                     |
| Portfolio (public page + admin CRUD)                    | ✅ Live                                   | Built 2026-08-06; migrated from a hardcoded array to `portfolio_categories`/`portfolio_projects`/`portfolio_images`, schema + seed SQL run by the business owner, public page browser-verified. Admin CRUD not yet browser-verified (no credentials available in-session) — see Completed entry                          |

---

## Technical Debt

| Issue                                                                         | Priority | Status                           | Notes                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------- | -------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/admin/bookings` has no real implementation                                  | High     | 🔄 Open                          | UI shell only; needs a data model decision (does a `bookings`-shaped table already exist unused? — see Open Questions) before it can be speced                                                                                                                                                                                                                                                                              |
| `/admin/users` has no real implementation                                     | Medium   | 🔄 Open                          | UI shell only; blocks any future staff-role work                                                                                                                                                                                                                                                                                                                                                                            |
| 33 of 36 `<img>` tags not migrated to `next/image`                            | Low      | 🔄 Open                          | Deliberately deferred (see Decisions Log) — needs a live visual check per case, not a blind conversion. Candidates: `ServicesCodex.tsx`'s animated-size boxes, `Hero.tsx`'s responsive image swap, `ImageUpload.tsx`'s `onError` DOM-mutation fallback, the portfolio lightbox's drag/watermark handling                                                                                                                    |
| `default_auto_calculate` on `BuildableItem` is typed but never populated      | Low      | 🔄 Open                          | Always `undefined` today; the per-item "disable auto-calculate" flag doesn't actually reach the Build-Your-Own flow end-to-end. Wiring it through the row-mapping functions is a real functional change, not a follow-up of the type cleanup                                                                                                                                                                                |
| `src/app/test/page.tsx` — unclear purpose, likely a debug leftover            | Low      | 🔄 Open                          | Not linked from anywhere in the app; typed correctly but not deleted — see Open Questions                                                                                                                                                                                                                                                                                                                                   |
| No rate limiting anywhere in the codebase                                     | Medium   | 🔄 Open                          | No `middleware.ts`; public write endpoints (`quote-calculate`, `save-quote`, `consultation/request`, `newsletter/subscribe`) have no protection against abuse                                                                                                                                                                                                                                                               |
| No error tracking / monitoring beyond Vercel Analytics + Speed Insights       | Low      | 🔄 Open                          | An unhandled exception in the quote or email flow is visible only in Vercel's function logs, not actively surfaced                                                                                                                                                                                                                                                                                                          |
| Repo-wide formatting is inconsistent (Prettier added, not applied)            | Low      | 🔄 Open                          | `npm run format:check` currently flags 134 files. A deliberate, isolated reformat commit (separate from any feature work) would need the working tree clean first                                                                                                                                                                                                                                                           |
| Three near-identical `replaceAllPlaceholders()` implementations               | Low      | 🔄 Open                          | In `email/send-direct`, `newsletter/send`, `process-emails` route handlers — now consistently typed (`PlaceholderData`) but still three separate copies, not deduplicated into one shared helper                                                                                                                                                                                                                            |
| OneDrive-synced project folder causes intermittent build/test failures        | Medium   | 🔄 Open                          | `next build` and `vitest run` can fail with a spurious `UNKNOWN: unknown error, read` while OneDrive syncs mid-build — verified as an environment artifact (build succeeds identically from a copy at a short, non-synced path). Consider excluding this folder from OneDrive sync, or moving the working copy outside OneDrive permanently, to stop needing the workaround                                                 |
| No Supabase service-role key; RLS is 100% of the database-side security story | —        | Not debt, a deliberate invariant | Restated here only so it isn't mistaken for an oversight — see `AGENTS.md` Invariant #8 and `context/02-architecture.md`'s Security Model                                                                                                                                                                                                                                                                                   |
| "Grand Birthday Celebration" portfolio project's gallery images are all 404   | Low      | 🟡 Mitigated                     | `public/images/portfolio/social-2/` (hero + gallery) doesn't exist on disk — predates the 2026-08-06 DB migration; the old hardcoded page had the identical broken reference. Business owner set `is_published = false` on the project (2026-08-06) so it no longer shows on the public page — confirmed via browser check. Still needs real photos uploaded via `/admin/portfolio`'s gallery uploader before re-publishing |

---

## Lessons Learned

### What's Working Well

- The Two-Boundary Model (service-layer public site vs. direct-Supabase-with-RLS admin CRUD) held up cleanly across every file touched in the code-standards pass — no file needed to be reclassified once its boundary was identified
- Writing an inventory _before_ estimating scope caught a real problem early: the initial "39 `any` usages" estimate was off by roughly half. Running a verified inventory via research agents before committing to a plan avoided under-scoping a large piece of work
- Phasing the code-standards fix (error leaks → `any` cleanup → lint rule → tests → Prettier → Husky → `next/image`) with a build/lint/test check after _every_ phase caught each new type error immediately, in the file that introduced it — rather than one large, hard-to-untangle failure at the end
- The `[ModuleName]` bracket-prefix console-log convention (already informally in use across `emailQueue.ts`, various routes) turned out to be genuinely useful once made a deliberate standard — easy to trace a log line back to its source in Vercel's function logs

### What Could Be Better

- `AGENTS.md`'s claims about the codebase (rate limiting, `requireAdmin()` as the admin-CRUD boundary, `any` usage) had drifted from reality before this documentation effort started. A periodic "does this doc still match the code" pass — not just at major milestones — would catch this kind of drift earlier
- The OneDrive-synced working directory is a recurring source of false-negative build failures that cost real time to distinguish from actual code bugs on every verification cycle in this session
- Supabase's `.select('col1, col2, nested(...)')` template-literal type inference (producing a real structural type per query, not a flat `any`) wasn't understood going into the `any`-cleanup pass, leading to a few extra fix-rebuild cycles on `QuoteEngineClient.tsx` specifically. Worth remembering for any future work that touches typed Supabase query results in this codebase

### Key Insights

- A doc describing "what the code does" needs to be re-verified against the code every time it's relied on for a nontrivial decision — not trusted as a historical snapshot, especially in a codebase with no enforced doc-review process
- Removing `any` isn't just a style fix — it's a bug-finding technique. Every one of the three real latent bugs found during this pass (the dashboard field-access mismatch, the two `Date(undefined)` risks, the Supabase-result cast) was invisible specifically because `any` had suppressed the type error that would otherwise have surfaced it
- "Fix it perfectly, without introducing any new problems" is achievable at this scale (74 `any`s, 26 error-leak sites, 3 new dev tools) but only by treating it as a planned, phased, continuously-verified effort — not a single large edit followed by one build at the end

---

## Milestones

| Milestone                                                                                                                              | Date       | Status         |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------- |
| 2026-08-04 security & data-integrity audit                                                                                             | 2026-08-04 | ✅ Complete    |
| Context documentation set (`context/00`–`06`) written and verified                                                                     | 2026-08-04 | ✅ Complete    |
| Two `03-ui-context.md` findings fixed (danger token, reduced-motion)                                                                   | 2026-08-04 | ✅ Complete    |
| `04-code-standards.md` findings fully remediated (error leaks, `any` cleanup, lint rule, tests, Prettier, Husky, partial `next/image`) | 2026-08-04 | ✅ Complete    |
| `specs/` directory created with first feature spec                                                                                     | —          | ⏳ Not started |
| `/admin/bookings` real implementation                                                                                                  | —          | ⏳ Not started |
| `/admin/users` real implementation                                                                                                     | —          | ⏳ Not started |

---

## Metrics

### Documentation

| Document                  | Status           |
| ------------------------- | ---------------- |
| Product Vision            | ✅ Complete      |
| Project Overview          | ✅ Complete      |
| Architecture              | ✅ Complete      |
| UI Context                | ✅ Complete      |
| Code Standards            | ✅ Complete      |
| AI Workflow Rules         | ✅ Complete      |
| Progress Tracker          | ✅ Complete      |
| **Context set (7 files)** | **✅ 100%**      |
| `specs/` feature specs    | ⏳ 0 files exist |

### Code Quality (as of 2026-08-04, post-remediation)

| Metric                                                      | Status                                              |
| ----------------------------------------------------------- | --------------------------------------------------- |
| `npm run build`                                             | ✅ Passing                                          |
| `npm run lint` (incl. `@typescript-eslint/no-explicit-any`) | ✅ Passing, 0 warnings                              |
| `npm run test`                                              | ✅ 63/63 passing                                    |
| Known `any` usages remaining                                | 0                                                   |
| Known unguarded `error.message` leaks remaining             | 0                                                   |
| `next/image` adoption                                       | 3 of 36 `<img>` usages (rest deliberately deferred) |
| Repo-wide Prettier formatting applied                       | Not yet (134 files flagged, tool in place)          |

---

## Notes

### General

- This is a live production site, not a pre-launch build — every change to public-facing or admin-facing code has a real user/business impact, not a staging-only one
- No `specs/` directory exists yet; any non-trivial future feature should get one before implementation, per `AGENTS.md`

### Blockers

- None currently

### Dependencies for Open Work

- Supabase dashboard access — needed to verify whether a `bookings`-shaped table already exists before speccing real booking management
- A decision from the business owner on `src/app/test/page.tsx`'s fate
- A decision on whether/when to invest in rate limiting, error tracking, or the deferred `next/image` conversions

---

## Risk Tracking

| Risk                                                                                                                                      | Probability | Impact | Mitigation                                                                                                              | Status       |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------ | ----------------------------------------------------------------------------------------------------------------------- | ------------ |
| No rate limiting on public write endpoints                                                                                                | Medium      | Medium | None in place; would need `middleware.ts` or Vercel Edge Middleware if abuse is observed                                | 🔄 Open      |
| RLS is the sole database-side security boundary (no service-role key)                                                                     | Low         | High   | Deliberate design; policy correctness matters enormously — any new anon write path must go through a narrow RPC         | 🔄 Accepted  |
| `/admin/bookings` and `/admin/users` being placeholders could be mistaken for working features by anyone reading `AGENTS.md` in isolation | Medium      | Low    | Corrected in `context/01-project-overview.md` and this tracker; worth a note in `AGENTS.md` itself if it comes up again | 🔄 Mitigated |
| OneDrive sync causing false-negative build failures                                                                                       | Medium      | Low    | Workaround documented (`context/05-ai-workflow-rules.md`); root cause (dev environment location) not fixed              | 🔄 Open      |
| `any`-usage regression                                                                                                                    | Low         | Medium | Mitigated by `@typescript-eslint/no-explicit-any: 'error'` — new occurrences now fail lint immediately                  | ✅ Mitigated |
| Silent image regressions from a blind `next/image` migration                                                                              | —           | —      | Avoided by deliberately scoping the migration to 3 verified-safe cases instead of all 36                                | ✅ Avoided   |

---

## References

- `AGENTS.md` (root) — the authoritative engineering rules this tracker's decisions were made against
- [Product Vision](./00-product-vision.md)
- [Project Overview](./01-project-overview.md)
- [Architecture](./02-architecture.md)
- [UI Context](./03-ui-context.md)
- [Code Standards](./04-code-standards.md)
- [AI Workflow Rules](./05-ai-workflow-rules.md)
- [Current Issues](./current-issues.md)

---

**END OF PROGRESS TRACKER**
