// src/components/blog/ContinueReadingCarousel.tsx
// Client Component - the section at the bottom of a post that used to be a
// static tag-related grid is now, when the visitor actually has reading
// history in this browser, a swipeable strip of what they've read before
// ("Pick Up Where You Left Off"). First-time visitors with no history yet
// fall back to the original tag-related suggestions ("More from the
// Journal") so the section is never empty. Native `overflow-x-auto` gives
// touch swipe for free (same technique as the homepage's "Other Posts"
// carousel); mouse click-and-drag and the two arrow buttons are added on
// top for desktop, matching that same established pattern.

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { BlogPost } from '@/types/blog'
import { getReadHistory, type ReadHistoryItem } from '@/lib/readingHistory'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { BlogCard } from './BlogCard'

const gold = {
  light: 'var(--gold-light)',
  border: 'var(--gold-border)',
}

// Card width (w-[260px]) + gap (gap-5 = 20px) - matches the cards rendered
// below exactly, so an arrow click always lands cleanly on a card boundary.
const CARD_STEP = 260 + 20

// BlogCard only ever reads title/slug/cover_image_url/tags/published_at -
// the reading-history entries only carry those fields, so the rest are safe,
// never-rendered stand-ins rather than a second "history post" type.
function toDisplayPost(item: ReadHistoryItem): BlogPost {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    excerpt: null,
    content: '',
    cover_image_url: item.cover_image_url,
    status: 'published',
    published_at: item.published_at,
    author_name: '',
    meta_title: null,
    meta_description: null,
    tags: item.tags,
    view_count: 0,
    is_pinned: false,
    sort_order: null,
    tldr: null,
    monthly_view_count: 0,
    monthly_view_month: null,
    cover_image_alt: null,
    author_role: null,
    author_photo_url: null,
    cta_label: null,
    cta_href: null,
    created_at: item.published_at ?? new Date(0).toISOString(),
    updated_at: item.published_at ?? new Date(0).toISOString(),
  }
}

interface ContinueReadingCarouselProps {
  currentPostId: number
  fallbackPosts: BlogPost[]
}

export function ContinueReadingCarousel({
  currentPostId,
  fallbackPosts,
}: ContinueReadingCarouselProps) {
  // null until the post-mount localStorage read resolves, so server and
  // first client render agree (both show nothing) and there's no hydration
  // mismatch - this is personalized, browser-local data the server can
  // never know about.
  const [history, setHistory] = useState<ReadHistoryItem[] | null>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const wasDraggedRef = useRef(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a browser-only value (localStorage) that isn't available during SSR
    setHistory(getReadHistory(currentPostId))
  }, [currentPostId])

  const scrollByStep = useCallback((direction: 1 | -1) => {
    trackRef.current?.scrollBy({ left: direction * CARD_STEP, behavior: 'smooth' })
  }, [])

  // Desktop click-and-drag - `overflow-x-auto` already gives real touch
  // swipe for free on an actual touchscreen, but a mouse drag needs this
  // wired manually (browsers don't turn mouse drag into scroll on their own).
  const handleDragStart = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current
    if (!track) return
    const startX = e.pageX
    const startScrollLeft = track.scrollLeft
    wasDraggedRef.current = false
    track.style.cursor = 'grabbing'

    function onMove(moveEvent: MouseEvent) {
      moveEvent.preventDefault()
      const dx = moveEvent.pageX - startX
      // A real drag, not just a click - suppress the card's link navigation
      // on mouseup so dragging doesn't accidentally open a post.
      if (Math.abs(dx) > 5) wasDraggedRef.current = true
      track!.scrollLeft = startScrollLeft - dx
    }
    function onUp() {
      track!.style.cursor = ''
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [])

  if (history === null) return null

  const hasHistory = history.length > 0
  const posts = hasHistory ? history.map(toDisplayPost) : fallbackPosts
  if (posts.length === 0) return null

  const showArrows = posts.length > 3

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="mb-6">
            <SectionLabel>{hasHistory ? 'Continue Reading' : 'More To Explore'}</SectionLabel>
          </div>
          <h2 className="text-2xl md:text-3xl font-light text-foreground">
            {hasHistory ? 'Pick Up Where You Left Off' : 'More from the Journal'}
          </h2>
        </div>
        {showArrows && (
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              aria-label="Previous"
              className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => scrollByStep(1)}
              aria-label="Next"
              className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        className="hide-scrollbar flex cursor-grab gap-5 overflow-x-auto pb-2 md:gap-6"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        onMouseDown={handleDragStart}
        onClickCapture={(e) => {
          if (wasDraggedRef.current) {
            e.preventDefault()
            e.stopPropagation()
            wasDraggedRef.current = false
          }
        }}
      >
        {posts.map((post) => (
          <div key={post.id} className="w-[260px] shrink-0">
            <BlogCard post={post} />
          </div>
        ))}
      </div>
    </>
  )
}
