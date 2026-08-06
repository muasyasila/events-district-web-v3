// src/components/blog/BlogCard.tsx
// Server Component — a single card in the /blog grid.

import Link from 'next/link'
import Image from 'next/image'
import { Calendar, Clock, ImageOff } from 'lucide-react'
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

export function BlogCard({ post }: { post: BlogPost }) {
  const readingTime = estimateReadingTime(post.content)

  return (
    <Link href={`/blog/${post.slug}`} className="group block h-full">
      <article
        className="rounded-2xl border overflow-hidden h-full flex flex-col transition-colors"
        style={{ borderColor: gold.border }}
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-foreground/5">
          {post.cover_image_url ? (
            <Image
              src={post.cover_image_url}
              alt={post.title}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageOff size={26} className="text-foreground/20" />
            </div>
          )}
        </div>

        <div className="p-5 flex flex-col flex-1">
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {post.tags.slice(0, 2).map((tag) => (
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

          <h3 className="text-base md:text-lg font-light text-foreground mb-2 line-clamp-2 group-hover:underline">
            {post.title}
          </h3>

          {post.excerpt && (
            <p className="text-sm text-foreground/60 line-clamp-2 mb-4">{post.excerpt}</p>
          )}

          <div className="mt-auto flex items-center gap-3 text-[10px] uppercase tracking-wider text-foreground/40">
            <span className="flex items-center gap-1">
              <Calendar size={11} />
              {formatDate(post.published_at)}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={11} />
              {readingTime} min read
            </span>
          </div>
        </div>
      </article>
    </Link>
  )
}
