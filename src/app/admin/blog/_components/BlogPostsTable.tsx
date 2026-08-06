'use client'

import Link from 'next/link'
import { Edit2, Eye, Trash2 } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import type { BlogPost } from '@/types/blog'
import { BlogStatusBadge } from './BlogStatusBadge'

interface BlogPostsTableProps {
  posts: BlogPost[]
  onDelete: (post: BlogPost) => void
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  return parseDbTimestamp(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function BlogPostsTable({ posts, onDelete }: BlogPostsTableProps) {
  const gold = useGold()

  return (
    <div
      className="hidden md:block rounded-xl border overflow-hidden"
      style={{ borderColor: gold.colors.border }}
    >
      <table className="w-full text-sm">
        <thead>
          <tr
            className="border-b text-left"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Post</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Status</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Tags</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Views</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Published</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => {
            const tags = post.tags ?? []
            return (
              <tr
                key={post.id}
                className="border-b last:border-0 hover:bg-foreground/5 transition-colors"
                style={{ borderColor: gold.colors.border }}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {post.cover_image_url ? (
                      <img
                        src={post.cover_image_url}
                        alt={post.title}
                        className="w-9 h-9 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-foreground/5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-foreground truncate max-w-[240px]">{post.title}</p>
                      <p className="text-[10px] text-foreground/30 truncate max-w-[240px]">
                        /blog/{post.slug}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <BlogStatusBadge post={post} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 flex-wrap max-w-[180px]">
                    {tags.length === 0 && <span className="text-[10px] text-foreground/30">—</span>}
                    {tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="text-[9px] px-2 py-0.5 rounded-full bg-foreground/10 text-foreground/50"
                      >
                        {tag}
                      </span>
                    ))}
                    {tags.length > 3 && (
                      <span className="text-[9px] text-foreground/30">+{tags.length - 3}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-foreground/60 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    <Eye size={12} className="text-foreground/30" />{' '}
                    {post.view_count.toLocaleString()}
                  </span>
                </td>
                <td className="px-4 py-3 text-foreground/60 whitespace-nowrap">
                  {formatDate(post.published_at || post.created_at)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/admin/blog/${post.id}`}
                      className="p-1.5 rounded-full hover:bg-foreground/10 transition-colors"
                      title="Edit"
                    >
                      <Edit2 size={14} className="text-foreground/40" />
                    </Link>
                    <button
                      onClick={() => onDelete(post)}
                      className="p-1.5 rounded-full hover:bg-danger/10 transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={14} className="text-danger/60" />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
