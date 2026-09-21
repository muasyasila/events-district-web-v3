'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Edit2, Eye, FileText, Newspaper, Pin, PinOff, Plus, Send, Tag } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { EmptyState } from '@/components/admin/EmptyState'
import { Pagination } from '@/components/admin/Pagination'
import type { BlogPost } from '@/types/blog'
import { BlogPostCard } from './_components/BlogPostCard'
import { BlogPostsTable } from './_components/BlogPostsTable'
import { computeIsScheduled } from './_components/types'

const PAGE_SIZE = 20

type FilterTab = 'all' | 'draft' | 'published' | 'scheduled'
type SortBy = 'newest' | 'oldest' | 'popular' | 'manual'

const TABS: [FilterTab, string][] = [
  ['all', 'All'],
  ['draft', 'Draft'],
  ['published', 'Published'],
  ['scheduled', 'Scheduled'],
]

const SORT_OPTIONS: [SortBy, string][] = [
  ['newest', 'Newest First'],
  ['oldest', 'Oldest First'],
  ['popular', 'Most Popular'],
  ['manual', 'Manual Order'],
]

function dateValue(post: BlogPost): number {
  const raw = post.published_at || post.created_at
  return raw ? new Date(raw).getTime() : 0
}

export default function AdminBlogPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()

  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<FilterTab>('all')
  const [sortBy, setSortBy] = useState<SortBy>('newest')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchPosts()
  }, [])

  function changeTab(next: FilterTab) {
    if (sortBy === 'manual') return // manual order always shows every status - see note below the sort control
    setTab(next)
    setPage(1)
  }

  function changeSort(next: SortBy) {
    setSortBy(next)
    setPage(1)
    if (next === 'manual') setTab('all')
  }

  async function fetchPosts() {
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      toast.error('Failed to load blog posts')
      setLoading(false)
      return
    }
    setPosts((data as BlogPost[]) || [])
    setLoading(false)
  }

  async function handleDelete(post: BlogPost) {
    const confirmed = await confirm({
      title: 'Delete post?',
      description: `This permanently removes "${post.title}" from the blog.`,
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('blog_posts').delete().eq('id', post.id)
    if (error) {
      toast.error(`Error deleting post: ${error.message}`)
      return
    }
    toast.success('Post deleted')
    fetchPosts()
  }

  async function handleTogglePin(post: BlogPost) {
    try {
      if (post.is_pinned) {
        const { error } = await supabase
          .from('blog_posts')
          .update({ is_pinned: false })
          .eq('id', post.id)
        if (error) throw error
        toast.success('Post unpinned')
      } else {
        // Only one post can be pinned at a time (also enforced by a partial
        // unique index in the DB - see add-blog-engagement-columns.sql).
        const { error: unsetError } = await supabase
          .from('blog_posts')
          .update({ is_pinned: false })
          .eq('is_pinned', true)
        if (unsetError) throw unsetError

        const { error: setError } = await supabase
          .from('blog_posts')
          .update({ is_pinned: true })
          .eq('id', post.id)
        if (setError) throw setError
        toast.success('Post pinned to the top of the Journal')
      }
      fetchPosts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update pin status')
    }
  }

  // Persists a full reordering: every post in `orderedPosts` gets a fresh
  // 1-based sort_order matching its new position. Called once per drop, over
  // whatever's currently in view (Manual mode always shows every post
  // unpaginated - see below - so this is always the complete ordering, not a
  // partial slice that would otherwise conflict with hidden rows' order).
  async function persistManualOrder(orderedPosts: BlogPost[]) {
    setPosts((prev) => {
      const byId = new Map(orderedPosts.map((p, i) => [p.id, i + 1]))
      return prev
        .map((p) => (byId.has(p.id) ? { ...p, sort_order: byId.get(p.id)! } : p))
        .slice()
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    })

    const updates = orderedPosts.map((post, index) =>
      supabase
        .from('blog_posts')
        .update({ sort_order: index + 1 })
        .eq('id', post.id)
    )
    const results = await Promise.all(updates)
    const failed = results.find((r) => r.error)
    if (failed?.error) {
      toast.error('Failed to save the new order - refreshing')
      fetchPosts()
      return
    }
    toast.success('Order updated')
  }

  function handleReorder(draggedId: number, targetId: number) {
    if (draggedId === targetId) return
    const current = manualOrderedPosts.slice()
    const fromIndex = current.findIndex((p) => p.id === draggedId)
    const toIndex = current.findIndex((p) => p.id === targetId)
    if (fromIndex === -1 || toIndex === -1) return

    const [moved] = current.splice(fromIndex, 1)
    current.splice(toIndex, 0, moved)
    persistManualOrder(current)
  }

  function isPublishedNotScheduled(post: BlogPost) {
    return post.status === 'published' && !computeIsScheduled(post)
  }

  const pinnedPost = posts.find((p) => p.is_pinned)
  const unpinnedPosts = posts.filter((p) => !p.is_pinned)
  const totalViews = posts.reduce((sum, p) => sum + p.view_count, 0)

  const counts: Record<FilterTab, number> = {
    all: posts.length,
    draft: posts.filter((p) => p.status === 'draft').length,
    scheduled: posts.filter((p) => computeIsScheduled(p)).length,
    published: posts.filter((p) => isPublishedNotScheduled(p)).length,
  }

  // Includes the pinned post here (unlike manualOrderedPosts below) so it's
  // still visible - badged - in its normal sorted position in the regular
  // table/grid, not just pulled out into the summary banner above.
  const tabFiltered = posts.filter((post) => {
    if (tab === 'all') return true
    if (tab === 'draft') return post.status === 'draft'
    if (tab === 'scheduled') return computeIsScheduled(post)
    return isPublishedNotScheduled(post)
  })

  // The exact array manual drag-reorder operates on - always the full,
  // unfiltered, unpaginated set of non-pinned posts, so persisted `sort_order`
  // values are never partial/inconsistent with posts outside the current view.
  const manualOrderedPosts = unpinnedPosts
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))

  const sortedPosts =
    sortBy === 'manual'
      ? manualOrderedPosts
      : tabFiltered.slice().sort((a, b) => {
          if (sortBy === 'popular') return b.view_count - a.view_count
          if (sortBy === 'oldest') return dateValue(a) - dateValue(b)
          return dateValue(b) - dateValue(a) // newest
        })

  const effectivePageSize = sortBy === 'manual' ? sortedPosts.length || 1 : PAGE_SIZE
  const pagedPosts =
    sortBy === 'manual' ? sortedPosts : sortedPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-light text-foreground">Blog</h1>
          <p className="text-foreground/40 text-sm mt-1">Write and manage blog posts</p>
        </div>
        <div className="flex gap-2 shrink-0 w-full sm:w-auto">
          <Link
            href="/admin/blog/tags"
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider border hover:bg-foreground/5 transition-colors w-full sm:w-auto"
            style={{ borderColor: gold.colors.border }}
          >
            <Tag size={14} /> Manage Tags
          </Link>
          <Link
            href="/admin/blog/new"
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black w-full sm:w-auto"
            style={gold.getMetallicStyle()}
          >
            <Plus size={14} /> New Post
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {posts.length}
            </span>
            <Newspaper size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider">Total Posts</p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {counts.published}
            </span>
            <Send size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider">Published</p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {counts.draft}
            </span>
            <FileText size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider">Drafts</p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {totalViews.toLocaleString()}
            </span>
            <Eye size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider">Total Reads</p>
        </div>
      </div>

      {pinnedPost ? (
        <div className="mb-6">
          <div className="flex items-center gap-1.5 mb-2">
            <Pin size={12} style={{ color: gold.colors.light }} fill={gold.colors.light} />
            <p
              className="text-[10px] font-bold uppercase tracking-[0.25em]"
              style={{ color: gold.colors.light }}
            >
              Pinned Post - always leads the public Journal
            </p>
          </div>
          <div
            className="flex flex-col gap-4 rounded-2xl border-2 p-4 sm:flex-row sm:items-center"
            style={{ borderColor: gold.colors.metallic, background: gold.colors.glow }}
          >
            {pinnedPost.cover_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pinnedPost.cover_image_url}
                alt={pinnedPost.title}
                className="w-20 h-20 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div
                className="w-20 h-20 rounded-xl flex items-center justify-center shrink-0"
                style={gold.getMetallicStyle()}
              >
                <Pin size={24} className="text-black" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-base text-foreground font-medium truncate">{pinnedPost.title}</p>
              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[10px] text-foreground/50">
                <span className="flex items-center gap-1">
                  <Eye size={11} /> {pinnedPost.view_count.toLocaleString()} reads all-time
                </span>
                <span className="flex items-center gap-1">
                  <Eye size={11} /> {pinnedPost.monthly_view_count.toLocaleString()} this month
                </span>
                <span className="capitalize">{pinnedPost.status}</span>
              </div>
            </div>

            <div className="flex w-full items-center gap-1.5 sm:w-auto sm:shrink-0">
              <Link
                href={`/admin/blog/${pinnedPost.id}`}
                className="rounded-full border p-2 transition-colors hover:bg-foreground/5"
                style={{ borderColor: gold.colors.border }}
                title="Edit"
              >
                <Edit2 size={14} className="text-foreground/50" />
              </Link>
              <button
                onClick={() => handleTogglePin(pinnedPost)}
                className="flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] uppercase tracking-wider transition-colors hover:bg-foreground/5"
                style={{ borderColor: gold.colors.border }}
              >
                <PinOff size={12} /> Unpin
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="flex items-center gap-3 rounded-xl border border-dashed p-4 mb-6 text-xs text-foreground/40"
          style={{ borderColor: gold.colors.border }}
        >
          <Pin size={14} className="shrink-0" />
          No post is pinned yet - pin your strongest piece to always lead the public Journal and
          homepage section, regardless of publish date.
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div
          className="flex min-w-0 flex-wrap gap-x-1 border-b"
          style={{ borderColor: gold.colors.border, opacity: sortBy === 'manual' ? 0.4 : 1 }}
        >
          {TABS.map(([value, label]) => (
            <button
              key={value}
              onClick={() => changeTab(value)}
              disabled={sortBy === 'manual'}
              className={`px-2 py-2 text-[10px] uppercase tracking-wider transition-colors border-b-2 -mb-px whitespace-nowrap disabled:cursor-not-allowed sm:px-4 sm:text-xs ${
                tab === value ? 'text-foreground' : 'text-foreground/40 hover:text-foreground/70'
              }`}
              style={{ borderColor: tab === value ? gold.colors.metallic : 'transparent' }}
            >
              {label} ({counts[value]})
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => changeSort(e.target.value as SortBy)}
          className="w-full shrink-0 rounded-full border bg-transparent px-3 py-2 text-xs uppercase tracking-wider text-foreground/70 focus:outline-none sm:w-auto"
          style={{ borderColor: gold.colors.border }}
        >
          {SORT_OPTIONS.map(([value, label]) => (
            <option key={value} value={value} className="bg-background text-foreground">
              {label}
            </option>
          ))}
        </select>
      </div>

      {sortBy === 'manual' && (
        <p className="text-[10px] text-foreground/40 mb-4 -mt-3">
          Drag posts by the handle to set the order they appear in on the public Journal (below any
          pinned post). Status filters are disabled while reordering - switch sort mode to filter by
          status again.
        </p>
      )}

      {sortedPosts.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title={posts.length === 0 ? 'No blog posts yet' : 'No posts in this view'}
          description={
            posts.length === 0
              ? 'Write your first post to start filling out the public blog'
              : 'Try a different filter'
          }
          action={
            posts.length === 0 ? (
              <Link
                href="/admin/blog/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                style={gold.getMetallicStyle()}
              >
                <Plus size={14} /> New Post
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid w-full min-w-0 grid-cols-1 gap-4 lg:hidden">
            {pagedPosts.map((post) => (
              <BlogPostCard
                key={post.id}
                post={post}
                onDelete={handleDelete}
                onTogglePin={handleTogglePin}
                draggable={sortBy === 'manual'}
                onReorder={handleReorder}
              />
            ))}
          </div>
          <BlogPostsTable
            posts={pagedPosts}
            onDelete={handleDelete}
            onTogglePin={handleTogglePin}
            draggable={sortBy === 'manual'}
            onReorder={handleReorder}
          />

          {sortBy !== 'manual' && (
            <Pagination
              page={page}
              pageSize={effectivePageSize}
              total={sortedPosts.length}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      {dialog}
    </div>
  )
}
