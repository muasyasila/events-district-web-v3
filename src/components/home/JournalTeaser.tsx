// src/components/home/JournalTeaser.tsx
// Client Component — the homepage "Our Blog" section. Receives already-
// fetched, already-published posts from page.tsx (server component), per
// the public-site service-layer invariant — no Supabase access happens here.
//
// Structure mirrors a hand-designed mockup supplied by the business owner
// verbatim (only recolored/re-fonted to this site's tokens and re-iconed to
// lucide-react) — do not restructure without checking with the business
// owner first:
//  1. Header — plain "Our Blog" title (no eyebrow label, no top-right link;
//     the mockup's header is a single title line only).
//  2. Pinned-post hero — a two-column spotlight for `posts[0]`, which is
//     always the pinned post when one exists (getBlogPosts() orders pinned
//     first) or simply the latest post otherwise — no separate lookup needed.
//     Shows only a date row (no reading time, no tags) above the title.
//  3. A two-column row: "Trending" (a vertical list of the next 3 posts by
//     view_count — not a card grid) and "Latest Posts" (a highlighted panel
//     containing a 2-card grid of the next 2 posts by published_at).
//  4. "Other Posts" — an auto-scrolling marquee (pure CSS, pause-on-hover)
//     of everything left over, with a "View More" link to /blog underneath.
//     The list is rendered twice back-to-back and animated from
//     translateX(0) to translateX(-50%) so the loop is seamless regardless
//     of how many posts there are (see .marquee-track in globals.css).

'use client'

import { useCallback, useEffect, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Clock, ImageOff } from 'lucide-react'
import type { BlogPost } from '@/types/blog'
import { PostBadge } from '@/components/blog/PostBadge'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
  shadow: 'var(--gold-shadow)',
}

// Matches the mockup's own date style exactly: "12 JUN, 2022".
function formatDate(dateString: string | null): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  const day = date.getDate()
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
  const year = date.getFullYear()
  return `${day} ${month}, ${year}`
}

const goldPillButton =
  'inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest text-black'
const goldPillStyle = { background: gold.metallic, boxShadow: `0 4px 20px ${gold.shadow}` }

/** Shared cover-image treatment (with the site's real ImageOff fallback, never a stock image) for every slot below. */
function PostThumb({
  post,
  className,
  sizes,
  iconSize = 20,
  showPinnedBadge = false,
}: {
  post: BlogPost
  className: string
  sizes: string
  iconSize?: number
  showPinnedBadge?: boolean
}) {
  return (
    <div className={`relative overflow-hidden bg-foreground/5 ${className}`}>
      {post.cover_image_url ? (
        <Image
          src={post.cover_image_url}
          alt={post.cover_image_alt || post.title}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <ImageOff size={iconSize} className="text-foreground/20" />
        </div>
      )}
      {showPinnedBadge && post.is_pinned && (
        <PostBadge kind="pinned" className="absolute left-3 top-3" />
      )}
    </div>
  )
}

// Card width (w-[250px]) + gap (gap-8 = 32px) — matches the marquee items
// below exactly, so an arrow click / one auto-scroll "tick" always lands
// cleanly on a card boundary.
const MARQUEE_ITEM_STEP = 250 + 32

export function JournalTeaser({ posts }: { posts: BlogPost[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-10%' })
  const trackRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(false)
  const wasDraggedRef = useRef(false)
  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [hero, ...rest] = posts

  // Trending: next 3 posts by highest views *this month*, excluding the
  // hero — see getBadgeIds() in blogUtils.ts for the same rule applied to
  // the /blog listing's own Trending badge.
  const trendingPosts = rest
    .slice()
    .sort((a, b) => b.monthly_view_count - a.monthly_view_count)
    .slice(0, 3)

  // Latest Posts: next 2 posts by most-recent published_at, excluding hero + trending.
  const afterTrending = rest.filter((p) => !trendingPosts.some((t) => t.id === p.id))
  const latestPosts = afterTrending
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.published_at ?? a.created_at).getTime()
      const bTime = new Date(b.published_at ?? b.created_at).getTime()
      return bTime - aTime
    })
    .slice(0, 2)

  // Other Posts marquee: everything else, excluding hero + trending + latest.
  // On a small blog (like this one right now) that can leave nothing over —
  // Trending(3) + Latest(2) alone can account for every non-hero post. Rather
  // than hide the whole section (and its "View More" button) in that case,
  // fall back to reusing whatever's already shown above so the marquee — and
  // the CTA beneath it — are always there once there's more than just the hero.
  const leftover = afterTrending.filter((p) => !latestPosts.some((l) => l.id === p.id))
  const otherPosts = leftover.length > 0 ? leftover : rest
  const marqueeItems = otherPosts.length > 0 ? [...otherPosts, ...otherPosts] : []

  const hasTrending = trendingPosts.length > 0
  const hasLatest = latestPosts.length > 0
  const showTwoColSection = hasTrending || hasLatest

  // Auto-scroll the marquee via a real native scroll position (scrollLeft)
  // rather than a CSS transform animation — a native `overflow-x-auto`
  // container gets touch swipe for free from the browser, and lets the arrow
  // buttons and the auto-scroll share one source of truth (scrollLeft)
  // instead of fighting a separate CSS `@keyframes` animation.
  useEffect(() => {
    const track = trackRef.current
    if (!track || marqueeItems.length === 0) return

    const SPEED_PX_PER_FRAME = 0.6

    let frameId: number
    function tick() {
      if (track && !pausedRef.current) {
        track.scrollLeft += SPEED_PX_PER_FRAME
      }
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [marqueeItems.length])

  // Keeps the loop seamless ("chain" back from last to first) no matter what
  // moved scrollLeft — the autoplay tick above, an arrow click's scrollBy, or
  // a manual drag/swipe. A single `scroll`-event listener is the one place
  // that corrects the position, instead of each interaction needing its own
  // wrap-around logic (which previously only covered the autoplay tick, so
  // scrolling/dragging far enough via the arrows or a swipe could run off
  // the end of the doubled list and just stop instead of looping).
  useEffect(() => {
    const track = trackRef.current
    if (!track || marqueeItems.length === 0) return

    function correctLoopBounds() {
      const halfWidth = track!.scrollWidth / 2
      if (track!.scrollLeft >= halfWidth) {
        track!.scrollLeft -= halfWidth
      } else if (track!.scrollLeft < 0) {
        track!.scrollLeft += halfWidth
      }
    }
    track.addEventListener('scroll', correctLoopBounds)
    return () => track.removeEventListener('scroll', correctLoopBounds)
  }, [marqueeItems.length])

  const pauseMarquee = useCallback(() => {
    pausedRef.current = true
    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current)
  }, [])

  const scheduleMarqueeResume = useCallback((delayMs = 2500) => {
    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current)
    resumeTimeoutRef.current = setTimeout(() => {
      pausedRef.current = false
    }, delayMs)
  }, [])

  const scrollMarquee = useCallback(
    (direction: 1 | -1) => {
      const track = trackRef.current
      if (!track) return
      pauseMarquee()
      // Loop wrap-around (both directions) is handled by the `scroll`
      // listener above, so this just has to move — no bounds math here.
      track.scrollBy({ left: direction * MARQUEE_ITEM_STEP, behavior: 'smooth' })
      scheduleMarqueeResume()
    },
    [pauseMarquee, scheduleMarqueeResume]
  )

  // `overflow-x-auto` gives real touch-swipe scrolling for free on an actual
  // touchscreen, but desktop browsers don't turn a mouse drag into a scroll
  // on their own — this adds that click-and-drag behavior manually so the
  // carousel is swipeable with a mouse too, not just touch.
  const handleDragStart = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const track = trackRef.current
      if (!track) return
      pauseMarquee()
      const startX = e.pageX
      const startScrollLeft = track.scrollLeft
      wasDraggedRef.current = false
      track.style.cursor = 'grabbing'

      function onMove(moveEvent: MouseEvent) {
        moveEvent.preventDefault()
        const dx = moveEvent.pageX - startX
        // A real drag, not just a click — suppress the card's link
        // navigation on mouseup so dragging doesn't accidentally open a post.
        if (Math.abs(dx) > 5) wasDraggedRef.current = true
        track!.scrollLeft = startScrollLeft - dx
      }
      function onUp() {
        track!.style.cursor = ''
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
        scheduleMarqueeResume()
      }
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [pauseMarquee, scheduleMarqueeResume]
  )

  if (posts.length === 0) return null

  return (
    <section ref={ref} className="relative overflow-hidden py-16 md:py-24">
      {/* Soft decorative gold glows, matching EventShowcase/ContactAtelier's
          corner-blob treatment, so this section doesn't read as visually
          disconnected from its neighbors. */}
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full"
        style={{ background: 'radial-gradient(circle, var(--gold-glow) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full"
        style={{ background: 'radial-gradient(circle, var(--gold-glow) 0%, transparent 70%)' }}
      />

      <div className="container relative z-10 mx-auto flex flex-col gap-12 px-4 md:gap-16 md:px-6">
        {/* 1 + 2. Header + pinned hero, grouped with a tighter gap between
            them than the gap separating this block from the sections below. */}
        <div className="flex flex-col gap-4 md:gap-6">
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="text-2xl font-light text-foreground md:text-3xl"
          >
            Our Blog
          </motion.h2>

          <motion.section
            initial={{ opacity: 0, y: 24 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.19, 1, 0.22, 1] }}
            className="grid grid-cols-1 items-center gap-8 md:grid-cols-2"
          >
            <div className="order-2 flex flex-col gap-4 md:order-1 md:pr-12">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-foreground/50">
                <Clock size={16} style={{ color: gold.light }} />
                <span>{formatDate(hero.published_at)}</span>
              </div>

              <Link href={`/blog/${hero.slug}`}>
                <h3 className="text-3xl font-light text-foreground transition-colors hover:text-[var(--gold-light)] md:text-4xl">
                  {hero.title}
                </h3>
              </Link>

              {hero.excerpt && (
                <p className="text-sm text-foreground/60 line-clamp-3 md:text-base">
                  {hero.excerpt}
                </p>
              )}

              <div className="mt-4">
                <Link href={`/blog/${hero.slug}`} className={goldPillButton} style={goldPillStyle}>
                  Read More
                </Link>
              </div>
            </div>

            <Link href={`/blog/${hero.slug}`} className="order-1 block md:order-2">
              <PostThumb
                post={hero}
                className="aspect-video w-full rounded-xl"
                sizes="(min-width: 768px) 50vw, 100vw"
                iconSize={32}
                showPinnedBadge
              />
            </Link>
          </motion.section>
        </div>

        {/* 3. Trending + Latest Posts */}
        {showTwoColSection && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={`grid gap-8 ${hasTrending && hasLatest ? 'md:grid-cols-2' : 'grid-cols-1'}`}
          >
            {hasTrending && (
              <div className="flex flex-col gap-6">
                <h2
                  className="border-b pb-2 text-xl font-light text-foreground md:text-2xl"
                  style={{ borderColor: gold.border }}
                >
                  Trending
                </h2>
                <div className="flex flex-col gap-5">
                  {trendingPosts.map((post) => (
                    <Link key={post.id} href={`/blog/${post.slug}`} className="group flex gap-4">
                      <PostThumb
                        post={post}
                        className="aspect-video w-32 flex-shrink-0 rounded-lg"
                        sizes="128px"
                      />
                      <div className="flex flex-col justify-center">
                        {post.tags[0] && (
                          <span
                            className="mb-1 text-[10px] font-bold uppercase tracking-widest"
                            style={{ color: gold.light }}
                          >
                            {post.tags[0]}
                          </span>
                        )}
                        <h3 className="text-base font-light leading-tight text-foreground transition-colors group-hover:text-[var(--gold-light)] md:text-lg">
                          {post.title}
                        </h3>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {hasLatest && (
              <div className="flex flex-col gap-4 rounded-xl bg-foreground/5 p-6">
                <h2 className="mb-1 text-xl font-light text-foreground md:text-2xl">
                  Latest Posts
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  {latestPosts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="group flex flex-col gap-2"
                    >
                      <PostThumb
                        post={post}
                        className="aspect-video w-full rounded-lg"
                        sizes="(min-width: 768px) 20vw, 40vw"
                      />
                      <h4 className="text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-[var(--gold-light)]">
                        {post.title}
                      </h4>
                      <div className="flex items-center gap-1.5 text-[11px] text-foreground/50">
                        <Clock size={14} style={{ color: gold.light }} />
                        <span>{formatDate(post.published_at)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        )}

        {/* 4. Other Posts — auto-scrolling marquee, pauses on hover. */}
        {otherPosts.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="relative flex flex-col gap-6 overflow-hidden border-t pt-8 md:pt-10"
            style={{ borderColor: gold.border }}
          >
            <div className="flex items-end justify-between">
              <h2 className="text-xl font-light text-foreground md:text-2xl">Other Posts</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => scrollMarquee(-1)}
                  aria-label="Previous stories"
                  className="flex h-10 w-10 items-center justify-center rounded-full border text-foreground/50 transition-colors hover:bg-foreground/5"
                  style={{ borderColor: gold.border }}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollMarquee(1)}
                  aria-label="Next stories"
                  className="flex h-10 w-10 items-center justify-center rounded-full border text-foreground/50 transition-colors hover:bg-foreground/5"
                  style={{ borderColor: gold.border }}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div
              ref={trackRef}
              className="hide-scrollbar relative flex w-full cursor-grab gap-8 overflow-x-auto pb-6 pt-2"
              // Belt-and-suspenders on top of the .hide-scrollbar CSS class
              // (which covers Chrome/Safari/Edge via ::-webkit-scrollbar and
              // Firefox via scrollbar-width) — setting it inline too means
              // it can't be dropped by a stale cache or a specificity clash.
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              onMouseEnter={pauseMarquee}
              onMouseLeave={() => {
                pausedRef.current = false
              }}
              onMouseDown={handleDragStart}
              onClickCapture={(e) => {
                if (wasDraggedRef.current) {
                  e.preventDefault()
                  e.stopPropagation()
                  wasDraggedRef.current = false
                }
              }}
              onTouchStart={pauseMarquee}
              onTouchEnd={() => scheduleMarqueeResume()}
            >
              <div className="flex w-max gap-8">
                {marqueeItems.map((post, i) => (
                  <Link
                    key={`${post.id}-${i}`}
                    href={`/blog/${post.slug}`}
                    className="group flex w-[250px] flex-shrink-0 flex-col gap-3"
                  >
                    <PostThumb post={post} className="h-[160px] w-full rounded-lg" sizes="250px" />
                    <div className="flex flex-col gap-1">
                      {post.tags[0] && (
                        <span
                          className="text-[10px] font-bold uppercase tracking-widest"
                          style={{ color: gold.light }}
                        >
                          {post.tags[0]}
                        </span>
                      )}
                      <h4 className="text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-[var(--gold-light)]">
                        {post.title}
                      </h4>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-4 flex justify-center">
              <Link href="/blog" className={goldPillButton} style={goldPillStyle}>
                View More
              </Link>
            </div>
          </motion.section>
        )}
      </div>
    </section>
  )
}
