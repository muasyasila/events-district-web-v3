// src/components/blog/SidebarPostList.tsx
// Small thumbnail-list card used by the post page's sticky sidebar (Latest /
// Trending / Recommended). Extracted out of blog/[slug]/page.tsx so
// RecommendedPosts.tsx (a Client Component) can render the exact same
// widget for its personalized picks — this component itself has no
// server-only or client-only dependencies, so it's safe to import from
// either a Server or a Client Component tree.

import Link from 'next/link'
import Image from 'next/image'
import { ImageOff } from 'lucide-react'
import type { BlogPost } from '@/types/blog'

const gold = {
  light: 'var(--gold-light)',
  border: 'var(--gold-border)',
}

export function SidebarPostList({
  label,
  icon: Icon,
  posts,
}: {
  label: string
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties; className?: string }>
  posts: BlogPost[]
}) {
  if (posts.length === 0) return null

  return (
    <div className="rounded-2xl border p-5" style={{ borderColor: gold.border }}>
      <div className="mb-4 flex items-center gap-1.5">
        <Icon size={12} style={{ color: gold.light }} />
        <p className="text-[9px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
          {label}
        </p>
      </div>
      <div className="space-y-4">
        {posts.map((p) => (
          <Link key={p.id} href={`/blog/${p.slug}`} className="group flex items-start gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-foreground/5">
              {p.cover_image_url ? (
                <Image
                  src={p.cover_image_url}
                  alt={p.cover_image_alt || p.title}
                  fill
                  sizes="48px"
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <ImageOff size={14} className="text-foreground/20" />
                </div>
              )}
            </div>
            <p className="text-xs font-light leading-snug text-foreground line-clamp-2 transition-colors group-hover:text-[var(--gold-light)]">
              {p.title}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
