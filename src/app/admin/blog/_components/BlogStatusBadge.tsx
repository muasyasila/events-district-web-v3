'use client'

import type { BlogPost } from '@/types/blog'
import { computeIsScheduled } from './types'

interface BlogStatusBadgeProps {
  post: Pick<BlogPost, 'status' | 'published_at'>
}

export function BlogStatusBadge({ post }: BlogStatusBadgeProps) {
  const isScheduled = computeIsScheduled(post)
  const label = post.status === 'draft' ? 'Draft' : isScheduled ? 'Scheduled' : 'Published'

  const className =
    post.status === 'draft'
      ? 'bg-foreground/10 text-foreground/50'
      : isScheduled
        ? 'bg-blue-500/20 text-blue-500'
        : 'bg-green-500/20 text-green-500'

  return (
    <span className={`text-[9px] px-2 py-0.5 rounded-full whitespace-nowrap ${className}`}>
      {label}
    </span>
  )
}
