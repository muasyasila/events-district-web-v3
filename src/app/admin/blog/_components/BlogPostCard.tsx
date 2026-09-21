'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Edit2, Eye, GripVertical, Pin, PinOff, Trash2 } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import type { BlogPost } from '@/types/blog'
import { BlogStatusBadge } from './BlogStatusBadge'

interface BlogPostCardProps {
  post: BlogPost
  onDelete: (post: BlogPost) => void
  onTogglePin: (post: BlogPost) => void
  draggable: boolean
  onReorder: (draggedId: number, targetId: number) => void
}

export function BlogPostCard({
  post,
  onDelete,
  onTogglePin,
  draggable,
  onReorder,
}: BlogPostCardProps) {
  const gold = useGold()
  const [dragOver, setDragOver] = useState(false)
  const tags = post.tags ?? []
  const dateValue = post.published_at || post.created_at

  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', String(post.id))
        e.dataTransfer.effectAllowed = 'move'
      }}
      onDragOver={(e) => {
        if (!draggable) return
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        if (!draggable) return
        e.preventDefault()
        const draggedId = Number(e.dataTransfer.getData('text/plain'))
        setDragOver(false)
        onReorder(draggedId, post.id)
      }}
      className="w-full min-w-0 overflow-visible rounded-xl border p-4"
      style={{
        borderColor: gold.colors.border,
        background: dragOver ? gold.colors.glow : undefined,
      }}
    >
      <div className="flex min-w-0 items-start gap-3">
        {draggable && (
          <span className="mt-1 cursor-grab active:cursor-grabbing text-foreground/25 shrink-0">
            <GripVertical size={14} />
          </span>
        )}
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
          <p className="flex min-w-0 items-start gap-1.5 text-sm text-foreground">
            {post.is_pinned && (
              <Pin
                size={11}
                className="shrink-0 text-amber-500"
                fill="currentColor"
                aria-label="Pinned"
              />
            )}
            <span className="min-w-0 break-words">{post.title}</span>
          </p>
          <p className="break-all text-[10px] text-foreground/30">/blog/{post.slug}</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 mt-3 text-[10px] text-foreground/40">
        <span className="flex min-w-0 items-center gap-1">
          <Eye size={11} /> {post.view_count.toLocaleString()} views
        </span>
        <span>{dateValue ? parseDbTimestamp(dateValue).toLocaleDateString() : '-'}</span>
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
          onClick={() => onTogglePin(post)}
          className="p-1.5 rounded-full border hover:bg-foreground/5 transition-colors"
          style={{ borderColor: gold.colors.border }}
          aria-label={post.is_pinned ? 'Unpin' : 'Pin to top of the Journal'}
        >
          {post.is_pinned ? (
            <PinOff size={14} className="text-amber-500" />
          ) : (
            <Pin size={14} className="text-foreground/50" />
          )}
        </button>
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
