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

## 2026-08-04 — Security audit of AGENTS.md claims, fixes applied

A research-agent audit compared AGENTS.md's description of the codebase against the actual code (not the remote database — no SQL/migration files are checked into this repo, so real RLS policy/RPC definitions could not be verified directly).

### Fixed

- **`/api/upload`** was public and unauthenticated — anyone could upload arbitrary images (≤5MB) into Supabase Storage. Added `requireAdmin()`; the client (`ImageUpload.tsx`) now calls it via `adminFetch()`.
- **`/api/trigger-emails` and `/api/process-emails`** were public unauthenticated `GET` routes that drain the pending email queue — anyone could spam-trigger them. Added a `CRON_SECRET` shared-secret check (`?secret=` or Bearer). **Action needed:** set `CRON_SECRET` in Vercel env vars and update the cron-job.org job URL to `https://eventsdistrict.co.ke/api/trigger-emails?secret=YOUR_SECRET`.
- **`/api/test-email` and `/api/test-db`** were unauthenticated debug leftovers (`test-email` sent a real Resend email to a hardcoded address on every request). Deleted both.
- **Newsletter unsubscribe** had no token — any request with just an email address could unsubscribe it. Added `src/lib/unsubscribeToken.ts` (HMAC-signed token derived from the email, no schema change needed) and required it on both `GET` (the actual emailed link, which previously 405'd since only `POST` existed) and `POST`. **Action needed:** set `UNSUBSCRIBE_SECRET` in Vercel env vars (falls back to `RESEND_API_KEY` if unset, so nothing breaks immediately, but a dedicated secret is preferable).

### Documented (not a code change, AGENTS.md corrected to match reality)

- Admin CRUD pages (`categories`, `items`, `packages`, `services`, `settings`, `newsletter`, `email-templates`) call Supabase **directly from client components** — there's no service layer in front of them. The real security boundary is Supabase RLS + `is_admin_secure()`, not `requireAdmin()` (which only guards 4-5 privileged server-action routes that call Resend/Storage).
- `admin/layout.tsx` only checks that a session exists, not that it belongs to an admin — that check happens once, client-side, on the login page. It's a UX redirect, not a security control. RLS is what actually protects the data.
- There is no rate limiting anywhere in the codebase (no `middleware.ts`).
- `sharp` is a dependency but isn't used in the live `/api/upload` path — only in manual local scripts.

### Unverifiable from this repo

- The actual RLS policy definitions and the `is_admin_secure()` / `create_quote` / `get_quote_by_token` RPC bodies live only in the remote Supabase project. If a future task depends on their exact behavior, check the Supabase dashboard directly rather than assuming from this note.

---

## 2026-08-05 — "Quick question" not tracked in admin; found four more silently-broken forms

Reported by the business owner: a "Just a quick question?" submission from the Services Codex drawer never showed up in `/admin`. Investigation found the handler only called `alert(...)` — it never saved or emailed anything. Widening the search (per the business owner's "check for others I might have missed") turned up four more forms with the same root problem across the public site.

### Fixed

- **`ServicesCodex.tsx`** (`ServiceDrawer`) — both "Request Custom Quote" and "Just a quick question?" were `alert()`-only. Now `POST` to `/api/consultation/request` and use `sonner` toasts instead of `alert()`.
- **`src/app/services/page.tsx`** (`ServiceModal`) — identical fake handlers on the real, nav-linked `/services` page. Same fix.
- **`src/app/services/page.tsx`**'s "no results" lead-capture form — inputs were uncontrolled (no `value`/`onChange`) and "success" was a fake 3-second `setTimeout`; nothing the visitor typed was ever read. Now controlled and posts to the same endpoint.
- **`ContactAtelier.tsx`** (homepage's main "Start your legacy" 2-step inquiry form) — posted to `/api/contact/inquiry`, a route that **does not exist anywhere in this repo**. Every submission on the live site has been silently failing (caught as "Network error. Please try again."). This is the most prominent contact form on the site and had no admin-side symptom to catch it. Repointed to the existing `/api/consultation/request`.
- Two broken WhatsApp links found while touching this code: a hardcoded placeholder number in `ServicesCodex.tsx` (`+254 700 000 000` instead of the real `+254 768 842 000`), and a `services/page.tsx` `wa.me` link with `${encodeURIComponent(searchTerm)}` inside a plain string (not a template literal) instead of interpolating.
- `/api/consultation/request` relaxed to require only `name`+`email` (was `name`+`email`+`tier`), with `'general'`/`'question'` sentinel tiers for non-wedding-package inquiries; email content and the admin dashboard's Consultations tab now branch on whether real package details exist instead of showing "Total: KES 0" / "Guests: 0" for every generic inquiry.

### Open, not implemented

- Auto-forwarding a Quick Question to a business WhatsApp number needs a real WhatsApp Business Platform integration (Meta Cloud API or a reseller), not a code tweak — business verification and a registered sender number are prerequisites. See `context/06-progress-tracker.md` Open Questions.
- Not audited beyond these five: there may be other forms in the codebase with the same "looks wired up, isn't" pattern. Worth a dedicated sweep if this class of bug is a concern.
