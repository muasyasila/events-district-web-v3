// src/components/blog/FeaturedPostCard.tsx
// Server Component — the larger hero card for the most recent post on /blog.

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Calendar, Clock, ImageOff } from 'lucide-react'
import type { BlogPost } from '@/types/blog'
import { estimateReadingTime } from '@/lib/blogUtils'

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

export function FeaturedPostCard({ post }: { post: BlogPost }) {
  const readingTime = estimateReadingTime(post.content)

  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      <article
        className="grid md:grid-cols-2 rounded-2xl border overflow-hidden"
        style={{ borderColor: gold.border }}
      >
        <div className="relative aspect-[16/10] md:aspect-auto md:min-h-[320px] overflow-hidden bg-foreground/5">
          {post.cover_image_url ? (
            <Image
              src={post.cover_image_url}
              alt={post.title}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              priority
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageOff size={32} className="text-foreground/20" />
            </div>
          )}
        </div>

        <div className="p-6 md:p-10 flex flex-col justify-center">
          <span
            className="text-[9px] uppercase tracking-[0.3em] mb-3"
            style={{ color: gold.light }}
          >
            Latest Story
          </span>

          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {post.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-full"
                  style={{ color: gold.light, background: gold.glow }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <h2 className="text-xl md:text-2xl lg:text-3xl font-light text-foreground mb-3 group-hover:underline">
            {post.title}
          </h2>

          {post.excerpt && (
            <p className="text-sm text-foreground/60 mb-5 line-clamp-3">{post.excerpt}</p>
          )}

          <div className="flex items-center gap-4 text-[10px] uppercase tracking-wider text-foreground/40 mb-5">
            <span className="flex items-center gap-1">
              <Calendar size={11} />
              {formatDate(post.published_at)}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={11} />
              {readingTime} min read
            </span>
          </div>

          <span
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold"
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
