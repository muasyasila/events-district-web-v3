// src/lib/sanitizeHtml.ts
// Client-only: sanitizes HTML before it's ever passed to dangerouslySetInnerHTML.
// Used for admin previews of newsletter campaigns / email templates, whose
// content could otherwise carry a script/XSS payload into an authenticated
// admin session.

import DOMPurify from 'dompurify'

export function sanitizeEmailHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['target'], // email templates commonly open links in a new tab
  })
}
