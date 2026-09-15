// src/components/blog/BlogCard.tsx
// Server Component - a single card in the /blog grid. Deliberately compact
// (capped image height, tight type scale) rather than a tall hero-style tile
// - a grid of 6+ of these should read as a magazine index, not a stack of
// mini landing pages.

import Link from 'next/link'
import Image from 'next/image'
import { Calendar, Clock, ImageOff } from 'lucide-react'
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
    month: 'short',
    day: 'numeric',
  })
}

export function BlogCard({ post, badge = null }: { post: BlogPost; badge?: PostBadgeKind | null }) {
  const readingTime = estimateReadingTime(post.content)

  return (
    <Link href={`/blog/${post.slug}`} className="group block h-full">
      <article className="flex h-full flex-col">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-foreground/5">
          {post.cover_image_url ? (
            <Image
              src={post.cover_image_url}
              alt={post.cover_image_alt || post.title}
              fill
              sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ImageOff size={22} className="text-foreground/20" />
            </div>
          )}
          {badge && <PostBadge kind={badge} className="absolute left-2.5 top-2.5" />}
        </div>

        <div className="flex flex-1 flex-col pt-3">
          {post.tags[0] && (
            <span
              className="mb-1.5 text-[9px] font-bold uppercase tracking-wider"
              style={{ color: gold.light }}
            >
              {post.tags[0]}
            </span>
          )}

          <h3 className="mb-auto text-sm font-medium leading-snug text-foreground line-clamp-2 transition-colors group-hover:text-[var(--gold-light)]">
            {post.title}
          </h3>

          <div className="mt-2.5 flex items-center gap-2.5 text-[10px] text-foreground/40">
            <span className="flex items-center gap-1">
              <Calendar size={10} />
              {formatDate(post.published_at)}
            </span>
            <span className="h-0.5 w-0.5 rounded-full bg-foreground/20" />
            <span className="flex items-center gap-1">
              <Clock size={10} />
              {readingTime} min
            </span>
          </div>
        </div>
      </article>
    </Link>
  )
}
