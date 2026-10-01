# Catalog Browse and Item Build

> **Status: Parked (2026-10-01).** The public feature is hidden while the catalog and quote experience are reconsidered. Keep the implementation; use the restart checklist below before exposing it again.

## Purpose

Let visitors discover real Events District catalog items, understand their current unit pricing, open a dedicated item page, add items to a service-scoped draft, and continue into the existing Build Your Own quote flow.

## Approved Scope

- Show six active catalog items marked `popular` on the homepage.
- Add a public `/items` catalog covering all active services that have catalog items.
- Add `/items/[id]` detail pages with item image, description, price basis, category, service, and related recommendations.
- Use active item IDs in browser-only drafts keyed by service ID, so selections remain grouped by event.
- Scope catalog search and category filters to the selected event, preserving each event's filter state when switching sections.
- Provide Continue Building actions that open the existing quote builder for the selected service.
- Hydrate the existing Build Your Own cart from the draft and continue using the shared pricing calculation and `/api/save-quote` validation.
- Remove the active render of `UnderConstructionNotification` from the shared quote engine while keeping the component available in the repository for later activation.

## Explicitly Deferred

- Checkout, payment, inventory availability, reservations, customer accounts, or ecommerce orders.
- New catalog database columns, item slugs, or public merchandising flags beyond the existing `popular` field.
- Trusting browser prices or browser totals. The builder and save route remain authoritative.
- Combining items from different services into one quote-builder cart or applying one event's pricing rules to another event's items.

## Data and Pricing Rules

- Public reads use the existing `src/lib/data.ts` service layer.
- Only active services, categories, and items are public.
- Homepage popular items are ordered by service, category, item name, and ID after filtering `popular = true`; six are shown.
- Related items are from the same service, exclude the current item, and prefer the same category, then popular items.
- Display `base_price` with the correct unit basis (`per guest`, `per table`, `per item`, or `per set`).
- Item pages may show a calculated example only when the guest assumption is explicit. The current implementation uses unit pricing and sends the visitor to the builder for event totals.
- The browser draft stores only item IDs and service identity. Current catalog records are reloaded before the cart is created.

## User Journeys

1. Visitor opens the homepage and sees popular catalog items.
2. Visitor chooses an event section; search and category filters apply only to that event and persist when switching sections.
3. Visitor opens an item page, reads the details, and adds the item to that event's draft.
4. Visitor may add items from multiple events; the selection summary keeps each event in a distinct group.
5. Visitor continues from an event group into that event's Build Your Own quote page.
6. Existing builder pricing recalculates quantities from that event's guest count and catalog rules.
7. Existing quote save/email flow persists the validated quote snapshot.

## Verification

- Public homepage renders with a maximum of six popular items and graceful empty/error behavior.
- `/items` filters and searches without exposing inactive records.
- `/items/[id]` returns not-found for missing/inactive IDs and renders related items.
- Wedding, birthday, graduation, and picnic catalog results and filters remain event-specific.
- Cross-event selections remain visibly grouped and continue into their matching quote builders.
- Continue Building opens the correct quote page and preloads selected items.
- Wedding quote page no longer renders the coming-soon notification; the component remains unused.
- Existing quote save and server-side recalculation behavior remains unchanged.
- Run focused TypeScript/build checks, then `npm test`, `npm run lint`, and `npm run build`.

## Parked State and Restart Notes

- The homepage popular-items section, navigation build/cart links, `/items` routes, and catalog sitemap entries are disabled.
- The former collection and item-detail route implementations are retained under `src/app/_paused/items/`, which is a non-routable Next.js private folder.
- Catalog components, public data helpers, and service-scoped browser drafts remain in the repository for future review; existing quote-builder routes remain available and unchanged.
- Browser draft values are left in local storage and are unused while the catalog interface is hidden.
- Before restarting, review the end-to-end client flow, decide how cross-event selections should be presented and quoted, then restore the public entry points and complete the live browser checks listed above.
