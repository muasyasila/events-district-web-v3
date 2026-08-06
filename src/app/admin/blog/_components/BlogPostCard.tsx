'use client'

import Link from 'next/link'
import { Edit2, Eye, Trash2 } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import type { BlogPost } from '@/types/blog'
import { BlogStatusBadge } from './BlogStatusBadge'

interface BlogPostCardProps {
  post: BlogPost
  onDelete: (post: BlogPost) => void
}

export function BlogPostCard({ post, onDelete }: BlogPostCardProps) {
  const gold = useGold()
  const tags = post.tags ?? []
  const dateValue = post.published_at || post.created_at

  return (
    <div className="rounded-xl border p-4" style={{ borderColor: gold.colors.border }}>
      <div className="flex items-start gap-3">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="w-14 h-14 rounded-lg object-cover shrink-0"
          />
        ) : (
          <div className="w-14 h-14 rounded-lg bg-foreground/5 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-1">
            <BlogStatusBadge post={post} />
          </div>
          <p className="text-sm text-foreground truncate">{post.title}</p>
          <p className="text-[10px] text-foreground/30 truncate">/blog/{post.slug}</p>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 text-[10px] text-foreground/40">
        <span className="flex items-center gap-1">
          <Eye size={11} /> {post.view_count.toLocaleString()} views
        </span>
        <span>{dateValue ? parseDbTimestamp(dateValue).toLocaleDateString() : '—'}</span>
      </div>

      {tags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap mt-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="text-[9px] px-2 py-0.5 rounded-full bg-foreground/10 text-foreground/50"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2 mt-3">
        <Link
          href={`/admin/blog/${post.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[9px] uppercase tracking-wider border hover:bg-foreground/5 transition-colors"
          style={{ borderColor: gold.colors.border }}
        >
          <Edit2 size={12} /> Edit
        </Link>
        <button
          onClick={() => onDelete(post)}
          className="p-1.5 rounded-full border hover:bg-danger/10 transition-colors"
          style={{ borderColor: gold.colors.border }}
          aria-label="Delete"
        >
          <Trash2 size={14} className="text-danger/70" />
        </button>
      </div>
    </div>
  )
}
