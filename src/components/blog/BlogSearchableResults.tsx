// src/components/blog/BlogSearchableResults.tsx
// Client Component — the searchable, paginated body of /blog, rendered once
// there's at least one post for the current tag filter (the "zero posts at
// all" empty state stays server-rendered in blog/page.tsx, so it still works
// with JS disabled). Additive on top of the existing tag-pill filter — this
// component receives whatever `posts` that filter already produced.
//
// Two independent browsing modes:
//  - Searching (query non-empty): a flat, relevance-ranked results grid over
//    every post passed in (ignores pagination entirely — see searchBlogPosts
//    in blogUtils.ts).
//  - Browsing (no query): the pinned/"Editor's Pick" post (if any) always
//    leads, on every page, outside the page count. Below it, an 8-per-page
//    grid: page 1 is curated (latest post, then the next 3 by view_count,
//    then everything else by date), page 2+ is just the remaining posts by
//    date — plain browsing once the front-loaded picks are used up.

'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Search, SearchX, X } from 'lucide-react'
import type { BlogPost } from '@/types/blog'
import { getPostBadgeKind, searchBlogPosts, type PostBadgeKind } from '@/lib/blogUtils'
import { FeaturedPostCard } from './FeaturedPostCard'
import { BlogCard } from './BlogCard'

const gold = {
  light: 'var(--gold-light)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
  metallic: 'var(--gold-metallic)',
}

const PAGE_SIZE = 8

function publishedTime(post: BlogPost): number {
  return new Date(post.published_at ?? post.created_at).getTime()
}

interface BlogSearchableResultsProps {
  posts: BlogPost[]
}

export function BlogSearchableResults({ posts }: BlogSearchableResultsProps) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const inputRef = useRef<HTMLInputElement>(null)
  const topRef = useRef<HTMLDivElement>(null)

  // A new tag filter or a new search should both land back on page 1. This
  // resets `page` during render (React's documented pattern for "adjusting
  // state when a prop changes") rather than in a useEffect — an effect would
  // still commit the stale page for one paint before correcting itself,
  // triggering an avoidable extra render.
  const [trackedPosts, setTrackedPosts] = useState(posts)
  const [trackedQuery, setTrackedQuery] = useState(query)
  if (posts !== trackedPosts || query !== trackedQuery) {
    setTrackedPosts(posts)
    setTrackedQuery(query)
    setPage(1)
  }

  // Press "/" anywhere on the page to jump into search — a small
  // power-user touch (same convention as GitHub/Linear/Stripe docs search),
  // skipped while any other input/textarea already has focus.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase()
      if (e.key === '/' && tag !== 'input' && tag !== 'textarea') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const isSearching = query.trim().length > 0
  const searchResults = useMemo(
    () => (isSearching ? searchBlogPosts(posts, query) : []),
    [posts, query, isSearching]
  )

  // Pinned post sticks above on every page, outside the paginated count —
  // and outside search too, so it doesn't compete with actual query matches.
  const pinnedPost = posts.find((p) => p.is_pinned)
  const browsablePosts = posts.filter((p) => !p.is_pinned)

  const latestPost = browsablePosts.slice().sort((a, b) => publishedTime(b) - publishedTime(a))[0]
  const afterLatest = browsablePosts.filter((p) => p.id !== latestPost?.id)
  // Trending = this month's views (monthly_view_count), not the lifetime
  // total — see getBadgeIds() in blogUtils.ts for the same rule.
  const trendingPosts = afterLatest
    .slice()
    .sort((a, b) => b.monthly_view_count - a.monthly_view_count)
    .slice(0, 3)
  const trendingIds = new Set(trendingPosts.map((p) => p.id))
  const restByDate = afterLatest
    .filter((p) => !trendingIds.has(p.id))
    .sort((a, b) => publishedTime(b) - publishedTime(a))

  const ordered = [latestPost, ...trendingPosts, ...restByDate].filter(
    (p): p is BlogPost => p !== undefined
  )

  function badgeFor(post: BlogPost): PostBadgeKind | null {
    return getPostBadgeKind(post, post.id === latestPost?.id, trendingIds.has(post.id))
  }

  const totalPages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = ordered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function goToPage(next: number) {
    setPage(Math.min(Math.max(1, next), totalPages))
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <div ref={topRef} className="mb-8 md:mb-10">
        <div className="relative mx-auto max-w-lg">
          <Search
            size={16}
            className="pointer-events-none absolute left-5 top-1/2 z-10 -translate-y-1/2 text-foreground/30"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stories, topics, or planning guides..."
            aria-label="Search the Journal"
            className="w-full rounded-full border bg-transparent py-3 pl-12 pr-10 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none transition-colors"
            style={{ borderColor: gold.border }}
          />
          <AnimatePresence>
            {query && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                type="button"
                onClick={() => {
                  setQuery('')
                  inputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-foreground/40 transition-colors hover:bg-foreground/5 hover:text-foreground"
              >
                <X size={14} />
              </motion.button>
            )}
          </AnimatePresence>
          {!query && (
            <kbd
              className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 py-0.5 text-[10px] text-foreground/30 sm:block"
              style={{ borderColor: gold.border }}
            >
              /
            </kbd>
          )}
        </div>

        <AnimatePresence mode="wait">
          {isSearching && (
            <motion.p
              key={searchResults.length}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 text-center text-xs text-foreground/40"
            >
              {searchResults.length === 0
                ? `No stories match "${query}"`
                : `${searchResults.length} ${searchResults.length === 1 ? 'story' : 'stories'} match "${query}"`}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        {isSearching ? (
          searchResults.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-4 py-16 text-center"
            >
              <div
                className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full"
                style={{ background: gold.glow }}
              >
                <SearchX size={24} className="text-foreground/30" />
              </div>
              <p className="font-light text-foreground/70">Nothing matches &ldquo;{query}&rdquo;</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-foreground/40">
                Try a shorter word, a different topic, or clear the search to browse everything.
              </p>
              <button
                onClick={() => setQuery('')}
                className="mt-5 text-[10px] font-bold uppercase tracking-widest"
                style={{ color: gold.light }}
              >
                Clear Search
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="search-grid"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:gap-x-6 xl:grid-cols-4"
            >
              {searchResults.map((post) => (
                <BlogCard key={post.id} post={post} badge={badgeFor(post)} />
              ))}
            </motion.div>
          )
        ) : (
          <motion.div
            key={`page-${safePage}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {pinnedPost && (
              <div className="mb-10 md:mb-14">
                <FeaturedPostCard post={pinnedPost} badge="pinned" />
              </div>
            )}

            {pageItems.length > 0 && (
              <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
                {pageItems.map((post) => (
                  <BlogCard key={post.id} post={post} badge={badgeFor(post)} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-1.5 md:mt-16">
                <button
                  type="button"
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage <= 1}
                  aria-label="Previous page"
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-foreground/5 disabled:opacity-30"
                  style={{ borderColor: gold.border }}
                >
                  <ChevronLeft size={15} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => goToPage(p)}
                    aria-label={`Page ${p}`}
                    aria-current={p === safePage ? 'page' : undefined}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xs transition-all ${
                      p === safePage
                        ? 'font-bold text-black'
                        : 'text-foreground/50 hover:bg-foreground/5'
                    }`}
                    style={p === safePage ? { background: gold.metallic } : undefined}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => goToPage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  aria-label="Next page"
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-foreground/5 disabled:opacity-30"
                  style={{ borderColor: gold.border }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
