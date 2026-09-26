# Supabase Schema Inventory

This is the human-readable catalog of database objects and their recovery contracts. Update it in the same pull request as every migration. The remote database remains authoritative until the baseline capture is completed.

## Status legend

- `Verified in repository`: referenced by code or represented by checked-in SQL.
- `Remote verification required`: exact columns, policies, function bodies, or grants cannot be confirmed from this repository.
- `Baseline required`: must be included in the first complete schema dump.

## Application tables

| Object                           | Purpose                                                        | Public access                              | Admin access                         | Current evidence                                                                                     | Recovery notes                                                                                           |
| -------------------------------- | -------------------------------------------------------------- | ------------------------------------------ | ------------------------------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `services`                       | Top-level event services                                       | Active rows read through `src/lib/data.ts` | Admin CRUD with RLS                  | Code and context docs                                                                                | Baseline required                                                                                        |
| `marketing_service_categories`   | Public services-page categories                                | Published rows through `src/lib/data.ts`   | Admin CRUD with RLS                  | `20260913_120000_services_cms.sql`                                                                   | Apply migration; media is in `item-images`                                                               |
| `marketing_services`             | Editable public services-page catalog                          | Published rows through `src/lib/data.ts`   | Admin CRUD with RLS                  | `20260913_120000_services_cms.sql`                                                                   | Pricing remains in quote catalog; optimized WebP media                                                   |
| `categories`                     | Service categories                                             | Public reads through data service          | Admin CRUD with RLS                  | Code and context docs                                                                                | Baseline required                                                                                        |
| `items`                          | Quote-builder catalog items                                    | Public reads through data service          | Admin CRUD with RLS                  | Code and context docs                                                                                | Baseline required                                                                                        |
| `packages`                       | Pre-built service packages                                     | Public reads through data service          | Admin CRUD with RLS                  | Code and context docs; `20260925_140000_backfill_wedding_package_source_tiers.sql`                   | Baseline required; Wedding `source_tier` identifies Essential/Signature/Luxury and is unique per service |
| `package_items`                  | Package-to-item quantities                                     | Public reads through package queries       | Admin CRUD with RLS                  | Code and context docs                                                                                | Baseline required                                                                                        |
| `quotes`                         | Saved customer quotes, including admin extra-service snapshots | Token/RPC flow                             | Admin dashboard access               | `create_quote` call sites, `20260925_120000_quote_extra_services.sql`                                | Extra-service column and token RPC require live verification                                             |
| `quote_revisions`                | Immutable quote edit snapshots, including extra services       | Admin revision workflow                    | Active admin CRUD                    | `20260918_150000_quote_revisions_and_client_editing.sql`, `20260925_120000_quote_extra_services.sql` | Extra-service snapshots and six-argument client-edit RPC require live verification                       |
| `consultation_requests`          | Public inquiries and consultation leads                        | Validated route writes                     | Admin dashboard reads                | API route and context docs                                                                           | RLS/RPC state requires remote verification                                                               |
| `custom_quote_requests`          | Build-your-own custom requests                                 | Validated route writes                     | Admin dashboard reads                | API route and context docs                                                                           | RLS/RPC state requires remote verification                                                               |
| `quote_requests`                 | Quote email/request log                                        | Route writes                               | Admin dashboard reads                | API route and context docs                                                                           | RLS/policies require remote verification                                                                 |
| `newsletter_subscribers`         | Subscriber records                                             | Subscribe/unsubscribe RPCs                 | Newsletter admin UI                  | API routes and context docs                                                                          | Sensitive data; keep data backups off Git                                                                |
| `newsletter_campaigns`           | Campaign drafts and sends                                      | None                                       | Admin CRUD and privileged send route | Admin UI and context docs                                                                            | Baseline required                                                                                        |
| `newsletter_campaign_recipients` | Campaign delivery/tracking rows                                | Tracking endpoint as designed              | Admin stats                          | Context docs                                                                                         | Baseline required                                                                                        |
| `email_queue`                    | Queued transactional/campaign email                            | Cron processor                             | Privileged processing path           | `emailQueue.ts` and context docs                                                                     | Verify cron RLS/RPC behavior remotely                                                                    |
| `email_templates`                | Editable outbound templates                                    | None                                       | Admin CRUD                           | Admin UI and email libraries                                                                         | HTML must remain sanitized before preview                                                                |
| `settings`                       | Site/admin settings                                            | Selected service reads                     | Admin CRUD                           | Code and context docs                                                                                | Baseline required                                                                                        |
| `feedback_submissions`           | Customer feedback                                              | `submit_feedback()` RPC                    | Admin feedback UI                    | `20260913_130000_feedback_submissions.sql`                                                           | Apply migration; verify RPC and admin RLS remotely                                                       |
| `incoming_emails`                | Verified inbound Resend email records                          | Signed webhook writes                      | Admin/email workflows                | `api/email/incoming/route.ts`                                                                        | Sensitive content; keep data backups off Git                                                             |
| `site_hero_slides`               | Editable homepage hero content/images                          | Public reads                               | Admin writes through RLS             | `hero_slides_schema.sql`                                                                             | Legacy SQL; move future changes to migrations                                                            |
| `homepage_testimonials`          | Editable homepage client stories                               | Published rows through `src/lib/data.ts`   | Admin CRUD with RLS                  | `20260924_120000_homepage_testimonials.sql`                                                          | Apply migration; avatar media uses Storage or public assets                                              |
| `homepage_testimonial_settings`  | Homepage testimonial section copy and metrics                  | Singleton row through `src/lib/data.ts`    | Admin CRUD with RLS                  | `20260924_120000_homepage_testimonials.sql`                                                          | Apply migration; verify singleton row and metrics JSON                                                   |
| `portfolio_categories`           | Portfolio grouping                                             | Public reads                               | Admin CRUD                           | `portfolio_schema.sql`                                                                               | Legacy SQL; baseline and policy verification required                                                    |
| `portfolio_projects`             | Portfolio project records                                      | Published reads                            | Admin CRUD                           | `portfolio_schema.sql`                                                                               | Legacy SQL; baseline and policy verification required                                                    |
| `portfolio_images`               | Portfolio gallery records                                      | Published reads                            | Admin CRUD                           | `portfolio_schema.sql`                                                                               | Storage objects require separate backup                                                                  |
| `blog_posts`                     | Journal/blog posts and metadata                                | Published public reads                     | Admin blog CRUD                      | `src/lib/data.ts`, admin blog                                                                        | Baseline required; exact constraints require remote dump                                                 |
| `blog_tags`                      | Blog tag registry                                              | Public tag reads where used                | Admin tag CRUD                       | `20260913_131000_blog_tags.sql`                                                                      | Apply migration; verify unique name and admin RLS remotely                                               |
| `campaign_recipients`            | Newsletter recipient delivery state                            | Tracking endpoint as designed              | Newsletter campaign reports          | `CampaignReportModal`, RPCs                                                                          | This is the code's exact table name                                                                      |
| `notifications`                  | Admin notification feed                                        | None                                       | Authenticated admin reads            | `useAdminNotifications.ts`                                                                           | Baseline required                                                                                        |
| `notification_reads`             | Per-admin notification read state                              | None                                       | Authenticated admin reads/writes     | `useAdminNotifications.ts`                                                                           | Composite uniqueness must be verified remotely                                                           |
| `admin_roles`                    | Supabase Auth user role and active state                       | None                                       | Role-aware staff access              | `20260914_100000_admin_roles_security.sql`                                                           | Owner/Admin/Editor/Viewer; last Owner trigger enforced                                                   |
| `admin_audit_log`                | Sensitive admin action history                                 | None                                       | Owner/Admin read access              | `20260914_100000_admin_roles_security.sql`                                                           | Keep backups encrypted and outside Git                                                                   |
| `bookings`                       | Admin operational events converted from saved quotes           | None                                       | Active admin CRUD                    | `20260914_120000_bookings.sql`                                                                       | Quote snapshot is retained; `source_quote_token` preserves the private quote link                        |
| `booking_status_history`         | Immutable booking lifecycle history                            | None                                       | Active admin reads                   | `20260914_120000_bookings.sql`                                                                       | Cascades from bookings; keep with booking backup                                                         |

This list is an application inventory, not a claim that these are the only remote objects. The baseline must also capture auth-adjacent objects, extensions, sequences, triggers, functions, policies, storage metadata, and any table not currently referenced by the app.

## RPCs and functions

| Object                                    | Purpose                                                     | Security contract                                  | Status                                    |
| ----------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------- |
| `is_admin_secure()`                       | Admin authorization check used by RLS and privileged routes | Must not be weakened                               | Remote verification required              |
| `create_quote(...)`                       | Narrow anonymous quote creation path                        | `SECURITY DEFINER`; validate inputs in route first | Remote verification required              |
| `subscribe_to_newsletter(...)`            | Anonymous newsletter subscribe/upsert                       | `SECURITY DEFINER`; avoid subscriber enumeration   | Remote verification required              |
| `unsubscribe_from_newsletter(...)`        | Signed-token unsubscribe path                               | Must remain token-verified by the route            | Remote verification required              |
| `import_catalog_items(...)`               | Birthday/Graduation catalog importer                        | Admin-only security-definer function               | Defined in `catalog_import.sql`           |
| `submit_feedback(...)`                    | Feedback submission path                                    | Validate route input and preserve RLS boundary     | Remote verification required              |
| `get_quote_by_token(...)`                 | Private saved-quote retrieval                               | Token-scoped public read                           | Remote verification required              |
| `queue_quote_drip_emails(...)`            | Queue scheduled quote follow-up emails                      | Narrow server-side queue write                     | Remote verification required              |
| `get_due_pending_emails(...)`             | Claim/read due email queue work                             | Cron-secret route only                             | Remote verification required              |
| `update_email_queue_status(...)`          | Mark queued email sent/failed                               | Cron-secret route only                             | Remote verification required              |
| `claim_campaign_for_sending(...)`         | Atomically claim a campaign                                 | Admin/cron workflow                                | Remote verification required              |
| `get_active_subscribers_for_sending(...)` | Return active recipients for a send                         | Server-side send workflow                          | Remote verification required              |
| `queue_newsletter_emails(...)`            | Insert newsletter rows into the email queue                 | Server-side send workflow                          | Remote verification required              |
| `admin_update_campaign(...)`              | Update campaign send state and counters                     | Admin/cron workflow                                | Remote verification required              |
| `record_campaign_recipient(...)`          | Record recipient delivery result                            | Server-side queue workflow                         | Remote verification required              |
| `count_pending_campaign_emails(...)`      | Count unfinished campaign queue rows                        | Server-side queue workflow                         | Remote verification required              |
| `get_campaign_recipient_counts(...)`      | Tally campaign recipient results                            | Admin/reporting workflow                           | Remote verification required              |
| `get_newsletter_subscriber_stats(...)`    | Aggregate subscriber statistics                             | Admin/reporting workflow                           | Remote verification required              |
| `increment_blog_post_view(...)`           | Increment lifetime/monthly blog view counters               | Public blog view path                              | Remote verification required              |
| `current_admin_role()`                    | Return active role for the current Auth user                | RLS/helper function                                | Remote verification required              |
| `is_owner_secure()`                       | Owner-only authorization helper                             | RLS/helper function                                | Remote verification required              |
| `can_edit_prices_secure()`                | Owner/Admin pricing authorization helper                    | RLS/helper function                                | Remote verification required              |
| `record_admin_audit(...)`                 | Record a sensitive admin action                             | Authenticated admin route                          | Remote verification required              |
| `set_booking_metadata()`                  | Generate booking reference and timestamps                   | Booking trigger                                    | Defined in `20260914_120000_bookings.sql` |
| `validate_booking_status_transition()`    | Reject invalid lifecycle changes                            | Booking trigger                                    | Defined in `20260914_120000_bookings.sql` |
| `record_booking_status_change()`          | Append booking lifecycle history                            | Booking trigger                                    | Defined in `20260914_120000_bookings.sql` |

Add every new function here with its signature, caller, security-definer status, grants, and verification query.

## RLS and access invariants

- RLS must remain enabled on every application table.
- Public writes use narrow RPCs or explicitly documented anonymous insert policies; never broaden access merely to fix a failing route.
- Admin CRUD relies on Supabase session context plus admin-gated RLS.
- Role-aware writes are enforced by database functions/triggers: Viewer writes are rejected,
  Editors cannot change live prices or settings, and only Owners can manage staff roles.
- `admin@eventsdistrict.co.ke` is the break-glass Owner; `qa-admin@eventsdistrict.co.ke` must
  never be promoted to Owner.
- Privileged routes call `requireAdmin()` before Resend, Storage, export, or other elevated work.
- The anon key is the only Supabase key in the repository; never add a service-role key without an architecture decision.

## Storage inventory

| Bucket        | Purpose                                                                        | Referenced by                 | Recovery requirement                                                               |
| ------------- | ------------------------------------------------------------------------------ | ----------------------------- | ---------------------------------------------------------------------------------- |
| `item-images` | Admin-uploaded catalog, hero, portfolio, blog, avatar, and content WebP assets | `src/app/api/upload/route.ts` | Back up objects and paths separately; PostgreSQL dumps do not include object bytes |

The bucket name is verified in repository code. Bucket existence, public/private state, object
policies, and complete object listing require remote Supabase verification. External image URLs
(such as HTTPS Unsplash links) are references, not database-owned assets, and must be recorded in
the database backup or content export if they are part of a restore.

## Required verification queries for migrations

Every migration affecting schema or security should include queries that verify:

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

Also verify the exact changed object, its indexes/constraints, and function privileges. Record the result in the migration deployment note, not in customer data or Git logs containing secrets.
