// src/app/blog/page.tsx
// Server Component - public blog index. Data via `getBlogPosts()`
// (src/lib/data.ts), per the service-layer invariant for public-site pages.

import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, BookOpen, Clock, TrendingUp } from 'lucide-react'
import { getBlogPosts } from '@/lib/data'
import { BlogSearchableResults } from '@/components/blog/BlogSearchableResults'
import { TagPills } from '@/components/blog/TagPills'
import { SectionLabel } from '@/components/ui/SectionLabel'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
}

export const metadata: Metadata = {
  title: 'Blogs',
  description:
    'Event design inspiration, planning guides, and behind-the-scenes stories from every celebration Events District composes in Nairobi.',
  alternates: { canonical: 'https://www.eventsdistrict.co.ke/blog' },
  openGraph: {
    type: 'website',
    title: 'Blogs | Events District',
    description:
      'Event design inspiration, planning guides, and behind-the-scenes stories from Events District.',
    url: 'https://www.eventsdistrict.co.ke/blog',
  },
}

interface BlogIndexPageProps {
  searchParams: Promise<{ tag?: string }>
}

export default async function BlogIndexPage({ searchParams }: BlogIndexPageProps) {
  const { tag } = await searchParams

  // Always fetch the full unfiltered list once, so the tag pills can show
  // every tag in use - not just the ones present in the current filter.
  // Guarded (unlike a plain await) so a transient DB/schema issue degrades to
  // an empty listing instead of a hard 500 on the entire public blog.
  let allPosts: Awaited<ReturnType<typeof getBlogPosts>> = []
  try {
    allPosts = await getBlogPosts()
  } catch (error) {
    console.error('[Blog] Failed to fetch posts:', error)
  }

  let posts = allPosts
  if (tag) {
    try {
      posts = await getBlogPosts(tag)
    } catch (error) {
      console.error('[Blog] Failed to fetch posts for tag:', tag, error)
      posts = []
    }
  }

  const tagCounts = new Map<string, number>()
  for (const post of allPosts) {
    for (const tag of post.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([tag]) => tag)
  const featuredPosts = [...posts]
    .sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return Number(b.is_pinned) - Number(a.is_pinned)
      const aTime = new Date(a.published_at ?? a.created_at).getTime()
      const bTime = new Date(b.published_at ?? b.created_at).getTime()
      return bTime - aTime
    })
    .slice(0, 4)

  return (
    <main className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      <section className="pt-16 pb-10 md:pt-24 md:pb-14">
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 text-center">
          <div className="flex justify-center mb-5">
            <SectionLabel>Blogs</SectionLabel>
          </div>
          <h1 className="text-3xl md:text-5xl font-light text-foreground mb-3">
            Stories from every{' '}
            <span className="italic" style={{ color: gold.light }}>
              composition
            </span>
          </h1>
          <p className="text-foreground/60 text-sm md:text-base max-w-2xl mx-auto">
            Planning guides, design inspiration, and behind-the-scenes moments from every event we
            compose.
          </p>
        </div>
      </section>

      {featuredPosts.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-8 md:pb-10">
          <div className="mb-4 flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-foreground/50">
            <TrendingUp size={12} />
            Featured reading
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_0.9fr]">
            <Link
              href={`/blog/${featuredPosts[0].slug}`}
              className="group block overflow-hidden rounded-3xl border transition-transform hover:-translate-y-0.5"
              style={{ borderColor: gold.metallic }}
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                {featuredPosts[0].cover_image_url && (
                  <Image
                    src={featuredPosts[0].cover_image_url}
                    alt={featuredPosts[0].title}
                    fill
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5 md:p-6">
                  <div className="mb-2 flex flex-wrap gap-1.5 sm:mb-3 sm:gap-2">
                    {featuredPosts[0].tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-white/30 bg-white/10 px-1.5 py-0.5 text-[8px] uppercase tracking-[0.12em] text-white sm:px-2 sm:py-1 sm:text-[9px] sm:tracking-[0.18em]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <h2 className="line-clamp-3 max-w-xl text-lg font-light leading-tight text-white sm:text-2xl md:text-4xl">
                    {featuredPosts[0].title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] uppercase tracking-[0.12em] text-white/70 sm:mt-4 sm:gap-x-3 sm:text-[10px] sm:tracking-[0.2em]">
                    <span className="max-w-full truncate">{featuredPosts[0].author_name}</span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={11} />
                      {Math.max(
                        1,
                        Math.round(
                          (featuredPosts[0].content?.replace(/<[^>]+>/g, '').length ?? 0) / 1200
                        )
                      )}{' '}
                      min read
                    </span>
                  </div>
                </div>
              </div>
            </Link>

            <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-1">
              {featuredPosts.slice(1).map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex gap-3 rounded-2xl border p-3 transition-all hover:-translate-y-0.5"
                  style={{ borderColor: gold.metallic }}
                >
                  {post.cover_image_url && (
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                      <Image
                        src={post.cover_image_url}
                        alt={post.title}
                        fill
                        sizes="80px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap gap-1">
                      {post.tags.slice(0, 1).map((tag) => (
                        <span
                          key={tag}
                          className="text-[8px] uppercase tracking-[0.18em] text-foreground/45"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <p className="line-clamp-2 text-sm font-light text-foreground group-hover:text-foreground/80">
                      {post.title}
                    </p>
                    <div className="mt-2 flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-foreground/40">
                      <Clock size={10} />
                      {Math.max(
                        1,
                        Math.round((post.content.replace(/<[^>]+>/g, '').length ?? 0) / 1200)
                      )}{' '}
                      min
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {topTags.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-6">
          <div className="flex items-center justify-between gap-3 pb-3">
            <p className="text-[10px] uppercase tracking-[0.22em] text-foreground/50">
              Browse by topic
            </p>
            <Link
              href="/blog"
              className="text-[10px] uppercase tracking-[0.22em] text-foreground/60"
            >
              View all
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {topTags.map((tag) => (
              <Link
                key={tag}
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="rounded-full border px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] transition-colors hover:bg-foreground/5"
                style={{ borderColor: gold.metallic }}
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>
      )}

      {topTags.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-8">
          <TagPills
            tags={Array.from(new Set(allPosts.flatMap((post) => post.tags))).sort()}
            activeTag={tag}
          />
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 pb-16 md:pb-24">
        {posts.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'var(--gold-glow)' }}
            >
              <BookOpen size={24} className="text-foreground/30" />
            </div>
            <p className="text-foreground/70 font-light">
              {tag ? `No stories tagged "${tag}" yet` : 'No stories published yet'}
            </p>
            <p className="text-foreground/40 text-sm mt-1 max-w-sm mx-auto">
              {tag
                ? "Try another tag, or browse everything we've published."
                : "Check back soon. We're working on our first stories."}
            </p>
            {tag && (
              <div className="mt-5">
                <Link
                  href="/blog"
                  className="text-[10px] uppercase tracking-widest font-bold"
                  style={{ color: gold.light }}
                >
                  View All Posts
                </Link>
              </div>
            )}
          </div>
        ) : (
          <BlogSearchableResults posts={posts} />
        )}
      </div>
    </main>
  )
}
