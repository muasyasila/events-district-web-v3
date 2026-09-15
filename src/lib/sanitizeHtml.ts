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

// Blog post content is also admin-authored (same trust level as email/newsletter
// content) but additionally allows a YouTube <iframe> - see blogEmbeds.ts, which
// rewrites a pasted YouTube URL into one of these before this function ever runs.
// Kept separate from sanitizeEmailHtml() so email rendering's allowlist doesn't
// change; DOMPurify's `ALLOWED_ATTR`/hook below restrict the iframe to youtube's
// own embed domains only, not an arbitrary attacker-supplied src.
DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName !== 'iframe') return
  const src = (node as Element).getAttribute?.('src') || ''
  const isYouTube = /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(src)
  if (!isYouTube) node.parentNode?.removeChild(node)
})

export function sanitizeBlogHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['target', 'allow', 'allowfullscreen', 'frameborder', 'src', 'width', 'height'],
  })
}
