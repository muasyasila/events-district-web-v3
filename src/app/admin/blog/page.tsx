'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Newspaper, Plus } from 'lucide-react'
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

const TABS: [FilterTab, string][] = [
  ['all', 'All'],
  ['draft', 'Draft'],
  ['published', 'Published'],
  ['scheduled', 'Scheduled'],
]

export default function AdminBlogPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()

  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<FilterTab>('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchPosts()
  }, [])

  function changeTab(next: FilterTab) {
    setTab(next)
    setPage(1)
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

  function isPublishedNotScheduled(post: BlogPost) {
    return post.status === 'published' && !computeIsScheduled(post)
  }

  const filteredPosts = posts.filter((post) => {
    if (tab === 'all') return true
    if (tab === 'draft') return post.status === 'draft'
    if (tab === 'scheduled') return computeIsScheduled(post)
    return isPublishedNotScheduled(post)
  })

  const counts: Record<FilterTab, number> = {
    all: posts.length,
    draft: posts.filter((p) => p.status === 'draft').length,
    scheduled: posts.filter((p) => computeIsScheduled(p)).length,
    published: posts.filter((p) => isPublishedNotScheduled(p)).length,
  }

  const pagedPosts = filteredPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-light text-foreground">Blog</h1>
          <p className="text-foreground/40 text-sm mt-1">Write and manage blog posts</p>
        </div>
        <Link
          href="/admin/blog/new"
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black shrink-0 w-full sm:w-auto"
          style={gold.getMetallicStyle()}
        >
          <Plus size={14} /> New Post
        </Link>
      </div>

      <div
        className="flex gap-2 mb-6 border-b overflow-x-auto"
        style={{ borderColor: gold.colors.border }}
      >
        {TABS.map(([value, label]) => (
          <button
            key={value}
            onClick={() => changeTab(value)}
            className={`px-4 py-2 text-xs uppercase tracking-wider transition-colors border-b-2 -mb-px whitespace-nowrap ${
              tab === value ? 'text-foreground' : 'text-foreground/40 hover:text-foreground/70'
            }`}
            style={{ borderColor: tab === value ? gold.colors.metallic : 'transparent' }}
          >
            {label} ({counts[value]})
          </button>
        ))}
      </div>

      {filteredPosts.length === 0 ? (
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
          <div className="md:hidden grid gap-4">
            {pagedPosts.map((post) => (
              <BlogPostCard key={post.id} post={post} onDelete={handleDelete} />
            ))}
          </div>
          <BlogPostsTable posts={pagedPosts} onDelete={handleDelete} />

          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={filteredPosts.length}
            onPageChange={setPage}
          />
        </>
      )}

      {dialog}
    </div>
  )
}
