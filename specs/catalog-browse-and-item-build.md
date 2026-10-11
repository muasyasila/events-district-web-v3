# Catalog Browse and Item Build

> **Status: Active (2026-10-09).** The event-separated public catalog is active, with a service-scoped cart and per-event handoff to the existing quote/email flow.

## Purpose

Let visitors discover real Events District catalog items, understand their current unit pricing, open a dedicated item page, add items to a service-scoped draft, and continue into the existing Build Your Own quote flow.

## Approved Scope

- Show up to four popular Wedding items on the homepage, falling back only to other Wedding items when no popular Wedding records are marked.
- Add a public `/items` catalog covering all active services that have catalog items.
- Add `/items/[id]` detail pages with item image, description, price basis, category, service, and related recommendations.
- Use active item IDs in browser-only drafts keyed by service ID, so selections remain grouped by event.
- Scope catalog search and category filters to the selected event, preserving each event's filter state when switching sections.
- Provide Continue Building actions that open the existing quote builder for the selected service.
- Show a live cart count and grouped item-detail dropdown in the public navigation, with individual removal and direct per-event quote-builder actions.
- Continue each event group directly into its matching quote builder; the existing builder recalculates pricing and sends the saved quote to the client's email. Do not add an intermediate cart route.
- Feature wedding styling as a typographic homepage lead, retain birthday and graduation event cards, and keep the homepage catalog section focused on browsable event collections.
- Hydrate the existing Build Your Own cart from the draft and continue using the shared pricing calculation and `/api/save-quote` validation.
- Remove the active render of `UnderConstructionNotification` from the shared quote engine while keeping the component available in the repository for later activation.

## Explicitly Deferred

- Checkout, payment, inventory availability, reservations, customer accounts, or ecommerce orders.
- New catalog database columns, item slugs, or public merchandising flags beyond the existing `popular` field.
- Trusting browser prices or browser totals. The builder and save route remain authoritative.
- Combining items from different services into one quote-builder cart or applying one event's pricing rules to another event's items.
- Sending an unpriced browser draft directly as a quote; clients must continue into the event-specific quote builder before emailing a priced quote.

## Data and Pricing Rules

- Public reads use the existing `src/lib/data.ts` service layer.
- Only active services, categories, and items are public.
- Homepage Wedding popular items use the existing `popular` flag and are ordered by catalog order; up to four are shown.
- Related items are from the same service, exclude the current item, and prefer the same category, then popular items.
- Display `base_price` with the correct unit basis (`per guest`, `per table`, `per item`, or `per set`).
- Item pages may show a calculated example only when the guest assumption is explicit. The current implementation uses unit pricing and sends the visitor to the builder for event totals.
- Present computed prices as a useful starting point for planning, not a take-it-or-leave-it offer. Invite clients to share their budget and priorities so the team can discuss event scope and options; never promise an automatic discount, and confirm agreed changes before issuing an updated quote.
- The browser draft stores only item IDs and service identity. Current catalog records are reloaded before the cart is created.

## User Journeys

1. Visitor opens the homepage and sees popular catalog items.
2. Visitor chooses an event section; search and category filters apply only to that event and persist when switching sections.
3. Visitor opens an item page, reads the details, and adds the item to that event's draft.
4. Visitor may add items from multiple events; the selection summary keeps each event in a distinct group.
5. Visitor reviews the grouped item details in the nav dropdown, then continues directly from an event group into that event's Build Your Own quote page.
6. Existing builder pricing recalculates quantities from that event's guest count and catalog rules.
7. Existing quote save/email flow persists the validated quote snapshot.

## Verification

- Public homepage renders the typographic wedding feature and wedding popular picks alongside birthday/graduation cards, without a photo in the featured Wedding card.
- `/items` filters and searches without exposing inactive records.
- `/items/[id]` returns not-found for missing/inactive IDs and renders related items.
- Wedding, birthday, graduation, and picnic catalog results and filters remain event-specific.
- Cross-event selections remain visibly grouped and continue into their matching quote builders.
- Continue Building opens the correct quote page and preloads selected items.
- Navigation cart count updates when items are added/removed; the dropdown shows each item's image, name, category, unit price, and event group.
- Each event group hands off to the matching quote builder, where the existing email-save path sends the calculated quote.
- Wedding quote page no longer renders the coming-soon notification; the component remains unused.
- Existing quote save and server-side recalculation behavior remains unchanged.
- Run focused TypeScript/build checks, then `npm test`, `npm run lint`, and `npm run build`.

## Previous Parked State and Restart Notes

- The former parked state disabled the homepage popular-items section, navigation build/cart links, `/items` routes, and catalog sitemap entries; these entry points have since been restored.
- The former collection and item-detail route implementations remain under `src/app/_paused/items/` as historical reference; active public routes are under `src/app/items/`.
- Browser drafts remain local to the visitor and store item IDs plus event identity; live catalog records are reloaded for cart display and quote-builder handoff.
- Browser-verify item discovery, draft persistence, cart dropdown/page updates, custom-event inquiry delivery, and quote-builder email handoff before release.
