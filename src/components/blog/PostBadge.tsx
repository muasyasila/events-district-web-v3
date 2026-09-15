// src/components/blog/PostBadge.tsx
// Server Component - the single "attention" badge a blog card can show
// (Pinned > Latest > Trending, see getPostBadgeKind in blogUtils.ts). Shared
// across BlogCard, FeaturedPostCard, and the homepage JournalTeaser so the
// visual treatment stays identical everywhere it appears.

import { Flame, Pin, Sparkles } from 'lucide-react'
import type { PostBadgeKind } from '@/lib/blogUtils'

const CONFIG: Record<PostBadgeKind, { label: string; Icon: typeof Pin }> = {
  pinned: { label: "Editor's Pick", Icon: Pin },
  latest: { label: 'Latest', Icon: Sparkles },
  trending: { label: 'Trending', Icon: Flame },
}

export function PostBadge({
  kind,
  className = '',
}: {
  kind: PostBadgeKind | null
  className?: string
}) {
  if (!kind) return null
  const { label, Icon } = CONFIG[kind]

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-black shadow-sm ${className}`}
      style={{ background: 'var(--gold-metallic)' }}
    >
      <Icon size={10} strokeWidth={2.5} />
      {label}
    </span>
  )
}
