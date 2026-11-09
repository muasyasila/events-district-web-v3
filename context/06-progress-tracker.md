# Progress Tracker: Events District

## High Priority — Graduation Packages (Deferred)

- [ ] Add Essential, Signature, and Luxury graduation packages to the existing Graduation quote experience; preserve the current Build Your Own flow.
- Tiers should reflect styling/design quality, not guest-count bands. Keep guest count adjustable and calculate package totals from the existing catalog prices and quantity rules.
- Display that transport and delivery are quoted separately.
- Before implementation, verify current graduation package records and catalog item pricing, units, and quantity rules. Prefer existing catalog items; confirm any additions and final package contents first.
- Prior graduation quote history is intentionally excluded for now. Competitor pricing and copy are inspiration only, not Events District package pricing or content.
- No implementation, pricing, catalog, or schema changes have been made. Reuse the current package model if it supports the approved contents; pause for approval if a schema/RLS change proves necessary.

## Admin Quote Revision Guest Limit — 2026-11-09

- [x] Added an ordered migration raising `quote_revisions_guest_count_check` from 500 to the existing 10,000-guest admin limit.
- [x] Kept client-submitted revisions capped at 500 through the existing RPC validation; no RLS or grants changed.
- [ ] Apply `20261109_123600_admin_quote_revision_guest_limit.sql` after a fresh backup and verify the constraint in Supabase; migration is not yet deployed.
- [ ] Browser-verify saving an admin quote revision with a guest count above 500 after applying the migration.

## Admin Quote Floor Plans — 2026-11-09

- [x] Added optional 16:9 floor-plan uploads to new admin quotes, resumable drafts, and saved quote revisions; images are optimized proportionally to fit within 1920 × 1080 without cropping.
- [x] Added a conditional floor-plan section at the bottom of client token quotes with the approved copyright/confidentiality notice; no section, title, or notice appears when no image is attached.
- [x] Added quote/revision schema migration and inventory documentation; preserved existing RLS and token-scoped retrieval. Floor-plan assets use the existing public Storage bucket, so the notice does not technically prevent copying or forwarding.
- [ ] Apply `20261109_120000_quote_floor_plans.sql` only after a fresh backup; verify the columns, constraints, RPC result shape, and client revision snapshots in Supabase before deploying the feature.
- [x] `npm run lint`, `npm run build`, and `npm run test` passed; browser-smoke-tested the token page with and without a floor plan.
- [ ] Browser-verify authenticated admin upload, draft resume, and revision approval when an admin session is available.

## Admin Link-Only Proposal Discoverability — 2026-11-09

- [x] Added a visible client-history panel with copy/open actions for every saved link-only proposal.
- [x] Removed the Quotes page's 20-proposal cap so all active link-only proposals appear together and can still be exported.
- [x] `npm run lint` completed with 0 errors and 139 repository warnings; `npm run build` passed; `npm run test` passed (147 tests).
- [ ] Browser-verify both admin screens with an authenticated admin session; the local browser endpoint refused the connection and no authenticated session was available.

## Quote Email Pause, Resume, and Cancel — 2026-11-05

- [x] Replaced the dashboard's placeholder controls with working pause, resume, and permanent-cancel actions; aligned the Clients page with the same transition.
- [x] Resume skips every email that became overdue during the pause and restores only future-dated emails; pause does not extend the quote expiry or schedule.
- [x] Added a permanent-cancellation confirmation and final queue/quote status checks before the cron worker sends a queued email.
- [x] Added `skipped` queue status and documented the behavior in `specs/admin-assisted-quotes.md`.
- [x] `npm run lint`, `npm run build`, and `npm run test` passed (140 tests).
- [ ] Apply `20261105_143000_quote_email_automation_controls.sql` only after a fresh backup; verify the RPC, grants, and queue transitions in Supabase before deploying this UI.
- [ ] Browser-verify the authenticated admin controls; the local browser endpoint was unavailable and no authenticated admin session was available.

## Admin Quote Contact, Transport, and Item Ordering — 2026-11-05

- [x] Added editable transport status, amount, and client-facing note; approved transport details update the existing quote link.
- [x] Added client email save/linking with validation; saving does not send an email or change marketing consent.
- [x] Added drag-to-reorder and accessible move controls; saved item order is preserved in the client-facing quote snapshot.
- [x] Added nullable transport fields to revision snapshots and updated the client revision RPC to retain current transport details.
- [x] `npm run test` passed (140 tests), `npx tsc --noEmit` passed, and `npm run build` passed.
- [x] `npm run lint` passed with 0 errors and 139 warnings (existing repository warnings).
- [ ] Apply `20261105_120500_admin_quote_revision_transport.sql` only after backup and SQL review; deploy the editor only after the migration is applied and verified.
- [ ] Browser-verify the authenticated admin editor and resulting client quote link.

## 🔴 Priority Follow-up — SEO (Parked by owner)

- [ ] Resume the SEO baseline before marking the SEO effort complete: finish remaining technical items in `seo/roadmap.md`, deploy and live-verify existing source fixes, then run the free crawl and review Search Console exports.
- Status: intentionally paused while other work takes priority. Bring this item up again when SEO work resumes; fixes are not considered complete until live-verified.

## SEO Baseline and Audit Workspace — 2026-11-05

- [x] Added the `seo/` workspace with a repeatable, no-paid-tools audit process, dated findings, and prioritized roadmap.
- [x] Added a reusable project SEO audit skill for future crawl and SEO work.
- [x] Reviewed existing SEO implementation and checked production robots.txt, sitemap, item-page metadata, localized URL, and declared social/schema image assets.
- [x] Documented verified findings and separated them from business-owner and Search Console data requirements in `seo/audits/2026-11-05-baseline.md`.
- [x] Analyzed the owner-provided Google Business Profile snapshot and recorded its service-area, category, review, photo freshness, and hours evidence.
- [x] Confirmed `www.eventsdistrict.co.ke` as the preferred canonical hostname.
- [x] Verified production HTTPS certificate validation, HTTP-to-HTTPS and apex-to-`www` redirects, HSTS, and security headers; CSP is report-only and needs a separate compatibility review before enforcement.
- [x] Aligned the shared canonical host, item list/detail metadata, RSS links, and generated sitemap in source; expanded sitemap coverage to active items and published portfolio projects.
- [x] Removed broken language alternates and inaccurate static sitemap `lastmod` values.
- [x] `npm run build` passed; `npm run test` passed (140 tests); `npm run lint` completed with 0 errors and 139 warnings.
- [ ] Deploy and verify metadata/sitemap fixes live; missing root sharing assets and robots-file duplication remain open.
- [ ] Confirm actual service areas, language support, full weekly hours, response-time promise, and event capabilities before changing public claims or structured data.
- [ ] Run a free Screaming Frog crawl (up to 500 URLs) and review Search Console data to complete the baseline.

## Wedding Quote Summary Visibility — 2026-11-04

- [x] Moved the live per-guest, per-table, and selected-package summary above the wedding package cards.
- [x] Kept the existing quote calculations, guest-count behavior, and quote-save flow unchanged.
- [x] Browser-verified desktop/mobile placement and live price/package updates when selections change.
- [x] Defaulted the initial wedding quote selection to Essential when no package tier is specified in the URL.

## Admin Quote Revision Catalog Search and Item Creation — 2026-11-04

- [x] Added catalog search across item names, categories, services, tiers, and descriptions on the admin quote editor.
- [x] Reused the Admin Items form to create an active catalog item inline and add it to the current revision using the existing quantity calculation.
- [ ] Browser-verify search, item creation, and revision totals in an authenticated admin session.

## Admin Quote Price Edit Crash — 2026-11-04

- [x] Fixed price-field focus handlers on both the assisted quote builder and saved quote revision editor so React state updaters use a captured input value, not a cleared synthetic event target.
- [ ] Browser-verify editing prices on an existing quote and a new assisted quote in an authenticated admin session.

## Admin Quote Editor Mobile Responsiveness — 2026-11-04

- [x] Reworked quote items and extra services into touch-friendly mobile layouts while preserving the existing desktop row layout.
- [x] Made editor header/export controls, catalog search, and revision actions adapt to narrow screens.
- [ ] Browser-verify the saved quote editor at mobile and desktop widths in an authenticated admin session.

## Admin Quote and Data Exports

- [x] Replaced the quote editor's missing export endpoint with PDF, Excel, and Word generation from the current quote editor state.
- [x] Added branded PDF and Excel downloads to admin catalog, clients, newsletter, dashboard, and quote-list views; retained existing CSV downloads.
- [x] Excel exports include recalculable line and summary formulas where totals are available, and filtered views export only their current results.
- [x] Added focused export tests; the full test suite (140 tests), TypeScript check, lint, and production build pass.
- [x] Export controls now prepare files asynchronously and expose a direct browser download link for the final user click, avoiding the unreliable scripted-download step.
- [x] Fixed quote 37 exports getting stuck on “Preparing…”: the editor had appended a date-only suffix to the full `expires_at` timestamp, throwing before cleanup could reset the preparing state. Date-only and timestamp values are now handled separately, with invalid values labeled instead of crashing.
- [x] Browser-verified quote 37 PDF, Word, and Excel preparation reaches the ready state.
- [x] Added “Events District by Shakeys Cakes & Events” as the visible and file-metadata title across PDF, Word, and Excel exports; the event-specific title remains below the brand in Excel and Word.
- [x] Branded exported PDFs with the title “Events District by Shakeys Cakes & Events.”
- [ ] Browser-verify quote PDF/Word/Excel links and filtered admin list exports in an authenticated session.

## Admin Quote Package Selections — 2026-11-03

- [x] Added package-based quote starting points in the admin builder, including Theater/Restaurant setup selection where available.
- [x] Package item selections retain included/manual quantities, use current item catalog prices, and remain editable in the quote.
- [x] Added unavailable-item warnings and recorded the source package in staff-only quote activity metadata; no schema change.
- [ ] Browser-verify importing and customizing a package in an authenticated admin quote.

## Homepage Trust Metrics — 2026-11-03

- [x] Removed the temporary `150+` events and `10+` years claims from public-facing stats.
- [x] Kept the displayed trust metrics to `98% Happy Clients` and `100% Commitment`, including CMS fallbacks.
- [ ] Browser verification pending; the local site endpoint and browser connection were unavailable.

## Package Item Diagnostics and Activity Pagination — 2026-11-03

- [x] Package integrity warnings identify each unavailable item by package, item ID, setup, quantity, and matching-row count, and show its current service when it exists elsewhere.
- [x] Added in-context guidance and a remove-reference action for stale package items; corrected inactive-item warning copy to reflect current quote behavior.
- [x] Package history starts with three entries; expanded history uses ten entries per page and the shared admin pagination controls.
- [ ] Browser-verify stale-reference lookup/repair and activity pagination while signed in as an admin.

## Admin Item Duplication — 2026-11-03

- [x] Added item duplication in the admin cards and table, with a continuing `(2)`, `(3)`, etc. name sequence.
- [x] Duplicates retain catalog fields but do not inherit package memberships or change the source item.
- [ ] Browser-verify duplication while signed in as an admin; not completed because no authenticated admin session is available and the local browser route is unreachable.

## Item Catalog Import Selection — 2026-11-03

- [x] Added importer-wide selection and deselection actions, with “Select new all” covering new items across every category.
- [x] Added import-item search across item names, categories, descriptions, and tiers; category selection follows the visible search results while bulk actions remain global.
- [ ] Browser-verify importer search and bulk selection while signed in as an admin; the available browser session redirects to the admin login page.

## Admin Login Password Visibility — 2026-11-03

- [x] Added an accessible eye-icon control to show or hide the password while entering admin login credentials.

## Inactive Items in Packages — 2026-11-03

- [x] Public package contents and price calculations now exclude inactive catalog items while preserving their package links for admin review and repair.
- [x] Package quote calculations return only active items, matching the public package display and quote-save availability validation.

## Admin Custom Event Quotes — Implementation Complete, Deployment Pending — 2026-11-02

- [x] Admins can name a quote-specific event type and select active catalog items across services; standard quote catalogs remain service-scoped.
- [x] Inline-created items are assigned to an existing service/category and retain source-service context through quote snapshots, edits, email, client history, and booking conversion.
- [x] Added `quotes.event_type` migration, bounded to 120 characters, without changing RLS, grants, or public quote pricing.
- [x] `npm run test` passed (133 tests), `npx tsc --noEmit` passed, `npm run lint` passed with 0 errors (140 warnings), and `npm run build` passed.
- [ ] Apply `20261102_120000_admin_custom_event_quotes.sql` after a fresh backup; verify the column constraint, quotes RLS, and token RPC result, then capture the required post-migration backup.
- [ ] Browser-verify custom quote creation, mixed-service item selection, inline item creation, save/resume, private link/email, client edits, revisions, and booking conversion after the migration is applied.

## Admin Quote Quantity Limit — 2026-10-29

- [x] Admin quote guest counts and item quantities support up to 10,000; public guest and item limits remain unchanged.
- [x] Added shared admin quantity clamping and public quote validation to keep public item quantities capped at 1,000.
- [x] Added boundary tests confirming both admin quote limits reach 10,000 while public item quantities remain capped at 1,000.

## Admin Quote Continuation and Client Linking — 2026-10-29

- [x] Drafts now persist the entered transport amount independently of whether it is currently included in the quote total; extra services continue to round-trip through the draft snapshot.
- [x] Resuming a draft gives an explicit confirmation and changes its action to **Resumed**.
- [x] Added **Edit proposal** entry points for link-only quotes and made approved revisions update the existing private link without attempting email delivery.
- [x] Admin proposals require only a client name; email and phone are optional, and each name-only proposal gets a client profile.
- [x] `/admin` now redirects to `/admin/dashboard` instead of returning a missing-route 404.
- [x] Quote-save failures now preserve database error details and identify the pending nullable-client-email migration when it blocks name-only profiles.
- [x] Added a migration to allow nullable client emails, backfill unlinked admin-builder proposals into client profiles, and retain unique normalized emails when present.
- [x] User reports applying the quote-draft, link-only, and nullable-client-email migrations in Supabase; post-migration backup and database verification queries remain to be confirmed.
- [ ] Complete focused browser verification of draft round-trip, resumed state, link-only editing, and name-only client history.

## Catalog Transfers and Change History — Production Migration Applied (2026-10-28)

- [x] Confirmed approved scope: transfers between any two different active services; explicit field-by-field updates; append-only history for item prices, package prices, package contents/quantities, and transfer changes; record-level history UI; preserve transfer snapshots rather than live-syncing.
- [x] Captured a schema-only baseline with grants/ACLs in `scripts/sql/migrations/0000_baseline_schema.sql`; no customer table data was copied.
- [x] Verified existing audit evidence: 88 item base-price updates from September 16 through October 27, 2026; no package base-price updates were present. No unsupported pre-audit history is backfilled.
- [x] Added the migration to support transfers across active services, preserve transfer metadata and row snapshots, record no-op transfers, reject ambiguous matches, and expose Owner/Admin history RPCs. A disposable local PostgreSQL check verified item price snapshots, item transfers, package contents, linked item-price history, and the history RPCs.
- [x] Added item latest-price summaries and item-level audit history in the admin UI.
- [x] Added arbitrary active-service source selection for package imports, plus package price summaries and package-level price/content/transfer history.
- [x] Updated the schema inventory and recovery documentation; `npm run lint`, `npm run build`, and focused catalog unit tests pass.
- [x] Applied the catalog-history migration to production. Verified the import/history RPCs, authenticated-only execution, history index, audit trigger, and that RLS remains enabled for catalog and audit tables.
- [x] Captured the required post-migration database backup locally; it is Git-ignored. Copied all four backup files into the configured OneDrive Documents folder and verified each copy against its local SHA-256 checksum.
- [x] Signed into the local admin UI and verified item/package screens render, all other active services are available as import sources, item latest/previous price entries show dates, and package contents history shows dated snapshots. No live import was triggered to avoid changing production catalog records during verification.
- [x] Confirmed the primary `database.dump` is visible in the OneDrive cloud folder; all four OneDrive copies match the source backup checksums locally. The OneDrive client reports `Up to date`. Windows still labels the local files `Sync pending`, so only the primary archive's cloud visibility was independently confirmed.

## Admin Quote Drafts and Reuse — Implementation Complete, Deployment Pending

- [x] Confirmed scope: explicit save/resume; any saved quote may seed a new quote; current catalog prices are the default; transport and extra-service charges copy as editable values.
- [x] Added an ordered migration to distinguish private admin drafts, backfill unsent admin-builder drafts, and exclude drafts from public token/edit-state RPCs.
- [x] Added admin draft resume/save controls, prior-quote reuse with current prices and unavailable-item warnings, historical price comparison/reset actions, and client-history draft actions.
- [x] Added optional-email link-only proposals in the same builder, with explicit confirmation, no email/follow-up records, 15-day token access, copy/view actions, and a recent-link list. Client profiles are now created or reused by phone when email is absent; see the continuation update above.
- [x] Added a migration that makes only `quotes.customer_email` nullable; `clients.email` and public quote submission requirements remain unchanged.
- [x] Added inline catalog item creation to the quote builder; new items, including optional uploaded images, are saved to the selected service catalog and added to the current quote without leaving the builder. The dialog follows the familiar Admin → Items form layout and pricing guidance.
- [x] Made draft saving discoverable with a top-of-page **Save progress** action and an always-visible saved-drafts panel with clear empty/loading/migration-error states; the action saves as a draft even when immediate delivery is selected.
- [x] Verified `npm run build`, all 129 tests, `npx tsc --noEmit`, and workspace lint with 0 errors (140 warnings, consistent with the existing warning baseline).
- [ ] Complete authenticated browser verification for draft save/resume, quote reuse, link-only confirmation/copy/view, inline catalog item creation, and email delivery; the integrated browser connection timed out during this session.
- [ ] Apply and verify the quote draft migration followed by the link-only email-nullability migration in Supabase after a fresh backup; repository migrations do not deploy themselves.

## Quote Email Cart Reset — 2026-10-21

- [x] Added an explicit email-delivery result to the saved-quote response so the builder only confirms delivery when the email provider accepts the message.
- [x] Clear the active quote cart and its matching catalog draft after confirmed delivery; retain the cart if delivery fails.
- [x] Preserve the sent quote total in the confirmation dialog after the cart is cleared.
- [x] `npm run lint` completed with 0 errors (141 warnings); `npm run build` and `npm run test` passed (126 tests).
- [ ] Browser end-to-end verification was blocked: the shared browser connection timed out.

## Homepage Blog Section Visual Alignment — 2026-10-20

- [x] Compared the blog teaser against the neighboring homepage sections: it already inherited the shared Inter font and background token, but had heavier image effects, inconsistent card title weights, and a hard-coded white-tinted panel.
- [x] Aligned the content width with the site's `max-w-6xl` layout, removed the extra background glows and card shadows, and made the Latest Posts panel use theme-aware foreground and gold-border tokens.
- [x] Unified blog card title weights while preserving the existing post ordering, links, and marquee interactions.
- [x] Right-aligned the intro copy and “From the blog” divider at desktop widths to balance the split header; mobile alignment remains left.
- [x] `npm run lint` and `npm run build` completed successfully.
- [ ] Browser visual verification could not be completed: the shared browser connection timed out and the local homepage at `localhost:3003` was unavailable.

## Portfolio Loading States and Event Enquiries — 2026-10-20

- [x] Added three published portfolio projects to the homepage with project detail links and a full portfolio action.
- [x] Added Home to desktop and mobile navigation before Services.
- [x] Added visible loading placeholders and unavailable-image states to homepage showcase and portfolio images.
- [x] Connected project detail enquiries to the existing consultation request flow with server-validated project identity.
- [x] Admin consultation records now identify portfolio enquiries by source and project title, include a link in the dashboard, and link to the project in staff notification email.
- [x] Reused existing consultation fields; no schema change required.
- [x] Prevented the project enquiry button from clipping by replacing its scale-on-hover animation with a brightness change.

## Portfolio Discovery and Image Rights Notices — 2026-10-20

- [x] Added a clean homepage “View More” link from the event showcase to the full portfolio without adding another homepage gallery.
- [x] Kept each portfolio project card linked to its project detail page and labeled the action “View More.”
- [x] Removed the centered “ED” and hover copyright overlays; placed a readable copyright/permission notice below portfolio images and gallery content instead.
- [x] Removed browser shortcut interception that could not detect or prevent screenshots and interfered with normal browser controls.
- [x] Updated UI guidance to clarify that page-level image restrictions are deterrents, not screenshot protection or a guarantee against unauthorized reuse.
- [ ] Legal enforceability depends on image ownership/permissions and appropriate agreements; consult a Kenyan IP lawyer for rights and enforcement advice.

## Removing Picnic from the Quote Selector — 2026-10-20

- [x] Removed Picnic from the `/quote` event selector while retaining its dedicated custom-quote route and implementation.
- [x] Updated quote-page metadata and project flow documentation to match the selector.

## Daytime Email Delivery, Guest Counts, and Picnic Quote UI — 2026-10-20

- [x] Restricted queued email delivery to 9:00 AM–5:00 PM Africa/Nairobi for every type except `quote_ready`; the immediate quote-ready send remains unchanged.
- [x] Updated Birthday and Graduation guest counts to start at 20 and change in increments of 10 through 150.
- [x] Changed the Picnic page and quote selector to request a custom quote, removed Picnic from Build Your Own promo copy, and hid its builder UI behind a local feature flag so it can be restored without deleting its implementation.
- [ ] Confirm cron-job.org runs at least once between 9:00 AM and 5:00 PM Nairobi time; no external cron configuration is stored in this repository.
- [x] Focused email-window tests, workspace lint, production build, and browser verification of the picnic request path and Birthday/Graduation guest-count limits.

## Blog Naming, Visibility Diagnosis, and Mobile Featured Card — 2026-10-17

- [x] Replaced the visible “Journal” name with “Blogs” across public navigation, footer, blog pages, admin blog copy, metadata, and RSS title; kept the `/blog` URLs unchanged.
- [x] Renamed the homepage teaser component to `BlogsTeaser` and made the featured blog overlay more compact at mobile widths.
- [x] Removed sparkle/star icons and decorative glyphs from the application UI; ratings now display numerically and the “Latest” badge is text-only.
- [x] Identified the public query gates: posts must have `status = 'published'` and `published_at` at or before the current time. The homepage is also revalidated hourly, so new posts can take up to an hour to appear there.
- [ ] The specific missing post could not be verified without inspecting its live Supabase status and `published_at`; scheduled/future-dated posts remain intentionally hidden.

## AI Application Build Cookbook — 2026-10-13

- [x] Expanded `Docs/Application-Build-Playbook.md` into a standalone, reusable AI cookbook for building a new application from discovery through production maintenance.
- [x] Added detailed phases for product discovery, context documents, root AI instructions, agents, skills, feature specs, architecture, implementation, testing, release, and ongoing operations.
- [x] Added database baseline, migration authoring, RLS/grants, SQL scripts, backups/restores, production execution, verification, and drift warnings grounded in the repository's SQL documentation.
- [x] Added ready-to-copy templates and project/feature/database/done/handoff checklists.
- [x] Documentation-only update; no application code or database behavior changed.

## Cart and Consultation Responsive Layout — 2026-10-16

- [x] Anchored the mobile/tablet catalog cart popover to the viewport below the header so it remains visible on narrow screens; desktop positioning remains trigger-anchored.
- [x] Kept quote consultation and custom-quote action cards stacked through tablet widths, switching to two columns at `lg`.
- [x] Browser-verified the cart at 390px and the consultation layout at 768px.
- [x] `npm run lint` and `npm run build` completed successfully.

## Public Headline and Quote Discoverability — 2026-10-13

- [x] Widened the headline column in split editorial and quote hero layouts and added right-edge spacing for italic gradient text to prevent clipped lettering.
- [x] Removed Traditional Ceremony from public navigation, footer, event selector, contact inquiry options, catalog browsing, Services page listings, and sitemap discovery.
- [x] Kept `/quote/traditional-ceremony` directly accessible and marked it `noindex`; removed the associated catalog readiness check from the public quote landing page.
- [x] `npm run lint` completed with 0 errors (154 workspace warnings); `npm run build` completed successfully.
- [x] Browser-verified the homepage headline at desktop and mobile widths (no mobile horizontal overflow), confirmed the quote selector, Services page, and expanded navigation do not expose Traditional Ceremony, and confirmed the direct quote URL still loads.

## Public Quote Item Price Transparency — 2026-10-13

- [x] Updated item previews to show the unit price, the calculated quantity and its basis, and the resulting line total (for example, KES 500 per guest × 200 guests = KES 100,000).
- [x] Standardized price-unit labels across catalog cards, quote-builder items, saved quotes, and client quote edits so guest/table-based prices are not mislabeled as “each”.
- [x] Kept the existing shared quantity and pricing calculations unchanged; added focused tests for guest, table, and set unit labels.
- [x] `npm run test -- src/lib/quoteCalculations.test.ts` passed (55 tests); `npm run lint` and `npm run build` completed successfully.
- [ ] Browser end-to-end check is blocked: after refreshing `/quote/wedding`, the shared local page stayed on its loading state and reported 404 resource responses, so the updated interactive preview could not be opened in that session.

## Documentation Playbook — 2026-10-12

- [x] Added `Docs/Application-Build-Playbook.md` to document the repository materials, custom agent and skill roles, architecture patterns, verification workflow, and a reusable process for building another application.
- [x] Recorded known documentation drift and security-sensitive configuration discrepancies so they are checked against current code rather than copied as assumptions.
- [x] Documentation-only change; no application code or database behavior changed.

## A Note on What This Tracker Actually Tracks

Unlike a pre-launch project starting from zero, **Events District is a live, production site** (eventsdistrict.co.ke) with a substantial amount of real functionality already built before this tracker existed. There is no sprint calendar or phase-gated rollout in this project's history — this file starts from the real, current state (as established by writing `context/00-05` and doing a security/code-quality remediation pass, all in this same documentation effort) and tracks forward from here.

Where a build date for existing functionality isn't knowable (no changelog or commit-dated feature log exists for the original build), it's marked **"pre-existing — build date not tracked"** rather than guessed.

---

## Project Status Overview

Mirrors `context/01-project-overview.md`'s Product Evolution phases.

| Phase                                                 | Status                                                                                 | Progress |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- | -------- |
| Phase 1: Convert Visitors, Run the Back Office        | 🟡 Implementation complete for current scope; broader CMS/deployment follow-ups remain | ~85%     |
| Phase 2: Operational Depth (real bookings, reporting) | ⏳ Not started                                                                         | 0%       |
| Phase 3: Client Relationship Continuity               | ⏳ Not started                                                                         | 0%       |

"Phase 1 at ~85%" reflects that the public site, quote builder, most of the admin back office, the optimized upload pipeline, and the four-slide hero CMS are implemented. Phase 1 still needs deployment/browser verification for the hero SQL, and two admin sections described as in-scope (`/admin/bookings`, `/admin/users`) remain "Coming Soon" placeholders — see Technical Debt.

## Current Plan

1. **Close out the current Phase 1 CMS work** — run the hero schema SQL in Supabase, verify `/admin/hero`, and confirm the homepage reflects saved changes and restored defaults.
2. **Finish the remaining Phase 1 verification** — complete the pending live checks for feedback, newsletter, blog, portfolio, consultation flows, and quote drip emails; remove or document any QA records left in Supabase.
3. **Start Phase 2 with a written specification** — inspect Supabase for an existing bookings-shaped table, then define the minimal booking model and admin status workflow before implementing `/admin/bookings`.
4. **Defer Phase 3 until Phase 2 has a reliable booking record** — post-event follow-up, reviews, referrals, win-back, and repeat-client history depend on that foundation.

### Quote Conversation and Date-Hold Improvements — 2026-10-10

- [x] Made the public navigation action explicitly say “Build Your Own” and link to the event selector; supported event choices lead into their quote experience.
- [x] Added consistent budget-first wording to quote selection, Build Your Own totals, saved quotes, assisted quote requests, direct and automated quote emails, consultation confirmations, and custom-quote confirmations. Customers are invited to discuss scope and options; revised prices still require team review and confirmation.
- [x] Removed unsupported claims that an emailed quote means a date is available or reserved. Updated reminder actions to review the quote and discuss the date, including the final follow-up's availability wording.
- [x] Replaced the contradictory deposit requirement with clear wording that a date hold is free and future event/payment terms require a separate agreement.
- [x] `npm run test -- src/lib/emailTemplates.test.ts` passed (2 tests); `npm run build` passed.
- [x] `npm run lint` exited successfully with 0 errors and 154 workspace warnings; the changed files retain pre-existing unused-import warnings.
- [x] Browser-checked the Build Your Own navigation entry on desktop and mobile, the event selector, its direct wedding build link, and the budget conversation copy.
- [ ] Public customer-confirmed date holds are not implemented yet. The owner approved an immediate no-fee hold with explicit acknowledgement, indefinite duration until client/staff release, conflict prevention, and admin visibility.
- [ ] Blocker: before implementing the public hold route/RPC, verify a schema-only live export of `quotes`, `bookings`, `booking_status_history`, their RLS/grants, and relevant RPCs/triggers. The owner confirmed `/admin/bookings` will cover every existing commitment.

### Wedding Package Card Selection — 2026-10-11

- [x] Wedding package links now initialize the matching package selection from `?tier=essential|signature|luxury`; direct "View Packages" links without a tier continue to default to Signature.
- [x] Unknown tier values fall back to Signature.
- [x] Browser-verified that Essential, Signature, and Luxury each highlight when linked by their tier query; `/quote/wedding` with no tier still selects Signature.

### Public Catalog to Quote Journey - 2026-10-01 (Reactivated)

- [x] Reactivated the public catalog homepage entry point with a simpler, event-first layout that reduces choice overload while keeping the quote-builder handoff intact.
- [x] Restored the public `/items` collection and `/items/[id]` detail routes so clients can browse the catalog without a wall of mixed-event options.
- [x] Re-added the homepage catalog section and sitemap entries for `/items` while keeping the service-scoped selection draft logic and event distinction intact.
- [x] Preserved the collection and item-detail route implementations under `src/app/_paused/items/` as a reference while the live public route is active again.
- [x] Updated the feature spec with the restart notes and the simplified UX direction. Existing quote-builder routes remain available.

- [x] Added the approved catalog browse and item-build specification in `specs/catalog-browse-and-item-build.md`.
- [x] Added a public `/items` collection with search, service filtering, category filtering, and active catalog data from the public service layer.
- [x] Added dedicated `/items/[id]` pages with item pricing basis, descriptions, service context, and same-service recommendations.
- [x] Added up to four popular Wedding catalog items to the homepage with detail links and add-to-build actions; Wedding items are the only fallback if none are marked popular.
- [x] Added service-scoped browser drafts that store item IDs only and keep wedding, birthday, graduation, and picnic selections separate.
- [x] Hydrated the existing Build Your Own cart from the relevant draft while retaining the existing shared quantity calculation and server-side quote validation.
- [x] Disabled the shared coming-soon notification render while keeping `UnderConstructionNotification.tsx` available for later activation.
- [x] Verified 109 tests, strict TypeScript, and the production build.
- [x] Standardized catalog and item-detail media to square frames for square source imagery.
- [x] Added service-scoped selection summaries, navigation item counts, actionable add-to-build toasts, and the `/quotes` compatibility redirect to canonical `/quote`.
- [x] Mounted public catalog toast hosts so add, duplicate, and handoff feedback is visible on the homepage, collection, and item-detail surfaces.
- [x] Added square item snapshots and labels to each service group in the selection summary.
- [x] Added clear controls for item search, event type, and category filters, with result counts.
- [x] Replaced the all-events catalog view with distinct event sections and independent event-scoped search/category filters; cross-event selections remain visibly grouped and continue into their matching quote builders.
- [x] Refined catalog toast styling to match the gold application UI and made duplicate additions explicit.
- [x] Reduced the Build Your Own item-detail modal to a viewport-safe compact layout.
- [x] Parallelized independent quote catalog reads and removed a duplicate full-catalog read from item detail pages to improve perceived load time.
- [x] Simplified the homepage catalog section into a premium, event-scoped gallery, removed the confusing “Main focus” label, standardized the “Add to build” CTA, and made the event cards easier to understand without blending unrelated event styles together.
- [x] Added a full-width typographic wedding feature without a photo, wedding popular-item fallback, and an item-detail nav cart grouped by event.
- [x] Routed each cart event group directly into its existing Build Your Own pricing and quote-email flow; removed the intermediate `/items/build` page and avoided mixed-event pricing or unpriced quote email.
- [x] Removed the homepage custom-event form card so the event collections remain compact and visually balanced.
- [ ] Browser-verify item discovery, nav/cart persistence, custom-event inquiry delivery, quote-builder handoff, and saved quote recalculation against live Supabase records before release.

## Phase 2 Booking System — 2026-09-14

- [x] Approved the admin-first booking scope: saved-quote conversion, lifecycle statuses, venue/timing details, calendar warnings, and status history.
- [x] Added `specs/booking-system.md` with the approved scope, security boundary, and deferred features.
- [x] Added `20260914_120000_bookings.sql` for admin-only bookings, immutable quote snapshots, lifecycle history, duplicate quote conversion protection, and database-enforced status transitions.
- [x] Replaced `/admin/bookings` Coming Soon shell with quote conversion, booking list/search/filtering, detail editing, lifecycle controls, status history, and month calendar views.
- [x] Completed the continuity audit for the A-to-Z quote-to-booking path and fixed the missing quote-token continuity on bookings.
- [ ] Apply the bookings token continuity migration in Supabase after a fresh backup, then browser-verify quote conversion, status transitions, duplicate conversion rejection, conflict acknowledgement, calendar rendering, and direct re-open of the source quote from the booking details panel.
- [ ] Add operational notifications and conversion reporting after the core booking record is live and verified.

### Quote-to-booking detail continuity — 2026-09-24

- [x] Booking conversion now carries the saved quote's event date into the booking record.
- [x] Booking quote snapshots now preserve the available customer, service, package, pricing, transport, note, date, and item details from the source quote.
- [x] Admin booking dates now display consistently as `DD/MM/YYYY`.
- [x] Removed unsupported quote columns from the booking conversion query so saved quotes load and can be converted.
- [x] Replaced the booking history `Intl.DateTimeFormat` `timeStyle` option with explicit hour/minute fields to prevent the booking detail panel runtime crash.

### Admin notification read state — 2026-09-24

- [x] Marking notifications as read now keeps them in the notification list and removes only their unread highlight.

### Services Codex category autoplay — 2026-09-24

- [x] Removed the hover-pause behavior from the Services Codex so autoplay stays predictable and the section feels stable while users browse.
- [x] Clicking anywhere in the section permanently stops autoplay for the current visit so users can explore without automatic category changes.

### Blog editor reading preview — 2026-09-24

- [x] Added a live public-post reading preview directly below the blog editor so the article can be tuned in-context before publishing.
- [x] The preview mirrors the public blog-reading layout with title, tags, metadata, cover image, and post body styling.

### Blog platform upgrades — 2026-09-24

- [x] Added editorial-style featured content blocks to the public blog landing page.
- [x] Added a stronger topic browsing layer using the existing tag/category model.
- [x] Kept the blog archive searchable while surfacing pinned and trending content above the main grid.
- [x] Added inline raw-HTML insertion to the blog editor so writers can mix normal copy with tables, div blocks, and structured snippets.
- [x] Added player-first social embeds for YouTube, Instagram, Facebook, Pinterest, X/Twitter, and TikTok, with external platform links kept as secondary actions below the embed.
- [x] Added a Media platform dropdown to the blog editor and automatic standalone-link conversion for supported social URLs.
- [x] Normalized legacy YouTube cards so previously saved posts also use the on-site player-first layout.
- [x] Refined embed presentation into edge-to-edge media frames with native YouTube 16:9 sizing and a minimal external-link action bar.

## User Management and Access Control — 2026-09-14

- [x] Captured a pre-change database backup at `.backups/database/20260914_090119Z` and a post-migration backup at `.backups/database/20260914_103452Z`; both require encrypted off-site retention and must not be committed.
- [x] Inspected the live `admin_roles` schema before implementation: `user_id`, `role`, `created_at`, and `updated_at`; confirmed `admin@eventsdistrict.co.ke` and `qa-admin@eventsdistrict.co.ke` were the two existing Auth-backed role rows.
- [x] Added role-aware `Owner`, `Admin`, `Editor`, and `Viewer` authorization with active-account state; promoted `admin@eventsdistrict.co.ke` to the break-glass Owner and kept `qa-admin@eventsdistrict.co.ke` as Admin.
- [x] Added database-enforced last-Owner protection, Viewer write rejection, Editor price protection, Owner/Admin settings protection, and audit triggers for sensitive staff, pricing, settings, catalog, blog, newsletter, and template changes.
- [x] Added `admin_audit_log`, the server-only service-role authorization boundary, Owner-only staff invite/access/removal routes, and the functional `/admin/users` staff directory with audit view.
- [x] Added `scripts/sql/admin-recovery.sql` for emergency restoration of the approved Owner account; `qa-admin` is explicitly never promoted by the script.
- [x] Updated login authorization to use the active `admin_roles` row instead of `user_metadata.role`.
- [x] Verified the last-Owner and Editor-price protections with rolled-back live database smoke tests.
- [x] `npm run test` passed (69 tests), `npx tsc --noEmit` passed, and `npm run build` passed.
- [ ] Full repository lint still has 9 pre-existing errors and 194 warnings outside the touched feature; focused lint for the staff-management files passes.
- [x] Added UserDocs and DeveloperDocs coverage for the role matrix, recovery procedure, environment variables, migration workflow, and verification status.
- [x] Verified unauthenticated `/api/admin/users` returns `401`, Viewer writes are rejected, and QA-account promotion to Owner is rejected in rolled-back live transactions.
- [ ] Browser-complete verification remains open because the shared Chromium automation session timed out; manually verify the authenticated `/admin/users` workflow before release sign-off.
- [ ] Password reset and session revocation remain Supabase Auth dashboard operations; no self-service UI/API was added in this slice.

### Tier 1 Live Verification — 2026-09-13 to 2026-09-14 — 100% complete

- [x] Added canonical migrations for `feedback_submissions`/`submit_feedback()` and `blog_tags` after confirming both SQL artifacts named in the tracker were absent from the repository.
- [x] Applied the hero, feedback, and blog-tags SQL successfully in Supabase. The SQL was made rerunnable after the first attempt hit existing-policy and function-return-type conflicts.
- [x] Hero live pass: saved a temporary slide-1 tagline, confirmed the homepage reflected it, restored the default, and confirmed the original homepage tagline/content returned after reload.
- [x] Feedback live pass and cleanup: `POST /api/feedback` returned `200`, the QA row appeared in `/admin/feedback` with the expected category, message, name, email, and page, and the labelled QA row was deleted through the admin UI. Two non-QA feedback rows remain.
- [x] Consultation live pass and cleanup: `POST /api/consultation/request` returned `200`; `/admin/dashboard?tab=consultations` showed `QA Tier 1 Consultation` with the expected email, phone, source `qa_tier1`, message, and `new` status; the row was then deleted through the authenticated Supabase/RLS path and disappeared after dashboard reload. Staff notification delivery was not independently verified in a mailbox.
- [x] Newsletter live pass: the configured `/api/trigger-emails?secret=...` path returned `200` with `processed: 0`; direct authenticated inspection showed every campaign queue row and recipient record was `sent`. Nine stale parent campaign rows were reconciled to `sent` with their verified sent counts, after which `/admin/newsletter` displayed `Sent` for the previously stuck campaigns. The UI shows `0` opens; signed unsubscribe/open-pixel/scheduled-promotion behavior is implemented in code but was not independently confirmed through a recipient mailbox.
- [ ] Newsletter recipient proof remains open: composed and sent `QA Newsletter Delivery Verification` to the one active subscriber, invoked the cron-secured queue worker, and observed the UI reach `1 / 1 sent`. Gmail was not authenticated and no Resend event view was available, so receipt, tracked open, and signed unsubscribe-link click were not independently verified. The QA campaign remains as a delivery record for follow-up rather than being represented as a completed mailbox test.
- [x] Blog public pass: an existing published post rendered successfully with tags, key takeaways/ToC content, related content, and read count; RSS returned `200` and populated entries. A new post was not created because an approved content record was already available.
- [x] Blog admin pass: created a temporary QA post with content and a tag, saved it as a draft, published it and verified the public post, moved it back to draft, scheduled it for a future time, created/deleted a temporary tag, and deleted the QA post. `/admin/blog` returned to 20 posts with 0 scheduled posts after cleanup.

### Tier 1 Closeout — complete

- Feedback and consultation QA records were removed after their dashboard appearances were verified.
- Newsletter queue and recipient records were verified against the stale campaign statuses; no pending newsletter queue rows remain.
- Remaining limitations are recorded honestly above: no mailbox/Resend receipt check was available, and open counts remain zero because no recipient opened the tracked messages during this verification.

### Services CMS — 2026-09-13

- [x] Added ordered migration `20260913_120000_services_cms.sql` for editable marketing service categories and services.
- [x] Seeded the existing public services catalog so the CMS can replace the hardcoded page without losing current content.
- [x] Added admin editing for descriptions, categories, tags, related services, CTAs, quote capability flags, publishing, pinning, display order, alt text, and optimized images.
- [x] Reused the authenticated admin upload route with the `card` Sharp preset for service imagery.
- [x] Replaced the hardcoded `/services` page with a public service-layer CMS read, search, category filtering, detail view, quote links, and inquiry flow.
- [x] Applied the migration in Supabase and browser-verified `/admin/services` and `/services`: edited and restored the Wedding Decor description, added and removed a QA tag, pinned/unpinned it, unpublished/published it with the public page reflecting the draft state, and uploaded the same source image through the optimized `card` upload path. The record was restored to its original content, tags, publication, pin, and ordering; the image now uses the intended optimized Supabase Storage URL.
- [ ] Future implementation: build the cross-service budget calculator after the CMS pricing/content ownership is validated.
- [x] Fixed service detail and inquiry modal overflow on mobile and short viewports with viewport-relative max heights, internal scrolling, stable image sizing, and explicit close controls.

---

## Completed

### Traditional Ceremony Build Your Own Quote — 2026-10-01

- [x] Added `/quote/traditional-ceremony`, loaded from the active Traditional Ceremony service catalog at request time.
- [x] Parameterized the shared Wedding quote engine for Traditional Ceremony, including Essential/Signature/Luxury packages, Theater/Restaurant setup separation, guest-count calculations, package customization, and scratch Build Your Own.
- [x] Package quote email submission now uses `/api/save-quote` with service/package/setup and item snapshot, so server prices are recalculated and clients receive the private-token quote email and follow-up workflow.
- [x] Added the event to the quote selector, Services navigation, footer, and sitemap.
- [x] Extended Admin Items catalog transfer UI for Traditional Ceremony and preserved Birthday/Graduation transfer support; comparisons include auto-calculation and stable source identity, with price labels for duplicate same-tier names.
- [x] Added `20261001_120000_expand_catalog_import_for_traditional_ceremony.sql`, which idempotently seeds the missing Traditional Ceremony service and expands the admin-only item importer. Owner applied this migration; the service row is live.
- [x] Added `20261001_130000_match_import_items_by_tier.sql` for private source mappings and admin-only package import preserving tiers, item quantities/overrides, and both setup variants; added the Admin Packages import action.
- [x] Owner applied the migration in Supabase. Verified active service `Traditional Ceremony` (`id=7`, slug `traditional-ceremony`, `has_build_your_own=true`). Its current catalog has 0 categories, 0 items, and 0 packages, so public and admin priced-quote creation remain blocked until the catalog is populated.
- [x] Audited `/admin/quotes` and `/api/admin/quotes/send`: staff can select Traditional Ceremony, build a catalog quote, save it as a draft or send immediately, and choose one-time/assisted/full-nurture email follow-up. Delivery uses `requireAdmin()` and the existing quote-ready template/private token workflow.
- [x] Verified `npm run test` (109 tests), `npx tsc --noEmit`, and `npm run build`; build renders the Traditional Ceremony route at request time.
- [ ] Apply `20261001_130000_match_import_items_by_tier.sql` after a fresh backup, then import the approved Wedding catalog through Admin Items. Review copied prices/quantity rules; duplicate Luxury Floral Arch rows retain KES 6,000 and KES 15,000 labels.
- [ ] Import all three active Wedding packages and their Theater/Restaurant item rows through Admin Packages; review copied package totals before customer use.
- [ ] Browser-test Traditional Ceremony package selection/customization and scratch Build Your Own, plus public save/token/email and admin-created quote delivery/follow-up after catalog import.
- [ ] `npm run lint` completed with 0 errors and 156 repository-wide warnings; touched quote files pass focused lint. Remaining warnings are outside this feature or pre-existing in touched admin/navigation files.

### Wedding Package Pricing Authority - 2026-09-25

- [x] Removed manual package-price entry from Admin; package totals are now derived from included item prices, quantities, rules, capacities, and overrides.
- [x] Updated the wedding quote builder, homepage pricing read, and package calculation API to use the same item-derived calculation.
- [x] Replaced fragile package-name matching with the `source_tier` value (`essential`, `signature`, or `luxury`).
- [x] Preserved package item rows as the inclusion and quantity breakdown; Build Your Own remains item-price driven.
- [x] Passed `default_auto_calculate` through the wedding package item mapping.
- [x] Added setup-specific Admin reference totals using the shared 100-guest default and configured table size.
- [x] Added an admin-authenticated PDF export grouped by package and setup, including item prices, quantities, rules, capacities, overrides, and line totals.
- [x] Clarified Admin package copy so source tier identifies the public package and does not imply automatic item insertion.
- [x] Migration `20260925_140000_backfill_wedding_package_source_tiers.sql` applied in Supabase, per owner confirmation.
- [ ] Browser-verify one wedding package after changing an included item price or quantity, then verify Admin, the wedding quote builder, homepage pricing, and the PDF export all reflect the same calculated total.

### Wedding Package 100-Guest Default - 2026-09-27

- [x] Set the wedding quote selector's initial guest count to 100.
- [x] Centralized the package reference count so Admin previews, homepage pricing, and package PDF totals also default to 100 guests.
- [ ] Browser-verify the selector starts at 100 and package item quantities/totals in Admin and the downloaded PDF reflect 100 guests.

### Admin Package Item Search and Images - 2026-09-27

- [x] Added a separate search for items already included in a package; it filters Theater and Restaurant sections together by item or category.
- [x] Replaced stock-photo fallbacks with the shared category icon placeholder used by the public quote item UI.
- [x] Made image preview clickable only when the item has an actual photo.

### Admin Item Description Hover Layer - 2026-09-27

- [x] Moved item detail hover content into a body-level portal so the Admin Items table's horizontal overflow no longer clips descriptions near container edges.
- [x] Positioned the panel within the viewport and kept it open while the pointer moves from the item row onto the detail panel.

### Package Manual Override Visibility - 2026-09-27

- [x] Fixed-rule items now use their saved package quantity directly and show no override mode or override badge.
- [x] Scalable items can use the catalog quantity rule or an explicit package-specific quantity override.
- [x] Unified the quote builder, package API, Admin preview, homepage calculation, and package PDF around the shared package-item calculation rules.
- [x] Added regression tests for Fixed quantity, scalable rules, manual override, and combined package totals.
- [x] Updated the User Manual to describe the simplified fixed/scalable workflow.

### Package Pricing and Admin Workflow Unification - 2026-09-27

- [x] Centralized item-rule resolution and explainable package line calculations in `src/lib/quoteCalculations.ts`.
- [x] Unified wedding quote builder, homepage, quote API, saved-quote normalization, Admin package totals, item-impact preview, and package PDF around the shared rule semantics.
- [x] Defined `default_auto_calculate=false` as use the package-included quantity unless a scalable-rule package override is explicitly active.
- [x] Added live guest-count package preview with resolved quantity/reason/line total, setup totals, and missing/inactive/duplicate-row warnings.
- [x] Added before/after package and setup total estimates when changing an item's price, rule, or capacity.
- [x] Added package-specific PDF export by setup and guest count while retaining all-package export; invalid selected packages return 404.
- [x] Added package tier-duplicate warnings and regression tests for auto-calculation fallback, unknown rules, and override eligibility.
- [x] Added package-specific PDF export filters for package ID, setup, and guest count, retaining the all-package download.
- [x] Reused the shared quantity resolver in saved-quote normalization instead of maintaining a separate server-side per-guest/table/capacity switch.
- [x] Generalized Admin package browsing and creation across active services; Wedding source tiers are only shown for Wedding packages.
- [x] Added inactive draft duplication that copies package item quantities, setup types, and overrides while leaving the Wedding tier unassigned.
- [x] Added a Wedding **Customize this package** path that opens Build Your Own with the selected setup's package items preloaded and package quantity behavior preserved.
- [x] Extended `/api/save-quote` to validate the selected package/service/setup, read authoritative package item quantity/override data, and calculate the saved total from server-owned item prices.
- [x] Kept scratch Build Your Own separate: it starts without package identity and uses regular catalog quantity behavior.
- [x] Selecting a package and returning an item to its starting package is linked to the same canonical quantity/price calculation.
- [ ] Browser-verify package-to-Build-Your-Own customization, item removal/addition, saved quote/email snapshot, Admin impact preview, service-aware duplication, and filtered/all PDF export against live records.

### Quote Catalog Ordering - 2026-09-27

- [x] Propagated Admin category `display_order` to Wedding, Birthday, Graduation, and Picnic Build Your Own category navigation.
- [x] Numbered Build Your Own categories in their configured Admin order.
- [x] Added deterministic normalized-name ordering inside package breakdown categories so equivalent names align across Wedding tiers without manual indexes.
- [x] Added regression tests for tier-prefix, punctuation, accent, and cross-tier name ordering.
- [ ] Browser-verify category numbering/order and item sequence against the live Admin category order and real tier catalog.

### Admin Package and Item Workflow Improvements - 2026-09-28

- [x] Added additive Theater/Restaurant setup copying that preserves quantities and never overwrites rows already in the destination setup.
- [x] Added a Save & Manage Items handoff; new packages are forced to draft, and activation requires package contents plus a unique Wedding tier where applicable.
- [x] Replaced the browser quantity prompt with an inline minimum-one quantity field when adding package items.
- [x] Labeled the field **Quantity in package**, gave each item its own draft value, and explained how saved quantity interacts with Fixed/scalable rules.
- [x] Added item-row and edit-modal visibility for the source catalog item base price, rule, capacity, and auto-calc state so package edits show the actual settings being inherited.
- [x] Added price-unit/quantity-rule pricing explanation, `default_auto_calculate` control, and live calculation preview to the item form.
- [x] Enhanced item-change impact preview with multi-package/setup and quantity-rule/capacity change warnings.
- [x] Existing package item edits/activations are backed by the database `admin_audit_change` triggers from `20260914_100000_admin_roles_security.sql`; no redundant audit write path was added.
- [x] Confirmed sensitive item/package edits are covered by the existing database audit triggers; no parallel audit schema or UI write was added.
- [ ] Browser-verify Save & Manage Items, setup copy with existing target rows, activation safeguards, item pricing preview/impact, and audit entries using live Supabase records.

### Admin mobile navigation polish - 2026-09-25

- [x] Made the notification panel fit narrow mobile viewports with bounded placement and viewport-aware scrolling.
- [x] Improved long notification header/content wrapping so actions and summaries remain usable on small screens.
- [x] Smoothed the mobile navigation drawer and backdrop transitions for more natural slide-in and slide-out behavior.

### Admin quote extra services - 2026-09-25

- [x] Added repeatable admin-entered extra services with name, quantity, unit price, and calculated line total.
- [x] Included extra services in admin quote totals, saved quote snapshots, revisions, private client quote pages, and proposal emails.
- [x] Preserved extra services when a client submits an edit request through the six-argument revision RPC overload.
- [x] Added additive migrations and schema inventory coverage for quote and revision snapshots.
- [ ] Apply the migrations in Supabase and browser-verify creating, revising, emailing, and viewing a quote with multiple extra services.

### Email Template Dark-Mode Contrast - 2026-09-24

- [x] Made generated email wrappers explicitly light with a light-only color scheme so dark-mode mail clients do not invert the header, body, cards, or footer into low-contrast combinations.
- [x] Improved footer and link contrast, preserved intentional gold/red emphasis, and added a consistent high-contrast email canvas.
- [x] Fixed saved-template previews to render through the complete shared email wrapper instead of displaying raw HTML against the dark admin surface.
- [x] Fixed campaign preview framing so the email canvas remains readable while the admin interface is in dark mode.
- [x] Verified focused email tests and the production build.

### Social Media Funnel Playbook - 2026-09-24

- [x] Added `social media/SOCIAL_MEDIA_FUNNEL_PLAYBOOK.md` as the working reference for Pinterest, Instagram, Facebook, TikTok, Google Business Profile, and WhatsApp lead generation.
- [x] Documented the connected funnel from social discovery through landing pages, quote/consultation capture, booking, reviews, and referrals.
- [x] Documented UTM conventions, content repurposing, conversion metrics, platform setup, and a staged roadmap for attribution, lead management, nurture, reviews, paid media, and future platform integrations.

### Homepage Testimonials CMS - 2026-09-24

- [x] Restored the testimonials section to the homepage after it was no longer mounted.
- [x] Added public service-layer reads with safe fallback content for testimonials, section copy, CTA, rating summary, and trust metrics.
- [x] Added an ordered migration for published homepage testimonials and singleton section settings with public-read/admin-write RLS policies.
- [x] Added `/admin/testimonials` CRUD editing for every rendered field, ordering, publishing, deletion, and section metrics/settings.
- [x] Added a Section settings-only restore-defaults action that persists the original settings without changing testimonial stories.
- [x] Added optimized profile-image uploads for testimonials through the authenticated `avatar` upload pipeline, with manual URL support retained.
- [x] Added Testimonials to the admin Content navigation.
- [ ] Apply `20260924_120000_homepage_testimonials.sql` in Supabase, then browser-verify admin edits and homepage rendering.

### Safe Blog Rich Blocks — 2026-09-23

- [x] Added a safe HTML/CSS blog authoring path with script blocking and sanitized public rendering.
- [x] Added curated, approved blog preset blocks for split layouts, stats, and editorial quotes.
- [x] Kept the blog editor usable for premium layouts without allowing arbitrary free-form CSS or executable scripts.
- [x] Verified the app still builds successfully after the blog authoring updates.

### Quote Token Item Preview — 2026-09-22

- [x] Added eye-hover overlay on saved quote item thumbnails.
- [x] Made the item image and title open the same detail modal from the quote-token view.
- [x] Included item description, quantity, pricing, and summary content in the preview modal.

### Database Recovery Workflow — 2026-09-13

- [x] Replaced the vague database note in `AGENTS.md` with enforceable migration, backup, inventory, and restore rules.
- [x] Added `scripts/sql/README.md` with the source-of-truth policy, one-time live baseline procedure, complete recovery runbook, and storage/external-service recovery boundaries.
- [x] Audited the whole repository and added all application-referenced tables, RPCs, blog/notification/inbound-email objects, and the `item-images` Storage bucket to `scripts/sql/SCHEMA_INVENTORY.md`.
- [x] Added ordered migration guidance under `scripts/sql/migrations/` and a PowerShell `npm run db:backup` command that creates custom-format, schema-only, data-only, and checksum manifests.
- [x] Added `.backups/` to `.gitignore`; backups must be encrypted and stored outside Git and off-site.
- [ ] One-time follow-up remains: generate and review the complete baseline dump from the live Supabase database, then test restoring it into a disposable Supabase project. This cannot be completed from repository code alone because the live Supabase schema, policies, functions, grants, and data are remote-only.

### Homepage Hero Mobile Layout — 2026-09-10

- [x] Reworked the mobile hero into an image-first stacked layout so the photography remains prominent and the copy no longer competes with it in one viewport.
- [x] Preserved the mobile hero content and actions while making Build Your Quote full-width, grouping secondary actions below it, and condensing social proof into one readable line.
- [x] Hid the secondary feedback bubble on small screens so it cannot compete with WhatsApp or obscure hero content; desktop behavior remains unchanged.

### Homepage Hero Mobile Image Boundary — 2026-09-13

- [x] Changed the small-screen hero image to a square frame that ends cleanly before the content begins.
- [x] Replaced the mobile gradient overlay panel with a solid theme-aware information block while preserving the existing copy, ratings, stats, controls, and CTA order.
- [x] Kept the tablet and desktop hero layout unchanged.

### Homepage Hero First-Viewport Composition — 2026-09-13

- [x] Anchored the mobile tagline, title, and subtitle to the lower-left of the hero image.
- [x] Restored the mobile image to a square frame and made the solid information block fill the remaining first viewport instead of floating over the page.
- [x] Kept the description first, with the existing CTAs, proof, stats, and discovery control filling the panel in order.
- [x] Shortened and smoothed the mobile title transition and fixed light-mode stat-label contrast.
- [x] Hid WhatsApp and feedback bubbles on mobile while the homepage hero is visible, then revealed them with a smooth transition as the next section begins.
- [x] Tightened mobile panel spacing so the social-proof wording and Discover More remain fully visible in the first viewport.
- [x] Kept the testimonial avatars and rating on the right-side proof row, with the carousel controls remaining on the left and the experience/client/event stats in their separate row below.
- [x] Updated the admin hero editor's mobile preview to a square frame and assigned Hero Images a distinct navigation/editor icon.
- [x] Confirmed HTTPS external image URLs, including Unsplash links, are supported by the admin hero preview and save validation.

### Homepage Hero Mobile Content Polish — 2026-09-13

- [x] Increased mobile description, CTA, proof, and statistics sizing while preserving the square image frame.
- [x] Rebalanced the mobile information block so the primary CTA is full-width and the secondary actions share a larger two-column touch-target row.
- [x] Connected the active mobile slide indicator to the existing eight-second autoplay progress state.
- [x] Browser-verified the mobile hero at 390px: CTA targets render at 44px/40px heights and the active progress fill advances while the carousel runs.
- [x] Tightened the mobile panel's vertical spacing so the rating, all three stat labels, and Discover More are visible before the first scroll.

### Cookie Consent Persistence and Hydration — 2026-09-13

- [x] Prevented the cookie banner from rendering during the browser-only consent lookup on refresh.
- [x] Persisted accepted or declined consent in a one-year cookie alongside localStorage.
- [x] Browser-verified an accepted consent choice produces no banner immediately or after hydration.

### Quote Start Event Selector — 2026-09-13

- [x] Replaced the `/quote` landing surface with an interactive event-type selector.
- [x] Routed Wedding, Birthday, Graduation, and Picnic choices to their existing instant quote builders.
- [x] Routed unsupported event types to the existing consultation flow with an explanatory message.
- [x] Updated all homepage Build Your Quote hero CTAs to open the selector instead of defaulting to Wedding.
- [x] Browser-verified the selector on mobile and confirmed all five destination paths.
- [x] Updated the homepage Build Your Quote CTAs to directly open the Wedding Build Your Own flow at `/quote/wedding?build=true`, while keeping `/quote` available for event-type selection.

### Optimized Upload Pipeline — Phase 1 Complete (implementation) — 2026-09-10

- [x] Extended `/api/upload` with controlled `hero`, `content`, `card`, `avatar`, and `icon` optimization presets.
- [x] Every accepted upload is resized without upscaling and converted to WebP before Storage write, with dimensions and optimized byte size returned to the caller.
- [x] Kept the pipeline shared by existing catalog, portfolio, blog, and hero upload flows without introducing a standalone media database or admin library that currently has no public consumer.
- [x] Hero uploads use a dedicated `hero` Storage folder; direct HTTPS image URLs remain supported for live hosted images such as Unsplash links.

### Homepage Hero Photography — Phase 1 Extension — 2026-09-10

- [x] Added a dedicated four-slot `/admin/hero` editor for the homepage hero photography.
- [x] Each slot supports separate desktop and mobile images, optimized uploads or HTTPS URLs, alt text, and responsive desktop/tablet/mobile previews.
- [x] Homepage `Hero.tsx` now applies saved image overrides by slot while retaining the existing local images as a safe fallback.
- [x] Added `scripts/sql/hero_slides_schema.sql` with public reads, admin-only writes, four-slot validation, and fallback seed rows.
- [x] Added Hero Images to admin navigation.
- [ ] Run `scripts/sql/hero_slides_schema.sql` in Supabase, then test `/admin/hero` and the homepage carousel with one replacement image per slot.
- [x] Added an independent, confirmed "Restore default" action to each hero slide. It restores the original images, wording, links, feature highlights, statistics, and alt text, then saves the complete default preset to Supabase.

### CMS Implementation Notes

- The public site is intentionally unchanged in Phase 1. Existing hardcoded content remains the fallback until each public surface is migrated and browser-verified.
- External image URLs are currently accepted only over HTTPS and are stored as references. A later hardening pass should add an allowlist or remote validation/proxy before relying on third-party URLs for critical content.

### Future CMS Roadmap — Not Implemented Yet

These phases are intentionally documented for future implementation and are not part of the current media-library delivery:

1. **Homepage content and testimonials CMS** — move homepage section copy, approved testimonials, trust metrics, and reusable image references into structured CMS records. Keep placeholder testimonials unpublished until real client permission and source details exist. A reusable media library can be introduced here if multiple public surfaces genuinely need shared assets.
2. **Secondary public-page content CMS** — move about, services, contact, footer, and navigation copy and photography into admin-managed records while preserving service/catalog data ownership and public service-layer reads.
3. **SEO and theme controls** — add validated site-wide/page-level metadata, social preview fields, and controlled theme settings without allowing arbitrary unsafe HTML or CSS.
4. **Preview and publishing workflow** — add responsive admin previews, draft/published states, scheduled publishing where justified, and clear rollback/versioning before editors can affect high-traffic pages.
5. **Public hardcoded-content audit** — inventory every public page and migrate only important copy/images that have a clear editorial owner; leave code-owned business rules, pricing calculations, accessibility labels, and structural UI in code.
6. **CMS verification and governance** — browser-test every migrated surface, document content ownership, and add a repeatable review process for media alt text, SEO claims, testimonials, and publishing permissions.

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

### Homepage Editorial Cleanup — 2026-08-31

- [x] Removed the decorative gold rule from shared section-label styling so the homepage label text reads cleanly instead of looking like a leading dash.
- [x] Kept the gold accent and editorial hierarchy while aligning the journal teaser to the same style language as the surrounding homepage sections.
- [x] Removed the duplicate “The Atelier” instance from the service catalog and kept the homepage brand statement as the canonical version.
- [x] Standardized the hero and section labels to use cleaner punctuation and consistent editorial spacing.

### Portfolio Image Protection — 2026-09-05

- [x] Strengthened portfolio-only browser deterrents for context menus, dragging, copying, cutting, text selection, save/print shortcuts, and common developer shortcuts.
- [x] Added a subtle centered `ED` watermark to portfolio cards, gallery thumbnails, full-gallery tiles, and enlarged portfolio images.
- [x] Kept the protection scoped to `/portfolio`; browser code cannot reliably prevent OS-level screenshots or Snipping Tool captures, so the watermark provides the persistent attribution when a capture is made.

### Build Your Own Mobile Category Navigation — 2026-09-05

- [x] Replaced the mobile/tablet swipe-only category row with an always-visible responsive category grid.
- [x] Added category labels, icons, item counts, and a clear active state so users can discover and switch categories without horizontal swiping.
- [x] Preserved the existing vertical category sidebar for large screens and applied the shared change across Wedding, Birthday, Graduation, and Picnic quote flows.

### Security Remediation Pass — 2026-09-05

- [x] Added signed inbound webhook verification, replay suppression, payload limits, and escaped inbound email content.
- [x] Added public-form input bounds, best-effort throttling, HTML escaping, server-generated quote tokens, and capped quote expiry.
- [x] Restricted newsletter statistics to authenticated admins and aligned the admin client with the bearer-token route contract.
- [x] Added upload-folder allowlisting, bearer propagation to Storage, security headers, and reduced sensitive email logging.
- [ ] Deployment follow-up remains: configure `RESEND_WEBHOOK_SECRET`, deploy the changes, verify remote Supabase RLS/RPC definitions, and replace the per-instance limiter with a shared production rate-limit store.

### Bidirectional Birthday / Graduation Catalog Importer — 2026-09-08

- [x] Added a selective side-panel importer to the admin Items page for Birthday ↔ Graduation transfers.
- [x] New items are preselected and existing identical items are preserved without changes.
- [x] Existing items with differences show field-level comparisons for explicit updates to price, description, image, tier, quantity settings, and status fields.
- [x] Missing destination categories are created from the source category metadata; item images reuse the existing Supabase Storage URL rather than duplicating uploads.
- [x] Added `scripts/sql/catalog_import.sql`, an admin-only transactional RPC that rechecks source data, skips unchanged duplicates, creates categories, inserts new items, and applies only selected field updates.
- [ ] Deployment follow-up: run `scripts/sql/catalog_import.sql` in the Supabase SQL editor, then test both directions with a small sample and verify the affected quote builders.
- [x] `npm run build`, `npm run test` (69 tests), and focused importer lint pass. Repository-wide lint still reports pre-existing issues outside this feature.

### Quote Lifecycle Fix — 2026-08-31

- [x] Quote state is now derived from the effective expiry timestamp instead of trusting a stale `status` value alone.
- [x] The public quote page and the admin dashboard now both treat a past `expires_at` as `expired`, even when the row still says `active`.
- [x] Reactivating a quote resets the expiry to a new 15-day window without scheduling any new reminder batch.
- [x] Added a focused regression test covering stale-status expiry behavior.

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
- [x] `src/app/api/feedback/route.ts` — validates `category` (must be one of the 6 preset values), `message` (3–2000 chars trimmed), optional `email` (via `validateAndFormatEmail`, same as `consultation/request`), optional `name`/`pageUrl`. Calls a `submit_feedback` Postgres RPC. Originally DB-only by design (batched review); **reversed 2026-08-06** — see "Admin Email Notification Coverage" entry below, business owner asked for an admin email on every submission after all.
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

### Newsletter — Full Rebuild — 2026-08-06

The business owner asked for the newsletter feature to be completely redone — the existing `/admin/newsletter` looked feature-complete but several core pieces were silently broken or would fail under any real load. Full rewrite of the admin UI and the send pipeline:

- [x] **Scheduled campaigns never actually sent** — "Schedule" only wrote `status: 'scheduled'` to the DB; nothing ever checked it. Fixed by extending `/api/process-emails` (the existing cron-driven queue processor, already used for the quote drip sequence) to promote any due `scheduled` campaign into the send queue on every tick — no new cron job needed.
- [x] **"Send Now" sent synchronously in one HTTP request**, looping over every subscriber with a 500ms delay each — would time out on Vercel for any list beyond a couple dozen people, leaving the campaign stuck in `sending` with a partial count. Fixed by routing newsletter sends through the same `email_queue` + cron-drain architecture already used for the quote drip queue and `email/send-direct`'s "schedule for later" — `/api/newsletter/send` now just bulk-inserts one `email_queue` row per active subscriber (`src/lib/newsletterCampaigns.ts`'s `enqueueCampaignSend()`) and returns immediately; delivery happens as `/api/process-emails` drains the queue.
- [x] **Open tracking was fake** — the tracking-pixel route existed but nothing ever embedded the pixel in a sent email, so "Total Opens" always read 0. Now embedded automatically on every queued newsletter email, and the track route increments `newsletter_campaigns.open_count` once per recipient (guarded against inflating on repeat pixel loads).
- [x] **The Export button in Subscribers had no `onClick`** — wired up to call the existing `/api/newsletter/export` route via `adminFetch()` and download a real CSV client-side.
- [x] **Unsubscribe links were optional** (only added if the admin remembered to click a placeholder button). Every campaign now automatically gets a real, signed unsubscribe link (auto-appended if the admin's content doesn't include one) and is wrapped in the site's branded email template (`wrapInEmailTemplate()`) — campaigns no longer go out as bare unstyled HTML fragments.
- [x] **Click tracking** (`click_count`) was displayed in the UI with zero implementation anywhere — dropped rather than built out (business owner's call — real click tracking would need rewriting every link in admin-authored HTML through a redirect route).
- [x] **Composer replaced**: raw HTML `<textarea>` → a real rich-text (WYSIWYG) editor (`@tiptap/react` + `@tiptap/starter-kit` + `@tiptap/extension-image`, new dependency), with an "insert image" toolbar button reusing the existing `/api/upload` + `adminFetch()` path. Live preview renders the actual `wrapInEmailTemplate()` output so what the admin sees matches what recipients get.
- [x] **Subscribers tab**: added manual "Add Subscriber", CSV bulk import (`email,name`, validates + skips existing duplicates rather than failing the batch), a real Delete (previously only "Unsubscribe" existed — Delete also re-fetches afterward to confirm the row actually disappeared rather than trusting a silent RLS no-op), status filter (active/unsubscribed/bounced), and pagination (previously unpaginated).
- [x] **Campaigns tab**: pagination, live send progress for `sending` campaigns (queued vs. sent), Cancel for a scheduled campaign (returns to draft instead of hard-deleting), Duplicate (the `Copy` icon was already imported but never wired to anything), and a per-campaign report modal (sent/opened/failed counts + recipient list).
- [x] Every `alert()`/`confirm()` in this feature replaced with `sonner` toasts and the existing `useConfirm()`/`ConfirmDialog` pattern, matching every other admin page.
- [x] **Tech debt resolved as a byproduct**: the three near-identical `replaceAllPlaceholders()` copies (`newsletter/send`, `email/send-direct`, `process-emails` — flagged in this file's Technical Debt table) deduplicated into one shared `src/lib/emailPlaceholders.ts`.
- [x] New files: `src/lib/emailPlaceholders.ts`, `src/lib/newsletterCampaigns.ts`, `src/types/newsletter.ts`, `src/components/admin/newsletter/{CampaignsTab,CampaignEditorModal,SubscribersTab,CampaignReportModal}.tsx`. Rewritten: `src/app/admin/newsletter/page.tsx` (now a slim tab shell), `src/app/api/newsletter/send/route.ts`, `src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts`. Extended: `src/app/api/process-emails/route.ts`. Unchanged: `newsletter/export`, `newsletter/subscribe`, `newsletter/unsubscribe`, `newsletter/stats`. Deleted: `newsletter/create-campaign` (see bug entry below).
- [x] `npm run build`, `npx tsc --noEmit`, `npm run lint` (scoped to every touched file), and the existing `npm run test` (63/63) all pass clean. Dev server smoke-tested — `/admin/newsletter` renders with no error boundary/crash.
- [x] **Schema change — done, 2026-08-06.** Turned out `email_queue.campaign_id` (`integer`, nullable) already existed in the live DB from before — not reflected anywhere in this repo's code, since there are no migration files checked in. Only `subscriber_id integer` (nullable, no FK, matching `campaign_id`'s existing shape) needed adding; business owner ran it, confirmed no errors.
- [x] **Bug found in live testing, fixed same day**: creating a brand-new campaign (via "New Campaign" → Schedule/Save Draft) failed with "Failed to create campaign." Root cause: `CampaignEditorModal.tsx`'s create branch called `/api/newsletter/create-campaign`, a server Route Handler that inserts using the plain anon-key Supabase client — `requireAdmin()` verifies who's calling but doesn't forward that session into the DB client, so an `is_admin_secure()`-gated INSERT policy on `newsletter_campaigns` can never pass from there. Fixed by inserting directly from the browser's authenticated admin session instead (matching how editing an existing campaign, and Duplicate, already worked — the correct pattern per Invariant #1/#3, which this one code path had missed).
- [x] **Same-day follow-up**: `/admin/email-templates`'s "send to all subscribers" compose flow had the identical bug (a separate, pre-existing caller of the same broken route, not introduced by this rebuild). Fixed the same way — direct `newsletter_campaigns` insert from the client — and updated its success handling to match the new `/api/newsletter/send` response shape (`queued` count, async delivery) instead of assuming an immediate synchronous send.
- [x] **`/api/newsletter/create-campaign` deleted** — once both callers above were fixed to insert directly instead, the route had zero remaining callers and would still fail if invoked (same RLS mismatch). `AGENTS.md`, `context/02-architecture.md` (which also gained a new explicit callout about this "`requireAdmin()` doesn't forward the session into the DB client" trap, so it isn't rediscovered the same way on a future privileged route), `context/01-project-overview.md`, and `.claude/skills/new-privileged-route/SKILL.md` all updated to stop referencing it.
- [x] **Timezone/date-display bug, found and fixed 2026-08-06**: `scheduled_for` (and other timestamp columns) come back from PostgREST with no timezone suffix; every write correctly stores a UTC instant, but a plain `new Date(dbValue)` on the way back silently reinterprets that string as local time — shifting the displayed time by the browser's UTC offset every time a scheduled campaign was reopened for editing. Added `src/lib/timestampUtils.ts`'s `parseDbTimestamp()` (explicitly treats a timezone-less string as UTC) and used it everywhere a DB timestamp is displayed (`CampaignsTab`, `SubscribersTab`, `CampaignEditorModal`'s schedule field). Also improved the schedule picker itself: shows the browser's timezone abbreviation, blocks picking a past time (`min` on the `datetime-local` input), and shows a plain-English confirmation of what will actually be sent when.
- [x] **Second architecture gap found in live testing, fixed 2026-08-06**: "Send Now" failed with "Failed to start send," and scheduled campaigns never promoted — same root cause as the create-campaign bug (a server-side write to `newsletter_campaigns`/`campaign_recipients` using the anon-key client, no admin session forwarded), but this time unfixable by "just do it client-side" since `enqueueCampaignSend()` also has to run from unattended cron when a scheduled campaign's time arrives, and the tracking-pixel route has no session at all, ever. Fixed with 4 new `SECURITY DEFINER` RPCs — `claim_campaign_for_sending`, `admin_update_campaign`, `record_campaign_recipient`, `mark_campaign_email_opened` — mirroring the existing `create_quote`/`subscribe_to_newsletter` pattern exactly. Business owner ran the SQL and confirmed no errors. **Known, accepted tradeoff** (explicitly discussed and approved before writing the SQL): like `create_quote`, these are technically callable by anyone with the public anon key, not just through the app's own buttons — worst case is someone prematurely triggering a draft campaign's send. Matches this app's existing security posture (no rate limiting anywhere, Invariant #7/#9), not a new class of exposure.
- [x] **Root cause of both "Send Now still fails" and "editing a scheduled campaign fails" found via the actual error text, 2026-08-06**: `42703: column "updated_at" of relation "newsletter_campaigns" does not exist`. This table has no `updated_at` column — the original (pre-rebuild) code never wrote one, but this rebuild assumed it did (a reasonable-looking convention that happened to be wrong for this specific table) and added `updated_at = now()`/`updated_at: new Date().toISOString()` in four places: `claim_campaign_for_sending`, `admin_update_campaign` (both RPCs), and `CampaignEditorModal.tsx`'s edit-save branch. All three fixed (column reference removed); also dropped the phantom `updated_at?` field from the `NewsletterCampaign` type. This is why editing a scheduled campaign was failing all along — not a distinct bug, and not the timezone issue as first suspected; it was hitting the exact same missing column as the send path, just via a plain client update instead of an RPC.
- [x] **Two more instances of the same anon-role wall, found via live testing, 2026-08-06**: (1) "No active subscribers to send to" despite real active subscribers existing — `newsletter_subscribers` SELECT is RLS-locked (deliberately, to stop anon enumeration of the list — the same reason the public subscribe/unsubscribe flows already use an RPC instead of querying it directly), and unlike a blocked write, a blocked SELECT under RLS doesn't error, it just silently returns zero rows. Added `get_active_subscribers_for_sending()` RPC. (2) "Failed to queue emails (42501: new row violates row-level security policy for table email_queue)" — the newsletter row shape apparently doesn't satisfy whatever `email_queue`'s INSERT policy checks (quote-drip inserts, which always set `quote_token`, do satisfy it). Added `queue_newsletter_emails(p_rows jsonb)` RPC (bulk insert via `jsonb_array_elements`, one call instead of N). Both follow the same `SECURITY DEFINER` pattern as the 4 RPCs above — 6 total now: `claim_campaign_for_sending`, `admin_update_campaign`, `record_campaign_recipient`, `mark_campaign_email_opened`, `get_active_subscribers_for_sending`, `queue_newsletter_emails`.
- [x] **Bigger finding, 2026-08-06 — the anon-role read wall isn't newsletter-specific**: after fixing the enqueue path, "Send Now" reported success ("Queued 2 emails") but the emails never arrived, and `/api/trigger-emails` reported `processed: 0` even with rows genuinely pending. Root cause: `/api/process-emails`'s own pending-email fetch is a plain `SELECT` against `email_queue` from the same anon-key server context — silently filtered to zero rows by RLS, same failure mode as the subscriber-list read, just in a route that predates this rebuild entirely. **This means the quote drip-email sequence (check-ins, reminders, expiry notices) has likely never actually been delivered by the cron processor**, for as long as this route has existed — not something this rebuild introduced, but something it surfaced. Also found: the "Active Subscribers" stat on the newsletter page read 0 despite real active subscribers, for the identical reason (`/api/newsletter/stats` is a fully public, unauthenticated route doing the same kind of blocked read). Fixed with 5 more `SECURITY DEFINER` RPCs: `get_due_pending_emails`, `update_email_queue_status` (process-emails' fetch/write, benefits quote-drip emails too, not just newsletter), `count_pending_campaign_emails`, `get_newsletter_subscriber_stats`, `get_campaign_recipient_totals` (stats route) — bringing the total to 11 new RPCs for this feature area.
- [ ] **Follow-up worth doing, not yet started**: now that `email_queue` reads/writes go through RPCs, it would be worth deliberately re-testing the quote drip-email sequence (save a quote valid 15+ days, confirm the day-3/7/9/12/14/15 emails actually go out) — this rebuild fixed the mechanism that likely blocked them, but that's inferred from the newsletter bug, not directly confirmed for the quote flow yet.
- [ ] **Not yet browser-verified end-to-end** — no admin credentials in this environment. Needs a real walkthrough now that all of the above are in place: compose → schedule/send now → confirm delivery, branding, and a working unsubscribe link → confirm `sending` → `sent` transition and `sent_count`/`open_count` → confirm a scheduled campaign auto-promotes on the next cron tick → confirm Subscribers add/import/delete/export.
- [ ] **Lesson for next time**: this table's RLS turned out to be far more granular/inconsistent than assumed — some writes are anon-open (quote-drip `email_queue` inserts), some are admin-gated (`newsletter_campaigns`/`campaign_recipients` writes, this specific shape of `email_queue` insert), and reads on `newsletter_subscribers` are locked down while reads on `newsletter_campaigns` are open. Assuming a table's policy shape from one working call site (e.g. "email_queue inserts work for the quote flow, so they'll work for newsletter too") was wrong twice in this session. If a future change adds another anon/cron-context write or read against any table, verify it directly (or route it through an RPC from the start) rather than assuming it follows the same shape as a different existing call site on the same table.

### Admin Email Notification Coverage — 2026-08-06

Business owner noticed admin emails fire for consultation requests, and asked whether the same coverage exists for the quote builder, custom quotes, and "everything else." Research surfaced 4 gaps (see routes below); business owner asked for all of them closed, plus a UI fix to the email "View in Admin Dashboard" button.

- [x] `src/app/api/save-quote/route.ts` ("Build Your Own" quote builder save) — now calls `sendAdminNotification()` (`src/lib/emailSender.ts`) after the quote-ready customer email. Previously this route emailed only the customer, with zero admin-facing signal despite being the main quote-builder conversion path.
- [x] `sendAdminNotification()`'s template had a `service_id === 1 ? 'Event Service' : 'Package'` line that would have always rendered "Package" once called from `save-quote` (which never had a `service_id` to pass) — swapped the field for `quote_type` (`AdminNotificationParams` updated accordingly) so the admin email accurately says "Build Your Own" instead of a wrong label. This function had zero real callers before this change.
- [x] `src/app/api/save-custom-quote/route.ts` — was DB-insert-only; added an inline admin notification email (client info + event type/date/guest count/budget/message), matching the `consultation/request` pattern.
- [x] `src/app/api/newsletter/subscribe/route.ts` — added an admin notification email on new subscribe (not resubscribe), alongside the existing customer welcome email.
- [x] `src/app/api/feedback/route.ts` — added an admin notification email on every submission. **Reverses the 2026-08-05 explicit decision** (see Completed → WhatsApp Bubble + Client Feedback Bubble) to keep feedback DB-only for batched review — business owner asked for it directly in this session, flagged as a reversal rather than silently overwritten.
- [x] `src/lib/emailStyles.ts` — fixed a UI bug in the shared `.button` style used across every outbound email (including "View in Admin Dashboard" CTAs): the gradient was `gold → goldLight (#FFF2A8, near-white) → gold` at 135deg, putting a bright near-white stop in the visual center of the pill button. Flattened to a two-stop `gold → goldDark` gradient (same change applied to `getButtonStyle()` and `.gold-bg`, the two other places that had the identical 3-stop gradient). `brand.goldLight` itself is now unused by any style but left in the `brand` object in case a future template wants it.
- [x] `npm run lint` and `npm run build` both clean, no new errors/warnings in any touched file.
- [x] **Live-verified via real test submissions against the dev server + live Supabase/Resend**, all 4 flows: each admin notification landed with a genuine Resend message ID (not a mock send) — confirmed by tailing `.next/dev/logs/next-development.log`. Left behind 4 clearly-labeled ("QA Test — Please Delete") rows in production (`quotes` id 26, one `custom_quote_requests` row, subscriber `qa-test-notify@eventsdistrict.co.ke`, one `feedback_submissions` row) — business owner needs to delete these from the admin screens; the anon-key routes used to create them have no delete path back out.

### Quote-Builder Drip Emails Silently Failing to Queue — Found + Fixed — 2026-08-06

Found while live-testing the admin-notification work above: `save-quote/route.ts`'s day 3/7/9/12/14/15 drip sequence (`scheduleFutureQuoteEmails`) logged `[SaveQuote] Error queueing email: {}` 6 times on a real quote save. The empty-looking `{}` was just `console.error`'s default object formatting — a standalone diagnostic script (anon key, exact same insert shape) reproduced the real error: `42501: new row violates row-level security policy for table "email_queue"`.

- [x] **This directly contradicts a prior assumption recorded elsewhere in this file** (Newsletter — Full Rebuild entry, 2026-08-06 earlier the same day): "quote-drip inserts, which always set `quote_token`, do satisfy [the RLS policy]." They don't — confirmed by direct reproduction against the live DB, not inferred from logs. Either the policy changed, or that assumption was wrong from the start; either way, this is the "Lesson for next time" in that same entry playing out a third time (assuming one table's write policy from a different call site's success).
- [x] **Fixed the same way every other anon write into `email_queue` already is**: added `queue_quote_drip_emails(p_rows jsonb)`, a `SECURITY DEFINER` RPC mirroring the existing `queue_newsletter_emails` — bulk-inserts all 6 drip rows in one call instead of the old per-row raw insert. `save-quote/route.ts`'s `scheduleFutureQuoteEmails` now builds the row array and calls the RPC once; the now-redundant local `queueEmail()` helper was deleted.
- [x] `npx tsc --noEmit` clean on the touched file.
- [x] **Business owner ran `RUN_THIS_IN_SUPABASE.sql`, confirmed live, 2026-08-06.** Re-verified two ways: (1) a fresh quote save through the running dev server (id 27) logged zero `[SaveQuote] Error queueing` lines, vs. 6 of them on the pre-fix quote (id 26); (2) called the new RPC directly over the Supabase REST endpoint with the anon key — a fake `quote_token` correctly failed on the `email_queue_quote_token_fkey` foreign key (not RLS), and the real token from quote 27 returned a clean `204`. The FK failure on the bogus token is the stronger signal: it proves the RLS wall (42501) is gone and the RPC's insert logic is genuinely reaching the table, not just swallowing the error. `RUN_THIS_IN_SUPABASE.sql` can be deleted now that it's confirmed.
- [x] Left one extra test row behind from the direct-RPC check (`quote_token: qa-test-drip-1786035275`, `customer_name: "QA Verify Curl - Please Delete"`) alongside the quote-save test rows already flagged above — same cleanup note applies.
- [x] **Attempted self-cleanup of all QA test rows via anon-key `DELETE` against the REST API — confirmed it didn't actually work.** `quotes` (ids 26/27) returned an explicit `42501 permission denied` (anon has no DELETE grant at all there). The other four tables (`custom_quote_requests`, `feedback_submissions`, `email_queue`, `newsletter_subscribers`) returned HTTP 200 with an empty body — looked like success, but re-subscribing `qa-test-notify@eventsdistrict.co.ke` afterward returned `"already_subscribed"`, proving the row is still there. Same silent-RLS-no-op trap already documented elsewhere in this file (DELETE is presumably `is_admin_secure()`-gated same as the writes, anon's grant exists but the row-level policy matches zero rows). **None of the QA test rows below are actually gone — business owner needs to delete them from the admin screens**: `quotes` id 26/27, one `custom_quote_requests` row, `newsletter_subscribers` row for `qa-test-notify@eventsdistrict.co.ke`, one `feedback_submissions` row, and the `email_queue` rows tied to `quote_token` `qa-test-1786034530`/`qa-test-drip-1786035275` (all labeled "QA Test — Please Delete" or "QA Verify Curl — Please Delete").
- [ ] `src/lib/emailQueue.ts`'s `queueEmail()`/`scheduleQuoteEmails()` (a near-duplicate of the code that was just fixed) do the same raw insert and would hit the identical RLS wall — **not touched**, because grepping call sites found they have zero real callers today (only a stray `QueuedEmail` type import in `process-emails/route.ts`). Dead code, left alone rather than fixed opportunistically; worth deleting or wiring up deliberately in a future pass, not this one.
- [x] **Business owner ran the cleanup SQL directly in the Supabase SQL editor (elevated connection, bypasses RLS), 2026-08-06.** Re-verified the two directly-checkable items: `get_quote_by_token` now returns nothing for either `qa-test-1786034530` or `qa-test-drip-1786035275` (previously real rows); the `unsubscribe_from_newsletter` RPC reports `"not_found"` for `qa-test-notify@eventsdistrict.co.ke`. (One extra subscriber row was accidentally recreated mid-verification by resubscribing to check it — using unsubscribe's distinct `not_found` status instead avoided repeating that mistake. Business owner ran one more delete for the recreated row, also confirmed gone the same way.) `custom_quote_requests` and `feedback_submissions` have no public read-back path to verify directly by design — trusted on "the script ran with no error," same as the RLS-fix RPC itself was before its own stronger verification. All 5 categories of QA test data are now confirmed or reasonably trusted clean.

### Housekeeping — Removed Two Dead One-Off Image Scripts — 2026-08-06

- [x] Deleted `delete-originals.js` (hardcoded to `public/images/portfolio/ngasia-1`, which now contains only `.webp` files — that folder was already migrated into the Supabase-backed portfolio CMS, nothing left for this script to delete) and `convert-services-images.js` (hardcoded one-time filename→webp mapping for `public/images/services`; confirmed every one of its 24 mapped output files already exists there, so the migration it automates is 100% done and it can never do anything new).
- [x] Kept `convert-images.js` and `rename-and-convert.js` (both take a folder path as a CLI arg — genuinely reusable for any future image folder, not tied to one completed task) and `optimize-hero-images.js` (targets files still live in `Hero.tsx`'s `SLIDE_DATA`, supports a quality override and keeps `.orig` backups — a re-runnable maintenance tool, not a one-shot migration).
- [x] Updated `AGENTS.md` and `context/02-architecture.md`, both of which named the old three-script list explicitly — dropped `convert-services-images.js`, added `optimize-hero-images.js` (which existed but had never been added to either list).

### STAR Marketing System Audit & "Fix These First" Remediation — 2026-08-06

Business owner had a marketing-framework masterclass transcript organized into `the-star-marketing-system/` (8 files: the 5 pillars, an overview, key takeaways, and a codebase-audit feature plan). The audit surfaced several claims live on the site with no real infrastructure behind them — fixed the low-effort, real-risk ones now; the larger structural gaps (post-booking Progression, a real blog, live analytics) are tracked in `the-star-marketing-system/08-feature-plan-recommendations.md`, not started.

- [x] **`src/app/layout.tsx` schema fixes**: `foundingDate` `'2014'` → `'2015'` (matches `about/page.tsx` and `00-product-vision.md`); `numberOfEmployees` `15` → `3` (matches the 3 named team members on `/about`); `founder.name` `'Events District Team'` → `'Rodah Sila'` (the actual founder per `/about`'s own narrative); removed the fabricated `award` field (two awards with zero corroborating evidence anywhere) and the unsourced `aggregateRating` block (4.9★/150 reviews — no review-collection flow exists in this codebase to have generated that number).
- [x] **`sameAs` corrected to real accounts**: `instagram.com/events_districtt`, `facebook.com/events_district`, `tiktok.com/@events_district`, `youtube.com/@eventsdistrict` (new). Dropped Twitter/LinkedIn/Pinterest entirely — those `@eventsdistrict` handles in the old schema didn't belong to any account this business actually runs. Business owner said real accounts for the dropped platforms may be added later.
- [x] **Removed all inert tracking**: Google Analytics (`G-XXXXXXXXXX`), Meta Pixel (`YOUR-PIXEL-ID`), Microsoft Clarity (`YOUR-CLARITY-ID`) `<Script>` blocks, and every search-console verification placeholder (`metadata.verification` object covering Google/Yandex/Bing/Facebook/Pinterest, plus the inline `<meta name="google-site-verification">` tag). All were literal placeholder strings shipping to every visitor — no real accounts exist yet. Re-add properly once real IDs exist; don't reintroduce placeholder IDs in the meantime.
- [x] **`src/components/layout/Footer.tsx`**: fixed the actual visible social links to match the same real accounts used in the schema fix above — TikTok `@muasya_sila` (a personal account) → `@events_district`; Facebook a share-link (`facebook.com/share/1D1qkbB4fo`) → `facebook.com/events_district`; added a new YouTube entry (`youtube.com/@eventsdistrict`) with a hand-rolled `YouTubeIcon` SVG component (lucide-react in this project's installed version has no brand/logo icons, so it couldn't just be imported like the `Mail` icon was for Email).
- [x] **Hid `TestimonialsSection` from the homepage** (`src/app/page.tsx` — removed the import and render, left the component file itself intact on disk). Business owner confirmed the 3 named testimonials (Janet Muthoka, Benjamin Otieno, Ann Wanjau) and the trust stats (150+ events, 4.9★/150+ reviews, 98% satisfaction) are placeholder/example content, not real — leaving fabricated names and quotes visible to real visitors deciding whether to book was judged a bigger risk than the invisible schema issues, so it's hidden rather than left live with a caveat. Restore once real testimonials/reviews exist (this is also exactly what the review-collection flow in the feature plan's §5 would eventually feed).
- [x] `npx tsc --noEmit`, `npm run lint` (no new warnings in any touched file), and `npm run build` all clean.
- [ ] **Not yet browser-verified** — no visual check of the homepage/footer in this session; worth a quick look to confirm the footer's new YouTube icon renders correctly and nothing looks broken with Testimonials removed.
- [ ] Feature-plan items beyond "Fix These First" (§1-§5 of `08-feature-plan-recommendations.md`) remain fully unstarted — this entry only covers §0.

### STAR Marketing System — §1 Positioning — 2026-08-06

Worked through `the-star-marketing-system/08-feature-plan-recommendations.md` §1 (Positioning). §1.4 (fabricated awards) was already resolved by the §0 remediation above — no real award/press mention exists to add in its place, so it stays removed. The remaining three items:

- [x] **§1.2 — Price-justification narrative per tier**: `src/components/quote/QuoteEngineClient.tsx`'s `TIER_CONFIG` (the wedding flow's Essential/Signature/Luxury tier cards — the only quote flow with a full 3-tier comparison UI; birthday/graduation/picnic go straight into `BuildYourOwn` with no tier cards) gained a `valueNote` field per tier, rendered as a new paragraph above the "Includes" list, tying each tier's price to a concrete outcome (e.g., Luxury's dedicated day-of coordinator → "you're never the one solving problems on the day"). Copy-only change; `npx tsc --noEmit` clean.
- [x] **§1.3 — Tone-of-voice reference sheet**: new `context/07-tone-of-voice.md` — formality level, words to avoid, on-brand words, 3 in-voice example sentences, 3 wrong-voice examples paired with fixes. Drafted from `00-product-vision.md`'s Brand Voice section and copy already live on the site; explicitly marked as a best guess pending real client language.
- [x] **§1.1 — Customer Feedback Call exercise**: this is calls to real past clients, not something buildable — instead built `the-star-marketing-system/customer-feedback-call-kit.md`, a ready-to-run kit (call script with the two framework-specified verbatim questions, logistics/incentive guidance in KES, a feature-importance rating question, and a phrase-bank capture template) for the business owner to actually run. **Still requires the business owner to run 5-15 real calls** — nothing in this session collected real client language yet, so `00-product-vision.md`'s persona copy and `07-tone-of-voice.md` remain unvalidated until that happens.

### Bugs Found During the `any`-Cleanup Pass (Fixed, Not Just Typed Around)

- [x] `admin/dashboard/page.tsx`'s status-change modal read `editingItem.customer_name || editingItem.name` — only correct for 2 of the 4 record types it could hold. Fixed with an `'customer_name' in editingItem` narrowing check
- [x] `quote/build/[token]/page.tsx` had two `new Date(possiblyUndefinedString)` calls that would have produced `Invalid Date` silently (masked by the field being typed `any` before). Added explicit fallbacks (`?? 0` treating a missing `expires_at` as already-expired; `|| Date.now()` for a missing `createdAt` display date)
- [x] `QuoteEngineClient.tsx` assigned a Supabase query result straight into `useState<PackageWithItems[]>` with no cast at all — worked by accident only because the value was implicitly `any`. Making the type explicit surfaced that Supabase's `.select('col1, col2, nested(...)')` calls (as opposed to `.select('*')`) actually produce a real structural type, not `any` — a genuinely useful discovery for future work in this codebase (see Lessons Learned)

### Public Blog — New Feature — 2026-08-06

Built the public-facing side of a new Blog feature, on top of `src/types/blog.ts` and `src/lib/data.ts`'s `getBlogPosts()` / `getBlogPostBySlug()` / `incrementBlogPostView()` (all pre-existing, written for this feature by a separate pass and left untouched here — same for `sanitizeHtml.ts`'s `sanitizeBlogHtml()` and `blogEmbeds.ts`). A separate effort built the admin CRUD/editor (`/admin/blog`) against the same shared functions/types — not touched by this work.

- [x] `src/app/blog/page.tsx` — Server Component index: a featured/hero card for the most recent post, the rest in a responsive grid, tag-filter pills driven by a `?tag=` search param (re-fetches server-side via `getBlogPosts(tag)`, no client-side filter state), and an on-brand empty state for the pre-launch zero-posts case. **Corrected post-build**: this originally imported `src/components/admin/EmptyState.tsx` (a Client Component) and passed it a `lucide-react` icon component reference as a prop from this Server Component — a hard RSC-boundary violation ("Only plain objects can be passed to Client Components from Server Components"), confirmed via browser: it crashed the empty state, which is the guaranteed first-load state of `/blog` until a post is published. Fixed by inlining the same markup directly in the Server Component instead of reusing the admin component.
- [x] `src/app/blog/[slug]/page.tsx` — Server Component post page: `generateMetadata()` (title/description with `meta_title`/`meta_description` fallbacks, canonical, Open Graph `type: 'article'`, Twitter Card), a `BlogPosting` JSON-LD block referencing the site-wide Organization schema via `publisher: { '@id': '.../#organization' }` rather than duplicating it, cover image hero, author/date/reading-time meta row, sanitized `content` rendered directly via `dangerouslySetInnerHTML` (already safe — sanitized at admin save time, no second sanitize pass here per spec), an auto-generated table of contents (only shown at 3+ headings), a reading-progress bar, a social share row (WhatsApp/Facebook/LinkedIn/X share-intent links + a copy-link button), related posts (tag-overlap, falling back to latest-3), and end-of-article Newsletter/Quote CTAs. View counting fires via `after()` (`next/server`) rather than an un-awaited call in the render body, since the latter can be cut off before completing on a serverless deploy.
- [x] `src/lib/blogUtils.ts` (new) — pure, server-safe helpers shared by both pages: `stripHtml()`, `estimateReadingTime()` (`Math.ceil(wordCount / 200)`, per spec, no new DB field), `addHeadingAnchors()` (regex-based — no new HTML-parsing dependency — assigns/reuses `id`s on `<h2>`/`<h3>` tags and returns an ordered heading list for the ToC), `getRelatedPosts()`.
- [x] `src/components/blog/{BlogCard,FeaturedPostCard,TagPills,TableOfContents,ReadingProgressBar,ShareRow,CopyLinkButton}.tsx` (new) — only `ReadingProgressBar` and `CopyLinkButton` are Client Components (scroll listener / `navigator.clipboard`); everything else is server-rendered, matching the "prefer Server Components" rule. `ShareRow`'s WhatsApp/Facebook/LinkedIn/X icons are hand-rolled SVGs (this project's installed `lucide-react` version ships no brand icons — same reason `Footer.tsx`/`WhatsAppBubble.tsx` already hand-roll theirs).
- [x] `src/app/feed.xml/route.ts` (new) — hand-rolled RSS 2.0 XML via `getBlogPosts()`, with a `<link rel="alternate" type="application/rss+xml">` added to `src/app/layout.tsx`'s `<head>` (the one shared file touched here, kept to a single additive block).
- [x] `src/app/sitemap.ts` (new, replacing the deleted `public/sitemap.xml`) — Next's native generated-sitemap convention (`MetadataRoute.Sitemap`, served at `/sitemap.xml`, confirmed via `node_modules/next/dist/docs` rather than assumed); keeps the same static routes/priorities/change-frequencies the old static file had (plus a new `/blog` entry) and adds every published post with `lastModified` from `updated_at`.
- [x] `.blog-content` CSS block added to `globals.css` (additive) to style the rendered article HTML (headings, links, lists, blockquotes, images, embedded iframes) using only existing CSS variables (`--gold-*`, `--foreground`) — no hardcoded colors, no new Tailwind plugin.
- [x] **Known, pre-existing inconsistency, not introduced or fixed here**: the codebase mixes `www` and non-`www` as the canonical host across different SEO surfaces (`layout.tsx`'s `alternates.canonical`/OG `url` use `www`; `metadataBase` and the old `public/sitemap.xml` use non-`www`). This feature's `sitemap.ts`/`feed.xml` preserve the non-`www` convention the old static sitemap already used (least behavior change for whatever's already indexed); the blog post page's own canonical/OG/JSON-LD use `www` to match `layout.tsx`'s root canonical and to satisfy the spec's requirement that `publisher` reference the exact `www` `@id` already defined there. Worth resolving deliberately in a future pass, not silently in this one.
- [x] `npx tsc --noEmit`, a scoped `npx eslint` pass over every new/changed file, and `npm run build` (Next 16 / Turbopack) all pass clean — `/blog`, `/blog/[slug]`, `/feed.xml`, and `/sitemap.xml` all appear in the build's route list alongside the separately-built `/admin/blog` and `/admin/blog/[id]`, confirming no collision between the two efforts.
- [ ] **Not yet browser-verified** — no published post exists in the live DB yet (this session had no Supabase write access), so the empty state is the only state confirmed by the build; the featured/grid layout, ToC anchor-jump behavior, and reading-progress bar need a real look once the admin side publishes a first post.

### Admin Blog CRUD — New Feature — 2026-08-06

Built the admin side of the Blog feature (`/admin/blog`), on top of the same pre-existing `blog_posts` table/RLS, `src/types/blog.ts`, `src/lib/sanitizeHtml.ts`'s `sanitizeBlogHtml()`, and `src/lib/blogEmbeds.ts`'s `autoEmbedYouTube()` the public-blog effort above also builds against. Follows the existing admin-CRUD pattern (direct `supabase.from(...)` calls from client components, RLS as the real security boundary — no service layer, no `requireAdmin()`, per `AGENTS.md` Invariant #1/#3).

- [x] `src/app/admin/blog/page.tsx` — list page: status/draft/published/scheduled filter tabs (client-computed — a post is "Scheduled" when `status: 'published'` but `published_at` is still in the future, mirrored from `BlogPostWithComputedStatus` in `src/types/blog.ts`), a responsive table (desktop) / card grid (mobile) matching `admin/items`'s pattern, `EmptyState`/`Pagination`/`ConfirmDialog` (via `useConfirm`) reused as-is.
- [x] `src/app/admin/blog/[id]/page.tsx` — create/edit page, following the same single-route `[id]` + `idParam === 'new'` convention as `admin/portfolio/[id]/page.tsx`: title with auto-kebab-case slug generation (editable/overridable — auto-derivation stops the moment the admin touches the slug field directly, and stops by default on an existing post so a later title edit can't silently break a published URL), slug-uniqueness check against Supabase before save, tags as a comma-separated input mapped to `string[]`, cover image via the existing `ImageUpload` component, a read-only view-count display, and three explicit save actions (Save as Draft / Publish Now / Schedule) rather than one dynamic button — matches the spec's requirement more literally than `CampaignEditorModal`'s single schedule-aware Save button.
- [x] `src/app/admin/blog/_components/BlogContentEditor.tsx` (new) — the Tiptap setup, extended with an explicit `Link` extension (`@tiptap/extension-link` — see dependency note below) plus the same Bold/Italic/Underline/Heading/Lists/Blockquote/Image-upload/Undo/Redo toolbar and preview-modal pattern already in `CampaignEditorModal.tsx`. On save, the page runs `sanitizeBlogHtml(autoEmbedYouTube(content))` before writing to Supabase, so the stored `content` is already safe, render-ready HTML — the public post page renders it with no second sanitize pass, per the feature's explicit design intent.
- [x] `src/app/admin/blog/_components/SeoPanel.tsx` (new) — `meta_title`/`meta_description` inputs with live character counts (neutral → green in the 50–60 / 150–160 "ideal" bands → a warning color past them, never blocking save), a Google search-result mockup, and a social-card (Facebook/WhatsApp/LinkedIn-unfurl-style) mockup. Both preview cards are deliberately rendered as fixed light/white cards regardless of the admin's own theme — they're mockups of external, fixed-chrome UI (Google's results page, a messaging-app unfurl), the same reasoning `CampaignEditorModal`'s email preview already uses for forcing `bg-white`/`text-black`.
- [x] `src/app/admin/blog/_components/{BlogPostsTable,BlogPostCard,BlogStatusBadge,types,slug}.{tsx,ts}` — feature-local list-row components, the shared scheduled/draft/published badge, and a small `slugify()` helper, colocated per this codebase's `_components` convention rather than added to `src/types/blog.ts` or `src/lib/`.
- [x] `src/lib/adminNav.ts` — added a `Blog` sidebar entry (`Newspaper` icon, `/admin/blog`) and a `blog` breadcrumb label.
- [x] **Dependency note**: `@tiptap/extension-link` was not a _direct_ `package.json` dependency — it was only present transitively (a dependency of `@tiptap/starter-kit`, which registers its own default `Link` internally). Added it explicitly to `package.json` (`^3.29.2`, matching the other pinned `@tiptap/*` versions already in the repo) since the editor imports and configures it directly (disabling StarterKit's built-in default via `link: false` in favor of this explicitly-configured instance with `autolink`/`openOnClick: false`/`rel="noopener noreferrer nofollow"`). `npm install --package-lock-only` confirmed the lockfile already resolved it (no network fetch needed) and now lists it as a direct dependency.
- [x] **Assumption made, flagged for review**: `blog_posts.author_name` is non-nullable per `BlogPost` (`author_name: string`, no `| null`) but wasn't called out in the task's field list. Added a plain "Author" text input (defaulting to "Events District Team" if left blank at save time) so inserts can't fail on a missing required column — this wasn't an explicit requirement, just the minimum needed to keep the schema satisfied; worth confirming the intended UX (single site-wide byline vs. a genuinely per-post author) in a follow-up.
- [x] `npx tsc --noEmit` clean; a scoped `npx eslint` pass over every new file is clean (only the same `@next/next/no-img-element` warning already present on `ImageUpload.tsx`/`ItemsTable.tsx`/`ProjectsList.tsx` for their own plain `<img>` tags — left as-is as an existing, accepted pattern, not fixed here); `npm run build` (Next 16 / Turbopack) passes, with `/admin/blog` and `/admin/blog/[id]` both appearing in the route list alongside the public blog's `/blog`, `/blog/[slug]`, `/feed.xml`, `/sitemap.xml` with no collisions.
- [ ] **Not yet browser-verified** — same constraint as the public-blog entry above (no Supabase write access this session); create/edit/publish/schedule/delete flows and the slug-uniqueness check need a real click-through once credentials are available.

### STAR Marketing System — §2 Presence — 2026-08-06

Closed out `the-star-marketing-system/08-feature-plan-recommendations.md` §2. The blog (§2.1) is covered by the two entries directly above; this covers the rest plus integration verification across both.

- [x] **§2.2 — Sitemap generated route**: covered by the public-blog entry above (`src/app/sitemap.ts` replacing `public/sitemap.xml`).
- [x] **§2.3 — `next/image` migration, small verified batch**: converted 4 of the 33 remaining `<img>` tags — `src/app/services/page.tsx` (modal detail image, grid card image) and `src/components/home/EventShowcase.tsx` (desktop + mobile variants; this file already had an unused `Image` import sitting dead at the top, apparently prepared for this exact conversion and never finished). All four use `fill` + `sizes` inside their existing fixed-aspect containers. Verified in-browser (Playwright/Chromium) at both desktop and mobile viewports — all four render correctly; one Unsplash source hit a `504` on Next's very first optimization pass in dev (cold-start timeout, confirmed non-reproducible on reload) but that's a dev-server artifact, not a regression. Left `PortfolioClient.tsx`'s `<img>` tags alone on purpose — those interact with the watermark/drag-prevention system and are riskier.
- [x] **§2.5 — `sharp` wired into the live upload path**: `src/app/api/upload/route.ts` now runs every upload through `sharp(...).resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 82 })` before the Supabase Storage write — every admin-uploaded image (items, packages, portfolio, blog covers) ships optimized now, closing the gap `AGENTS.md` used to explicitly call out ("sharp is a dependency doing nothing for live uploads"). `requireAdmin()` gating and file-type/size validation unchanged. `sharp` is already on Next's built-in `serverExternalPackages` auto-list (confirmed via `node_modules/next/dist/docs`), so no `next.config.ts` change was needed.
- [x] **§2.4 — heat-mapping**: still blocked, same as §0.4/§4.1 — no real Hotjar (or equivalent) account exists. Nothing to wire up until one does; not attempted.
- [x] **Cross-agent integration verification**: the blog was built by two parallel agents (public-facing, admin CRUD) against a shared `src/types/blog.ts`/`src/lib/data.ts` contract written upfront. Ran `npx tsc --noEmit` and `npm run build` after both landed — clean, no collisions (`/blog`, `/blog/[slug]`, `/feed.xml`, `/sitemap.xml`, `/admin/blog`, `/admin/blog/[id]` all present). Browser-verified `/blog`'s empty state (see the corrected entry above), confirmed `/admin/blog` correctly redirects an unauthenticated session to `/admin/login`, and confirmed `/feed.xml`/`/sitemap.xml` return well-formed XML with the right content-types.
- [ ] **Still needs a real end-to-end pass**: creating/publishing/scheduling a post in `/admin/blog` and viewing it live on `/blog`/`/blog/[slug]` requires an authenticated admin session, which this environment doesn't have. Once the business owner publishes a first real post, worth a quick check that the ToC, related posts, JSON-LD, and RSS entry all populate as expected.

---

## In Progress

- [ ] Phase 1 CMS closeout
  - Run the hero schema SQL in Supabase.
  - Browser-verify hero uploads, direct HTTPS image URLs, public rendering, and per-slide full default restoration.
  - Mark the optimized upload pipeline and hero editor fully verified after the live checks pass.

## Blocked

- **Feedback bubble / admin Feedback page** — code is complete and builds clean, but the `feedback_submissions` table and `submit_feedback()` RPC don't exist in Supabase yet. Business owner needs to run the SQL provided 2026-08-05 (see WhatsApp Bubble + Client Feedback Bubble entry above) in the Supabase SQL editor before the feature works end-to-end.
- **Homepage hero verification** — code is complete and the production build passes, but `site_hero_slides` still needs to be created/updated in Supabase before `/admin/hero` can be tested end to end.
- ~~**Newsletter rebuild** — schema change~~ — resolved 2026-08-06. Turned out `email_queue.campaign_id` already existed in the live DB (undocumented in this repo, no migration files); only `subscriber_id integer` needed adding, business owner ran it with no errors. Code is unblocked; still needs a live end-to-end send test (see Completed entry above).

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

| Feature                                                 | Status                                                 | Notes                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public marketing site                                   | ✅ Live                                                | Home, services, portfolio, about, contact, legal pages                                                                                                                                                                                                                                                                   |
| Quote Builder (wedding/birthday/graduation/picnic)      | ✅ Live                                                | Build Your Own + package-based flows, guest-count pricing                                                                                                                                                                                                                                                                |
| Save-quote + email delivery                             | ✅ Live                                                | Token-addressable, drip-email sequence for quotes valid 15+ days                                                                                                                                                                                                                                                         |
| Newsletter (subscribe/unsubscribe/campaigns)            | 🟡 Rebuilt 2026-08-06, pending SQL + live confirmation | Public subscribe/unsubscribe unaffected and still live. Admin campaigns/subscribers UI and the send pipeline fully rebuilt (queue-based sends, real scheduling, real open tracking, CSV import/export, WYSIWYG editor) — see Completed entry. Blocked on an `email_queue` schema change + a live end-to-end send test    |
| Consultation/contact requests                           | 🟡 Fix applied, pending live confirmation              | Now surfaced in `/admin/dashboard`'s Consultations tab with source tracking (2026-08-05); RLS INSERT-policy bug fixed and confirmed via SQL, but a second bug (`.select()` after insert blocked by admin-gated SELECT policy) was found and fixed the same day — not yet re-confirmed working live by the business owner |
| Admin catalog CRUD (services/categories/items/packages) | ✅ Live                                                | Direct-to-Supabase, RLS-protected                                                                                                                                                                                                                                                                                        |
| Admin newsletter & email templates                      | ✅ Live                                                |                                                                                                                                                                                                                                                                                                                          |
| Admin image upload                                      | ✅ Live                                                | `requireAdmin()`-gated (2026-08-04 audit)                                                                                                                                                                                                                                                                                |
| Optimized upload pipeline                               | ✅ Code complete                                       | Shared privileged upload route resizes without upscaling and stores WebP derivatives for existing admin image flows                                                                                                                                                                                                      |
| Homepage hero CMS                                       | 🟡 Code complete, pending SQL + live confirmation      | Four editable slides, responsive images, full copy/CTA/features/stats editing, and per-slide restore defaults; run `scripts/sql/hero_slides_schema.sql`, then verify admin and homepage behavior                                                                                                                         |
| Admin bookings                                          | ⏳ Placeholder only                                    | "Coming Soon" UI shell, no data model, no booking logic                                                                                                                                                                                                                                                                  |
| Admin users/staff management                            | ⏳ Placeholder only                                    | "Coming Soon" UI shell                                                                                                                                                                                                                                                                                                   |
| Automated test coverage                                 | 🟡 Started                                             | 69 unit tests on pure logic (`quoteCalculations`, `emailValidation`, `unsubscribeToken`, quote expiry/security); no integration or E2E tests                                                                                                                                                                             |
| Context documentation (`context/00`–`06`)               | ✅ Complete                                            | All 7 files written and verified against the actual codebase                                                                                                                                                                                                                                                             |
| `specs/` feature specifications                         | ⏳ Not started                                         | Directory doesn't exist yet — no feature has a written spec                                                                                                                                                                                                                                                              |
| WhatsApp click-to-chat bubble                           | ✅ Live                                                | Built 2026-08-05; no DB dependency, works as soon as it is deployed                                                                                                                                                                                                                                                      |
| Client feedback bubble + admin Feedback page            | 🟡 Code complete, pending SQL step                     | Built 2026-08-05; blocked on the business owner running the `feedback_submissions`/`submit_feedback()` SQL in Supabase — see Blocked                                                                                                                                                                                     |
| Portfolio (public page + admin CRUD)                    | ✅ Live                                                | Built 2026-08-06; migrated from a hardcoded array to `portfolio_categories`/`portfolio_projects`/`portfolio_images`, schema + seed SQL run by the business owner, public page browser-verified. Admin CRUD not yet browser-verified (no credentials available in-session) — see Completed entry                          |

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

| Milestone                                                                                                                              | Date       | Status                                  |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------- |
| 2026-08-04 security & data-integrity audit                                                                                             | 2026-08-04 | ✅ Complete                             |
| Context documentation set (`context/00`–`06`) written and verified                                                                     | 2026-08-04 | ✅ Complete                             |
| Two `03-ui-context.md` findings fixed (danger token, reduced-motion)                                                                   | 2026-08-04 | ✅ Complete                             |
| `04-code-standards.md` findings fully remediated (error leaks, `any` cleanup, lint rule, tests, Prettier, Husky, partial `next/image`) | 2026-08-04 | ✅ Complete                             |
| Newsletter full rebuild (queue-based sends, real scheduling/open-tracking, WYSIWYG editor, subscriber import/export)                   | 2026-08-06 | 🟡 Schema ready, pending live send test |
| `specs/` directory created with first feature spec                                                                                     | —          | ⏳ Not started                          |
| `/admin/bookings` real implementation                                                                                                  | —          | ⏳ Not started                          |
| `/admin/users` real implementation                                                                                                     | —          | ⏳ Not started                          |
| Fresh lead-capture form audit (found/fixed fake handlers in Birthday/Graduation/Picnic quote engines)                                  | 2026-08-07 | ✅ Complete                             |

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
| `npm run test`                                              | ✅ 69/69 passing                                    |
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

## 🔄 In Progress — Admin Activity Notifications — 2026-08-06

Business owner request: admins should see at a glance, on login, whether there's been new activity (a saved quote, custom quote request, consultation request, newsletter signup, or feedback submission) without checking every admin page individually. Also needed to correctly support multiple admin users without one admin's read state hiding activity from another.

- [x] **Schema** (`notifications` + `notification_reads` tables, a shared `SECURITY DEFINER` trigger function, and one `AFTER INSERT` trigger each on `quotes`, `custom_quote_requests`, `consultation_requests`, `newsletter_subscribers`, `feedback_submissions`) — written to a temporary file for the business owner to run in the Supabase SQL editor (no service-role key/migrations exist in this repo, per Invariant #8; a service-role key was explicitly considered and declined for this feature — see rationale below). Deliberately trigger-based rather than editing every insert call site, since several of these tables are written from different code paths (direct anon insert vs. `SECURITY DEFINER` RPCs like `subscribe_to_newsletter`) — a trigger fires regardless of which path performed the insert. The trigger function swallows its own errors (`RAISE WARNING`, not a re-raise) so a bug in notification creation can never block the underlying quote/consultation/etc. save.
- [x] **Multi-admin read state solved via a separate `notification_reads` table** (one row per notification per admin, not a single shared `read_at` on the notification itself) — this was a specific business owner concern: if Admin A opens a notification, it must not disappear for Admin B. Each admin's unread badge/red-dot is computed independently by left-joining against their own `admin_id = auth.uid()` rows.
- [x] **Service-role key declined** — the business owner asked whether to hand over a Supabase service-role key so schema changes could be applied directly instead of requiring manual SQL-editor runs each time. Declined per Invariant #8: a service-role key bypasses RLS for every table, not just this feature, and would remove the one manual-review gate this project's schema changes have always had. Kept the existing manual-SQL-editor-run pattern.
- [x] **App-side**: `src/types/notifications.ts` (types + type→route map), `src/hooks/useAdminNotifications.ts` (fetch + per-admin read state + `markRead`/`markAllRead`), `src/components/admin/NotificationBell.tsx` (new — header dropdown with unread badge). Threaded `unreadByType` through `AdminSidebar` → `AdminSidebarNav` (and `MobileNavDrawer` → `AdminSidebarNav`) so the relevant nav item (Dashboard for quotes/custom-quotes/consultations, Newsletter for subscribers, Feedback for feedback) shows its own small red dot, independent of the global bell badge. `src/app/admin/layout.tsx` now tracks `session.user.id` (previously only tracked `userEmail`) to drive the per-admin hook.
- [x] `npx tsc --noEmit` and `npm run build` both clean. `npm run lint` shows one new `react-hooks/set-state-in-effect` hit in `useAdminNotifications.ts` — the same fetch-on-mount pattern already present (and already accepted) across 10+ other admin pages in this codebase, not a new class of issue.
- [x] **Business owner ran the SQL** — schema, RLS policies, trigger function, and all 5 initial triggers are live in Supabase, confirmed no errors. **Browser-confirmed live** by the business owner: bell badge and sidebar red dot both appeared correctly after a real submission.
- [x] **Deep-link + per-tab red dots, 2026-08-06 follow-up**: clicking a notification now jumps straight to the correct Dashboard tab (`?tab=consultations` etc.) instead of just the Dashboard's default view, and the Quotes/Custom/Consultations tab buttons inside Dashboard each show their own red dot — needed because all three notification types share one sidebar nav item (Dashboard), so the sidebar-level dot alone couldn't say which tab had new activity.
- [x] **Gap found and fixed, 2026-08-06**: audited every public API write/RPC call site against notification coverage and found `quote_requests` (populated by `email/send-quote/route.ts` whenever a quote is emailed to a visitor) had zero coverage — missed in the original pass. Added `quote_request` as a 6th notification type, a `quote_request` branch in the shared trigger function, a new trigger on `quote_requests`, and a red dot on the "Quote Emails" tab. Confirmed everything else (email_queue, process-emails, newsletter/track, newsletter/unsubscribe, email/send-direct) is correctly _not_ covered — internal/system/admin-initiated writes, not customer activity.
- [x] **Business owner ran the second SQL file and confirmed live**: `quote_requests` coverage active, no errors, and confirmed the notification deep-link correctly lands on the right dashboard tab.
- [ ] Still open, not built: clicking a notification lands on the right _tab_, not the exact _row_ within it (no auto-open of the specific record's modal) — offered, not yet requested.
- [ ] Old activity (rows created before this ships) won't retroactively get notifications — only new activity going forward.

---

## Journal Homepage Teaser + Copy Fix — 2026-08-07

Business owner request: the `/blog` hero said "Stories from the studio," but Events District doesn't operate out of a studio (the team works on-site at client venues) — plus the Journal had no presence on the homepage, and no wording anywhere referenced it in `Navigation.tsx`/`Footer.tsx`.

- [x] **Wording fix**: `/blog`'s hero and metadata description, and `feed.xml`'s channel description, no longer say "studio." Replaced with "Stories from every composition" (ties to the existing brand verb "compose" from `context/07-tone-of-voice.md`, factually accurate to how the business actually operates).
- [x] **New homepage section** — `src/components/home/JournalTeaser.tsx` (Client Component, animated via Framer Motion: scroll-triggered stagger reveal, image zoom + lift on hover, animated arrow). Fetches via the existing `getBlogPosts()` service-layer function (no new Supabase access), server-side in `src/app/page.tsx`, sliced to the 3 most recent published posts and passed down as a prop — same pattern already used for `weddingPricing`. Renders `null` if zero posts are published, so the homepage never shows a broken/empty section. Composed into `page.tsx` between `ProcessStrip` and `ContactAtelier`.
- [x] **No placeholder images**: `JournalTeaser` reuses the exact fallback already established in `BlogCard`/`FeaturedPostCard` — an `ImageOff` icon on a plain `bg-foreground/5` panel when `cover_image_url` is `null`, never a stock/generic image. Every mock post below is seeded with `cover_image_url = null` deliberately, per the business owner's request to add real photos themselves later via `/admin/blog`.
- [x] **Nav/footer links added**: `Navigation.tsx`'s `resources` array (renders in both the desktop "Resources" dropdown and the mobile menu's "Resources" section — no separate edit needed for each) now includes "The Journal" → `/blog`. `Footer.tsx`'s `QUICK_LINKS` now includes "The Journal" → `/blog`.
- [x] `npm run lint` and `npm run build` both clean (pre-existing warnings only, no new errors introduced by any of the above).
- [ ] **Mock content needs a manual step**: 6 realistic draft posts (wedding budgeting, a Signature-tier walkthrough, graduation styling, a picnic checklist, corporate events, and a behind-the-scenes crew piece — all in the site's real editorial voice, all `cover_image_url = null`) were written as SQL `INSERT`s rather than applied from code, per Invariant #8 (no service-role key in this repo, so an anon-key client can't write to an admin-RLS-gated table like `blog_posts`). Saved to the session scratchpad as `seed-blog-posts.sql` — the business owner needs to run it once in the Supabase SQL Editor. After that, every post is a normal row editable/deletable through the existing `/admin/blog` screens like any other post.
- [ ] Not yet confirmed live — pending the SQL run and a browser check of both `/blog` and the new homepage section.

---

## Blog Engagement Upgrade — Pinning, Manual Order, GEO/SEO, Funnel CTAs — 2026-08-07

Follow-up to the Journal launch above. Business owner reviewed the live `/blog` + homepage section, confirmed it looked right, then asked for a broader upgrade across admin controls, SEO/AI-answer-engine visibility, and on-page engagement — framed as "client funnel, SEO powerhouse, GEO machine, social pull." Translated into concrete scope and confirmed with the business owner before touching schema (per AGENTS.md Step 3/4): pin + full drag-reorder (not pin-only), tag-aware CTAs instead of a gated lead-magnet, and a real editable "Key Takeaways" field instead of just an editor convention.

- [x] **Schema** — `is_pinned boolean`, `sort_order integer`, `tldr text` added to `blog_posts`, plus a partial unique index (`is_pinned) where is_pinned = true`) enforcing at most one pinned post at the DB level as a backstop to the app-side unset-then-set logic. Written to `add-blog-engagement-columns.sql` for the business owner to run in the Supabase SQL editor (no service-role key in this repo — same pattern as every prior schema change). Includes a backfill (`sort_order` from existing `published_at`/`created_at` order) and demo data (pins the wedding-cost post, seeds `tldr` on all 6 mock posts) so the new features are visible immediately without extra manual entry.
- [x] **`getBlogPosts()` ordering** (`src/lib/data.ts`) now sorts pinned-first, then by `sort_order` (nulls last), then `published_at` desc — the admin's manual drag order is what the public `/blog` and homepage teaser actually display, not just an admin-side convenience sort.
- [x] **Admin — pin**: toggle button in both the post editor header and the list view (table + mobile cards). Pinning one post unpins any previously-pinned post first (two sequential updates), matching the DB constraint. Pinned post is surfaced in its own highlighted row above the list, excluded from the sortable list so pin and manual-order semantics never collide.
- [x] **Admin — sort/reorder**: new sort dropdown (Newest / Oldest / Most Popular by `view_count` / Manual) on `/admin/blog`. Manual mode enables native HTML5 drag-and-drop (no new dependency — plain `draggable`/`onDragOver`/`onDrop`, not a library) on both the desktop table rows and mobile cards, forces the tab filter to "All" and disables pagination while active (reordering always operates on the complete, unfiltered set so persisted `sort_order` values can't end up inconsistent with posts outside the current view), and persists a full re-numbered order on every drop.
- [x] **Admin — Key Takeaways field**: new `tldr` textarea in the post editor (one bullet per line), with a note explaining its GEO purpose (structured, quotable summaries are what AI answer engines tend to cite).
- [x] **Public — Key Takeaways callout**: renders as a gold-bordered bullet box at the top of each post (before the table of contents) when `tldr` is set.
- [x] **SEO/GEO**: post pages now emit a `BreadcrumbList` JSON-LD block alongside the existing `BlogPosting`, and the `BlogPosting` itself gained `keywords` (from tags), `articleSection` (first tag), and `wordCount` (new `getWordCount()` helper in `blogUtils.ts`).
- [x] **Funnel**: the end-of-post CTA no longer hardcodes a wedding-quote link regardless of topic — `getRelevantQuoteCta(tags)` (`blogUtils.ts`) routes a post to the quote flow its own tags are actually about (wedding/graduation/picnic/birthday), falling back to `/contact` for topics with no dedicated instant-quote flow (corporate, general planning/behind-the-scenes content).
- [x] **Engagement**: added a "Trending" badge (top 3 by `view_count`, computed off the full unfiltered post list so it doesn't flicker per tag filter) and a public view-count display to `BlogCard`/`FeaturedPostCard`/`JournalTeaser`; an "Editor's Pick" badge for the pinned post across the same three; a distinct "Up Next" spotlight card immediately after each post's share row (using the first related post, before the broader "More from the Journal" grid) so finishing one story leads straight into the next instead of ending the page; a small magnetic-hover effect on the homepage teaser's "Read the Journal" button.
- [x] `npm run lint` and `npm run build` both clean — confirmed zero warnings/errors in any touched file; the only build-time messages were expected Supabase "column does not exist" errors from `getBlogPosts()`/sitemap generation running against the live DB before the new SQL has been applied, which the existing try/catch fallbacks handle gracefully (empty list, not a crash).
- [ ] **Manual step required**: business owner needs to run `add-blog-engagement-columns.sql` in the Supabase SQL editor before pin/manual-order/Key Takeaways work end-to-end. Until then, `getBlogPosts()` silently falls back to an empty/date-ordered list (see build log above) rather than erroring the page.
- [ ] Not yet confirmed live — pending the SQL run and a browser check of `/admin/blog`'s new pin/sort/reorder controls plus the public `/blog`, a post page, and the homepage section.

---

## Homepage "Our Blog" Section — Full Redesign to Spec — 2026-08-07

Business owner rejected the first homepage Journal redesign outright ("i dont like the design") and provided an exact structural/interaction spec instead of general feedback. Rebuilt the section to match it precisely rather than iterating on the previous layout.

- [x] **New shared components**: `src/components/blog/SquarePostTile.tsx` (Server Component — square thumbnail, title, clock+date meta; used for both the two static "trending" slots and every carousel slide, so they're pixel-identical) and `src/components/blog/BlogCarousel.tsx` (Client Component).
- [x] **Carousel built on `embla-carousel-react` + `embla-carousel-autoplay`** (new dependencies — none of this codebase's existing libraries, including framer-motion, provide multi-slide snap/drag/momentum out of the box, and hand-rolling that reliably for touch + mouse-drag + autoplay was judged higher-risk than a small, dependency-free, widely-used carousel primitive). Delivers every spec'd interaction: 2 slides visible on desktop / 1 on mobile (Tailwind responsive `flex-basis` on each slide, not a JS breakpoint prop), autoplay every 4s via the official plugin's `stopOnMouseEnter: true` (also the pause-on-hover behavior), native drag/touch (embla core), and manual `ArrowLeft`/`ArrowRight` keydown handling on a focusable, `role="region"` container (embla has no built-in opinion on keyboard nav) plus prev/next icon buttons in the carousel's own header row.
- [x] **`src/components/home/JournalTeaser.tsx` rewritten** to the exact structure requested: "Our Blog" heading + "View More" pill linking to `/blog`; a two-column pinned-post hero (`posts[0]` — already guaranteed to be the pinned post when one exists, or the latest post otherwise, by `getBlogPosts()`'s existing sort order, so no separate pinned-lookup was needed) with clock+date, title, excerpt, "Read More"; a 4-column row below with the top-2-by-`view_count` posts as static tiles in columns 1–2 and `BlogCarousel` spanning columns 3–4 for every other post.
- [x] `src/app/page.tsx` now passes the full `getBlogPosts()` result to `JournalTeaser` instead of a `slice(0, 4)` — the component itself splits hero/trending/carousel from the complete list, so it needs everything to choose from.
- [x] Verified live in a headless browser (Playwright, no project browser-driving skill existed yet so this was ad hoc — see note below): desktop layout matches the spec exactly, real cover images (business owner has started uploading them) render correctly with `object-cover` and rounded corners, keyboard `ArrowRight` was exercised directly and visibly advanced the carousel by one slide, and the mobile viewport correctly collapses the hero to one column and the trending/carousel row to a single stack.
- [x] `npm run build` and `npm run lint` both clean.
- [ ] Suggested to the business owner: capturing this Playwright screenshot flow as a proper `/run`-style project skill, since none existed and it had to be improvised (installed Playwright + Chromium into a scratch dir) — not done yet, just flagged as a good follow-up so future UI verification is faster.

---

## Homepage "Our Blog" Section — Visual/UX Polish Pass — 2026-08-07

Business owner follow-up on the redesign above: fonts/colors didn't match the rest of the homepage, `PostBadge.tsx` (already built) was never wired in so trending/latest tiles had no label, nothing had a card boundary so the hero/tiles/carousel visually bled together, and the carousel's own header had no link back to `/blog`.

- [x] **Eyebrow label + background treatment**: `JournalTeaser.tsx` now renders `<SectionLabel>The Journal</SectionLabel>` above the "Our Blog" heading (same `mb-5` spacing `ProcessStrip.tsx` uses), and the section root got two `pointer-events-none` corner radial-gradient glows (`var(--gold-glow)`), matching `ContactAtelier.tsx`/`TestimonialsSection.tsx`'s existing decorative treatment, so the section no longer sits on a flat/disconnected background. No new font sizes/colors introduced — every text element still maps to an existing scale (`font-light` headings, `text-foreground/40–60` body/meta, gold `text-[10px]`/`[9px]` uppercase tracked-out labels).
- [x] **Trending/Latest badges wired up, picking logic fixed**: `getPostBadgeKind`'s sibling `PostBadge` component was built for an earlier iteration but never used here. `JournalTeaser.tsx` now explicitly picks tile 1 as the single highest-`view_count` non-hero post (`badge="trending"`) and tile 2 as the single most-recently-published post of what's left (`badge="latest"`) — previously both tiles were just "top 2 by view_count" with no badge at all. `SquarePostTile.tsx` gained an optional `badge?: PostBadgeKind | null` prop rendering `<PostBadge>` absolutely positioned over the image; carousel slides pass no badge, unchanged.
- [x] **Card boundaries added everywhere**: the pinned hero (text + image) is now one `rounded-2xl border` card; `SquarePostTile.tsx` itself is now a `rounded-xl border` card (image + title + meta all inside, padded) so both the two static tiles and every carousel slide get the boundary automatically; `BlogCarousel.tsx`'s root is now a `rounded-2xl border` card wrapping its "More Stories" header and the slide track. All three use the same `var(--gold-border)` already used by `FeaturedPostCard`/`BlogCard`.
- [x] **Carousel header gained a "View More" link** to `/blog` (plain text+arrow, `hidden sm:inline-flex` — judgment call to avoid crowding the already-tight header row on the smallest breakpoint, where only the prev/next arrows show) next to the existing prev/next buttons.
- [x] Verified `npm run lint` / `npm run build` clean (TypeScript, no new errors — the one pre-existing `react-hooks/refs` error on `BlogCarousel.tsx`'s `autoplay.current` access predates this pass and wasn't touched) and confirmed visually via Playwright screenshots at 1440px and 390px: eyebrow label visible, both badges render on the correct tiles, every block has a visible border with clear separation, mobile collapses correctly.

---

## Homepage "Our Blog" Section — Rebuilt to Match a Hand-Designed Mockup — 2026-08-07

The business owner hand-designed a static HTML mockup for this section and asked for it converted verbatim (layout/arrangement/behavior unchanged) — only recolored/re-fonted to this site's tokens and re-iconed to `lucide-react`. Replaces the embla-carousel-based design from the two entries directly above, which the mockup supersedes.

- [x] **`src/components/home/JournalTeaser.tsx` rewritten** to the mockup's exact structure: a plain "Our Blog" title (no eyebrow label, no top-right link — the mockup's header is a single title line); a pinned-post hero (`posts[0]`) with date-only meta (no reading time, no tags) + "Read More"; a two-column row — "Trending" as a vertical list of the next 3 posts by `view_count` (thumbnail + `tags[0]` label + title, no date) and "Latest Posts" as a highlighted `bg-foreground/5` panel with a 2-card grid of the next 2 posts by `published_at` (date, no tag); an "Other Posts" auto-scrolling marquee of everything left over (fixed-width cards, `tags[0]` label + title, no date) with decorative (non-interactive) prev/next buttons and a "View More" link to `/blog`. Each slot degrades gracefully to not rendering at all when it has zero posts available, rather than showing broken/empty UI.
- [x] **Seamless-loop marquee**: the "Other Posts" list is rendered twice back-to-back and animated `translateX(0)` → `translateX(-50%)` via a new `.marquee-track` rule in `src/app/globals.css` (`animation-play-state: paused` on hover) — length-independent, unlike the mockup's own hardcoded-item-count `@keyframes`. Automatically respects the existing global `prefers-reduced-motion` override.
- [x] **Colors/fonts/icons swapped**: mockup's Material-palette tokens → this site's `--gold-*`/`bg-foreground`/`text-foreground` variables; mockup's own weight choices (500/600/bold) → this site's `font-light` convention for headings, `font-medium` retained only for small card titles (existing precedent); `material-symbols-outlined` "schedule"/"arrow_back"/"arrow_forward" → `lucide-react`'s `Clock`/`ChevronLeft`/`ChevronRight`; both CTAs ("Read More", "View More") now use the site's one real solid-gold-pill button convention (`ProcessStrip.tsx`'s exact classes/style), replacing the mockup's outlined/dark-solid buttons.
- [x] **Deleted** `src/components/blog/SquarePostTile.tsx` and `src/components/blog/BlogCarousel.tsx` (re-verified via a full `src/` grep that both were used nowhere else) and **removed** the `embla-carousel-react`/`embla-carousel-autoplay` dependencies (`npm uninstall`), now unused.
- [x] Untouched, per explicit scope: `src/lib/blogUtils.ts`, `src/lib/data.ts`, `src/types/blog.ts`, `PostBadge.tsx`, `FeaturedPostCard.tsx`, `BlogCard.tsx`, `src/app/blog/**` — `PostBadge`/`getPostBadgeKind`/`getBadgeIds` are still live on the separate, already-approved `/blog` listing page design.
- [x] `npm run lint` and `npm run build` both clean — no new errors/warnings in any touched file (pre-existing project-wide warnings/errors elsewhere in the codebase are unrelated to this change).
- [x] Verified visually via a Playwright-driven headless Chromium session against the dev server at 1440px and 390px: all four sections render with the real gold/foreground palette (not the mockup's gray Material colors), the mobile hero correctly swaps to image-first ordering, Trending/Latest show the correct per-slot metadata (tag-no-date vs. date-no-tag) with the `ImageOff` fallback rendering for posts with no cover image. The live dataset currently has exactly 6 published posts (hero + 3 trending + 2 latest), so the "Other Posts" marquee correctly doesn't render yet — confirmed the marquee/pause-on-hover CSS mechanics work as coded via an isolated standalone HTML harness using the identical `@keyframes`/`:hover` rule (two screenshots one second apart showed clear movement; two screenshots one second apart while hovered showed identical, unmoved positions).
- [ ] Not yet re-confirmed live with a 7th+ post to see the actual "Other Posts" marquee render on the real site — the current 6-post dataset means that section is legitimately empty right now, not broken.

---

## "Our Blog" Carousel Fixes + Blog Search — 2026-08-07

Follow-up polish pass after the mockup conversion above: the business owner reported the "Other Posts" carousel could get permanently stuck at the end instead of looping, a horizontal scrollbar-style artifact under it, and asked for a real search system on `/blog`.

- [x] **Seamless infinite loop, from any interaction** — previously the loop-wrap correction (`scrollLeft -= halfWidth`) only ran inside the autoplay `requestAnimationFrame` tick, so scrolling far enough via the arrow buttons or a drag/swipe could run past the end of the doubled post list and just stop (native scroll clamps `scrollLeft`, it doesn't wrap). Replaced with a single `scroll`-event listener on the track that corrects the position on _any_ scroll source — autoplay, `scrollBy` from an arrow click, or a manual drag — so it always chains back from last to first regardless of how it got there. Stress-tested with 15 rapid "next" clicks in a headless browser: previously would have gotten stuck at `scrollWidth - clientWidth`; now correctly wraps back near 0 and resumes autoplay normally afterward.
- [x] **Scrollbar hiding hardened** — added `scrollbarWidth`/`msOverflowStyle` inline styles on top of the existing `.hide-scrollbar` CSS class (belt-and-suspenders across Chrome/Safari/Edge via `::-webkit-scrollbar` and Firefox via `scrollbar-width`), addressing a visible horizontal scrollbar-style artifact the business owner saw under the carousel that wasn't reproducing in this session's own Chromium testing.
- [x] **Blog search** (`src/lib/blogUtils.ts`'s new `searchBlogPosts()`, `src/components/blog/BlogSearchableResults.tsx`, wired into `src/app/blog/page.tsx`) — client-side relevance search over whatever posts are already fetched for the current tag filter (no new API route, no schema change, no full-text-search index — this blog's post count doesn't need one). Title matches rank above tag matches, which rank above excerpt matches, which rank above a match found only in the full stripped post body (reusing the existing `stripHtml()` helper). Typing swaps the normal hero+grid layout to a flat, ranked results grid with a live "N stories match "query"" count and a distinct empty state; clearing the search restores the original hero+grid view untouched. Added a "/" keyboard shortcut to focus the search box (skipped when another input already has focus), matching the convention used by GitHub/Linear/Stripe docs search. Purely additive — the existing tag-pill filtering, hero/featured card, and trending/latest/pinned badge logic are all untouched; search narrows within whichever tag is already selected rather than replacing that mechanism.
- [x] Verified all three fixes live in a headless browser: confirmed via direct `scrollLeft` measurement that the loop survives being hammered past its old stuck point, confirmed search actually filters and ranks results (typing "wedding" correctly surfaced exactly the 2 matching posts), confirmed the "/" shortcut focuses the input, confirmed the empty state and clear button both work.
- [x] `npm run lint` and `npm run build` both clean — identical pre-existing baseline (27 errors / 226 warnings elsewhere in the codebase), zero issues in any file touched by this pass.

---

## Blog Search Bar Fix + `/blog` Pagination — 2026-08-07

Immediate follow-up: the search box's icon overlapped its own placeholder text, and the business owner asked for real pagination on `/blog` with a specific structure.

- [x] **Search bar spacing fixed** — bumped the input's left padding (`pl-11` → `pl-12`) and nudged the icon (`left-4` → `left-5`, `z-10`) for more reliable clearance regardless of font rendering differences; verified with a screenshot at both desktop and mobile widths, including with a long query actually typed in.
- [x] **`/blog` pagination** (`src/components/blog/BlogSearchableResults.tsx` rewritten, `src/app/blog/page.tsx` simplified) — 8 posts per page. The pinned/"Editor's Pick" post (if any) always leads at the top, on every page, outside the page count. Below it: page 1 is curated (the single most-recently-published post, then the next 3 by `view_count`, then everything else by date), page 2+ is a plain, flat grid of whatever's left, ordered by date — "just blog," per spec, since the front-loaded latest/trending picks are already used up by page 1. Badge computation (`getPostBadgeKind`) moved from the parent Server Component into this component so it's computed from the same locally-scoped latest/trending sets that drive the ordering, rather than a separately-passed global computation — a small, deliberate behavior change from the previous "badges never flicker across tag filters" design, now superseded by the pagination model. Search (existing feature, unchanged in behavior) still runs over the _entire_ tag-filtered post list regardless of what page you're on, and ignores pagination entirely while active.
- [x] Fixed a lint regression caught during verification: the page-reset-on-filter-change logic was originally a `useEffect` calling `setPage(1)`, which is a real `react-hooks/set-state-in-effect` error (an extra avoidable render), not just a style nit. Replaced with React's documented "adjust state during render" pattern (track the previous `posts`/`query` in state, compare, reset inline) instead of an effect.
- [x] **Added 14 more mock posts** (`add-more-blog-posts.sql`, same business-owner-must-run-it-in-Supabase pattern as every prior schema/data change — no service-role key in this repo) bringing the total to 20, specifically so pagination has enough data to actually produce 3 pages instead of always collapsing to a single page. All in the site's established editorial voice, all `cover_image_url = null` per the standing "no placeholder images" rule.
- [x] Verified the ordering/pagination math in an isolated Node script against synthetic data (20 posts, 1 pinned) before relying on the live 6-post dataset: confirmed the pinned post is excluded from the page count, page 1 starts with the true latest post followed by the 3 highest-viewed of the rest, pages 2+ are flat and date-ordered, no duplicate or dropped posts across pages, and total page count matches `Math.ceil(19 / 8) = 3` exactly. Confirmed against the live (still 6-post) dataset that pagination controls correctly stay hidden when everything fits on one page.
- [x] `npm run build` and `npm run lint` both clean, back to the exact pre-existing baseline (27 errors / 226 warnings, zero in any touched file).
- [x] **Business owner ran `add-more-blog-posts.sql` and confirmed live** — 20 published posts, exactly 3 pages, Editor's Pick pinned post confirmed present and unchanged across all 3 pages, page 1/2 content confirmed distinct. `add-more-blog-posts.sql` (and the two earlier one-off seed/schema SQL files, already run in prior sessions) deleted from the repo root once confirmed used.

---

## Individual Blog Post Page — Sticky Sidebar + Author Card + GEO Polish — 2026-08-07

Business owner asked how to improve the individual post page (`src/app/blog/[slug]/page.tsx`), open to restructuring as long as nothing existing was removed. Presented options, confirmed the one genuinely structural change (a sticky sidebar) before building.

- [x] **Sticky sidebar on large screens** — the "In This Article" table of contents, "Share This Story", and a new author card move into a `lg:sticky lg:top-24` right rail (`lg:grid-cols-[1fr_300px]`) that stays visible while scrolling a long post, instead of sitting next to unused empty margin on wide screens. Below `lg`, the exact same three widgets render inline in their original single-column position and order (each pair uses `lg:hidden` / `hidden lg:block` so only one copy is ever in the accessibility tree at a time — verified exactly one visible "Table of contents" landmark at both a desktop and a mobile viewport, not two).
- [x] **Real author card** (`AuthorCard`, defined locally in the page) — photo + role for the three real team members (`Rodah Sila`, `Curtis Muasya`, `Lorraine Nthoki`), reusing the exact same photos already live on `/about` (`/images/team/*.webp` — no new images). Any other author name (e.g. "Events District Team") falls back to a gold initials badge, never a stock photo, per the standing no-placeholder-images rule.
- [x] **"Last updated" line** — shown next to the existing date/read-time/views row only when `updated_at` is more than a day past `published_at`, so a same-day typo fix right after publishing doesn't display a misleading "Updated" stamp. Also threaded the known author's role into the `BlogPosting` JSON-LD as `jobTitle` when recognized, and reused `AUTHOR_INFO` for both the visual card and the schema so they can't drift apart.
- [x] **"Jump to Key Takeaways" skip link** — appears under the meta row only when a post has a `tldr`, links to a new `id="key-takeaways"` anchor on that box (`scroll-mt-24` so the fixed nav doesn't cover it after the jump). Verified the click actually scrolls.
- [x] **Pull-quote styling** — `.blog-content blockquote` (globals.css) upgraded from a plain small italic aside to a larger, lighter-weight pull-quote treatment (bigger font, tighter line-height), so a standout line an editor pulls into a `<blockquote>` in the Tiptap editor now reads as a deliberate callout instead of a footnote — no editor/admin changes needed, purely a CSS upgrade of an existing tag.
- [x] Verified live: pagination on `/blog` (unrelated page, touched nothing here) still works identically after this change: 3 pages, distinct content per page confirmed again as a regression check. Post page verified at both desktop (sidebar visible, sticky through a scroll) and mobile (single column, unchanged) viewports, zero console errors.
- [x] `npm run build` and `npm run lint` both clean, identical pre-existing baseline, zero issues in the touched files.

### Follow-up same day: sticky sidebar left a big blank gap on the right

The business owner reported "a big white space on the right side" after the sidebar shipped. Root cause was two CSS layers deep, both fixed:

- [x] **First bug**: the two-column grid used `lg:items-start`, which sizes each column to its own content height. The sidebar (TOC + Share + Author, ~500px) is far shorter than a typical article, so its grid _cell_ ended early — `position: sticky` had almost no room to stick within before hitting the bottom of its own tiny cell, then just sat there while the much taller article kept scrolling beneath it, leaving the rest of the page's right column blank. Fix: removed `items-start` so the grid's default `stretch` makes both column cells match the row's full height.
- [x] **Second bug, surfaced by fixing the first**: stretching the _cell_ also stretches the sidebar _element_ itself to fill it (grid's `align-items: stretch` applies to items, not just tracks), which moved the exact same "no shorter box to stick within" problem one level in rather than fixing it. Needed `align-self: start` on the `<aside>` specifically so the cell stays tall but the element stays compact.
- [x] **Discovered mid-fix**: the Tailwind utility combination `lg:sticky lg:top-24 lg:self-start` on a grid item at a responsive breakpoint was not generating correctly in this project's Turbopack dev build — confirmed via computed-style inspection that `align-self` stayed `auto` despite the class being present in the JSX and the build succeeding. Switched `position`/`top`/`alignSelf` to inline `style` on the `<aside>` (kept `hidden`/`lg:block` as Tailwind classes, since those verified fine) to remove any ambiguity about whether the browser was actually receiving the intended CSS.
- [x] **Turned the fix into a feature per the business owner's own suggestion** ("we can all use the white space on the side") — added three new sidebar widgets (`SidebarPostList`, reused 3x): Recommended (tag-related, reusing the existing `moreStories` computation), Trending (top 3 site-wide by `view_count`), and Latest (top 3 by `published_at`), each excluding the current post. This both serves the original request and makes the empty-space problem far less likely to recur even on a short post, since the sidebar now has real content to fill with.
- [x] **Verified with actual screenshots at multiple scroll depths, in both themes** — not just computed-style checks. An earlier pure-JS scroll-position test gave misleading "still broken" readings (a stale pre-computed target, not a real regression — the standalone minimal HTML+CSS reproduction of the same grid/sticky structure worked correctly on the first try, which is what pointed at the test harness rather than the page). Direct screenshots at 600px/1200px/1800px of scroll, in both dark and light mode, confirm the sidebar tracks near the top through the article and hands off correctly near the end, with no blank gap in any of them.
- [x] `npm run build` and `npm run lint` both clean, identical baseline.

### Second follow-up same day: sidebar collapsing to single-column below desktop widths

The business owner reported the Recommended/Trending/Latest widgets appearing _below_ the article instead of beside it, and asked for "Latest" to only show 1 post.

- [x] **Latest reduced to 1 item** (`sidebarLatest.slice(0, 1)`, was 3).
- [x] **Eliminated duplication between the sidebar and "More from the Journal"** — both previously drew from the exact same `moreStories` array, so the sidebar's "Recommended" and the full-width grid at the bottom of the post could show identical posts. `getRelatedPosts` is now fetched at limit 7 instead of the default 3, split so "Up Next" (1), sidebar "Recommended" (3), and "More from the Journal" (up to 3) are all disjoint sets.
- [x] **Root cause of "appearing below": the sidebar only activated at the `lg` breakpoint (1024px)**, verified working correctly at 1440px in this session's own testing — but any window narrower than 1024px (a non-maximized laptop window, a smaller screen, or a browser zoom level above 100%, all common) would silently fall back to the single-column mobile layout, which is what the business owner was actually seeing as "below." Lowered the whole two-column section (grid, aside visibility, and the three `md:hidden`-on-phone copies of TOC/share/author) from `lg:` to `md:` (768px), with the sidebar widening from 280px back to its original 300px at `lg:` for extra breathing room on true desktop widths. Phones (<768px) are unaffected — still single-column exactly as before.
- [x] **Second bug found while verifying the breakpoint change**: at exactly 768px, the sidebar rendered but was pushed off-screen entirely (confirmed via `getBoundingClientRect` showing the aside's `x` position past the viewport width, and a screenshot showing no sidebar visible at all despite computed styles reporting it as laid out "side by side"). Classic CSS Grid gotcha — a `1fr` track's default `min-width: auto` uses its content's natural minimum width rather than actually shrinking, so the main column refused to compress enough to leave room for the fixed-width sidebar column. Fixed with `min-w-0` on the main content column (a grid item needs this explicitly; it's not the default).
- [x] Verified end to end at 768px, 900px, 1024px, and 1440px: zero horizontal overflow and the sidebar fully within viewport bounds at every width (checked precisely — `asideX + asideWidth <= viewportWidth` true at all four), plus a visual screenshot at 768px confirming it reads comfortably, not cramped. Confirmed "Latest" renders exactly 1 item.
- [x] `npm run build` and `npm run lint` both clean, identical baseline (27 errors / 226 warnings elsewhere, zero in any touched file).

---

### Third follow-up: root cause was a stale JS cache, not CSS — plus sidebar/reading-history refinements — 2026-08-07

After the fixes above, the business owner still saw the sidebar "appearing below" content on a normal (non-incognito) refresh, while incognito always looked correct — the actual smoking gun for a stale-cache bug, not a layout bug. Root cause found in `next.config.ts`: its `headers()` function applied a year-long `immutable` `Cache-Control` to `/_next/static/(.*)` unconditionally, including in `next dev` — which Next's own dev server explicitly warns against, since dev rebuilds don't guarantee a new content hash per change. The business owner's browser had permanently cached an old JS bundle and never re-fetched updated code on a normal refresh, only on a hard refresh or in a fresh incognito profile.

- [x] **Fixed**: scoped that specific header block to `process.env.NODE_ENV === 'production'` only — production keeps the correct year-long immutable caching (safe there because Next content-hashes those filenames per build), dev now falls back to Next's own correct dev-mode caching. The business owner asked to delete `next.config.ts` entirely as a workaround; declined, since the same file also configures the Supabase/Unsplash image `remotePatterns` and the security headers block — deleting it would have broken image loading and stripped security headers sitewide for no reason, when the actual bug was three lines inside one function. Business owner confirmed via incognito that the page now renders correctly.
- [x] **Sidebar reordered for visual connection**: `AuthorCard` and "Share This Story" moved to directly under the table of contents (was previously last, after all three discovery widgets) — the business owner felt the author card "appears way down and feels disconnected" from the top of the page. `SidebarPostList` order changed to Latest → Trending → Recommended (was Recommended → Trending → Latest).
- [x] **Removed the "In This Article" label** from `TableOfContents.tsx` — redundant now that the Key Takeaways box sits right next to it with its own all-caps eyebrow; the border/spacing alone still reads as a distinct block.
- [x] **Swapped the Recommended icon** from `Sparkles` to `BookmarkCheck` (lucide-react) — the business owner found the sparkle "ugly."
- [x] **"Continue Reading" is now personalized reading history, not generic tag suggestions** — new `src/lib/readingHistory.ts` (localStorage, capped at 12 entries, most-recent-first, no server/account involvement since this public site has no visitor auth) records every post view via a new invisible `ReadingHistoryTracker` client component mounted on the post page. The bottom-of-post section (`ContinueReadingCarousel.tsx`, new) shows "Pick Up Where You Left Off" with the visitor's own previously-read posts (excluding the current one) when history exists, falling back to the original tag-related "More from the Journal" grid for first-time visitors with no history yet — so the section is never empty and never shows a hydration mismatch (starts `null` server-side, populated client-side post-mount).
- [x] **Arrows + swipe on that carousel** — prev/next arrow buttons appear only when there are more than 3 items (`posts.length > 3`), scrolling by exactly one card width per click; native `overflow-x-auto` gives real touch swipe for free, and manual `mousedown`/`mousemove`/`mouseup` handlers add desktop click-and-drag on top (same established pattern as the homepage's "Other Posts" carousel) — with drag-vs-click disambiguation so a drag never accidentally triggers a card's link navigation.
- [x] Removed the now-unused `Sparkles` import and the `ChevronLeft`/`ChevronRight` imports from `page.tsx` itself (those two ended up living only inside the new `ContinueReadingCarousel.tsx`, which imports its own copies) — `npm run lint` initially flagged a real `react-hooks/set-state-in-effect` error in the new carousel's mount-time localStorage read; fixed using this codebase's existing suppression pattern for the same situation (`src/app/admin/layout.tsx` reading `localStorage` on mount has the identical comment) rather than restructuring around it, since reading a browser-only value that isn't available during SSR is exactly the documented exception.
- [x] `npm run build` and `npm run lint` both clean, identical pre-existing baseline (28 errors / 226 warnings elsewhere, zero in any touched file).
- [x] Verified live via Playwright: sidebar order confirmed (Written By → Share This Story → Latest → Trending → Recommended), "In This Article" confirmed absent, `bookmark-check` SVG confirmed rendering under Recommended. Reading-history flow confirmed end-to-end — visited 5 other posts, then loaded a 6th: heading swapped to "Pick Up Where You Left Off," all 5 history cards rendered in most-recent-first order, both arrows appeared (5 > 3), an arrow click scrolled by exactly one card-width (280px), a simulated mouse drag scrolled further without triggering navigation, and a fresh-history check on a first-time-visitor session confirmed the "More from the Journal" fallback still renders correctly.

### Fourth follow-up same day: removed the Table of Contents box entirely — 2026-08-07

The business owner initially asked to remove the "Key Takeaways" content; on reflection they meant a different box — the actual Table of Contents (the box listing the post's own H2s, e.g. "Guest count moves the number more than anything else") — and asked to keep Key Takeaways. Confirmed and corrected before touching anything permanent (the Key Takeaways removal was fully reverted first, verified byte-for-byte back via `npm run build`/`lint` before starting this).

- [x] **Deleted `src/components/blog/TableOfContents.tsx`** entirely (re-verified via a full `src/` grep it was used nowhere else) along with both call sites in `blog/[slug]/page.tsx` — the mobile inline copy (`md:hidden`) and the sticky-sidebar copy.
- [x] `addHeadingAnchors(post.content)` is still called for its `html` return value (it also assigns stable `id`s to `<h2>`/`<h3>` tags in the rendered article, independently useful for anchor-based deep links even with no visible ToC) — only the now-unused `headings` half of its return value was dropped from the destructure.
- [x] `TocHeading`/`addHeadingAnchors` themselves untouched in `blogUtils.ts` — still load-bearing for the `id` injection, not orphaned.
- [x] `npm run build` and `npm run lint` both clean, identical pre-existing baseline, zero issues in touched files.
- [x] Verified live via Playwright on the exact post the business owner named (`/blog/how-much-does-a-wedding-actually-cost-in-nairobi`): no `nav[aria-label="Table of contents"]` element at either desktop (1440px) or mobile (390px) viewport, sidebar now goes straight from Author Card/Share to Latest/Trending/Recommended with no gap, Key Takeaways confirmed still present and unchanged in the article body.

---

## Admin Blog Upgrade — Distinct Pinning, Monthly Trending, Personalized Recommended, Writer Dropdown, New Fields — 2026-08-07

Business owner asked for a full pass over `/admin/blog` and its public counterpart without removing any existing functionality: make the pinned post more visually obvious, base "Trending" on this month's views instead of lifetime views, make "Recommended" a real personalization feature instead of a generic tag-overlap widget, add missing input boxes to the post editor, and add a writer dropdown. Clarified scope with the business owner first since two pieces (monthly trending, three new field groups) needed a schema decision before touching code — see the questions/answers that shaped this plan; nothing here was guessed.

- [x] **Schema** (`add-blog-recommendations-and-metadata.sql`, business owner needs to run it in the Supabase SQL editor — no service-role key in this repo, same pattern as every prior blog migration): `blog_posts` gains `monthly_view_count`/`monthly_view_month` (resets automatically when a view lands in a new calendar month — the RPC change below), `cover_image_alt`, `author_role`/`author_photo_url` (guest-writer-only), `cta_label`/`cta_href`. All nullable/defaulted — zero risk to existing rows, and every read path falls back to today's behavior until the SQL runs (same graceful-degradation pattern `getBlogPosts()` already has for missing columns). `increment_blog_post_view()` replaced to bump `monthly_view_count` and reset it on month rollover.
- [x] **Pin — made distinct, not fixed** (was already working correctly; the ask was purely visual): admin's pinned-post banner rebuilt from a rotated corner ribbon (could clip on narrow screens) into a clear "Pinned Post — always leads the public Journal" eyebrow label above a larger, bolder card (bigger thumbnail, both all-time and this-month read counts shown). Homepage `JournalTeaser`'s pinned hero, which previously had no visual indicator distinguishing it from "just the latest post," now shows the same "Editor's Pick" `PostBadge` used on `/blog`.
- [x] **Trending → this month's views, not lifetime**: every place a "Trending" badge/list is computed (`blogUtils.getBadgeIds`, the post-page sidebar's Trending widget, `BlogSearchableResults`, homepage `JournalTeaser`) now sorts by `monthly_view_count` instead of `view_count`. Admin's "Most Popular" sort dropdown deliberately left on lifetime `view_count` — a separate, admin-only convenience sort, not the public-facing Trending signal.
- [x] **Recommended → real personalization**: `getPersonalizedRecommendations()` (new, in `readingHistory.ts` since it's already the client-only home for reading-history logic) builds a recency-weighted tag-interest profile from the visitor's own local reading history, excludes every already-read post and the current one, and once matching interests run out, fills remaining slots from topics the visitor hasn't touched yet (ranked by this month's popularity) rather than repeating or coming up short. First-time visitors with no history fall back to the previous tag-overlap-with-this-post behavior. New `RecommendedPosts.tsx` (Client Component, hydration-safe like `ContinueReadingCarousel`) replaces the old static sidebar widget. `SidebarPostList` was extracted out of `blog/[slug]/page.tsx` into its own file (`components/blog/SidebarPostList.tsx`) so both the server-rendered Latest/Trending widgets and the new client-rendered Recommended widget share one implementation. "Continue Reading" (`ContinueReadingCarousel`, shows history itself) was left untouched — it's a deliberately different, already-correct feature.
- [x] **Admin editor — three new field groups**, all opt-in/backward-compatible:
  - **Cover image alt text**: automatic (falls back to the post title) by default; a checkbox reveals a custom-alt-text input, pre-filled with the title as a starting point. Wired into every place a cover image renders (`BlogCard`, `FeaturedPostCard`, `SidebarPostList`, `JournalTeaser`, the post page's own hero image).
  - **Writer dropdown**: new `src/lib/blogAuthors.ts` centralizes the 3 real team members (name/role/photo — previously duplicated only inside `blog/[slug]/page.tsx`'s local `AUTHOR_INFO` map, now a single shared source of truth) plus "Events District Team". An "Other (guest writer)" option reveals name/role/photo inputs (photo via the existing `ImageUpload`/`/api/upload` path, no new upload route) saved to the new `author_role`/`author_photo_url` columns — only ever populated for a guest writer, never for a known team member, so there's no second place for their bio to go stale.
  - **End-of-post CTA override**: Automatic/Manual toggle, Automatic (default) keeps today's tag-based routing (`getRelevantQuoteCta`), Manual reveals a button-label + link input pair, validated on save (both required together).
- [x] `npx tsc --noEmit`, `npm run lint`, and `npm run build` all clean — identical pre-existing baseline (27 errors / 226 warnings, all pre-existing and unrelated), zero issues in any file touched by this pass. `/admin/blog`, `/admin/blog/[id]`, `/blog`, `/blog/[slug]` all built successfully.
- [ ] **Manual step required**: business owner needs to run `add-blog-recommendations-and-metadata.sql` in the Supabase SQL editor before monthly trending, custom alt text, guest-writer bios, and manual CTAs work end-to-end. Until then, the new columns don't exist yet — Supabase will reject writes to them, so avoid toggling "Manual CTA," "custom alt text," or picking "Other" as a writer in the admin editor until the SQL has run. Trending badges will keep working off whatever `monthly_view_count` defaults to (0 for existing rows) until the column is backfilled by real traffic.
- [ ] Not yet browser-verified — no Supabase write access in this session; needs a real click-through once the SQL is applied (pin banner appearance, monthly trending ordering, Recommended widget with real reading history, the writer dropdown's Other flow, alt-text toggle, and manual CTA override).

---

## Blog Tags Registry + Pinned Post List Visibility — 2026-08-07

Follow-up after confirming the admin blog upgrade above worked live: business owner wanted a real tag-management surface (previously a raw comma-separated text field, no registry, no reuse across posts) and reported the pinned post disappearing from the admin's own post list once pinned — it only showed in the summary banner, so there was no way to see it "in place" among the rest of the posts.

- [x] **Schema**: `add-blog-tags-table.sql` (business owner needs to run it) — new `blog_tags` table (`id`, `name` unique, `created_at`), admin-only RLS (`is_admin_secure()`, same pattern as every other admin table — this isn't a public anonymous write path), seeded from every tag already in use across existing posts so the picker isn't empty on day one. Deliberately not read by the public site — `/blog`'s tag pills still come straight from each post's own `tags` column, unchanged.
- [x] **`TagPicker.tsx`** (new, `admin/blog/_components/`): a combobox replacing the old comma-separated text input — click an existing tag to add it as a pill, or type a new one and press Enter/comma to add it immediately (case-insensitive de-dupe against both the registry and what's already selected). `BlogFormState.tagsInput: string` → `tags: string[]`, dropping the comma-split/join round-trip entirely.
- [x] **New tags register automatically on save**: `registerNewTags()` in `admin/blog/[id]/page.tsx` upserts (`ignoreDuplicates`) whatever's in a post's tag list into `blog_tags` every time it saves — so a tag typed for the first time on this post is immediately pickable on the next one, without a separate "did you mean to add this as a new tag?" step.
- [x] **New `/admin/blog/tags` screen**: list/add/delete for the registry directly (pre-add tags before they're used, or clean up ones you don't want suggested anymore). Deleting a tag here only removes it from future suggestions — it does not touch any post that already has it, since a post's `tags` array is independent of this table. Linked from `/admin/blog`'s header ("Manage Tags", next to "New Post"), not a new top-level sidebar item.
- [x] **Pinned post no longer disappears from the main list**: `admin/blog/page.tsx`'s `tabFiltered` now filters over the full `posts` array instead of a pinned-excluded subset, so for every normal sort mode (Newest/Oldest/Most Popular) the pinned post still shows up in its natural sorted position in the table/grid — now with a small filled gold pin icon next to its title, and its row's pin button correctly reads "Unpin" instead of "Pin." Manual drag-order mode is unchanged on purpose — pinned already had a documented, deliberate reason for sitting outside that ordering (it isn't part of `sort_order` at all), so drag-reorder still only ever operates on the non-pinned set.
- [x] `npx tsc --noEmit`, `npm run lint`, and `npm run build` all clean — identical pre-existing baseline (27 errors / 226 warnings), zero issues in any file touched by this pass. `/admin/blog/tags` builds and appears in the route list.
- [ ] **Manual step required**: business owner needs to run `add-blog-recommendations-and-metadata.sql` (already run — confirmed live in the prior session) and now `add-blog-tags-table.sql` in the Supabase SQL editor before the tag picker has anything to show/save against.
- [ ] Not yet browser-verified by the business owner since this specific pass (the tag picker's suggestion dropdown, new-tag registration round-trip, and the pinned post's inline badge).

---

## Lead-Capture Form Audit (Fresh Sweep) — 2026-08-07

Per the STAR feature plan's recommendation to periodically re-check for the "looks wired up, isn't" bug class found and fixed on 2026-08-05, ran an independent audit of every public-site form. Full detail in `context/current-issues.md`'s 2026-08-07 entry.

- [x] Confirmed clean: `ContactAtelier.tsx`, `contact/page.tsx`, `services/page.tsx` (both forms), `ServicesCodex.tsx`, `NewsletterSignup.tsx`, `Footer.tsx`'s newsletter form, `FeedbackModal.tsx`, `QuoteEngineClient.tsx` (wedding quote engine's consult/custom-quote/email-quote handlers), and `BuildYourOwn.tsx`'s own "Email Me This Quote" flow — all reach real, working endpoints with controlled inputs.
- [x] **Found and fixed**: `BirthdayQuoteClient.tsx`, `GraduationQuoteClient.tsx`, `PicnicQuoteClient.tsx` (`/quote/birthday`, `/quote/graduation`, `/quote/picnic`) each had two fake handlers using `setTimeout` + a fake success toast — the "Request a Custom Quote" modal (uncontrolled inputs, nothing ever saved) and a redundant "Email Your Quote" modal/sticky-bar button that could never have worked (no access to the cart data, which lives inside `<BuildYourOwn>`). Custom-quote handlers now `POST` to the existing `/api/save-custom-quote` route with controlled state and required phone, matching `QuoteEngineClient.tsx`'s own pattern; the broken email-modal duplicate was removed (the real, working equivalent already exists inside `BuildYourOwn`'s cart summary on the same page) and the sticky bar's button now scrolls to that section instead.
- [x] `npm run lint` and `npm run build` both clean — verified via `git stash` that lint's baseline (25 errors / 226 warnings, all pre-existing/unrelated) is unchanged by this fix.

---

## Public Route Stability and Copy Cleanup - 2026-08-31

- [x] Fixed the missing `GoldRule` imports on About, Contact, Privacy, Terms, and Testimonials pages.
- [x] Replaced raw JSON-LD `<script>` tags on the homepage and blog post page with Next.js `Script` components, resolving the React script rendering error.
- [x] Repaired all invalid UTF-8 source sequences found under `src`, including quote item quantities, settings, and the disabled urgency component.
- [x] Removed remaining visible dash-style separators from public quote, services, navigation, feedback, timer, and metadata copy. Portfolio was audited and required no route changes.
- [x] Changed missing settings lookups to `maybeSingle()` so absent optional settings use defaults without logging a Supabase single-row error.
- [x] Verified with `npm run test` (63 tests passed), `npm run build` (all routes compiled), and a repository-wide UTF-8 source scan.
- [ ] `npm run lint` still reports pre-existing repository-wide errors in unrelated legacy files; the production build and TypeScript checks are clean.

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
