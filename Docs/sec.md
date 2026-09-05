# Security Assessment

**Project:** Events District Web
**Assessment date:** 2026-09-05
**Assessment type:** Read-only attacker-style review and OWASP/STRIDE assessment

## Executive Summary

This assessment reviewed the project from two angles:

1. An attacker-style review of public, admin, API, webhook, storage, email, and quote flows.
2. A structured review using OWASP Top 10, OWASP API Security Top 10, and STRIDE threat-modeling concepts.

The review did not attack the live production system or attempt unauthorized access. Findings are based on source review, configuration review, dependency scanning, and the documented architecture.

The project has good foundational controls around Supabase Auth, admin bearer tokens, RLS-dependent CRUD, cron secrets, unsubscribe HMAC tokens, and HTML sanitization in several admin previews.

However, the project should not currently be classified as fully security-hardened. The highest risks are:

1. Unauthenticated inbound email webhook.
2. Public endpoints that can send unlimited emails.
3. User-controlled HTML inserted into emails without escaping.
4. Client-controlled quote prices and expiry values.
5. Weak quote-token generation.
6. Public newsletter statistics.
7. Dependency vulnerabilities, including a vulnerable Next.js version.

## Scope and Limitations

The review covered:

- Public pages and public API routes.
- Admin authentication and authorization flows.
- Privileged server routes.
- Supabase client usage and RPC boundaries.
- RLS and `SECURITY DEFINER` assumptions documented in the repository.
- Email sending, inbound email, newsletter, and cron flows.
- File uploads and image processing.
- Quote creation and private quote retrieval.
- HTML rendering and sanitization.
- Security headers and Next.js configuration.
- Production dependency vulnerabilities.

Important limitations:

- Supabase RLS policies and RPC bodies are remote and are not versioned in this repository, so their exact behavior could not be independently verified from source.
- No live penetration test was performed.
- No credentials, secrets, or unauthorized access attempts were used.
- Dependency results reflect the installed dependency tree at assessment time.

## Findings

### High Severity

#### 1. Unauthenticated inbound email webhook

**OWASP:** A07 Identification and Authentication Failures; A10 Unsafe Consumption of APIs / trusted-service abuse
**STRIDE:** Spoofing, Tampering, Repudiation, Denial of Service
**Confidence:** High

**Location:** [src/app/api/email/incoming/route.ts](../src/app/api/email/incoming/route.ts#L47-L60)

The inbound email endpoint accepts arbitrary POST requests without validating a Resend webhook signature, shared secret, timestamp, or replay ID.

An attacker could:

- Spoof incoming emails.
- Store fake email records.
- Forward phishing HTML to the administrator.
- Consume email quota.
- Flood the database and mailbox.
- Inject malicious HTML into future admin views.
- Leak attacker-controlled content into logs.

The route also logs the entire request body.

**Remediation:**

- Validate Resend webhook signatures.
- Reject stale timestamps and duplicate event IDs.
- Limit request size and content length.
- Sanitize or escape inbound HTML before storage and forwarding.
- Store only the required fields.
- Stop logging entire webhook bodies.

Resend's webhook documentation states that webhook deliveries include identifiers such as `svix-id`, and that deliveries are at least once, so duplicate-event handling is also required.

#### 2. Public email relay and email-spam risk

**OWASP:** API4 Unrestricted Resource Consumption; API6 Unrestricted Access to Sensitive Business Flows
**STRIDE:** Spoofing, Denial of Service
**Confidence:** High

**Locations:**

- [src/app/api/email/send-quote/route.ts](../src/app/api/email/send-quote/route.ts#L8-L45)
- [src/app/api/consultation/request/route.ts](../src/app/api/consultation/request/route.ts#L8-L32)
- [src/app/api/feedback/route.ts](../src/app/api/feedback/route.ts#L18-L30)

Several public routes can trigger Resend emails without authentication, rate limiting, CAPTCHA, quotas, or idempotency controls.

An attacker can automate requests to:

- Send emails to arbitrary recipients.
- Spam the business owner.
- Generate fake consultation records.
- Damage domain reputation.
- Increase Resend costs.
- Exhaust provider limits.

This is a confirmed unrestricted-resource-consumption issue.

**Remediation:**

- Add IP, email, and device-based rate limits.
- Add bot protection or CAPTCHA to high-abuse forms.
- Add request size and field-length limits.
- Add idempotency keys.
- Queue customer emails instead of sending synchronously.
- Monitor unusual send volume.

#### 3. User input is inserted into HTML emails without escaping

**OWASP:** A03 Injection
**STRIDE:** Tampering
**Confidence:** High

**Locations:**

- [src/app/api/consultation/request/route.ts](../src/app/api/consultation/request/route.ts#L94-L116)
- [src/app/api/feedback/route.ts](../src/app/api/feedback/route.ts#L87-L105)
- [src/app/api/email/incoming/route.ts](../src/app/api/email/incoming/route.ts#L145-L169)
- [src/app/api/save-custom-quote/route.ts](../src/app/api/save-custom-quote/route.ts)
- [src/app/api/email/send-quote/route.ts](../src/app/api/email/send-quote/route.ts)
- [src/app/api/newsletter/subscribe/route.ts](../src/app/api/newsletter/subscribe/route.ts#L76-L116)

Names, messages, subjects, URLs, and other user-controlled values are interpolated directly into HTML.

A visitor could submit HTML such as a fake login link, deceptive formatting, tracking pixels, or malicious content. Many mail clients block JavaScript, but HTML injection and phishing remain realistic. The risk becomes more serious if stored content is later rendered in an admin page.

**Remediation:**

- HTML-escape every dynamic value before interpolation.
- Use a shared `escapeHtml()` helper.
- Sanitize HTML bodies with a strict allowlist.
- Render inbound email content as escaped plain text unless HTML is explicitly necessary.

#### 4. Quote pricing and expiry are client-controlled

**OWASP:** A04 Insecure Design; API business-logic and authorization issue
**STRIDE:** Tampering, Elevation of Privilege
**Confidence:** High for client trust; medium for database impact because the RPC body is remote

**Location:** [src/app/api/save-quote/route.ts](../src/app/api/save-quote/route.ts#L10-L72)

The API accepts and forwards browser-controlled values including:

- `total_price`
- `items_snapshot`
- `guest_count`
- `service_id`
- `package_id`
- `expires_at`
- `token`

The route does not visibly recalculate the quote from the current catalog before calling `create_quote`.

An attacker can submit a quote with a false price, false contents, arbitrary expiry, or manipulated metadata. The impact depends on how strictly the remote `create_quote` RPC validates these fields.

**Remediation:**

- Recalculate the quote server-side.
- Treat client totals as display hints only.
- Validate item IDs against the selected service/package.
- Enforce guest-count and expiry limits.
- Generate the token server-side.
- Enforce immutable insert behavior and token uniqueness in the database/RPC.

#### 5. Quote tokens are generated with weak randomness

**OWASP:** API1 Broken Object Level Authorization; API2 Broken Authentication
**STRIDE:** Information Disclosure, Spoofing
**Confidence:** Medium

**Location:** [src/components/quote/BuildYourOwn.tsx](../src/components/quote/BuildYourOwn.tsx#L678-L682)

The client generates tokens using a timestamp and `Math.random()`.

This is not appropriate for bearer access to customer quote data. Anyone who obtains or guesses a token may view customer information.

**Remediation:**

- Generate tokens server-side using `crypto.randomUUID()` or at least 128 bits of cryptographic randomness.
- Enforce quote expiration inside `get_quote_by_token`.
- Rate-limit token lookups.
- Avoid returning unnecessary phone/email data.
- Log and monitor repeated failed token lookups.

## Medium Severity

#### 6. Public newsletter statistics endpoint

**OWASP:** API1 Broken Object Level Authorization; API5 Broken Function Level Authorization
**STRIDE:** Information Disclosure
**Confidence:** High

**Location:** [src/app/api/newsletter/stats/route.ts](../src/app/api/newsletter/stats/route.ts#L5-L70)

This endpoint has no authentication but returns internal operational data:

- Subscriber totals.
- Campaign totals.
- Open rates.
- Total sent/opened counts.

This should be admin-only.

**Remediation:** Add `requireAdmin(request)` and call the endpoint through `adminFetch()`.

#### 7. Admin authorization depends on unversioned remote SQL

**OWASP:** A01 Broken Access Control
**STRIDE:** Elevation of Privilege
**Confidence:** High as a residual risk; current exploitability cannot be confirmed statically

**Locations:**

- [src/lib/adminAuth.ts](../src/lib/adminAuth.ts#L16-L40)
- [src/app/admin/layout.tsx](../src/app/admin/layout.tsx#L45-L70)
- [src/app/admin/login/page.tsx](../src/app/admin/login/page.tsx#L48-L61)

Authorization depends heavily on remote Supabase definitions:

- `is_admin_secure()`
- Table RLS policies.
- Multiple `SECURITY DEFINER` RPCs.
- Storage policies.

Those definitions are not versioned in this repository. A remote policy or RPC change could silently expose customer data or permit unauthorized writes.

The admin layout itself only verifies that a session exists. The client-side role check in the login page is not a security boundary.

**Remediation:**

- Store all RLS policies and RPC definitions in migrations.
- Add integration tests against Supabase.
- Verify every `SECURITY DEFINER` function uses a fixed `search_path`.
- Minimize function privileges.
- Test authenticated non-admin access to every admin table and endpoint.

#### 8. Upload authorization boundary is inconsistent

**OWASP:** A01 Broken Access Control
**STRIDE:** Elevation of Privilege
**Confidence:** Medium

**Location:** [src/app/api/upload/route.ts](../src/app/api/upload/route.ts#L7-L44)

The route verifies the admin request, then creates a new anonymous Supabase client for Storage operations instead of forwarding the verified bearer token.

The caller also controls the `folder` path.

Risks include:

- Storage policy mismatch.
- Unexpected object-path writes.
- Future path traversal or namespace abuse.
- Authorization behavior depending on undocumented Storage policies.

**Remediation:**

- Use a token-bound Supabase client or explicit server-side Storage authorization.
- Allowlist folders such as `items`, `packages`, `blog`, and `portfolio`.
- Reject slashes, `..`, control characters, and unexpected path formats.
- Validate image dimensions before processing.

#### 9. Image-processing resource exhaustion

**OWASP:** API4 Unrestricted Resource Consumption
**STRIDE:** Denial of Service
**Confidence:** Medium

**Location:** [src/app/api/upload/route.ts](../src/app/api/upload/route.ts#L52-L57)

The upload is limited to 5 MB, but compressed images can expand dramatically when decoded by `sharp`.

An authenticated attacker or compromised admin session could submit malformed or high-expansion images and consume CPU or memory.

**Remediation:**

- Enforce maximum pixel dimensions.
- Reject animated images if not required.
- Set processing limits.
- Consider asynchronous/bounded image processing.

#### 10. No rate limiting across the application

The repository has no middleware or rate-limit implementation.

This affects:

- Login attempts.
- Quote-token lookups.
- Public form submissions.
- Email sends.
- Newsletter operations.
- Feedback submissions.
- Tracking endpoints.
- Uploads after admin compromise.

This substantially increases the impact of several other findings.

#### 11. CSRF and origin controls are incomplete

**OWASP:** A CSRF-related defense-in-depth gap
**STRIDE:** Tampering
**Confidence:** Medium

Public state-changing routes accept cross-site requests without origin validation or CSRF tokens.

Bearer-protected admin APIs are better protected because browsers cannot attach arbitrary `Authorization` headers through a normal cross-site form, but public endpoints remain vulnerable to drive-by submissions and abuse.

**Remediation:**

- Validate `Origin`/`Referer` where appropriate.
- Add CSRF protection for browser workflows.
- Prioritize rate limiting and bot controls for public endpoints.
- Keep bearer-token authorization for admin APIs.

#### 12. Newsletter tracking RPC must validate object ownership

**OWASP:** API1 Broken Object Level Authorization
**STRIDE:** Tampering, Information Disclosure
**Confidence:** Dependent on remote RPC implementation

**Location:** [src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts](../src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts#L15-L28)

The route accepts numeric campaign and subscriber IDs from the URL and invokes a public RPC.

The database function must independently verify that the subscriber belongs to the campaign. Otherwise, an attacker could mark arbitrary campaign recipients as opened.

This is dependent on the remote RPC body and cannot be confirmed from this repository.

## Low Severity

#### 13. Missing global security headers

**OWASP:** A05 Security Misconfiguration
**Confidence:** High

**Location:** [next.config.ts](../next.config.ts#L46-L81)

Present controls include:

- `X-Content-Type-Options`
- `X-Frame-Options`
- `Referrer-Policy`

Missing or incomplete controls include:

- Site-wide Content Security Policy.
- HSTS.
- Permissions Policy.
- A modern CSP-compatible setup for scripts and inline styles.

The configured CSP is under the `images` configuration and does not establish a global response CSP.

**Remediation:** Add a tested global CSP, HSTS at the deployment layer, and a restrictive Permissions Policy.

#### 14. Excessive PII and content logging

**OWASP:** A09 Security Logging and Monitoring Failures
**Confidence:** High

**Locations:**

- [src/app/api/email/incoming/route.ts](../src/app/api/email/incoming/route.ts#L52-L54)
- [src/app/api/process-emails/route.ts](../src/app/api/process-emails/route.ts#L91-L93)
- [src/lib/emailSender.ts](../src/lib/emailSender.ts#L41-L58)

Logs include email addresses, subjects, HTML lengths/content prefixes, and entire webhook payloads.

Vercel or log-aggregation access therefore becomes another PII exposure path, and logs may contain arbitrary attacker-supplied HTML or personal data.

**Remediation:**

- Log event IDs and redacted addresses.
- Avoid logging message bodies.
- Never log full webhook payloads.
- Define retention and access controls for production logs.

#### 15. Dependency vulnerabilities

The initial audit reported 36 vulnerabilities, including high-severity advisories in Next.js, Sharp, PostCSS, `ws`, `nanoid`, and Browserslist, plus moderate advisories in DOMPurify and Tiptap.

The coordinated dependency remediation upgraded Next.js, Sharp, DOMPurify, and the Tiptap family. The final command `npm audit --omit=dev --audit-level=moderate` reports **0 vulnerabilities**.

Dependency auditing must remain part of every release because future transitive updates can reintroduce advisories.

## Controls That Are Working

The review confirmed these positive controls:

- Admin API routes use `requireAdmin()`.
- Admin authorization checks Supabase Auth plus `is_admin_secure()`.
- Cron email routes require `CRON_SECRET`.
- Unsubscribe links use HMAC tokens.
- No Supabase service-role key is exposed in the repository.
- Blog HTML is sanitized before public rendering.
- Admin email/newsletter previews use DOMPurify.
- Public quote creation uses a narrow RPC instead of direct quote-table access.
- Database errors are generally replaced with generic client-facing errors.
- Uploads have a file-size limit and are converted to WebP.
- Frame embedding is disabled with `X-Frame-Options: DENY`.
- Public-site Supabase access generally follows the service-layer architecture.
- Admin CRUD pages intentionally rely on Supabase RLS rather than treating client-side checks as the security boundary.
- Cron endpoints validate a shared secret before processing queued email.
- Newsletter unsubscribe uses a signed token rather than accepting an email address alone.
- Public anonymous writes such as quote creation and feedback submission use narrow RPC boundaries.

## OWASP and STRIDE Coverage

| Area                   | Assessment                                                      |
| ---------------------- | --------------------------------------------------------------- |
| Spoofing               | Inbound webhook spoofing confirmed                              |
| Tampering              | Quote data and public form inputs are client-controlled         |
| Repudiation            | Webhook replay/idempotency and audit logging are weak           |
| Information disclosure | Quote bearer tokens, public stats, logs, and possible RLS drift |
| Denial of service      | No rate limits; email and image-processing abuse                |
| Elevation of privilege | Dependent on remote RLS/RPC/Storage correctness                 |
| OWASP A01              | Admin/RLS and public stats concerns                             |
| OWASP A03              | HTML injection in emails                                        |
| OWASP A04              | Client-controlled quote business logic                          |
| OWASP A05              | Missing CSP/HSTS/Permissions Policy                             |
| OWASP A07              | Unauthenticated inbound webhook                                 |
| OWASP A09              | Sensitive logging                                               |
| API4/API6              | Public email and lead-generation abuse                          |
| API8/API9              | Dependency/configuration and inventory concerns                 |

## Residual Test Gaps

1. No repository migrations or automated integration tests verify the live RLS policies and `SECURITY DEFINER` RPC bodies.
2. No tests cover webhook signature validation, replay rejection, rate limiting, or abuse quotas.
3. No tests prove quote prices are recomputed server-side or that forged snapshots/prices are rejected.
4. No end-to-end tests verify that every admin route rejects authenticated non-admin users.
5. No security tests cover HTML escaping across all email templates and forwarded inbound content.
6. No upload tests cover path traversal, decompression bombs, oversized dimensions, malformed image formats, or Storage authorization.
7. Dependency auditing should be repeated during every release; the current production dependency audit is clean.
8. No tests validate public endpoint request-size limits, duplicate submissions, idempotency, or concurrent queue processing.
9. Newsletter tracking parameters are parsed with `parseInt()` and passed to a public RPC in [the tracking route](../src/app/api/newsletter/track/[campaignId]/[subscriberId]/route.ts#L15-L28); the RPC should independently verify campaign-recipient membership and reject invalid IDs.
10. No automated check confirms that production has `CRON_SECRET`, `UNSUBSCRIBE_SECRET`, and all required Supabase/RPC definitions configured correctly.
11. No end-to-end test verifies that an inbound webhook without a valid signature is rejected.
12. No test verifies that inbound HTML is escaped or sanitized before it is stored or forwarded.
13. No test verifies quote-token entropy, expiry enforcement, or lookup throttling.
14. No test verifies that `newsletter/stats` is inaccessible to anonymous callers.
15. No test verifies upload folder allowlisting or Storage authorization with a non-admin token.
16. No automated alert verifies unusual outbound email volume or repeated public form abuse.

## Recommended Fix Order

1. Configure and deploy `RESEND_WEBHOOK_SECRET`, then verify the signed inbound webhook end to end.
2. Replace the per-process limiter with a shared/edge rate-limit store.
3. Version and integration-test Supabase RLS/RPC definitions.
4. Verify the newsletter tracking RPC enforces campaign-recipient ownership.
5. Add security-focused integration tests for every public route and privileged route.
6. Add deployment checks for required secrets and remote RPC availability.
7. Keep production dependencies patched and rerun `npm audit` at every release.
8. Reduce PII in logs and add security monitoring.

## Detailed Remediation Guidance

### Inbound webhook

Use the provider's signed webhook mechanism and verify the raw request body before calling `request.json()`. Store the event identifier and reject duplicate IDs. Reject requests that exceed a strict body limit or have stale timestamps. Treat inbound HTML as untrusted content.

### Public email routes

Add a shared protection layer rather than implementing separate ad hoc limits in every route. The protection should support:

- Per-IP windows.
- Per-recipient or per-email windows.
- Idempotency keys.
- Maximum request sizes.
- Maximum field lengths.
- Bot detection or CAPTCHA where appropriate.
- Provider-send quotas and alerts.

### HTML output

Introduce a single context-aware escaping helper for HTML text and attribute values. Do not use URL encoding as an HTML escaping substitute. For inbound email, either store plain text or sanitize HTML with a restrictive, documented allowlist. Re-sanitize at render time as well as at ingestion time for defense in depth.

### Quote security

The server or database RPC should own:

- Token generation.
- Catalog lookup.
- Item/service/package relationship validation.
- Price calculation.
- Guest-count bounds.
- Expiry bounds.
- Token uniqueness.
- Immutable quote creation.

The browser may provide the selected options, but it must not be authoritative for money, expiry, or access credentials.

### Supabase security

Keep RLS enabled on every table. Store policies and RPCs in migrations. Review every `SECURITY DEFINER` function for:

- Fixed `search_path`.
- Minimal privileges.
- Explicit input validation.
- No unintended public grants.
- No dynamic SQL from untrusted input.
- Correct ownership checks.
- Safe error behavior.

### Upload security

Use an allowlist for folders. Never concatenate arbitrary user path components. Verify the decoded image dimensions and format before processing. Use bounded processing and avoid exposing unnecessary storage operations through an anonymous client.

### Security headers

Add and test:

- `Strict-Transport-Security` after confirming HTTPS is universal.
- `Content-Security-Policy` compatible with Next.js, Framer Motion, Supabase, analytics, and required embeds.
- `Permissions-Policy` restricting camera, microphone, geolocation, payment, and other unused capabilities.
- Appropriate cache controls for private data and admin responses.

## Sources

The assessment used the following primary guidance sources:

- [OWASP Top 10](https://owasp.org/Top10/)
- [OWASP API Security Top 10 2023](https://owasp.org/API-Security/editions/2023/en/0x11-t10/)
- [OWASP API1:2023 Broken Object Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/)
- [OWASP API2:2023 Broken Authentication](https://owasp.org/API-Security/editions/2023/en/0xa2-broken-authentication/)
- [OWASP API3:2023 Broken Object Property Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/)
- [OWASP API4:2023 Unrestricted Resource Consumption](https://owasp.org/API-Security/editions/2023/en/0xa4-broken-object-property-level-authorization/)
- [OWASP API5:2023 Broken Function Level Authorization](https://owasp.org/API-Security/editions/2023/en/0xa5-broken-function-level-authorization/)
- [OWASP API6:2023 Unrestricted Access to Sensitive Business Flows](https://owasp.org/API-Security/editions/2023/en/0xa6-unrestricted-access-to-sensitive-business-flows/)
- [OWASP API7:2023 Server-Side Request Forgery](https://owasp.org/API-Security/editions/2023/en/0xa7-server-side-request-forgery/)
- [OWASP API8:2023 Security Misconfiguration](https://owasp.org/API-Security/editions/2023/en/0xa8-security-misconfiguration/)
- [OWASP API9:2023 Improper Inventory Management](https://owasp.org/API-Security/editions/2023/en/0xa9-improper-inventory-management/)
- [OWASP API10:2023 Unsafe Consumption of APIs](https://owasp.org/API-Security/editions/2023/en/0xaa-unsafe-consumption-of-apis/)
- [OWASP Threat Modeling Project](https://owasp.org/www-project-threat-modeling/)
- [Resend Webhooks Documentation](https://resend.com/docs/webhooks/introduction)

OWASP's threat-modeling guidance recommends asking: What are we working on? What can go wrong? What are we going to do about it? Did we do a good job? This document follows that structure by identifying trust boundaries, attack paths, mitigations, and verification gaps.

## Remediation Status (2026-09-05)

The following application-level remediations were implemented in this session:

- Added signed Svix/Resend webhook verification, payload-size checks, replay suppression, and escaped inbound content.
- Added shared input escaping, text-length validation, client-IP request throttling, and public-form abuse limits.
- Made newsletter statistics admin-only and updated the admin client to attach its bearer token.
- Added upload-folder allowlisting and forwarded the verified admin authorization header to Supabase Storage.
- Generated saved-quote tokens on the server and capped quote expiry at 15 days.
- Added HSTS, Permissions Policy, and CSP reporting headers to the application configuration.
- Removed verbose email content and recipient logging.
- Added the `svix` dependency for provider-compatible webhook verification.

Live verification performed before deployment:

- `https://www.eventsdistrict.co.ke/` returned `200` after canonical redirect.
- `https://www.eventsdistrict.co.ke/portfolio` returned `200` after canonical redirect.
- `https://www.eventsdistrict.co.ke/api/email/incoming` returned `405` for an unsupported `GET` request.
- The live `/api/newsletter/stats` endpoint returned `200` without authentication, confirming that the production site was still running the pre-remediation deployment at review time.
- The live site exposed HSTS, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff`; it did not yet expose the new Permissions Policy or CSP reporting header because those changes were local and had not been deployed.

Local verification after remediation:

- `npx tsc --noEmit --pretty false` passed.
- `npm run test` passed: 5 test files and 69 tests.
- `npm run build` passed successfully.
- Focused ESLint checks reported no errors; remaining warnings are pre-existing unused values in `emailSender.ts` and existing quote-component warnings.
- A local negative-security check confirmed: anonymous newsletter stats returned `401`, unsigned inbound webhook POST returned `401`, malformed quote-calculation input returned `400`, and the new security headers were present.
- A production recheck confirmed the deployment has not yet updated: the live newsletter stats endpoint still returned `200`, and the new Permissions Policy/CSP reporting headers were absent.

Important deployment actions remain:

- Set `RESEND_WEBHOOK_SECRET` to the signing secret configured for the Resend webhook, then redeploy.
- Deploy the application changes before expecting the live endpoints to reflect them.
- The in-memory rate limiter is only a per-instance fallback. Replace it with a shared/edge rate-limit store for reliable production enforcement across multiple server instances.
- Version and verify Supabase RLS policies and `SECURITY DEFINER` RPCs in the Supabase project.
- Keep the upgraded dependencies patched and rerun `npm audit` on every release; the current production audit reports `0 vulnerabilities`.

## Final Assessment

## Issue Status

The original findings above are intentionally preserved. The current status is listed below without deleting or rewriting the original assessment.

### High Severity Findings

1. **Unauthenticated inbound email webhook — RESOLVED in code; deployment pending.** Signed Svix/Resend verification, payload-size limits, replay suppression, provider ID validation, and escaped inbound content were added. Set `RESEND_WEBHOOK_SECRET` in Vercel and deploy before marking this fully resolved in production.
2. **Public email relay and email-spam risk — PARTIALLY RESOLVED.** Public email routes now have input bounds and best-effort throttling. A shared production rate-limit store, CAPTCHA/bot protection, and outbound-volume monitoring are still required.
3. **User input inserted into HTML emails — RESOLVED for reviewed routes.** Shared HTML escaping was added to consultation, feedback, newsletter, quote, custom-quote, inbound-email, and primary quote-template paths. Continue reviewing any newly added email template before release.
4. **Client-controlled quote pricing and expiry — RESOLVED in application code; Supabase RPC verification pending.** The save route now validates catalog membership, recalculates quantities and totals from active catalog data, generates the token server-side, and caps expiry at 15 days. The remote `create_quote` RPC must still be reviewed and tested for matching constraints.
5. **Weak quote-token generation — RESOLVED in application code; production verification pending.** Tokens now use server-side `crypto.randomUUID()`. The remote quote lookup RPC should still enforce expiry and remain rate-limited.

### Medium Severity Findings

6. **Public newsletter statistics endpoint — RESOLVED in code; deployment pending.** The route now requires `requireAdmin()` and the admin client uses `adminFetch()`. Deploy and verify anonymous access returns `401`.
7. **Admin authorization depends on unversioned remote SQL — NOT FULLY RESOLVED.** Application checks are present, but Supabase RLS policies, RPC bodies, Storage policies, and migrations still need to be versioned and integration-tested.
8. **Upload authorization boundary — RESOLVED in application code; Storage-policy verification pending.** Upload folders are allowlisted and the verified bearer token is forwarded to Storage. Verify Supabase Storage policies with an authenticated non-admin and anonymous request.
9. **Image-processing resource exhaustion — PARTIALLY RESOLVED.** File size and decoded pixel limits are enforced. Further bounded worker/runtime controls and malformed-image tests are still recommended.
10. **No rate limiting — PARTIALLY RESOLVED.** Best-effort per-process throttling was added to public high-cost routes. It is not sufficient across multiple production instances; replace it with a shared/edge store.
11. **CSRF and origin controls — NOT FULLY RESOLVED.** Admin bearer-token routes are protected, but public forms still need origin/CSRF defense-in-depth plus stronger bot controls.
12. **Newsletter tracking RPC ownership — NOT VERIFIED.** The route remains dependent on the remote RPC. Confirm that the RPC checks campaign-recipient ownership and rejects invalid IDs.

### Low Severity Findings

13. **Missing global security headers — RESOLVED in application configuration; deployment pending.** HSTS, Permissions Policy, and CSP reporting headers were added. Verify them on the deployed canonical hostname.
14. **Excessive PII and content logging — RESOLVED for reviewed email logging.** Full webhook bodies, HTML previews, and full recipient logging were removed or reduced to redacted metadata. Continue monitoring new logs.
15. **Dependency vulnerabilities — RESOLVED at assessment time.** Next.js, Sharp, DOMPurify, and Tiptap packages were upgraded. `npm audit --omit=dev --audit-level=moderate` reports `0 vulnerabilities`; repeat this check on every release.

### Required Actions On Your Side

1. In Resend, open **Dashboard -> Webhooks -> your inbound webhook -> Signing secret** and copy the `whsec_...` value. If the webhook does not exist yet, create the inbound webhook first; Resend generates the signing secret for that webhook.
2. In Vercel, open **Project -> Settings -> Environment Variables**, add `RESEND_WEBHOOK_SECRET`, paste the real `whsec_...` value, and enable it for Production. Do not put the real secret in `.env.example`, Git, screenshots, or chat.
3. Deploy the current branch.
4. In Supabase, verify `is_admin_secure()`, every `SECURITY DEFINER` RPC, RLS policies, Storage policies, and the newsletter tracking ownership check. Store the SQL in versioned migrations if possible.
5. Configure a shared production rate limiter such as Vercel KV/Redis or an equivalent edge provider.
6. After deployment, verify anonymously that `/api/newsletter/stats` returns `401`, `/api/email/incoming` rejects unsigned POST requests with `401`, and the new security headers are present.

The project has a solid foundation and the reviewed code-level findings have been remediated or explicitly marked as pending deployment/database verification. The project is not yet fully hardened until the remaining deployment, shared-rate-limit, and Supabase verification steps are completed.

The highest-priority fixes should be completed before treating the application as security-complete:

- Configure and deploy the inbound webhook secret.
- Replace the per-process limiter with a shared production limiter and add bot protection.
- Version and test Supabase policies and RPCs.
- Verify newsletter tracking ownership in Supabase.
- Re-run live endpoint and security-header checks after deployment.

No security review can prove that a system is completely secure. The objective is to reduce exploitable attack surface, make trust boundaries explicit, and continuously verify the controls that protect customer PII, admin operations, email reputation, and business data.
