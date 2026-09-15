// src/lib/readingHistory.ts
// Client-side-only "recently read" tracking for the public blog. There's no
// customer accounts/auth on this site (see AGENTS.md - Events District is
// not a multi-tenant product with visitor logins), so per-visitor reading
// history is necessarily anonymous and local to their own browser -
// localStorage, not a server table. Never imported from a Server Component.

import type { BlogPost } from '@/types/blog'

const STORAGE_KEY = 'ed_recent_reads'
const MAX_ITEMS = 12

export interface ReadHistoryItem {
  id: number
  slug: string
  title: string
  cover_image_url: string | null
  published_at: string | null
  tags: string[]
}

function readAll(): ReadHistoryItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** Records a post as read - most-recent-first, deduped, capped at MAX_ITEMS. */
export function recordRead(item: ReadHistoryItem): void {
  if (typeof window === 'undefined') return
  try {
    const existing = readAll().filter((entry) => entry.id !== item.id)
    const next = [item, ...existing].slice(0, MAX_ITEMS)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage can fail (private browsing, quota) - reading history is a
    // nice-to-have widget, never worth throwing over.
  }
}

/** Everything read before, excluding the post currently being viewed. */
export function getReadHistory(excludeId?: number): ReadHistoryItem[] {
  return readAll().filter((entry) => entry.id !== excludeId)
}

function recency(post: BlogPost): number {
  return new Date(post.published_at ?? post.created_at).getTime()
}

/**
 * Personalized "Recommended" picks - built from this visitor's own reading
 * history, not generic tag-overlap with whatever post they happen to be on.
 * Tags from more-recently-read posts count for more (recency-weighted), a
 * post already in the history is never suggested again, and once the
 * visitor's known interests are exhausted, remaining slots are filled from
 * topics they haven't touched yet (ranked by this-month popularity) instead
 * of repeating the same tags or returning an empty widget. Returns `[]` for
 * a visitor with no history yet - callers should fall back to a tag-overlap
 * suggestion in that case, same as ContinueReadingCarousel does for "Continue
 * Reading."
 */
export function getPersonalizedRecommendations(
  allPosts: BlogPost[],
  excludeId: number,
  limit = 3
): BlogPost[] {
  const history = getReadHistory(excludeId)
  if (history.length === 0) return []

  const readIds = new Set(history.map((item) => item.id))
  const tagWeights = new Map<string, number>()
  history.forEach((item, index) => {
    const weight = history.length - index // most-recently-read counts for more
    item.tags.forEach((tag) => {
      tagWeights.set(tag, (tagWeights.get(tag) ?? 0) + weight)
    })
  })

  function tagScore(post: BlogPost): number {
    return post.tags.reduce((sum, tag) => sum + (tagWeights.get(tag) ?? 0), 0)
  }

  const candidates = allPosts.filter((post) => post.id !== excludeId && !readIds.has(post.id))

  const matched = candidates
    .filter((post) => tagScore(post) > 0)
    .sort((a, b) => tagScore(b) - tagScore(a) || recency(b) - recency(a))
    .slice(0, limit)

  if (matched.length >= limit) return matched

  // Interest exhausted - introduce something new rather than repeat or come
  // up short. Ranked by this month's popularity so a "new topic" pick is
  // still a strong one, not an arbitrary one.
  const matchedIds = new Set(matched.map((post) => post.id))
  const newTopics = candidates
    .filter((post) => !matchedIds.has(post.id) && tagScore(post) === 0)
    .sort((a, b) => b.monthly_view_count - a.monthly_view_count || recency(b) - recency(a))

  return [...matched, ...newTopics.slice(0, limit - matched.length)]
}
