---
name: new-email-template
description: Add a new outbound email template (transactional, campaign, or notification) for Resend, or modify an existing one.
---

## 📋 Where things live

- Template markup/content: `src/lib/emailTemplates.ts`
- Shared styles: `src/lib/emailStyles.ts`
- Never inline HTML template strings directly inside a route handler or component — add/extend the
  template in these two files instead.

## ✅ Sending

- All sends go through `src/lib/emailSender.ts` / `src/lib/emailQueue.ts` (Resend). Never call the
  Resend SDK directly from a route or component.
- If the send is triggered by an admin action (send-direct, campaign send), the route it goes
  through must already (or be made to) call `requireAdmin()` — see `new-privileged-route` skill.
- `/api/trigger-emails` and `/api/process-emails` are the cron-driven queue processor, gated by
  `CRON_SECRET` (not an admin session, since the caller is cron-job.org). Don't remove or weaken
  that check, and don't route a new template's send path around the queue without a reason.

## 🔒 Sanitization

- Any HTML built from user- or database-sourced content (newsletter campaign body, saved template
  content) that gets shown in an **admin preview** must be passed through `sanitizeEmailHtml()`
  (`src/lib/sanitizeHtml.ts`) before being rendered with `dangerouslySetInnerHTML`. Never render
  untrusted HTML unsanitized.

## 🔗 Unsubscribe-adjacent flows

- If the new template includes an unsubscribe link, or the feature touches the unsubscribe flow in
  any way, it must use `verifyUnsubscribeToken()` (`src/lib/unsubscribeToken.ts`) — the token is an
  HMAC of the email address and must be checked as both the `GET` query param (the link a recipient
  clicks) and on the `POST` body.
- Never add a second/alternate unsubscribe path that skips `verifyUnsubscribeToken()` — anyone who
  knows an address could unsubscribe it.

## ✅ Steps

1. Add the template content to `emailTemplates.ts`, styles to `emailStyles.ts`.
2. Wire the send through `emailSender.ts` / `emailQueue.ts`.
3. If it's admin-triggered, confirm the calling route uses `requireAdmin()` and the client uses
   `adminFetch()`.
4. If it renders anywhere with `dangerouslySetInnerHTML`, sanitize first.
5. If it involves unsubscribe, use `verifyUnsubscribeToken()` — no shortcuts.
6. Validate all recipient/content input at the API boundary (see `src/lib/emailValidation.ts`).

Run the `finish-feature` skill checklist before calling it done.
