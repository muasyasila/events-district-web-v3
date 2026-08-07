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

function countWords(html: string): number {
  const text = stripHtml(html)
  if (!text) return 0
  return text.split(' ').filter(Boolean).length
}

/** Math.ceil(wordCount / 200), per spec — floored at 1 minute so a very short post never reads as "0 min read". */
export function estimateReadingTime(html: string): number {
  const wordCount = countWords(html)
  if (wordCount === 0) return 1
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))
}

/** Used for the `wordCount` property on a post's BlogPosting JSON-LD (SEO/GEO). */
export function getWordCount(html: string): number {
  return countWords(html)
}

export interface QuoteCta {
  label: string
  href: string
}

// Routes a post's end-of-article CTA to the quote flow its own tags are
// actually about, instead of always pushing the wedding quote regardless of
// topic — e.g. a picnic post should funnel into the picnic quote, not weddings.
// Falls back to /contact for services with no dedicated instant-quote flow
// (corporate, general planning content) rather than mis-routing to a tier
// that doesn't apply.
const TAG_CTA_MAP: Record<string, QuoteCta> = {
  Weddings: { label: 'Get Your Wedding Quote', href: '/quote/wedding' },
  Graduation: { label: 'Get Your Graduation Quote', href: '/quote/graduation' },
  Picnics: { label: 'Get Your Picnic Quote', href: '/quote/picnic' },
  Birthday: { label: 'Get Your Birthday Quote', href: '/quote/birthday' },
}

const DEFAULT_CTA: QuoteCta = { label: 'Talk to Our Team', href: '/contact' }

export function getRelevantQuoteCta(tags: string[]): QuoteCta {
  for (const tag of tags) {
    const cta = TAG_CTA_MAP[tag]
    if (cta) return cta
  }
  return DEFAULT_CTA
}

export type PostBadgeKind = 'pinned' | 'latest' | 'trending'

// One badge per card, in priority order — pinned beats latest beats trending,
// so a card never has to juggle more than one attention-grabbing label.
export function getPostBadgeKind(
  post: Pick<BlogPost, 'is_pinned'>,
  isLatest: boolean,
  isTrending: boolean
): PostBadgeKind | null {
  if (post.is_pinned) return 'pinned'
  if (isLatest) return 'latest'
  if (isTrending) return 'trending'
  return null
}

/** IDs of the most-recently-published non-pinned post and the top-N by this month's view count, computed off the full unfiltered list so badges don't shift as someone filters by tag. */
export function getBadgeIds(allPosts: BlogPost[], trendingCount = 3) {
  const unpinned = allPosts.filter((p) => !p.is_pinned)

  const latestId = unpinned.slice().sort((a, b) => {
    const aTime = new Date(a.published_at || a.created_at).getTime()
    const bTime = new Date(b.published_at || b.created_at).getTime()
    return bTime - aTime
  })[0]?.id

  // "Trending" reflects this month's views (monthly_view_count), not the
  // lifetime total — a post that was popular a year ago shouldn't outrank
  // one that's actually getting read right now. See
  // add-blog-recommendations-and-metadata.sql / increment_blog_post_view().
  const trendingIds = new Set(
    unpinned
      .filter((p) => p.id !== latestId)
      .slice()
      .sort((a, b) => b.monthly_view_count - a.monthly_view_count)
      .slice(0, trendingCount)
      .map((p) => p.id)
  )

  return { latestId, trendingIds }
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

/**
 * Client-side relevance search for /blog — deliberately not a server round
 * trip: this site's post count is small enough that filtering an
 * already-fetched list in the browser is both simpler and faster than a new
 * API route or a Postgres full-text index. A title match ranks well above a
 * body-text-only match rather than treating every field equally, so the most
 * relevant post — not just the first one alphabetically/by-date — leads.
 */
export function searchBlogPosts(posts: BlogPost[], rawQuery: string): BlogPost[] {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return posts

  return posts
    .map((post) => {
      const title = post.title.toLowerCase()
      const excerpt = (post.excerpt ?? '').toLowerCase()
      const tags = post.tags.join(' ').toLowerCase()
      const author = post.author_name.toLowerCase()
      const body = stripHtml(post.content).toLowerCase()

      let score = 0
      if (title.includes(query)) score += 10
      if (title.startsWith(query)) score += 5
      if (tags.includes(query)) score += 6
      if (excerpt.includes(query)) score += 4
      if (author.includes(query)) score += 3
      if (body.includes(query)) score += 1

      return { post, score }
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((result) => result.post)
}
