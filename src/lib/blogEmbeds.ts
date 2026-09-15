// src/lib/blogEmbeds.ts
// Rewrites a YouTube link into an embeddable iframe, before the HTML is run
// through sanitizeBlogHtml() (see sanitizeHtml.ts) and saved. Runs at save
// time in the admin editor (browser only - uses DOMParser), not at render
// time, so the public blog page can render stored content directly with no
// client-side processing.
//
// DOM-based rather than a raw string regex: Tiptap's autolink extension wraps
// a pasted URL in an <a href="…">…</a> where the URL also appears as the
// visible link text, so a naive string replace would match twice (once
// inside the href attribute, once in the text) and produce an <iframe>
// nested inside an <a> tag. Walking the DOM lets us replace the whole
// anchor element exactly once.

const YOUTUBE_ID = /^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/

function extractVideoId(href: string): string | null {
  const match = href.match(YOUTUBE_ID)
  return match ? match[1] : null
}

export function autoEmbedYouTube(html: string): string {
  if (typeof DOMParser === 'undefined') return html // server-side guard; this only runs client-side

  const doc = new DOMParser().parseFromString(html, 'text/html')
  const anchors = Array.from(doc.querySelectorAll('a'))

  for (const anchor of anchors) {
    const href = anchor.getAttribute('href') || ''
    const videoId = extractVideoId(href)
    if (!videoId) continue

    // Only auto-embed when the link is the anchor's entire visible content -
    // a YouTube link inline in a sentence ("see our setup here") stays a link.
    if (anchor.textContent?.trim() !== href.trim()) continue

    const wrapper = doc.createElement('div')
    wrapper.className = 'blog-embed blog-embed-youtube'
    wrapper.innerHTML =
      `<iframe src="https://www.youtube-nocookie.com/embed/${videoId}" ` +
      `title="YouTube video" frameborder="0" ` +
      `allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" ` +
      `allowfullscreen width="560" height="315"></iframe>`

    anchor.replaceWith(wrapper)
  }

  return doc.body.innerHTML
}
