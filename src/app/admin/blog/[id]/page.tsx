'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Calendar, Check, Eye, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import { autoEmbedYouTube } from '@/lib/blogEmbeds'
import { sanitizeBlogHtml } from '@/lib/sanitizeHtml'
import type { BlogPost, BlogPostStatus } from '@/types/blog'
import { BlogContentEditor } from '../_components/BlogContentEditor'
import { SeoPanel } from '../_components/SeoPanel'
import { BlogStatusBadge } from '../_components/BlogStatusBadge'
import { slugify } from '../_components/slug'
import { computeIsScheduled, EMPTY_BLOG_FORM, type BlogFormState } from '../_components/types'

type SaveMode = 'draft' | 'publish' | 'schedule'

function formatForDatetimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Values read back from the DB need parseDbTimestamp() (see timestampUtils.ts)
// — a plain `new Date(dbValue)` silently shifts by the browser's UTC offset.
function toDatetimeLocal(dbValue: string | null): string {
  if (!dbValue) return ''
  return formatForDatetimeInput(parseDbTimestamp(dbValue))
}

export default function AdminBlogPostPage() {
  const gold = useGold()
  const router = useRouter()
  const { confirm, dialog } = useConfirm()
  const params = useParams()
  const idParam = params.id as string
  const isNew = idParam === 'new'
  const postId = isNew ? null : Number(idParam)

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState<SaveMode | null>(null)
  const [form, setForm] = useState<BlogFormState>(EMPTY_BLOG_FORM)
  const [status, setStatus] = useState<BlogPostStatus>('draft')
  const [publishedAt, setPublishedAt] = useState<string | null>(null)
  const [viewCount, setViewCount] = useState(0)
  const [scheduledForInput, setScheduledForInput] = useState('')
  // New posts auto-derive the slug from the title until the admin edits the
  // slug field directly; existing posts already have a real, possibly-linked
  // slug, so title edits shouldn't silently rewrite it.
  const [slugTouched, setSlugTouched] = useState(!isNew)

  useEffect(() => {
    async function load() {
      if (isNew || !postId) {
        setLoading(false)
        return
      }

      const { data: post, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('id', postId)
        .single()

      if (error || !post) {
        toast.error('Post not found')
        router.push('/admin/blog')
        return
      }

      const typedPost = post as BlogPost
      setForm({
        title: typedPost.title,
        slug: typedPost.slug,
        excerpt: typedPost.excerpt || '',
        content: typedPost.content || '',
        cover_image_url: typedPost.cover_image_url || '',
        author_name: typedPost.author_name || '',
        tagsInput: (typedPost.tags || []).join(', '),
        meta_title: typedPost.meta_title || '',
        meta_description: typedPost.meta_description || '',
      })
      setStatus(typedPost.status)
      setPublishedAt(typedPost.published_at)
      setViewCount(typedPost.view_count)
      if (computeIsScheduled(typedPost)) {
        setScheduledForInput(toDatetimeLocal(typedPost.published_at))
      }
      setLoading(false)
    }
    load()
  }, [isNew, postId, router])

  function handleTitleChange(value: string) {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }))
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true)
    setForm((prev) => ({ ...prev, slug: value }))
  }

  async function isSlugTaken(slug: string): Promise<boolean> {
    let query = supabase.from('blog_posts').select('id').eq('slug', slug)
    if (!isNew && postId) query = query.neq('id', postId)
    const { data, error } = await query.limit(1)
    if (error) {
      console.error('[AdminBlog] Slug uniqueness check failed:', error)
      throw new Error('Could not verify slug uniqueness — try again')
    }
    return (data?.length ?? 0) > 0
  }

  async function handleSave(mode: SaveMode) {
    const title = form.title.trim()
    const slug = slugify(form.slug || title)

    if (!title) {
      toast.error('Title is required')
      return
    }
    if (!slug) {
      toast.error('Slug is required')
      return
    }

    let nextStatus: BlogPostStatus = 'draft'
    let nextPublishedAt: string | null = null

    if (mode === 'publish') {
      nextStatus = 'published'
      nextPublishedAt = new Date().toISOString()
    } else if (mode === 'schedule') {
      if (!scheduledForInput) {
        toast.error('Pick a date and time to schedule for')
        return
      }
      const scheduledDate = new Date(scheduledForInput)
      if (scheduledDate.getTime() <= Date.now()) {
        toast.error('Pick a future date and time — use Publish Now for immediate publishing')
        return
      }
      nextStatus = 'published'
      nextPublishedAt = scheduledDate.toISOString()
    }
    // mode === 'draft': status stays 'draft', published_at stays null

    setSaving(mode)
    try {
      if (await isSlugTaken(slug)) {
        toast.error('That slug is already used by another post')
        setSaving(null)
        return
      }

      const processedContent = sanitizeBlogHtml(autoEmbedYouTube(form.content))
      const tags = form.tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const payload = {
        title,
        slug,
        excerpt: form.excerpt.trim() || null,
        content: processedContent,
        cover_image_url: form.cover_image_url || null,
        author_name: form.author_name.trim() || 'Events District Team',
        status: nextStatus,
        published_at: nextPublishedAt,
        meta_title: form.meta_title.trim() || null,
        meta_description: form.meta_description.trim() || null,
        tags,
      }

      const successMessage =
        mode === 'draft'
          ? 'Post saved as draft'
          : mode === 'schedule'
            ? 'Post scheduled'
            : 'Post published'

      if (isNew) {
        const { data, error } = await supabase
          .from('blog_posts')
          .insert([payload])
          .select()
          .single()
        if (error || !data) {
          toast.error(`Error creating post: ${error?.message}`)
          setSaving(null)
          return
        }
        toast.success(successMessage)
        router.push(`/admin/blog/${data.id}`)
        return
      }

      const { error } = await supabase.from('blog_posts').update(payload).eq('id', postId)
      if (error) {
        toast.error(`Error updating post: ${error.message}`)
        setSaving(null)
        return
      }
      toast.success(successMessage)
      setStatus(nextStatus)
      setPublishedAt(nextPublishedAt)
      setForm((prev) => ({ ...prev, slug, content: processedContent }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save post')
    } finally {
      setSaving(null)
    }
  }

  async function handleDelete() {
    if (!postId) return
    const confirmed = await confirm({
      title: 'Delete post?',
      description: `This permanently removes "${form.title}" from the blog.`,
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('blog_posts').delete().eq('id', postId)
    if (error) {
      toast.error(`Error deleting post: ${error.message}`)
      return
    }
    toast.success('Post deleted')
    router.push('/admin/blog')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  const isSaving = saving !== null

  return (
    <div className="max-w-6xl">
      <Link
        href="/admin/blog"
        className="inline-flex items-center gap-1.5 text-xs text-foreground/40 hover:text-foreground/70 mb-4"
      >
        <ArrowLeft size={14} /> Back to Blog
      </Link>

      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-light text-foreground">
            {isNew ? 'New Post' : 'Edit Post'}
          </h1>
          {!isNew && (
            <div className="mt-1">
              <BlogStatusBadge post={{ status, published_at: publishedAt }} />
            </div>
          )}
        </div>
        {!isNew && (
          <button
            type="button"
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider border hover:bg-danger/10 transition-colors"
            style={{ borderColor: gold.colors.border }}
          >
            <Trash2 size={12} className="text-danger/70" /> Delete Post
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6 lg:gap-10">
        <div className="lg:col-span-2 space-y-6">
          <div>
            <label className="text-xs text-foreground/50 mb-1 block">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
              required
            />
          </div>

          <div>
            <label className="text-xs text-foreground/50 mb-1 block">Slug *</label>
            <div className="flex items-center gap-1 text-sm">
              <span className="text-foreground/30 shrink-0">/blog/</span>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                onBlur={(e) => setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                className="flex-1 bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-foreground/50 mb-1 block">Excerpt</label>
            <textarea
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              rows={3}
              placeholder="A short summary shown on the blog listing page"
              className="w-full bg-transparent border rounded-lg p-3 text-sm text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
              style={{ borderColor: gold.colors.border }}
            />
          </div>

          <div>
            <label className="text-xs text-foreground/50 mb-1 block">Content</label>
            <BlogContentEditor
              initialContent={form.content}
              onChange={(html) => setForm((prev) => ({ ...prev, content: html }))}
            />
          </div>

          <SeoPanel
            metaTitle={form.meta_title}
            metaDescription={form.meta_description}
            onMetaTitleChange={(v) => setForm({ ...form, meta_title: v })}
            onMetaDescriptionChange={(v) => setForm({ ...form, meta_description: v })}
            fallbackTitle={form.title}
            fallbackDescription={form.excerpt}
            slug={form.slug}
            coverImageUrl={form.cover_image_url}
          />
        </div>

        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-6 space-y-6">
            <div>
              <label className="text-xs text-foreground/50 mb-2 block">Cover Image</label>
              <ImageUpload
                existingImage={form.cover_image_url}
                onImageUploaded={(url) => setForm({ ...form, cover_image_url: url })}
                folder="blog"
              />
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Author</label>
              <input
                type="text"
                value={form.author_name}
                onChange={(e) => setForm({ ...form, author_name: e.target.value })}
                placeholder="Events District Team"
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
              />
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Tags</label>
              <input
                type="text"
                value={form.tagsInput}
                onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
                placeholder="weddings, planning-tips, kenya"
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
              />
              <p className="text-[10px] text-foreground/30 mt-1">Comma-separated</p>
            </div>

            <div
              className="rounded-xl border p-4 flex items-center justify-between"
              style={{ borderColor: gold.colors.border }}
            >
              <span className="text-xs text-foreground/50 flex items-center gap-1.5">
                <Eye size={12} /> Views
              </span>
              <span className="text-sm text-foreground">{viewCount.toLocaleString()}</span>
            </div>

            <div
              className="rounded-xl border p-4 space-y-3"
              style={{ borderColor: gold.colors.border }}
            >
              <p className="text-xs text-foreground/50">Schedule for later (optional)</p>
              <input
                type="datetime-local"
                value={scheduledForInput}
                min={formatForDatetimeInput(new Date())}
                onChange={(e) => setScheduledForInput(e.target.value)}
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
              />
              <button
                type="button"
                disabled={isSaving || !scheduledForInput}
                onClick={() => handleSave('schedule')}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border disabled:opacity-40 transition-colors"
                style={{ borderColor: gold.colors.border }}
              >
                {saving === 'schedule' ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Calendar size={12} />
                )}
                Schedule
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave('publish')}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-60"
                style={gold.getMetallicStyle()}
              >
                {saving === 'publish' ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Check size={12} />
                )}
                Publish Now
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave('draft')}
                className="w-full py-2.5 rounded-full text-center text-[10px] uppercase tracking-wider font-medium border disabled:opacity-60"
                style={{ borderColor: gold.colors.border }}
              >
                {saving === 'draft' ? 'Saving...' : 'Save as Draft'}
              </button>
              <Link
                href="/admin/blog"
                className="w-full py-2 rounded-full text-center text-[10px] uppercase tracking-wider text-foreground/40 hover:text-foreground/70 transition-colors"
              >
                Cancel
              </Link>
            </div>
          </div>
        </div>
      </div>

      {dialog}
    </div>
  )
}
