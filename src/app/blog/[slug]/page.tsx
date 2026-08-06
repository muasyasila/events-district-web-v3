// src/app/blog/[slug]/page.tsx
// Server Component — public blog post. Data via `getBlogPostBySlug()` /
// `getBlogPosts()` (src/lib/data.ts). `content` is already sanitized HTML
// (see sanitizeHtml.ts's sanitizeBlogHtml, applied at admin save time) —
// rendered directly via dangerouslySetInnerHTML, deliberately, per spec.

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { after } from 'next/server'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Calendar, Clock, User } from 'lucide-react'
import { getBlogPostBySlug, getBlogPosts, incrementBlogPostView } from '@/lib/data'
import { addHeadingAnchors, estimateReadingTime, getRelatedPosts } from '@/lib/blogUtils'
import { ReadingProgressBar } from '@/components/blog/ReadingProgressBar'
import { TableOfContents } from '@/components/blog/TableOfContents'
import { ShareRow } from '@/components/blog/ShareRow'
import { BlogCard } from '@/components/blog/BlogCard'
import { NewsletterSignup } from '@/components/ui/NewsletterSignup'
import { SectionLabel } from '@/components/ui/SectionLabel'

// Matches the domain used for canonical/OG URLs and the Organization schema
// `@id` in src/app/layout.tsx — that layout's root canonical/og:url also use
// the `www` host, distinct from the non-www host used in public/sitemap.xml
// (and this feature's own sitemap.ts/feed.xml, which preserve that existing
// convention rather than "fixing" a pre-existing dual-domain inconsistency
// that's out of scope here).
const SITE_URL = 'https://www.eventsdistrict.co.ke'
const ORG_ID = `${SITE_URL}/#organization`

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
}

interface BlogPostPageProps {
  params: Promise<{ slug: string }>
}

function formatDate(dateString: string | null): string {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getBlogPostBySlug(slug)
  if (!post) return {}

  const title = post.meta_title || post.title
  const description = post.meta_description || post.excerpt || undefined
  const url = `${SITE_URL}/blog/${post.slug}`

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title,
      description,
      url,
      images: post.cover_image_url ? [{ url: post.cover_image_url }] : undefined,
      publishedTime: post.published_at || undefined,
      modifiedTime: post.updated_at,
      authors: [post.author_name],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: post.cover_image_url ? [post.cover_image_url] : undefined,
    },
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  const post = await getBlogPostBySlug(slug)

  if (!post) notFound()

  // Fire-and-forget, scheduled to run after the response is sent — the
  // recommended Next.js pattern for a non-blocking analytics side effect,
  // and more reliable on serverless than an un-awaited call in the render
  // body (which can be cut off once the response finishes).
  after(() => incrementBlogPostView(post.slug))

  const allPosts = await getBlogPosts()
  const relatedPosts = getRelatedPosts(post, allPosts)
  const { html, headings } = addHeadingAnchors(post.content)
  const readingTime = estimateReadingTime(post.content)
  const postUrl = `${SITE_URL}/blog/${post.slug}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    image: post.cover_image_url ? [post.cover_image_url] : undefined,
    datePublished: post.published_at || undefined,
    dateModified: post.updated_at,
    author: { '@type': 'Person', name: post.author_name },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
    description: post.excerpt || post.meta_description || undefined,
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ReadingProgressBar />

      <article className="min-h-screen bg-background">
        <header className="pt-10 md:pt-16 pb-8 md:pb-12">
          <div className="max-w-3xl mx-auto px-4 md:px-6">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-foreground/40 hover:text-foreground/70 transition-colors"
            >
              <ArrowLeft size={12} />
              Back to the Journal
            </Link>

            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-6">
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/blog?tag=${encodeURIComponent(tag)}`}
                    className="text-[9px] uppercase tracking-wider px-2.5 py-1 rounded-full"
                    style={{ color: gold.light, background: gold.glow }}
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            )}

            <h1 className="text-3xl md:text-4xl lg:text-5xl font-light text-foreground mt-4 mb-4">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-foreground/50">
              <span className="flex items-center gap-1.5">
                <User size={13} />
                {post.author_name}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar size={13} />
                {formatDate(post.published_at)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock size={13} />
                {readingTime} min read
              </span>
            </div>
          </div>
        </header>

        {post.cover_image_url && (
          <div className="max-w-5xl mx-auto px-4 md:px-6 mb-10 md:mb-14">
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden protected-image-container">
              <Image
                src={post.cover_image_url}
                alt={post.title}
                fill
                sizes="(min-width: 1024px) 1024px, 100vw"
                className="object-cover"
                priority
              />
            </div>
          </div>
        )}

        <div className="max-w-3xl mx-auto px-4 md:px-6 pb-16 md:pb-20">
          <TableOfContents headings={headings} />

          {/* Sanitized at admin save time (sanitizeBlogHtml) — see sanitizeHtml.ts. */}
          <div className="blog-content" dangerouslySetInnerHTML={{ __html: html }} />

          <div className="mt-10 pt-8 border-t" style={{ borderColor: gold.border }}>
            <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3">
              Share This Story
            </p>
            <ShareRow url={postUrl} title={post.title} />
          </div>

          <div
            className="mt-12 rounded-2xl border p-6 md:p-10 text-center"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <h3 className="text-xl md:text-2xl font-light text-foreground mb-2">
              Ready to start planning your own{' '}
              <span className="italic" style={{ color: gold.light }}>
                story
              </span>
              ?
            </h3>
            <p className="text-sm text-foreground/60 mb-6 max-w-md mx-auto">
              Get an instant, guest-count-aware quote for your wedding, birthday, graduation, or
              picnic.
            </p>
            <Link
              href="/quote"
              className="inline-block px-6 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105"
              style={{ background: gold.metallic, boxShadow: '0 4px 16px var(--gold-shadow)' }}
            >
              Get a Personalized Quote
            </Link>
          </div>

          <div className="mt-8">
            <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 text-center">
              Stay in the loop
            </p>
            <NewsletterSignup variant="inline" source="blog_post" className="max-w-md mx-auto" />
          </div>
        </div>

        {relatedPosts.length > 0 && (
          <section className="border-t py-14 md:py-20" style={{ borderColor: gold.border }}>
            <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
              <div className="mb-6">
                <SectionLabel>Continue Reading</SectionLabel>
              </div>
              <h2 className="text-2xl md:text-3xl font-light text-foreground mb-8">
                More from the Journal
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
                {relatedPosts.map((relatedPost) => (
                  <BlogCard key={relatedPost.id} post={relatedPost} />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </>
  )
}
