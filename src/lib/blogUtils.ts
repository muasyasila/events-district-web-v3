// src/lib/blogUtils.ts
//
// Pure, server-safe helpers for the public /blog feature. Deliberately kept
// separate from data.ts (which owns Supabase access for blog posts) — these
// functions only ever operate on data data.ts has already fetched.

import type { BlogPost } from '@/types/blog'

const WORDS_PER_MINUTE = 200

/**
 * Strips HTML tags and decodes the handful of entities that show up in
 * admin-authored copy, collapsing whitespace along the way. Used for
 * word-count/reading-time estimation and for building RSS item descriptions
 * from HTML content — not a security boundary (blog `content` is already
 * sanitized by the time it reaches this file, see sanitizeHtml.ts).
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/** Math.ceil(wordCount / 200), per spec — floored at 1 minute so a very short post never reads as "0 min read". */
export function estimateReadingTime(html: string): number {
  const text = stripHtml(html)
  if (!text) return 1
  const wordCount = text.split(' ').filter(Boolean).length
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))
}

export interface TocHeading {
  id: string
  text: string
  level: 2 | 3
}

function slugifyHeading(text: string, seen: Map<string, number>): string {
  const base =
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'section'

  const count = seen.get(base) ?? 0
  seen.set(base, count + 1)
  return count === 0 ? base : `${base}-${count}`
}

/**
 * Scans a sanitized blog post's HTML for <h2>/<h3> tags, assigns each one a
 * stable `id` (reusing an existing one if present) so the table of contents'
 * anchor links actually land somewhere, and returns both the rewritten HTML
 * and an ordered heading list. Regex-based rather than a full HTML parser —
 * this project has no DOM-parsing dependency on the server, and the input is
 * already sanitized/admin-authored, so a narrow regex is a reasonable trade
 * over adding a new dependency just for this.
 */
export function addHeadingAnchors(html: string): { html: string; headings: TocHeading[] } {
  const headings: TocHeading[] = []
  const seen = new Map<string, number>()

  const rewritten = html.replace(
    /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (match, tag: string, attrs: string, inner: string) => {
      const level = tag.toLowerCase() === 'h2' ? 2 : 3
      const text = stripHtml(inner).trim()
      if (!text) return match

      const existingIdMatch = attrs.match(/\bid=["']([^"']+)["']/i)
      const id = existingIdMatch ? existingIdMatch[1] : slugifyHeading(text, seen)

      headings.push({ id, text, level })

      if (existingIdMatch) return match

      return `<${tag}${attrs} id="${id}">${inner}</${tag}>`
    }
  )

  return { html: rewritten, headings }
}

/**
 * Up to `limit` posts sharing at least one tag with `post` (most recent
 * first); falls back to the latest `limit` other posts if there's no tag
 * overlap. Operates on an already-fetched post list — no new data.ts function.
 */
export function getRelatedPosts(post: BlogPost, allPosts: BlogPost[], limit = 3): BlogPost[] {
  const others = allPosts.filter((p) => p.id !== post.id)
  const tagOverlap = others.filter((p) => p.tags.some((tag) => post.tags.includes(tag)))
  const chosen = tagOverlap.length > 0 ? tagOverlap : others
  return chosen.slice(0, limit)
}
