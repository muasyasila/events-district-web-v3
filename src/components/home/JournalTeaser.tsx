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
import { ChevronLeft, ChevronRight, Clock, ImageOff, ArrowRight } from 'lucide-react'
import type { BlogPost } from '@/types/blog'
import { PostBadge } from '@/components/blog/PostBadge'

// Gold colors using CSS variables - consistent with other components
const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
}

// Section Label component - matches BrandStatement and EventShowcase
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="h-px w-8 flex-shrink-0" style={{ background: gold.metallic }} />
      <span className="text-[10px] uppercase tracking-[0.35em]" style={{ color: gold.light }}>
        {children}
      </span>
    </div>
  )
}

// Gold pill button - consistent with other pages
const goldPillButton =
  'inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest text-black transition-shadow duration-300'
const goldPillStyle = {
  background: gold.metallic,
  boxShadow: `0 4px 20px ${gold.shadow}`,
}

// Format date: "12 JUN, 2022"
function formatDate(dateString: string | null): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  const day = date.getDate()
  const month = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
  const year = date.getFullYear()
  return `${day} ${month}, ${year}`
}

/** Shared cover-image treatment with ImageOff fallback */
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
    <div className={`relative overflow-hidden bg-foreground/5 rounded-lg ${className}`}>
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

// Card width + gap for marquee
const MARQUEE_ITEM_STEP = 250 + 32

export function JournalTeaser({ posts }: { posts: BlogPost[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-10%' })
  const trackRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(false)
  const wasDraggedRef = useRef(false)
  const resumeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [hero, ...rest] = posts

  // Trending: next 3 posts by highest monthly views
  const trendingPosts = rest
    .slice()
    .sort((a, b) => b.monthly_view_count - a.monthly_view_count)
    .slice(0, 3)

  // Latest Posts: next 2 posts by most-recent published_at
  const afterTrending = rest.filter((p) => !trendingPosts.some((t) => t.id === p.id))
  const latestPosts = afterTrending
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.published_at ?? a.created_at).getTime()
      const bTime = new Date(b.published_at ?? b.created_at).getTime()
      return bTime - aTime
    })
    .slice(0, 2)

  // Other Posts marquee
  const leftover = afterTrending.filter((p) => !latestPosts.some((l) => l.id === p.id))
  const otherPosts = leftover.length > 0 ? leftover : rest
  const marqueeItems = otherPosts.length > 0 ? [...otherPosts, ...otherPosts] : []

  const hasTrending = trendingPosts.length > 0
  const hasLatest = latestPosts.length > 0
  const showTwoColSection = hasTrending || hasLatest

  // Auto-scroll marquee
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

  // Loop bounds correction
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
      track.scrollBy({ left: direction * MARQUEE_ITEM_STEP, behavior: 'smooth' })
      scheduleMarqueeResume()
    },
    [pauseMarquee, scheduleMarqueeResume]
  )

  // Mouse drag for desktop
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
    <section ref={ref} className="relative overflow-hidden py-16 md:py-24 bg-background">
      {/* Soft decorative gold glows - matching EventShowcase and ContactAtelier */}
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full"
        style={{ background: 'radial-gradient(circle, var(--gold-glow) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full"
        style={{ background: 'radial-gradient(circle, var(--gold-glow) 0%, transparent 70%)' }}
      />

      <div className="container relative z-10 mx-auto flex flex-col gap-12 px-4 md:gap-16 md:px-6">
        {/* Header with SectionLabel - matching BrandStatement style but with a cleaner subtitle */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
        >
          <SectionLabel>Our Journal</SectionLabel>
          <div className="grid md:grid-cols-2 gap-6 items-end">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-light leading-[1.08] text-foreground">
              Stories &{' '}
              <span
                className="italic font-normal bg-clip-text text-transparent"
                style={{ backgroundImage: 'var(--gold-metallic)', WebkitBackgroundClip: 'text' }}
              >
                inspiration.
              </span>
            </h2>
            <div className="space-y-2">
              <p className="text-foreground/55 text-base md:text-lg leading-relaxed max-w-md">
                Expert insights, design ideas, and the stories behind our most memorable events.
              </p>
              <div className="flex items-center gap-4">
                <div className="h-px flex-1" style={{ background: gold.border }} />
                <span className="text-[10px] uppercase tracking-[0.2em] text-foreground/30 whitespace-nowrap">
                  From the blog
                </span>
                <div className="h-px flex-1" style={{ background: gold.border }} />
              </div>
            </div>
          </div>
        </motion.div>

        {/* 2. Pinned post hero - styled like EventShowcase cards */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.19, 1, 0.22, 1] }}
          className="grid grid-cols-1 items-center gap-8 md:grid-cols-2"
        >
          <div className="order-2 flex flex-col gap-4 md:order-1 md:pr-12">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-foreground/50">
              <Clock size={16} style={{ color: gold.light }} />
              <span>{formatDate(hero.published_at)}</span>
              {hero.is_pinned && (
                <span
                  className="ml-2 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-black"
                  style={{ background: gold.metallic }}
                >
                  Featured
                </span>
              )}
            </div>

            <Link href={`/blog/${hero.slug}`} className="group">
              <h3 className="text-3xl font-light text-foreground transition-colors group-hover:text-[var(--gold-light)] md:text-4xl">
                {hero.title}
              </h3>
            </Link>

            {hero.excerpt && (
              <p className="text-sm text-foreground/60 line-clamp-3 md:text-base">{hero.excerpt}</p>
            )}

            <div className="mt-2">
              <Link href={`/blog/${hero.slug}`} className={goldPillButton} style={goldPillStyle}>
                Read More
                <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          <Link href={`/blog/${hero.slug}`} className="order-1 block md:order-2 group">
            <div
              className="relative overflow-hidden rounded-xl aspect-video w-full shadow-lg transition-shadow duration-300 hover:shadow-xl"
              style={{ boxShadow: `0 8px 32px ${gold.shadow}` }}
            >
              <PostThumb
                post={hero}
                className="aspect-video w-full rounded-xl"
                sizes="(min-width: 768px) 50vw, 100vw"
                iconSize={32}
                showPinnedBadge
              />
              <div className="absolute inset-0 rounded-xl border border-transparent group-hover:border-amber-500/50 transition-all duration-500" />
            </div>
          </Link>
        </motion.div>

        {/* 3. Trending + Latest Posts - styled like EventShowcase grid */}
        {showTwoColSection && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={`grid gap-8 ${hasTrending && hasLatest ? 'md:grid-cols-2' : 'grid-cols-1'}`}
          >
            {/* Trending */}
            {hasTrending && (
              <div className="flex flex-col gap-6">
                <div className="flex items-center gap-3">
                  <div className="h-px w-6 flex-shrink-0" style={{ background: gold.metallic }} />
                  <h3
                    className="text-xs uppercase tracking-[0.3em] font-light"
                    style={{ color: gold.light }}
                  >
                    Trending
                  </h3>
                </div>
                <div className="flex flex-col gap-4">
                  {trendingPosts.map((post, index) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="group flex gap-4 p-3 rounded-lg transition-all duration-300 hover:bg-foreground/5"
                    >
                      <div className="relative flex-shrink-0">
                        <PostThumb
                          post={post}
                          className="aspect-video w-28 sm:w-32 rounded-lg"
                          sizes="128px"
                        />
                        <span
                          className="absolute -top-1 -left-1 w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center text-black"
                          style={{ background: gold.metallic }}
                        >
                          {index + 1}
                        </span>
                      </div>
                      <div className="flex flex-col justify-center">
                        {post.tags[0] && (
                          <span
                            className="mb-1 text-[10px] font-bold uppercase tracking-widest"
                            style={{ color: gold.light }}
                          >
                            {post.tags[0]}
                          </span>
                        )}
                        <h4 className="text-sm font-light leading-snug text-foreground transition-colors group-hover:text-[var(--gold-light)] md:text-base">
                          {post.title}
                        </h4>
                        <span className="text-[10px] text-foreground/40 mt-1">
                          {formatDate(post.published_at)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Latest Posts - styled like EventShowcase card */}
            {hasLatest && (
              <div
                className="flex flex-col gap-4 rounded-xl p-6"
                style={{ background: 'rgba(255, 255, 255, 0.03)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="h-px w-6 flex-shrink-0" style={{ background: gold.metallic }} />
                  <h3
                    className="text-xs uppercase tracking-[0.3em] font-light"
                    style={{ color: gold.light }}
                  >
                    Latest Posts
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {latestPosts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="group flex flex-col gap-2"
                    >
                      <div
                        className="relative overflow-hidden rounded-lg aspect-video w-full shadow-md transition-shadow duration-300 hover:shadow-lg"
                        style={{ boxShadow: `0 4px 16px ${gold.shadow}` }}
                      >
                        <PostThumb
                          post={post}
                          className="aspect-video w-full rounded-lg"
                          sizes="(min-width: 768px) 20vw, 40vw"
                        />
                        <div className="absolute inset-0 rounded-lg border border-transparent group-hover:border-amber-500/30 transition-all duration-500" />
                      </div>
                      <h4 className="text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-[var(--gold-light)]">
                        {post.title}
                      </h4>
                      <div className="flex items-center gap-1.5 text-[10px] text-foreground/50">
                        <Clock size={12} style={{ color: gold.light }} />
                        <span>{formatDate(post.published_at)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* 4. Other Posts - auto-scrolling marquee */}
        {otherPosts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="relative flex flex-col gap-6 overflow-hidden border-t pt-8 md:pt-10"
            style={{ borderColor: gold.border }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-px w-6 flex-shrink-0" style={{ background: gold.metallic }} />
                <h3
                  className="text-xs uppercase tracking-[0.3em] font-light"
                  style={{ color: gold.light }}
                >
                  More Stories
                </h3>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => scrollMarquee(-1)}
                  aria-label="Previous stories"
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 hover:bg-foreground/5"
                  style={{ borderColor: gold.border }}
                >
                  <ChevronLeft size={16} className="text-foreground/50" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollMarquee(1)}
                  aria-label="Next stories"
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 hover:bg-foreground/5"
                  style={{ borderColor: gold.border }}
                >
                  <ChevronRight size={16} className="text-foreground/50" />
                </button>
              </div>
            </div>

            <div
              ref={trackRef}
              className="hide-scrollbar relative flex w-full cursor-grab gap-8 overflow-x-auto pb-4 pt-2"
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
                    <div
                      className="relative overflow-hidden rounded-lg shadow-md transition-shadow duration-300 hover:shadow-lg"
                      style={{ boxShadow: `0 4px 16px ${gold.shadow}` }}
                    >
                      <PostThumb
                        post={post}
                        className="h-[160px] w-full rounded-lg"
                        sizes="250px"
                      />
                      <div className="absolute inset-0 rounded-lg border border-transparent group-hover:border-amber-500/30 transition-all duration-500" />
                    </div>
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
                      <span className="text-[10px] text-foreground/40">
                        {formatDate(post.published_at)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-2 flex justify-center">
              <Link href="/blog" className={goldPillButton} style={goldPillStyle}>
                View All Posts
                <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
