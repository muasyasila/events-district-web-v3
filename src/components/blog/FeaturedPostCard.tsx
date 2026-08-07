// src/components/blog/FeaturedPostCard.tsx
// Server Component — the spotlight card for the lead post on /blog. Fixed,
// capped height (not an uncapped aspect-ratio hero) so it reads as one
// confident editorial pick rather than dominating the whole viewport.

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Calendar, Clock, Eye, ImageOff } from 'lucide-react'
import type { BlogPost } from '@/types/blog'
import { estimateReadingTime, type PostBadgeKind } from '@/lib/blogUtils'
import { PostBadge } from './PostBadge'

const gold = {
  light: 'var(--gold-light)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
}

function formatDate(dateString: string | null): string {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function FeaturedPostCard({
  post,
  badge = null,
}: {
  post: BlogPost
  badge?: PostBadgeKind | null
}) {
  const readingTime = estimateReadingTime(post.content)

  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      <article
        className="flex flex-col overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-0.5 md:h-72 md:flex-row"
        style={{ borderColor: gold.border }}
      >
        <div className="relative h-52 shrink-0 overflow-hidden bg-foreground/5 md:h-full md:w-[42%]">
          {post.cover_image_url ? (
            <Image
              src={post.cover_image_url}
              alt={post.cover_image_alt || post.title}
              fill
              sizes="(min-width: 768px) 42vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              priority
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ImageOff size={28} className="text-foreground/20" />
            </div>
          )}
          <PostBadge kind={badge ?? 'latest'} className="absolute left-3 top-3" />
        </div>

        <div className="flex flex-1 flex-col justify-center p-5 md:p-8">
          {post.tags.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {post.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full px-2 py-0.5 text-[8px] uppercase tracking-wider"
                  style={{ color: gold.light, background: gold.glow }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <h2 className="mb-2 text-lg font-light text-foreground line-clamp-2 md:text-2xl">
            {post.title}
          </h2>

          {post.excerpt && (
            <p className="mb-4 text-sm text-foreground/60 line-clamp-2">{post.excerpt}</p>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-wider text-foreground/40">
            <span className="flex items-center gap-1">
              <Calendar size={11} />
              {formatDate(post.published_at)}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={11} />
              {readingTime} min read
            </span>
            {post.view_count > 0 && (
              <span className="flex items-center gap-1">
                <Eye size={11} />
                {post.view_count.toLocaleString()}
              </span>
            )}
          </div>

          <span
            className="inline-flex w-fit items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold"
            style={{ color: gold.light }}
          >
            Read Story
            <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </article>
    </Link>
  )
}
