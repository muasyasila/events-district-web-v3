# Admin-Assisted Quotes

## Purpose

Allow Events District staff to build a quote on behalf of a client, share it through the existing private quote token, and manage the follow-up relationship without introducing customer accounts or a general-purpose CRM.

## Approved Decisions

- Every quote is linked to a lightweight client profile by normalized email, by phone when an admin quote has no email, or to a separate name-only profile when neither contact method is provided.
- Client name is required; email and phone are optional for admin-created quotes. Sending without an email requires confirmation, creates an active 15-day token link, and does not send email or schedule follow-ups.
- Admin quote builders accept up to 10,000 guests and 10,000 units per item. Public quote limits remain unchanged.
- Admins may choose a standard service or enter a custom event name for one quote. A custom quote has no `service_id`, and its label is stored on the quote rather than added to the Services catalog.
- Custom-event quotes may include active catalog items from any service. Each selected item retains its source service in the quote snapshot.
- Admin-created quotes are marked separately from public self-service quotes.
- An admin may save a quote as a staff-only draft and resume it later from the quote builder or client history.
- Draft tokens are never returned by public token lookup; a draft becomes client-accessible only after an explicit send action.
- Admins may reuse any saved quote as a starting point for another client. Reuse creates a new quote and never carries over the previous client's identity, consent, event date, client note, token, or revision history.
- Reused catalog items keep their quantities but start at current system prices. The admin sees historical versus current system prices and can reset an item or all items to current catalog prices after applying overrides.
- Unavailable catalog items are flagged for staff review instead of being silently represented as active catalog items.
- Reused transport and extra-service charges remain editable and require staff review.
- Admin-created quotes use a 15-day expiry by default.
- The default admin automation profile is `assisted`: immediate delivery, then day 3, day 7, and day 14 follow-up emails.
- Admins may choose `one_time`, `assisted`, or `full_nurture` automation.
- Quote follow-up is transactional and separate from newsletter marketing consent.
- Newsletter consent is explicit and optional.
- The token page personalizes the experience with the client's name, event date when available, client-facing note when supplied, and a warm Events District attribution.
- Staff may attach an optional 16:9 floor plan (optimized proportionally to fit within 1920 × 1080 pixels without cropping) to a quote. A floor-plan section, including its heading and rights notice, is shown only when a floor-plan image exists.
- Floor plans display the approved Events District copyright/confidentiality notice. Their URL is returned only through the token-scoped quote lookup, but the image has no separate access control; verify the existing Storage bucket's visibility before deployment. If public reads are enabled, anyone with the image URL can retrieve it. The notice cannot prevent copying, screenshots, or link forwarding.
- Admin quote revisions snapshot the floor-plan URL, and client-requested revisions retain the current floor plan unless staff replace or remove it while reviewing.
- No customer login is required. The token remains the client's access credential.
- Quote changes use immutable revisions. The original sent quote remains available to staff as a historical record.
- Saving an edit never sends an email automatically. Email-addressed proposals require an explicit send action after approval; approving a link-only proposal updates its existing private token page without email delivery.
- Editing or reactivating a quote pauses future automation before any changes are made.
- Client edit windows default to 48 hours and allow item selection, quantities, guest count, event date, and client-facing note changes.
- The existing token displays the latest approved revision; the client does not need a new link after an update.

## Scope

### Included

- Admin quote creation from the existing catalog and quote calculation rules.
- Custom event labels and cross-service catalog selection for admin-created quotes, without changing public quote behavior.
- Quick creation of a catalog item from the quote builder; the item is saved to the selected service catalog and added to the current quote without leaving the builder.
- Staff-only saved drafts with explicit save/resume and a last-saved timestamp.
- A persistent, visible **Save progress** action and saved-draft panel on the admin quote builder, including empty and load-error states.
- Reuse of prior quote composition for a new client, with current catalog repricing and historical-price comparison.
- Reuse of an active package's included item selections as a starting point for an admin quote, with setup selection, package quantities, and current catalog pricing.
- Client creation/linking by normalized email, by phone when no email is provided, or by creating a separate profile when only a name is available.
- Link-only proposal creation, retrieval, and sharing from the existing quote builder.
- Admin-created quote metadata and source attribution.
- Event date, client-facing note, and prepared-by display name.
- Quote email delivery and configurable follow-up profile.
- Optional floor-plan upload, draft/resume persistence, revision snapshots, and conditional client-token display.
- Pause, resume, and cancel controls for future quote emails.
- Client quote history and quote activity timeline.
- Personalized active and expired token pages for all saved quotes.
- Separate marketing consent capture.
- Admin editing of an existing quote with revision history and catalog-price comparison.
- Time-limited client editing opened by an admin.
- Client-facing explanations when a quote is being reviewed, recalculated, updated, or awaiting approval.

### Explicitly Deferred

- Customer accounts and passwords.
- Online payments.
- WhatsApp or SMS automation.
- A general sales pipeline or lead scoring system.
- Automatic newsletter enrollment from a quote.
- Automatic price or availability guarantees based on a quote.
- Automatic sending after an admin or client edit.
- Direct client approval of a price change without admin review.

## Lifecycle

1. Staff select or create a client.
2. Staff choose a standard service or enter a custom event name. Standard quotes show that service's catalog; custom quotes show the active items across all services. Inline-created items are assigned to an existing service and category so they remain part of the shared catalog.
3. Staff build the quote using the shared catalog and pricing rules.
4. Staff choose expiry, automation profile, client-facing note, event date, and optional newsletter consent.
5. Staff may use the visible **Save progress** action at any point after adding an item. Drafts can be resumed later and do not start an expiry window or automation.
6. When ready, the quote is sent with a cryptographically random token; the explicit send action activates the quote and starts its validity period.
7. The proposal email is sent immediately or queued for a later send.
8. Follow-up emails are scheduled according to the selected profile.
9. Any future email can be paused, resumed, or cancelled by staff.
10. Quote activity records creation, delivery, views, downloads, automation changes, and booking conversion.
11. A quote may be converted to a booking without losing the source token or client history.
12. Staff may open an existing quote in the admin editor. This pauses future automation, creates a draft revision, and compares the saved snapshot with current catalog prices.
13. Staff may open a 48-hour client edit window. The client uses the existing token page to enter an edit mode, then submits a pending revision for staff review.
14. Staff review and approve or reject client revisions. Approval makes the revision the current token-page version but does not send it.
15. Staff explicitly send an approved revision when the quote has an email address. A link-only proposal needs no email action because approval updates the existing token page; restarting follow-up is a separate choice.

### Link-Only Proposal

1. The client name is required. Email and phone are optional; when neither is available, a distinct name-only client profile is created for the proposal because names are not unique.
2. Saving progress without an email keeps the quote as a staff-only draft, with no validity period.
3. Choosing **Save and send proposal** without an email opens a confirmation that explains no email or follow-up will be sent and that anyone with the link can view the quote until its 15-day expiry.
4. On confirmation, the quote is saved as active with a new cryptographically random token and an expiry. `customer_email` remains null and `client_id` links to the client profile found by phone or created from the name; no email-queue row or follow-up is created.
5. The builder displays **Copy link**, **View proposal**, and **Edit proposal** actions and lists all active link-only proposals so staff can retrieve the token again. The client profile puts its link-only proposals near the top of the history with explicit **Copy link** and **View proposal** actions.
6. Public access remains token-scoped through `get_quote_by_token`. An expired token follows the existing expired-quote experience.
7. Approving an admin revision updates the same private token page; no email is sent.

## Reusing a Previous Quote

1. Staff choose any saved quote as a starting point while building a new quote.
2. The builder retains only catalog items that are compatible with the selected service and flags missing/inactive items for review.
3. Quantities are copied, but every compatible item starts at its current catalog price. Previous system prices are shown beside current prices when they differ.
4. Transport and extra-service lines are copied as editable values for review. The previous client's identity, event date, client note, marketing consent, quote token, automation settings, and revision history are not copied.
5. Staff may override client prices. Per-item and reset-all actions restore the current system price without changing quantities.
6. The new draft records its source quote in staff-only activity metadata; the new client receives a fresh quote record and token only after an explicit send.

## Starting an Admin Quote from a Package

1. Staff choose an active package for the selected service, or from any service when building a custom-event quote.
2. When the package has multiple setups, staff choose which setup's item selections to use. The selected setup is saved with the quote.
3. The builder adds that setup's active catalog items using the package's included quantities and manual quantity overrides, then applies the current catalog prices.
4. The package's flat price is not used. Staff can customize item selections, quantities, and negotiated prices in the quote builder before saving.
5. Missing or inactive catalog items are flagged for staff review. The new quote records the source package in staff-only activity metadata and does not inherit any client or delivery details.

## Adding a Catalog Item While Building a Quote

1. Staff select the event service and choose **Create catalog item** beside the catalog search.
2. They enter the item name, base price, unit, tier, quantity rule, and optional category, description, image, or capacity. The form follows the familiar Admin → Items layout, including the pricing-rule preview, auto-calculation choice, and popular flag.
3. Saving creates an active item in the selected service's shared catalog using the existing authenticated admin RLS boundary, then immediately adds it to the current quote using the shared quote quantity calculation.
4. The builder stays open with the existing quote/client selections intact. The new item is available to future quotes and can be edited later from Admin → Items.

For a custom-event quote, staff select which existing service catalog owns the new item. Its category must belong to that service. The item is then added to the mixed-service quote and its source service is retained in the snapshot.

## Automation Profiles

- `one_time`: proposal email only.
- `assisted`: proposal email, day 3 check-in, day 7 reminder, day 14 expiry warning.
- `full_nurture`: the existing quote sequence through expiry.

Automation stops for future messages when the quote is cancelled, converted to a booking, marked won/lost, the client unsubscribes from quote follow-up, or staff cancel the schedule.

### Staff Pause, Resume, and Cancel

- **Pause** holds every unsent queued email, including one whose scheduled time has arrived but which has not yet been sent.
- **Resume** skips messages that became overdue while paused and continues only with messages whose original scheduled time is still in the future. It never sends a backlog. For example, pausing on Day 3 and resuming on Day 9 skips the Day 7 and Day 9 messages; Day 12 is next.
- A message already sent or past the final delivery check cannot be recalled; a pause/cancel action applies to messages still pending in the queue.
- **Cancel permanently** cancels all unsent queued emails and cannot be reversed with Resume. Staff must confirm this destructive action; if unsure, they should check with a teammate first.
- The quote's expiry date and the original send schedule are not extended by pausing.

## Token Page Personalization

All token pages should use the available name where present. Admin-created quotes additionally show:

- A greeting using the client's name.
- An optional floor plan at the bottom of the quote, with the approved copyright/confidentiality notice; no floor-plan title or notice is rendered when none is attached.
- `Prepared for you by Events District` or the configured staff/team display name.
- Event date when provided.
- Client-facing note when provided.
- A clear validity date and contact action.
- When client editing is open, show an "Edit this plan" action with the deadline and explain that submitted changes are reviewed before a new price is sent.
- When a client revision is awaiting review, show that the Events District team is reviewing the requested changes and that the current approved quote remains the active version.
- When a revision has been approved and sent, show that the page contains the updated plan and its new validity date.
- When an expired quote is viewed, explain that reopening it recalculates current catalog prices and starts a new validity period; the old amount is historical only.

Internal notes, admin email addresses, automation settings, and audit metadata must never be shown to the client.

## Security

- Admin CRUD remains protected by authenticated Supabase sessions and RLS.
- Public token retrieval remains through the token-scoped `get_quote_by_token` RPC.
- `get_quote_by_token` and `get_quote_edit_state` must exclude `status = 'draft'`; admin-created drafts remain behind authenticated admin RLS and are not emailed or scheduled.
- New public write paths must use narrow security-definer RPCs rather than broader anon table grants.
- Client, activity, automation, and admin metadata are never exposed through public queries.
- Client-facing note and display fields are escaped before email HTML rendering and rendered as text on the token page.
- Newsletter consent is stored separately from quote delivery and is not implied by receiving a quote.
- The `quotes.customer_email` field may be null for admin link-only proposals; the `clients.email` field and public quote submission requirements remain unchanged.
- Floor-plan images are optimized WebP files in `item-images/floor-plans/`. The no-copy/no-external-sharing notice is not technical access control; the token response exposes the URL to quote viewers, and public bucket access would make the asset directly retrievable by anyone with that URL.

## Pricing and Revision Rules

- A saved quote is a price snapshot. Routine catalog edits never change its displayed total.
- A new quote copied from a prior quote uses the current active catalog price as its initial system price; historical source prices are comparison context only.
- An admin draft is not a client quote: it has no active validity period or follow-up schedule and is not public until the explicit send path activates it.
- A confirmed link-only proposal is active and public only to holders of its random token until expiry; automation remains paused and no email is sent.
- An intentional admin edit or quote reactivation recalculates against the current active catalog.
- If an item is inactive or missing during recalculation, it is flagged for staff review and is not silently removed from the revision.
- The comparison must show changed item prices, quantity changes, removed items, and the total difference before approval.
- The client sees only the latest approved revision, never a draft or pending revision.
- A revision's validity period begins when it is approved/sent, not when a client merely opens the edit screen.
- A client-submitted revision does not become the commercial quote until staff approves it.

## Admin Edit Workflow

1. Staff open a quote from `/admin/clients` or `/admin/quotes` and choose **Edit quote**.
2. Future queued follow-ups are paused immediately.
3. The editor creates a draft revision and displays the original snapshot beside the current-catalog recalculation.
4. Staff can search the active catalog by item name, category, service, tier, or description and add matching items to the revision. Custom-event quotes search across services; standard quotes stay within their selected service.
5. If an item is not in the catalog, staff can create it from the editor using the existing catalog item form. It is saved under an existing service and immediately added to the revision using the shared quote quantity calculation.
6. Staff save changes, review the comparison, and choose **Approve revision**.
7. Staff choose **Send updated quote**. This cancels pending messages for the previous revision and records a new delivery.
8. Sending defaults to one-time delivery. Staff may explicitly restart assisted/full-nurture follow-up after confirming the client should receive it.
9. Staff can update a client's email on the quote editor. Saving links the quote to the matching client profile (or creates one) but does not send an email; delivery remains an explicit action.
10. Staff can edit transport status, amount, and client-facing note. Approved transport details are saved to the quote so the existing private link shows the latest approved values.
11. Staff can reorder quote items by dragging or with accessible move controls. The saved item order is the order displayed on the client's private quote link.
12. The editor remains usable on narrow screens: item and extra-service fields stack into touch-friendly controls, while desktop retains its compact row layout.

## Admin Draft Workflow

1. Staff may save progress after adding a quote item; the draft is stored with its client and current work.
2. The draft appears in the saved-drafts list and the client’s staff-only quote history with a last-saved time.
3. Staff resume the draft in the builder, continue editing, and save again or explicitly send it.
4. A draft can never be opened through the public token page or start a follow-up sequence. A draft send failure leaves it resumable for correction and retry.

## Client Edit Workflow

1. Staff choose **Open client editing** from the quote history.
2. The quote's future automation is paused and the edit window opens for 48 hours.
3. The client follows the same private token link and sees the edit explanation and deadline.
4. The client edits allowed plan fields and submits the requested changes.
5. The page confirms that the request is under review; it does not promise a new price or send an email.
6. Staff review the catalog comparison, approve or reject the revision, and explicitly send the result.
7. Submitting or expiring the edit window closes it. Staff can reopen it if the client needs another round.

## Verification

- Apply the migration only after a fresh database backup.
- Verify RLS, policies, constraints, indexes, and the `get_quote_by_token` result shape in Supabase.
- Browser-test admin quote creation, draft save/resume, reusing a prior quote for a different client, changed-price comparison/reset, unavailable items, explicit delivery, each automation profile, pause/resume/cancel, token personalization, and client history.
- Verify a custom event name, mixed-service item selection, inline item creation into a chosen existing service, draft resume, link display/email, client edit, revision, and booking conversion. Verify standard-service quotes remain service-scoped and public quote flows are unchanged.
- Confirm old public quotes and localStorage fallback quotes still render.
