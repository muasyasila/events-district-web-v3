current-issues.md

Put:

Error messages
Logs
What happened

Then ask AI to:

Analyze
Explain the root cause
Suggest a solution
Wait for approval

Only then let it implement the fix.

This avoids AI repeatedly introducing new bugs.

---

## 2026-08-07 - Fresh lead-capture form audit (per STAR feature-plan §3 item 5): found and fixed one more instance of the same bug class

Following up on the 2026-08-05 entries below ("found four more silently-broken forms" / the RLS fixes), this was an independent, from-scratch sweep of every public-site form that's supposed to persist somewhere or notify staff - not assuming the earlier fixes were the last of them. Searched `src/app` and `src/components` (excluding `admin/**`) for `<form`, `onSubmit`, `fetch(`, `handleSubmit`, and `alert(`, then traced each hit end to end (real route? route exists? validates input? actually writes to Supabase/queues an email? controlled inputs? phone required per the 2026-08-05 follow-up 3 standard?).

### Confirmed clean (no action needed)

- `ContactAtelier.tsx` (homepage), `contact/page.tsx`, `services/page.tsx` (`ServiceModal` + no-results form), `ServicesCodex.tsx` (`ServiceDrawer`) - all post to `/api/consultation/request`, controlled inputs, phone required, real toasts. These are the forms fixed on 2026-08-05 and they're still correctly wired.
- `NewsletterSignup.tsx` and `Footer.tsx`'s newsletter form - both post to `/api/newsletter/subscribe` (the real route, `subscribe_to_newsletter()` RPC under the hood), controlled inputs.
- `FeedbackModal.tsx` - posts to `/api/feedback`, controlled inputs. Name/email are intentionally optional here (a different form category - bug/UX feedback, not a sales lead - the 2026-08-05 "phone required" standard was scoped to consultation/custom-quote forms, not this one).
- `QuoteEngineClient.tsx` (wedding quote engine) - `sendConsultationRequest`, `handleCustomQuoteSubmit`, and `sendQuoteToEmail` all hit real routes (`/api/consultation/request`, `/api/save-custom-quote`, `/api/email/send-quote`) with validation and phone required.
- `BuildYourOwn.tsx`'s own "Email Me This Quote" flow (used by all four quote engines, including the three fixed below) - posts to `/api/save-quote`, which goes through the `create_quote` RPC. Working correctly; phone isn't required here by design (matches the existing pattern - only consultation/custom-quote forms require phone, not the main quote-save flow).
- `quote/build/[token]/page.tsx` - no lead-capture form, just a saved-quote view with a clipboard-copy `alert()` (a real synchronous action, not a fake submission stub).

### Found and fixed

**`BirthdayQuoteClient.tsx`, `GraduationQuoteClient.tsx`, `PicnicQuoteClient.tsx`** (`/quote/birthday`, `/quote/graduation`, `/quote/picnic` - real, nav-linked pages, not dead code) each had two fake handlers, identical across all three files:

1. **`handleCustomQuoteSubmit`** (the "Request a Custom Quote" modal) - did `await new Promise((resolve) => setTimeout(resolve, 1000))` then showed a fake "Custom quote request sent!" toast. Nothing was ever saved or emailed. The modal's inputs also had no `value`/`onChange` - completely uncontrolled, so even wiring the toast to be honest wouldn't have helped; nothing the visitor typed was ever read. This is the exact bug class from 2026-08-05, just with `setTimeout` instead of `alert()`, and it had never been touched in that earlier pass since that sweep only covered the Services Codex/Services page/Contact forms.
2. **`sendQuoteToEmail`** (the sticky bottom bar's "Get Quote" button + its "Email Your Birthday/Graduation/Picnic Quote" modal) - same fake `setTimeout` + fake success toast, and structurally could never have worked: this modal lives outside `<BuildYourOwn>`, which owns the actual cart state, so it had no cart data to send in the first place. `BuildYourOwn` already has its own genuine, working "Email Me This Quote" button (wired to `/api/save-quote` → `create_quote` RPC) directly in the cart summary on the same page - this outer modal was a dead, disconnected duplicate.

**Fix**, applied identically to all three files:

- `handleCustomQuoteSubmit` now uses controlled state (`customQuoteData: { name, email, phone, message }`), validates name/email/phone are present and the email is well-formed (`validateAndFormatEmail`, same as every other form on the site), and `POST`s to the existing `/api/save-custom-quote` route with `event_type` set to `'birthday'` / `'graduation'` / `'picnic'` and `guest_count` from the page's `pax` state - matching the exact contract `QuoteEngineClient.tsx`'s own custom-quote handler already uses. Phone changed from "(optional)"/uncontrolled to required, per the 2026-08-05 follow-up 3 standard.
- The fake `sendQuoteToEmail` function, its "Email Modal," and the sticky bar's "Get Quote" button were **removed** rather than wired to a new endpoint - there's no cart data available at that scope to send, and inventing a way to bridge that (lifting cart state out of `BuildYourOwn`, or adding a new endpoint) would be a real architecture change out of scope for a bug-fix pass, not a one-line fix. Since the real, working equivalent (`BuildYourOwn`'s own "Email Me This Quote") is already visible on the same page, no functionality was lost - just the broken duplicate. The sticky bar itself was kept (it's a legitimate "always-visible CTA while scrolling" pattern) but its button now smooth-scrolls to the Build Your Own section instead of opening the broken modal.
- No new endpoints, RPCs, or business logic were introduced - every fix reaches infrastructure that already exists and already works elsewhere on the site.
- `npm run lint` and `npm run build` both pass clean; confirmed via `git stash` that lint's pre-existing 25 errors / 226 warnings (all in unrelated files - `LiveTicker.tsx`, `ScarcityBadge.tsx`, `urgency.ts`, etc.) are unchanged by this fix, and the touched files' own lint warnings (unused icon imports, `minDate`/`serviceId`) are pre-existing and untouched, not introduced by this pass.

### Not touched (explicitly out of scope per this task)

- Admin CRUD forms (`admin/**`) - different, intentional direct-to-Supabase/RLS pattern (Invariant #1/#3), not this bug class.
- Case studies, client logos, testimonials, and anything under `Business_Growth/the-star-marketing-system/` - explicitly excluded from this pass.
- `contact/page.tsx`'s `SocialIcons` still points at the old TikTok/Facebook links (`@muasya_sila`, a share-link) that were already corrected in `Footer.tsx` on 2026-08-06 (STAR audit entry below) - noticed while reading this file, but it's a stale social link, not a lead-capture form, so it's out of scope for this pass. Worth a follow-up if social-link accuracy matters again.

---

## 2026-08-04 - Security audit of AGENTS.md claims, fixes applied

A research-agent audit compared AGENTS.md's description of the codebase against the actual code (not the remote database - no SQL/migration files are checked into this repo, so real RLS policy/RPC definitions could not be verified directly).

### Fixed

- **`/api/upload`** was public and unauthenticated - anyone could upload arbitrary images (≤5MB) into Supabase Storage. Added `requireAdmin()`; the client (`ImageUpload.tsx`) now calls it via `adminFetch()`.
- **`/api/trigger-emails` and `/api/process-emails`** were public unauthenticated `GET` routes that drain the pending email queue - anyone could spam-trigger them. Added a `CRON_SECRET` shared-secret check (`?secret=` or Bearer). **Action needed:** set `CRON_SECRET` in Vercel env vars and update the cron-job.org job URL to `https://eventsdistrict.co.ke/api/trigger-emails?secret=YOUR_SECRET`.
- **`/api/test-email` and `/api/test-db`** were unauthenticated debug leftovers (`test-email` sent a real Resend email to a hardcoded address on every request). Deleted both.
- **Newsletter unsubscribe** had no token - any request with just an email address could unsubscribe it. Added `src/lib/unsubscribeToken.ts` (HMAC-signed token derived from the email, no schema change needed) and required it on both `GET` (the actual emailed link, which previously 405'd since only `POST` existed) and `POST`. **Action needed:** set `UNSUBSCRIBE_SECRET` in Vercel env vars (falls back to `RESEND_API_KEY` if unset, so nothing breaks immediately, but a dedicated secret is preferable).

### Documented (not a code change, AGENTS.md corrected to match reality)

- Admin CRUD pages (`categories`, `items`, `packages`, `services`, `settings`, `newsletter`, `email-templates`) call Supabase **directly from client components** - there's no service layer in front of them. The real security boundary is Supabase RLS + `is_admin_secure()`, not `requireAdmin()` (which only guards 4-5 privileged server-action routes that call Resend/Storage).
- `admin/layout.tsx` only checks that a session exists, not that it belongs to an admin - that check happens once, client-side, on the login page. It's a UX redirect, not a security control. RLS is what actually protects the data.
- There is no rate limiting anywhere in the codebase (no `middleware.ts`).
- `sharp` is a dependency but isn't used in the live `/api/upload` path - only in manual local scripts.

### Unverifiable from this repo

- The actual RLS policy definitions and the `is_admin_secure()` / `create_quote` / `get_quote_by_token` RPC bodies live only in the remote Supabase project. If a future task depends on their exact behavior, check the Supabase dashboard directly rather than assuming from this note.

---

## 2026-08-05 - "Quick question" not tracked in admin; found four more silently-broken forms

Reported by the business owner: a "Just a quick question?" submission from the Services Codex drawer never showed up in `/admin`. Investigation found the handler only called `alert(...)` - it never saved or emailed anything. Widening the search (per the business owner's "check for others I might have missed") turned up four more forms with the same root problem across the public site.

### Fixed

- **`ServicesCodex.tsx`** (`ServiceDrawer`) - both "Request Custom Quote" and "Just a quick question?" were `alert()`-only. Now `POST` to `/api/consultation/request` and use `sonner` toasts instead of `alert()`.
- **`src/app/services/page.tsx`** (`ServiceModal`) - identical fake handlers on the real, nav-linked `/services` page. Same fix.
- **`src/app/services/page.tsx`**'s "no results" lead-capture form - inputs were uncontrolled (no `value`/`onChange`) and "success" was a fake 3-second `setTimeout`; nothing the visitor typed was ever read. Now controlled and posts to the same endpoint.
- **`ContactAtelier.tsx`** (homepage's main "Start your legacy" 2-step inquiry form) - posted to `/api/contact/inquiry`, a route that **does not exist anywhere in this repo**. Every submission on the live site has been silently failing (caught as "Network error. Please try again."). This is the most prominent contact form on the site and had no admin-side symptom to catch it. Repointed to the existing `/api/consultation/request`.
- Two broken WhatsApp links found while touching this code: a hardcoded placeholder number in `ServicesCodex.tsx` (`+254 700 000 000` instead of the real `+254 768 842 000`), and a `services/page.tsx` `wa.me` link with `${encodeURIComponent(searchTerm)}` inside a plain string (not a template literal) instead of interpolating.
- `/api/consultation/request` relaxed to require only `name`+`email` (was `name`+`email`+`tier`), with `'general'`/`'question'` sentinel tiers for non-wedding-package inquiries; email content and the admin dashboard's Consultations tab now branch on whether real package details exist instead of showing "Total: KES 0" / "Guests: 0" for every generic inquiry.

### Open, not implemented

- Auto-forwarding a Quick Question to a business WhatsApp number needs a real WhatsApp Business Platform integration (Meta Cloud API or a reseller), not a code tweak - business verification and a registered sender number are prerequisites. See `context/06-progress-tracker.md` Open Questions.
- Not audited beyond these five: there may be other forms in the codebase with the same "looks wired up, isn't" pattern. Worth a dedicated sweep if this class of bug is a concern.

---

## 2026-08-05 (same day, follow-up) - RLS bug: every anonymous write to 4 tables was silently rejected

While testing the fix above, the business owner hit "Failed to save your consultation request" in production. Investigation (business owner ran the SQL, pasted results back) found the real root cause, and it's much bigger than the forms fixed earlier today.

### Root cause

`consultation_requests`, `custom_quote_requests`, `quote_requests`, and `newsletter_subscribers` all had an INSERT policy shaped like `WITH CHECK (email = auth.email())` (or `customer_email = auth.email()`). This pattern only works if the visitor is logged in via Supabase Auth with their email in the session - but **this site has no customer login system**, only admin login. Every public-site submission is genuinely anonymous, so `auth.email()` is always `NULL` and the check can never pass. Confirmed via:

```sql
SELECT tablename, policyname, cmd, qual, with_check FROM pg_policies
WHERE tablename IN ('consultation_requests','custom_quote_requests','quote_requests','newsletter_subscribers');
```

RLS itself was correctly enabled on all four tables (`relrowsecurity = true`) - this was purely a bad policy definition, not RLS being off or a CHECK constraint (confirmed no CHECK constraints exist via `pg_constraint`, and no enum types on `tier`/`source` via `information_schema.columns` - both plain `text`).

### Real-world impact (this predates today's session - not something introduced by the earlier fix)

- **Newsletter subscribe**: every signup has been failing at the DB insert step. Nobody has successfully joined the mailing list through the site.
- **Newsletter unsubscribe**: the "does this email exist" lookup is also blocked by the equivalent SELECT policy, so every unsubscribe link click returns "Email not found" regardless of actual status - unsubscribe requests have not been honored. Compliance-relevant, not just a UX bug.
- **Consultation requests / quick questions / custom inquiries**: confirmed broken (this is what surfaced the whole investigation).
- **Custom quote requests** (Build Your Own): same bug, never saved.
- **Quote request logging**: fails silently (doesn't block the email send, so customers never saw an error, but these never appeared in `/admin`).
- **Not affected**: the main "save my quote" flow, because it goes through the `create_quote` SECURITY DEFINER RPC rather than a direct table insert - RLS policies on `quotes` aren't in the request path the same way.

### Fix

- **INSERT policies** on all four tables changed from `WITH CHECK (email = auth.email())` to `WITH CHECK (true)` (anon + authenticated) - matches the actual trust model (public lead-capture forms, no login required). SELECT/UPDATE policies were left untouched (still admin-gated via `is_admin_secure()`).
- **Newsletter subscribe/unsubscribe specifically** needed more than the INSERT fix, because both flows also do a check-existing SELECT and a status UPDATE, which hit the same `auth.email()` wall. Rather than widen SELECT/UPDATE to `true` (which would let anyone enumerate the full subscriber list by guessing emails - a real PII leak), added two `SECURITY DEFINER` functions, `subscribe_to_newsletter()` and `unsubscribe_from_newsletter()`, following the exact pattern this codebase already uses for anonymous quote creation (`create_quote`). `src/app/api/newsletter/subscribe/route.ts` and `.../unsubscribe/route.ts` now call these RPCs instead of querying `newsletter_subscribers` directly. Same external behavior/response shapes, verified via `npm run build`.
- All SQL for the business owner to run in Supabase's SQL Editor (I have no service-role key / DB write access in this environment - every `createClient()` call in this repo uses the anon key, by design, per Invariant #8).

### Open

- Whether `quotes` and any other tables reachable from public write paths have the same `auth.email()` pattern wasn't checked beyond the four above - the four were chosen because they're every table a non-admin form on the public site writes to (traced via `grep` for `.from(` across `src/app/api`). If a future public write path is added, check its RLS policy shape against this same mistake before assuming it works.

---

## 2026-08-05 (same day, follow-up 2) - Consultation/book-consultation still failing after the INSERT policy fix

Business owner reported "Failed to save your consultation request" was still happening after the RLS INSERT-policy fix above, and that "Book Consultation" (the wedding quote engine's consult modal, which posts to the same `/api/consultation/request` route) was also not working. Newsletter subscribe was confirmed working (visible in `/admin/dashboard`).

### Root cause

The INSERT policy fix only covered the `WITH CHECK` clause. Several insert call sites additionally chained `.select().single()` to read the just-inserted row straight back - e.g. `supabase.from('consultation_requests').insert([...]).select().single()`. That chained `.select()` is evaluated under the same anon-role RLS context, but **SELECT on these tables is (correctly) still admin-gated via `is_admin_secure()`**. So even with the INSERT itself now allowed, the immediate read-back was blocked, PostgREST returned "0 rows" for `.single()`, and the route treated that as a DB error - reproducing the exact same user-facing failure.

Affected call sites (all fixed by dropping the trailing `.select().single()`/`.select()` - none of the callers used the returned row):

- `src/app/api/consultation/request/route.ts` - `consultation_requests` insert (this is what both "Quick Question" and "Book Consultation" hit)
- `src/app/api/save-custom-quote/route.ts` - `custom_quote_requests` insert
- `src/lib/data.ts` `saveCustomQuoteRequest()` - same table, unused/dead helper but fixed for consistency
- `src/app/api/save-quote/route.ts` `queueEmail()` - `email_queue` insert, used to schedule the 6 future drip emails after a quote save; this one fails silently (caught, logged, returns `null`) so it was never surfaced as a customer-facing error, but the drip emails were likely never actually being queued

`quote_requests` (used in `src/app/api/email/send-quote/route.ts`) did **not** have this problem - that insert never chained `.select()`.

### Also fixed in the same pass

- **`src/app/contact/page.tsx`** - the main `/contact` page's `ContactForm` was posting to `/api/contact/inquiry`, a route that doesn't exist anywhere in this repo (the exact same dead-endpoint bug found and fixed in `ContactAtelier.tsx` on 2026-08-05, but this file was missed in that sweep since it's a separate component). Repointed to `/api/consultation/request` with matching field names (`tier: 'general'`, `tierLabel` derived from the subject dropdown).

### Open

- `email_queue`'s own RLS policy shape (INSERT/SELECT) hasn't been directly verified - the `.select()` was removed defensively since the return value was unused regardless, but if scheduled drip emails still don't appear, check `email_queue`'s policies the same way the four tables above were checked.
- Whether `/api/process-emails` and `/api/trigger-emails` (which read/update `email_queue` using the anon key, authenticated only by `CRON_SECRET` rather than a Supabase session) can actually SELECT/UPDATE rows in `email_queue` under an admin-gated SELECT policy has not been checked - cron has no Supabase Auth session, so if SELECT there requires `is_admin_secure()`, the queue processor itself could be silently unable to read pending rows. Worth verifying directly in Supabase if scheduled emails are confirmed not to be going out.

---

## 2026-08-05 (same day, follow-up 3) - Data-quality/UX issues once submissions were confirmed working

Once the business owner confirmed consultation/book-consultation/newsletter were all saving correctly and visible in `/admin`, they flagged four remaining issues with the data itself and the forms collecting it:

1. **"Just a quick question?" auto-filled a service/package name the visitor never selected.** `ServicesCodex.tsx` and `services/page.tsx`'s `submitInquiry()` always sent `tierLabel: service.name` - whatever service drawer/modal happened to be open - for _every_ submission, including Quick Question. In the admin dashboard and confirmation emails this rendered as "Regarding: Wedding Ceremony Decor" even when the visitor only asked something like "do you deliver on Sundays?" and never picked anything. **Fixed:** Quick Question submissions (`tier: 'question'`) no longer send `tierLabel` at all; it now only gets set for the genuine "Request Custom Quote" flow, where naming the service is accurate.
2. **All non-tier inquiries were lumped into one ambiguous "📋 Custom Inquiry" badge**, so a real "Request Custom Quote" click and a plain "send us a message" from the homepage/contact page looked identical in `/admin/dashboard` - with no way to tell them apart except opening each row. **Fixed:** introduced a third tier sentinel, `custom_quote`, distinct from `general`. `ServicesCodex.tsx`, `services/page.tsx`'s "Request Custom Quote" flows, and the no-results lead-capture form now send `tier: 'custom_quote'`; `ContactAtelier.tsx` and `contact/page.tsx`'s plain message forms keep `tier: 'general'`. The admin dashboard now shows three distinct badges (💬 Quick Question, 🎁 Custom Quote Request, 📩 General Message) via a shared `REQUEST_KIND_LABELS` map, used consistently in the table, the filter dropdown, and the detail modal header/labels.
3. **Phone number was optional (or missing entirely) on every public-facing form.** Audited every form that submits to `/api/consultation/request` or `/api/save-custom-quote` (Services Codex consult + chat, Services page consult + chat, the no-results form, the homepage `ContactAtelier` form, the `/contact` page form, and both the wedding-quote-engine's "Book Consultation" and "Request Custom Quote" modals in `QuoteEngineClient.tsx`) - phone was either marked "(optional)" or the input didn't exist at all (both "quick question" chat forms, and the no-results form). **Fixed:** phone is now a required field, with a matching `<input required>` (added where missing) and a client-side check, on every one of these forms - and enforced server-side too (`/api/consultation/request` and `/api/save-custom-quote` now 400 if `phone` is missing, not just `name`/`email`).
4. **"We typically reply within 10 minutes" / "Reply in 10 min" wording removed everywhere it appeared** (`ServicesCodex.tsx` ×2, `services/page.tsx` ×2, `consultation/request/route.ts`'s client confirmation email) - the business owner may not be available to reply that fast, and didn't want to make that promise. Quick Question confirmations now say "we'll get back to you as soon as possible" instead of committing to a timeframe.

Also renamed a few misleading in-drawer labels while touching this code: `ServicesCodex.tsx`'s "Request Custom Quote" form was headed "Book Consultation" internally (now "Request Custom Quote"), its submit button said "Confirm Consultation" (now "Send Request"), and a footer link said "Book consultation" when it actually just switches to the same custom-quote form (now "Request custom quote").

### Open

- Whether any admin-side reporting (e.g. a future "which service is most requested" report) needs to re-aggregate historical rows that were saved before this fix with `tier: 'general'` + a service-name `tierLabel` (i.e., old "Request Custom Quote" submissions that predate the `custom_quote` sentinel) hasn't been addressed - those old rows will still display under the "📩 General Message" badge, not "🎁 Custom Quote Request", since the distinction didn't exist in the data at the time they were saved.
