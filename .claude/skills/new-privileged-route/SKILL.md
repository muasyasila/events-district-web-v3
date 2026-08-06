---
name: new-privileged-route
description: Scaffold a new privileged server-action Route Handler that calls Resend, touches Supabase Storage, or returns data RLS wouldn't otherwise expose to the anon key.
---

## 📋 When this applies

Use this for any Route Handler (`src/app/api/**/route.ts`) that:

- Calls Resend (email send/campaign),
- Touches Supabase Storage (uploads), or
- Needs to return data the anon key + RLS wouldn't otherwise allow (e.g. full subscriber export).

Existing examples: `newsletter/send`, `newsletter/export`, `email/send-direct`, `upload`.

If the route only reads/writes a table that already has an admin-gated RLS policy, plain RLS is
enough and this skill doesn't apply — see `new-admin-page` instead.

**Trap:** `requireAdmin()` only verifies _who's calling_ — it does not forward that admin session
into the database client the route then uses. `supabase` (`src/lib/supabase.ts`) is the anon key,
with no session attached, in every Route Handler. That's fine for calling Resend or Storage, but
if this route _also_ needs to insert/update/delete a row on a table whose RLS is gated on
`is_admin_secure()`, that specific write will fail even though `requireAdmin()` passed. (This is
exactly what broke a former `newsletter/create-campaign` route — since deleted; its
`newsletter_campaigns` insert was rejected by RLS despite the caller being a verified admin.) Do
that specific table write directly from the admin's browser session (the normal admin-CRUD
pattern) instead of inside this route.

## ✅ Server-side (the route)

1. First line of the handler: call `requireAdmin(request)` from `src/lib/adminAuth.ts`.
2. If it returns a `NextResponse`, return it immediately — do not proceed.

```typescript
export async function POST(request: Request) {
  const authError = await requireAdmin(request)
  if (authError) return authError
  // ...proceed only after this
}
```

3. Validate every input at the boundary before it touches Supabase or Resend (see
   `src/lib/emailValidation.ts` for the pattern). Reject with a clear `400` on invalid input.
4. Never leak internal error details (Supabase error objects, stack traces, provider error bodies)
   in the response. Log server-side (`console.error`), return a generic `{ error: string }` message
   with an appropriate status code.
5. Never call the Resend SDK directly here for email sends — go through
   `src/lib/emailSender.ts` / `src/lib/emailQueue.ts` instead (see `new-email-template` skill if
   this is about a new template).
6. Never reference `RESEND_API_KEY` or `CRON_SECRET` outside server-only code — they must never
   reach a Client Component or a response body.

## ✅ Client-side (calling the route)

- Call it with `adminFetch()` from `src/lib/adminFetch.ts`, **not** plain `fetch()`. Plain `fetch()`
  won't attach the Bearer token and `requireAdmin()` will reject the request.

## 🚫 Never

- Never add a new route in this category without the `requireAdmin()` check as the first line.
- Never widen an anon-key Supabase grant to avoid needing `requireAdmin()`.
- Never introduce a service-role Supabase key to bypass RLS instead of using `requireAdmin()` +
  the anon key — if a feature seems to require that, stop and ask (it's an architectural decision).

Run the `finish-feature` skill checklist before calling it done.
