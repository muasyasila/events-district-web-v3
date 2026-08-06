// src/lib/timestampUtils.ts
// Client-safe: several timestamp columns in this schema (e.g.
// newsletter_campaigns.scheduled_for/sent_at, email_queue.scheduled_for,
// newsletter_subscribers.subscribed_at) are `timestamp without time zone`.
// PostgREST returns those with no timezone suffix (e.g. "2026-08-06T16:00:00"),
// and every write in this app stores the UTC instant via .toISOString() — but
// JS's Date constructor treats a date-time string with no offset as LOCAL
// time, not UTC. Parsing a value read back from one of these columns with a
// plain `new Date(value)` silently shifts it by the browser's UTC offset.
// Always parse through here instead for any value read back from the DB.

export function parseDbTimestamp(value: string): Date {
  const hasTimezone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(value)
  return new Date(hasTimezone ? value : `${value}Z`)
}
