// src/app/blog/[slug]/page.tsx
// Server Component - public blog post. Data via `getBlogPostBySlug()` /
// `getBlogPosts()` (src/lib/data.ts). `content` is already sanitized HTML
// (see sanitizeHtml.ts's sanitizeBlogHtml, applied at admin save time) -
// rendered directly via dangerouslySetInnerHTML, deliberately, per spec.

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { after } from 'next/server'
import Link from 'next/link'
import Image from 'next/image'
import Script from 'next/script'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  Flame,
  ListChecks,
  RefreshCw,
  User,
} from 'lucide-react'
import { getBlogPostBySlug, getBlogPosts, incrementBlogPostView } from '@/lib/data'
import {
  addHeadingAnchors,
  estimateReadingTime,
  getRelatedPosts,
  getRelevantQuoteCta,
  getWordCount,
} from '@/lib/blogUtils'
import { findKnownWriter } from '@/lib/blogAuthors'
import { ReadingProgressBar } from '@/components/blog/ReadingProgressBar'
import { ShareRow } from '@/components/blog/ShareRow'
import { ReadingHistoryTracker } from '@/components/blog/ReadingHistoryTracker'
import { ContinueReadingCarousel } from '@/components/blog/ContinueReadingCarousel'
import { RecommendedPosts } from '@/components/blog/RecommendedPosts'
import { SidebarPostList } from '@/components/blog/SidebarPostList'
import { NewsletterSignup } from '@/components/ui/NewsletterSignup'
import { autoEmbedSocial } from '@/lib/blogEmbeds'

// Matches the domain used for canonical/OG URLs and the Organization schema
// `@id` in src/app/layout.tsx - that layout's root canonical/og:url also use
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

function authorInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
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

// A known team member's role/photo (src/lib/blogAuthors.ts) always wins over
// whatever's stored on the post row - those columns only exist for guest
// writers, who have no entry in KNOWN_WRITERS to begin with, so there's
// never a real conflict between the two sources.
function AuthorCard({
  authorName,
  authorRole,
  authorPhotoUrl,
}: {
  authorName: string
  authorRole: string | null
  authorPhotoUrl: string | null
}) {
  const known = findKnownWriter(authorName)
  const role = known?.role ?? authorRole
  const photo = known?.photo ?? authorPhotoUrl

  return (
    <div className="rounded-2xl border p-5" style={{ borderColor: gold.border }}>
      <p className="mb-3 text-[9px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
        Written By
      </p>
      <div className="flex items-center gap-3">
        {photo ? (
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
            <Image src={photo} alt={authorName} fill sizes="48px" className="object-cover" />
          </div>
        ) : (
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xs font-bold text-black"
            style={{ background: gold.metallic }}
          >
            {authorInitials(authorName)}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{authorName}</p>
          {role && <p className="truncate text-xs text-foreground/50">{role}</p>}
        </div>
      </div>
      {known && (
        <Link
          href="/about"
          className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider"
          style={{ color: gold.light }}
        >
          Meet the Team
          <ArrowRight size={10} />
        </Link>
      )}
    </div>
  )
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

  // Fire-and-forget, scheduled to run after the response is sent - the
  // recommended Next.js pattern for a non-blocking analytics side effect,
  // and more reliable on serverless than an un-awaited call in the render
  // body (which can be cut off once the response finishes).
  after(() => incrementBlogPostView(post.slug))

  // Guarded so a transient DB/schema issue only costs the "related posts"
  // widget, not the entire post page - the post itself is already loaded above.
  let allPosts: Awaited<ReturnType<typeof getBlogPosts>> = []
  try {
    allPosts = await getBlogPosts()
  } catch (error) {
    console.error('[BlogPost] Failed to fetch related posts:', error)
  }
  // Fetched deeper than the default 3 (7 total) specifically so the sidebar's
  // "Recommended" widget and the "More from the Journal" grid at the bottom
  // never show the exact same posts - see the split below.
  const relatedPosts = getRelatedPosts(post, allPosts, 7)
  const [nextStory, ...restRelated] = relatedPosts
  const sidebarRecommended = restRelated.slice(0, 3)
  const moreStories = restRelated.slice(3, 6)

  // Sidebar discovery widgets - computed off the full post list (not just
  // this post's tag-related set) so Trending/Latest reflect the whole blog,
  // the same way the homepage and /blog listing compute them.
  const otherPosts = allPosts.filter((p) => p.id !== post.id)
  // This month's views, not lifetime - see getBadgeIds() in blogUtils.ts.
  const sidebarTrending = otherPosts
    .slice()
    .sort((a, b) => b.monthly_view_count - a.monthly_view_count)
    .slice(0, 3)
  const sidebarLatest = otherPosts
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.published_at ?? a.created_at).getTime()
      const bTime = new Date(b.published_at ?? b.created_at).getTime()
      return bTime - aTime
    })
    .slice(0, 1)
  const { html } = addHeadingAnchors(autoEmbedSocial(post.content))
  const readingTime = estimateReadingTime(post.content)
  // A manual CTA override (both fields set together - see the admin editor's
  // Automatic/Manual toggle) wins over the tag-based automatic routing.
  const quoteCta =
    post.cta_label && post.cta_href
      ? { label: post.cta_label, href: post.cta_href }
      : getRelevantQuoteCta(post.tags)
  const postUrl = `${SITE_URL}/blog/${post.slug}`
  const takeaways = (post.tldr || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  // Only surfaced when a post has genuinely been revised after publishing -
  // more than a day apart, so routine same-day admin edits (fixing a typo
  // minutes after publishing) don't show a misleading "Updated" stamp.
  const wasActuallyUpdated =
    post.published_at &&
    new Date(post.updated_at).getTime() - new Date(post.published_at).getTime() > 86_400_000

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    image: post.cover_image_url ? [post.cover_image_url] : undefined,
    datePublished: post.published_at || undefined,
    dateModified: post.updated_at,
    author: {
      '@type': 'Person',
      name: post.author_name,
      ...((findKnownWriter(post.author_name)?.role ?? post.author_role)
        ? { jobTitle: findKnownWriter(post.author_name)?.role ?? post.author_role }
        : {}),
    },
    publisher: { '@id': ORG_ID },
    mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
    description: post.excerpt || post.meta_description || undefined,
    // Keywords/articleSection/wordCount give search crawlers and AI answer
    // engines (ChatGPT, Perplexity, Google AI Overviews) more structured
    // signal to cite this post accurately - GEO, not just classic SEO.
    keywords: post.tags.length > 0 ? post.tags.join(', ') : undefined,
    articleSection: post.tags[0] || undefined,
    wordCount: getWordCount(post.content),
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Journal', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
    ],
  }

  return (
    <>
      <Script
        id="blog-article-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Script
        id="blog-breadcrumb-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <ReadingProgressBar />
      <ReadingHistoryTracker
        post={{
          id: post.id,
          slug: post.slug,
          title: post.title,
          cover_image_url: post.cover_image_url,
          published_at: post.published_at,
          tags: post.tags,
        }}
      />

      <article className="min-h-screen bg-background">
        <header className="pt-10 md:pt-16 pb-8 md:pb-12">
          <div className="max-w-6xl mx-auto px-4 md:px-6">
            <div className="max-w-3xl">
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
                {post.view_count > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Eye size={13} />
                    {post.view_count.toLocaleString()} reads
                  </span>
                )}
                {wasActuallyUpdated && (
                  <span className="flex items-center gap-1.5">
                    <RefreshCw size={12} />
                    Updated {formatDate(post.updated_at)}
                  </span>
                )}
              </div>

              {takeaways.length > 0 && (
                <a
                  href="#key-takeaways"
                  className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: gold.light }}
                >
                  <ListChecks size={12} />
                  Jump to Key Takeaways
                </a>
              )}
            </div>
          </div>
        </header>

        {post.cover_image_url && (
          <div className="max-w-5xl mx-auto px-4 md:px-6 mb-10 md:mb-14">
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden">
              <Image
                src={post.cover_image_url}
                alt={post.cover_image_alt || post.title}
                fill
                sizes="(min-width: 1024px) 1024px, 100vw"
                className="object-cover"
                priority
              />
            </div>
          </div>
        )}

        <div className="max-w-6xl mx-auto px-4 md:px-6 pb-16 md:pb-20">
          {/* Deliberately NOT `items-start` - that sizes each grid column to its
            own content height, which would cap the sidebar's cell at its own
            short height (TOC + share + author, ~500px) and leave the sticky
            aside stranded near the top with nowhere left to stick once the
            page scrolls past that point, making the rest of the (much
            taller) article scroll past a visually blank right column. Grid's
            default `stretch` makes both columns match the row's full height
            (i.e. the article's height), giving the sticky sidebar room to
            track all the way down instead. */}
          <div className="md:grid md:grid-cols-[1fr_280px] md:gap-8 lg:grid-cols-[1fr_300px] lg:gap-12">
            {/* `min-w-0` overrides the grid item's default `min-width: auto` -
            without it, a `1fr` track refuses to shrink below its content's
            natural minimum width, which at ~768px doesn't leave room for the
            fixed-width sidebar too and pushes it off-screen entirely rather
            than actually laying out side by side. */}
            <div className="max-w-3xl md:min-w-0">
              {takeaways.length > 0 && (
                <div
                  id="key-takeaways"
                  className="rounded-2xl border p-5 md:p-6 mb-8 scroll-mt-24"
                  style={{ borderColor: gold.border, background: gold.glow }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <ListChecks size={15} style={{ color: gold.light }} />
                    <p
                      className="text-[10px] uppercase tracking-[0.25em] font-bold"
                      style={{ color: gold.light }}
                    >
                      Key Takeaways
                    </p>
                  </div>
                  <ul className="space-y-2">
                    {takeaways.map((point, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/75">
                        <span
                          className="mt-2 h-1 w-1 rounded-full shrink-0"
                          style={{ background: gold.light }}
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Sanitized at admin save time (sanitizeBlogHtml) - see sanitizeHtml.ts. */}
              <div className="blog-content" dangerouslySetInnerHTML={{ __html: html }} />

              <div className="mt-10 pt-8 border-t md:hidden" style={{ borderColor: gold.border }}>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3">
                  Share This Story
                </p>
                <ShareRow url={postUrl} title={post.title} />
              </div>

              <div className="mt-8 md:hidden">
                <AuthorCard
                  authorName={post.author_name}
                  authorRole={post.author_role}
                  authorPhotoUrl={post.author_photo_url}
                />
              </div>

              {nextStory && (
                <Link href={`/blog/${nextStory.slug}`} className="group mt-10 block">
                  <div
                    className="flex items-center gap-4 rounded-2xl border p-4 md:p-5 transition-all hover:-translate-y-0.5"
                    style={{ borderColor: gold.border }}
                  >
                    <div className="relative h-16 w-16 md:h-20 md:w-20 shrink-0 overflow-hidden rounded-xl bg-foreground/5">
                      {nextStory.cover_image_url && (
                        <Image
                          src={nextStory.cover_image_url}
                          alt={nextStory.title}
                          fill
                          sizes="80px"
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-[9px] uppercase tracking-[0.25em] font-bold mb-1"
                        style={{ color: gold.light }}
                      >
                        Up Next
                      </p>
                      <p className="truncate text-sm md:text-base font-light text-foreground group-hover:underline">
                        {nextStory.title}
                      </p>
                    </div>
                    <ArrowRight
                      size={16}
                      className="shrink-0 text-foreground/30 transition-transform group-hover:translate-x-1"
                      style={{ color: gold.light }}
                    />
                  </div>
                </Link>
              )}

              <div
                className="mt-6 rounded-2xl border p-6 md:p-10 text-center"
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
                  Get an instant, guest-count-aware quote, or talk to us directly if your event
                  needs a custom plan.
                </p>
                <Link
                  href={quoteCta.href}
                  className="inline-block px-6 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105"
                  style={{ background: gold.metallic, boxShadow: '0 4px 16px var(--gold-shadow)' }}
                >
                  {quoteCta.label}
                </Link>
              </div>

              <div className="mt-8">
                <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 text-center">
                  Stay in the loop
                </p>
                <NewsletterSignup
                  variant="inline"
                  source="blog_post"
                  className="max-w-md mx-auto"
                />
              </div>
            </div>

            {/* Sticky sidebar - tablet/laptop and up (md+; see the `md:hidden`
            copies of TOC/share/author above, in the main column, for
            phones). Widened at `lg` for more breathing room on true desktop
            widths (see the grid's own md/lg column-width split above).
            Nothing here is unique content except Recommended/Trending/Latest
            - TOC/share/author are just a second responsive home for the same
            widgets shown inline on phones, so they stay visible while
            scrolling a long post instead of sitting next to unused margin. */}
            {/* Position/top/alignSelf are set inline rather than via Tailwind's
            `sticky top-24 self-start` utilities - confirmed via
            computed-style inspection that this exact combination (a grid
            item, at a responsive breakpoint, needing all three properties
            together) wasn't being generated correctly in this project's
            Turbopack dev build, silently leaving `align-self` at its default
            `stretch` and `sticky` with nothing to stick within. Inline style
            sidesteps that entirely - `hidden`/`md:block` (just display
            toggling) still comes from Tailwind since those verified fine. */}
            <aside
              className="hidden md:block md:space-y-6"
              style={{ position: 'sticky', top: '6rem', alignSelf: 'start' }}
            >
              <AuthorCard
                authorName={post.author_name}
                authorRole={post.author_role}
                authorPhotoUrl={post.author_photo_url}
              />
              <div className="rounded-2xl border p-5" style={{ borderColor: gold.border }}>
                <p className="mb-3 text-[10px] uppercase tracking-wider text-foreground/40">
                  Share This Story
                </p>
                <ShareRow url={postUrl} title={post.title} />
              </div>
              <SidebarPostList label="Latest" icon={Clock} posts={sidebarLatest} />
              <SidebarPostList label="Trending" icon={Flame} posts={sidebarTrending} />
              <RecommendedPosts
                currentPostId={post.id}
                allPosts={otherPosts}
                fallbackPosts={sidebarRecommended}
              />
            </aside>
          </div>
        </div>

        {moreStories.length > 0 && (
          <section className="border-t py-14 md:py-20" style={{ borderColor: gold.border }}>
            <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
              <ContinueReadingCarousel currentPostId={post.id} fallbackPosts={moreStories} />
            </div>
          </section>
        )}
      </article>
    </>
  )
}
