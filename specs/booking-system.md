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
