// src/app/blog/page.tsx
// Server Component — public blog index. Data via `getBlogPosts()`
// (src/lib/data.ts), per the service-layer invariant for public-site pages.

import type { Metadata } from 'next'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { getBlogPosts } from '@/lib/data'
import { FeaturedPostCard } from '@/components/blog/FeaturedPostCard'
import { BlogCard } from '@/components/blog/BlogCard'
import { TagPills } from '@/components/blog/TagPills'
import { SectionLabel } from '@/components/ui/SectionLabel'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
}

export const metadata: Metadata = {
  title: 'Journal',
  description:
    "Event design inspiration, planning guides, and behind-the-scenes stories from Events District — Nairobi's premium event design studio.",
  alternates: { canonical: 'https://www.eventsdistrict.co.ke/blog' },
  openGraph: {
    type: 'website',
    title: 'Journal | Events District',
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
  // every tag in use — not just the ones present in the current filter.
  const allPosts = await getBlogPosts()
  const posts = tag ? await getBlogPosts(tag) : allPosts

  const uniqueTags = Array.from(new Set(allPosts.flatMap((post) => post.tags))).sort()

  const [featured, ...rest] = posts

  return (
    <main className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      <section className="pt-16 pb-10 md:pt-24 md:pb-14">
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 text-center">
          <div className="flex justify-center mb-5">
            <SectionLabel>The Journal</SectionLabel>
          </div>
          <h1 className="text-3xl md:text-5xl font-light text-foreground mb-3">
            Stories from the{' '}
            <span className="italic" style={{ color: gold.light }}>
              studio
            </span>
          </h1>
          <p className="text-foreground/60 text-sm md:text-base max-w-2xl mx-auto">
            Planning guides, design inspiration, and behind-the-scenes moments from every event we
            compose.
          </p>
        </div>
      </section>

      {uniqueTags.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-8">
          <TagPills tags={uniqueTags} activeTag={tag} />
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-16 md:pb-24">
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
                : "Check back soon — we're working on our first stories."}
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
          <>
            {featured && (
              <div className="mb-10 md:mb-14">
                <FeaturedPostCard post={featured} />
              </div>
            )}
            {rest.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
                {rest.map((post) => (
                  <BlogCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
