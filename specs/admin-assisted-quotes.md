# Admin-Assisted Quotes

## Purpose

Allow Events District staff to build a quote on behalf of a client, share it through the existing private quote token, and manage the follow-up relationship without introducing customer accounts or a general-purpose CRM.

## Approved Decisions

- Every quote may be linked to a lightweight client profile by normalized email.
- Admin-created quotes are marked separately from public self-service quotes.
- Admin-created quotes use a 15-day expiry by default.
- The default admin automation profile is `assisted`: immediate delivery, then day 3, day 7, and day 14 follow-up emails.
- Admins may choose `one_time`, `assisted`, or `full_nurture` automation.
- Quote follow-up is transactional and separate from newsletter marketing consent.
- Newsletter consent is explicit and optional.
- The token page personalizes the experience with the client's name, event date when available, client-facing note when supplied, and a warm Events District attribution.
- No customer login is required. The token remains the client's access credential.
- Quote changes use immutable revisions. The original sent quote remains available to staff as a historical record.
- Saving an edit never sends an email automatically. Admin review and an explicit send action are required.
- Editing or reactivating a quote pauses future automation before any changes are made.
- Client edit windows default to 48 hours and allow item selection, quantities, guest count, event date, and client-facing note changes.
- The existing token displays the latest approved revision; the client does not need a new link after an update.

## Scope

### Included

- Admin quote creation from the existing catalog and quote calculation rules.
- Client creation/linking by email.
- Admin-created quote metadata and source attribution.
- Event date, client-facing note, and prepared-by display name.
- Quote email delivery and configurable follow-up profile.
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
2. Staff build the quote using the shared catalog and pricing rules.
3. Staff choose expiry, automation profile, client-facing note, event date, and optional newsletter consent.
4. The quote is saved with a cryptographically random token.
5. The proposal email is sent immediately or queued for a later send.
6. Follow-up emails are scheduled according to the selected profile.
7. Any future email can be paused, resumed, or cancelled by staff.
8. Quote activity records creation, delivery, views, downloads, automation changes, and booking conversion.
9. A quote may be converted to a booking without losing the source token or client history.
10. Staff may open an existing quote in the admin editor. This pauses future automation, creates a draft revision, and compares the saved snapshot with current catalog prices.
11. Staff may open a 48-hour client edit window. The client uses the existing token page to enter an edit mode, then submits a pending revision for staff review.
12. Staff review and approve or reject client revisions. Approval makes the revision the current token-page version but does not send it.
13. Staff explicitly send the approved revision. The default is one-time delivery; restarting follow-up is a separate choice.

## Automation Profiles

- `one_time`: proposal email only.
- `assisted`: proposal email, day 3 check-in, day 7 reminder, day 14 expiry warning.
- `full_nurture`: the existing quote sequence through expiry.

Automation stops for future messages when the quote is cancelled, converted to a booking, marked won/lost, the client unsubscribes from quote follow-up, or staff cancel the schedule.

## Token Page Personalization

All token pages should use the available name where present. Admin-created quotes additionally show:

- A greeting using the client's name.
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
- New public write paths must use narrow security-definer RPCs rather than broader anon table grants.
- Client, activity, automation, and admin metadata are never exposed through public queries.
- Client-facing note and display fields are escaped before email HTML rendering and rendered as text on the token page.
- Newsletter consent is stored separately from quote delivery and is not implied by receiving a quote.

## Pricing and Revision Rules

- A saved quote is a price snapshot. Routine catalog edits never change its displayed total.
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
4. Staff save changes, review the comparison, and choose **Approve revision**.
5. Staff choose **Send updated quote**. This cancels pending messages for the previous revision and records a new delivery.
6. Sending defaults to one-time delivery. Staff may explicitly restart assisted/full-nurture follow-up after confirming the client should receive it.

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
- Browser-test admin quote creation, immediate delivery, each automation profile, pause/resume/cancel, token personalization, and client history.
- Confirm old public quotes and localStorage fallback quotes still render.
