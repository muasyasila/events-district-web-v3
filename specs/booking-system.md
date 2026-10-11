# Booking System Specification

## Scope

Build an admin-first booking operations workspace for Events District. Staff convert saved quotes into operational booking records, manage the booking lifecycle, and plan event dates without introducing payments, customer accounts, CRM pipelines, staff assignment, or task management.

## Booking lifecycle

Bookings use these statuses:

- `lead`
- `date_hold`
- `confirmed`
- `in_preparation`
- `completed`
- `cancelled`

Allowed transitions are enforced in the application and database history records every change. Date holds are released manually.

## Customer-confirmed date holds

From a saved quote, a client can select or confirm an event date and explicitly confirm a no-fee date hold. Before submitting, the client must acknowledge that holding the date means Events District will stop offering it to other clients, and agree to contact the team promptly if plans change. The hold has no payment or release fee and remains active until the client or staff releases it.

The confirmation must atomically check the date against all active, non-cancelled bookings and holds. Since public quotes do not currently include event times, a customer hold blocks the full date. If a date conflicts, do not create the public hold; direct the client to discuss alternatives with staff. Staff may still acknowledge and proceed through the existing admin conflict workflow.

The saved-quote email link opens the private quote and a clear date-confirmation action; opening the quote or clicking through alone does not hold a date. On successful confirmation, the customer sees an explicit confirmation and staff see the `date_hold` booking in `/admin/bookings`.

Public code must not read or write booking tables directly. The customer action requires a narrow, atomic database operation after the live schema, RLS, grants, and existing RPCs have been verified. Do not deploy the customer-facing hold action until those database boundaries are confirmed.

The booking workspace is the source of truth for existing event commitments and holds. Before enabling public date holds, all existing commitments must be recorded there.

## Booking creation

The first release converts saved quotes only. Conversion must:

- Preserve the customer details, event/service type, guest count, quoted total, and exact item snapshot from the quote.
- Store both a reference to the source quote and the public quote token so the original private quote link can be reopened from the booking.
- Reject duplicate conversion of the same quote.
- Start with status `lead`.
- Allow staff to add the event date, time range, venue, access/setup notes, and internal notes.

Manual bookings and consultation/custom-quote conversion are deferred until the saved-quote workflow is reliable.

## Calendar and conflicts

The admin workspace provides list, detail, and calendar views. Calendar entries use `Africa/Nairobi` as the business timezone. Overlapping bookings and same-day events produce warnings; staff may continue after explicitly acknowledging the conflict. The system does not block an authorized booking.

## Security

The `bookings` and `booking_status_history` tables have RLS enabled and are readable/writable only by active admin roles through `is_admin_secure()`. Public clients never read or write booking records. Quote snapshots are treated as operational PII and remain admin-only.

## Deferred scope

- Online deposits or payment processing
- Public booking portal or client accounts
- WhatsApp/SMS notifications
- Staff assignment
- Checklists/tasks
- Automated date-hold expiry
- CRM pipeline and generalized client history
