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
