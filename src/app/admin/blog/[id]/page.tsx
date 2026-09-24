'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Calendar, Check, Eye, Loader2, Pin, PinOff, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import { autoEmbedYouTube } from '@/lib/blogEmbeds'
import { sanitizeBlogHtml } from '@/lib/sanitizeHtml'
import { KNOWN_WRITERS, isKnownWriter } from '@/lib/blogAuthors'
import type { BlogPost, BlogPostStatus } from '@/types/blog'
import { BlogContentEditor } from '../_components/BlogContentEditor'
import { SeoPanel } from '../_components/SeoPanel'
import { TagPicker } from '../_components/TagPicker'
import { BlogStatusBadge } from '../_components/BlogStatusBadge'
import { slugify } from '../_components/slug'
import { computeIsScheduled, EMPTY_BLOG_FORM, type BlogFormState } from '../_components/types'

type SaveMode = 'draft' | 'publish' | 'schedule'

const OTHER_WRITER = '__other__'

function formatForDatetimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Values read back from the DB need parseDbTimestamp() (see timestampUtils.ts)
// - a plain `new Date(dbValue)` silently shifts by the browser's UTC offset.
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
  const [monthlyViewCount, setMonthlyViewCount] = useState(0)
  const [isPinned, setIsPinned] = useState(false)
  const [togglingPin, setTogglingPin] = useState(false)
  const [scheduledForInput, setScheduledForInput] = useState('')
  // New posts auto-derive the slug from the title until the admin edits the
  // slug field directly; existing posts already have a real, possibly-linked
  // slug, so title edits shouldn't silently rewrite it.
  const [slugTouched, setSlugTouched] = useState(!isNew)
  // Cover image alt text defaults to automatic (= the post title) - this
  // only tracks whether the "write a custom one" toggle is on, separate from
  // whether form.cover_image_alt happens to be empty.
  const [customAlt, setCustomAlt] = useState(false)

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
        cover_image_alt: typedPost.cover_image_alt || '',
        author_name: typedPost.author_name || '',
        author_role: typedPost.author_role || '',
        author_photo_url: typedPost.author_photo_url || '',
        tags: typedPost.tags || [],
        meta_title: typedPost.meta_title || '',
        meta_description: typedPost.meta_description || '',
        tldr: typedPost.tldr || '',
        ctaMode: typedPost.cta_label && typedPost.cta_href ? 'manual' : 'automatic',
        cta_label: typedPost.cta_label || '',
        cta_href: typedPost.cta_href || '',
      })
      setCustomAlt(Boolean(typedPost.cover_image_alt))
      setStatus(typedPost.status)
      setPublishedAt(typedPost.published_at)
      setViewCount(typedPost.view_count)
      setMonthlyViewCount(typedPost.monthly_view_count)
      setIsPinned(typedPost.is_pinned)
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

  // Any tag typed in the TagPicker that isn't already in the blog_tags
  // registry gets added here - `ignoreDuplicates` makes this safe to call
  // with a mix of new and already-registered tags every time a post saves.
  // Never blocks/fails the post save itself: a registry hiccup shouldn't
  // stop the actual content from being saved.
  async function registerNewTags(tags: string[]) {
    if (tags.length === 0) return
    const { error } = await supabase.from('blog_tags').upsert(
      tags.map((name) => ({ name })),
      { onConflict: 'name', ignoreDuplicates: true }
    )
    if (error) console.error('[AdminBlog] Failed to register new tags:', error)
  }

  async function isSlugTaken(slug: string): Promise<boolean> {
    let query = supabase.from('blog_posts').select('id').eq('slug', slug)
    if (!isNew && postId) query = query.neq('id', postId)
    const { data, error } = await query.limit(1)
    if (error) {
      console.error('[AdminBlog] Slug uniqueness check failed:', error)
      throw new Error('Could not verify slug uniqueness. Please try again.')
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
    if (form.ctaMode === 'manual' && (!form.cta_label.trim() || !form.cta_href.trim())) {
      toast.error('Manual CTA needs both a button label and a link, or switch back to Automatic.')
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
        toast.error('Pick a future date and time. Use Publish Now for immediate publishing.')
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
      const tags = Array.from(new Set(form.tags.map((t) => t.trim()).filter(Boolean)))
      await registerNewTags(tags)

      const authorName = form.author_name.trim() || 'Events District Team'
      // Role/photo are only stored for a guest writer - a known team member
      // (src/lib/blogAuthors.ts) always resolves their own role/photo from
      // code, so persisting a copy here would just be a second place for it
      // to go stale.
      const isGuestWriter = !isKnownWriter(authorName)

      const payload = {
        title,
        slug,
        excerpt: form.excerpt.trim() || null,
        content: processedContent,
        cover_image_url: form.cover_image_url || null,
        cover_image_alt: customAlt ? form.cover_image_alt.trim() || null : null,
        author_name: authorName,
        author_role: isGuestWriter ? form.author_role.trim() || null : null,
        author_photo_url: isGuestWriter ? form.author_photo_url || null : null,
        status: nextStatus,
        published_at: nextPublishedAt,
        meta_title: form.meta_title.trim() || null,
        meta_description: form.meta_description.trim() || null,
        tldr: form.tldr.trim() || null,
        cta_label: form.ctaMode === 'manual' ? form.cta_label.trim() : null,
        cta_href: form.ctaMode === 'manual' ? form.cta_href.trim() : null,
        tags,
      }

      const successMessage =
        mode === 'draft'
          ? 'Post saved as draft'
          : mode === 'schedule'
            ? 'Post scheduled'
            : 'Post published'

      if (isNew) {
        // New posts join the end of the manual drag-order (see /admin/blog's
        // "Manual" sort mode) rather than defaulting to null/0, which would
        // otherwise jump every new post to the front of that ordering.
        const { data: lastOrdered } = await supabase
          .from('blog_posts')
          .select('sort_order')
          .order('sort_order', { ascending: false, nullsFirst: false })
          .limit(1)
          .maybeSingle()
        const nextSortOrder = (lastOrdered?.sort_order ?? 0) + 1

        const { data, error } = await supabase
          .from('blog_posts')
          .insert([{ ...payload, sort_order: nextSortOrder }])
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

  async function handleTogglePin() {
    if (!postId) return
    setTogglingPin(true)
    try {
      if (isPinned) {
        const { error } = await supabase
          .from('blog_posts')
          .update({ is_pinned: false })
          .eq('id', postId)
        if (error) throw error
        setIsPinned(false)
        toast.success('Post unpinned')
      } else {
        // Only one post can be pinned at a time (also enforced by a partial
        // unique index in the DB - see add-blog-engagement-columns.sql), so
        // unset the current pinned post first, then pin this one.
        const { error: unsetError } = await supabase
          .from('blog_posts')
          .update({ is_pinned: false })
          .eq('is_pinned', true)
        if (unsetError) throw unsetError

        const { error: setError } = await supabase
          .from('blog_posts')
          .update({ is_pinned: true })
          .eq('id', postId)
        if (setError) throw setError
        setIsPinned(true)
        toast.success('Post pinned to the top of the Journal')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update pin status')
    } finally {
      setTogglingPin(false)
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
    <div className="min-w-0 max-w-6xl overflow-x-hidden">
      <Link
        href="/admin/blog"
        className="inline-flex items-center gap-1.5 text-xs text-foreground/40 hover:text-foreground/70 mb-4"
      >
        <ArrowLeft size={14} /> Back to Blog
      </Link>

      <div className="mb-6 flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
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
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleTogglePin}
              disabled={togglingPin}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] uppercase tracking-wider transition-colors disabled:opacity-50 sm:w-auto"
              style={
                isPinned
                  ? { background: gold.colors.metallic, color: '#000', borderColor: 'transparent' }
                  : { borderColor: gold.colors.border }
              }
              title={
                isPinned
                  ? 'Unpin this post'
                  : 'Pin this post to the top of the Journal (unpins any other pinned post)'
              }
            >
              {isPinned ? <PinOff size={12} /> : <Pin size={12} />}
              {isPinned ? 'Pinned' : 'Pin Post'}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] uppercase tracking-wider transition-colors hover:bg-danger/10 sm:w-auto"
              style={{ borderColor: gold.colors.border }}
            >
              <Trash2 size={12} className="text-danger/70" /> Delete Post
            </button>
          </div>
        )}
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-3 xl:gap-10">
        <div className="min-w-0 space-y-6 xl:col-span-2">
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

          <div className="rounded-xl border p-4" style={{ borderColor: gold.colors.border }}>
            <label className="text-xs text-foreground/50 mb-1 block">
              Key Takeaways{' '}
              <span className="text-foreground/30 normal-case">(optional, one per line)</span>
            </label>
            <textarea
              value={form.tldr}
              onChange={(e) => setForm({ ...form, tldr: e.target.value })}
              rows={4}
              placeholder={
                'A short, scannable summary - one point per line, e.g.:\nGuest count drives price more than venue size.\nSetup and breakdown labour is a separate line item.'
              }
              className="w-full bg-transparent text-sm text-foreground focus:outline-none resize-y"
            />
            <p className="text-[10px] text-foreground/30 mt-1">
              Shown as a &ldquo;Key Takeaways&rdquo; box at the top of the post. Structured,
              quotable summaries like this are what AI answer engines (ChatGPT, Perplexity, Google
              AI Overviews) tend to pull from directly - worth writing even though it doesn&apos;t
              change the page&apos;s own copy.
            </p>
          </div>

          <div>
            <label className="text-xs text-foreground/50 mb-1 block">Content</label>
            <BlogContentEditor
              initialContent={form.content}
              onChange={(html) => setForm((prev) => ({ ...prev, content: html }))}
            />

            <div
              className="mt-6 overflow-hidden rounded-2xl border bg-background"
              style={{ borderColor: gold.colors.border }}
            >
              <div className="border-b px-4 py-3" style={{ borderColor: gold.colors.border }}>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-foreground/50">
                  Reading preview
                </p>
              </div>

              <div className="max-w-3xl mx-auto px-4 py-6 md:px-6 md:py-8">
                <div className="mb-4 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-foreground/45">
                  <span>Journal</span>
                </div>

                {form.tags.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-2">
                    {form.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.18em]"
                        style={{ background: gold.colors.glow, color: gold.colors.light }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <h2 className="text-2xl md:text-4xl lg:text-5xl font-light text-foreground leading-tight">
                  {form.title.trim() || 'Your blog title'}
                </h2>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-foreground/50">
                  <span>{form.author_name.trim() || 'Events District Team'}</span>
                  <span className="flex items-center gap-1.5">
                    <Calendar size={13} />
                    {new Date().toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Eye size={13} />
                    {Math.max(
                      1,
                      Math.ceil(
                        (form.content
                          .replace(/<[^>]+>/g, '')
                          .trim()
                          .split(/\s+/)
                          .filter(Boolean).length ?? 1) / 180
                      )
                    )}{' '}
                    min read
                  </span>
                </div>

                {form.excerpt.trim() && (
                  <p className="mt-5 max-w-2xl text-sm leading-7 text-foreground/65 md:text-base">
                    {form.excerpt}
                  </p>
                )}

                {form.cover_image_url && (
                  <div
                    className="mt-6 overflow-hidden rounded-2xl border"
                    style={{ borderColor: gold.colors.border }}
                  >
                    <img
                      src={form.cover_image_url}
                      alt={form.cover_image_alt || form.title || 'Blog cover image'}
                      className="h-[220px] w-full object-cover md:h-[340px]"
                    />
                  </div>
                )}

                <div
                  className="blog-content mt-8 text-sm leading-7 text-foreground md:text-[15px] md:leading-8"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeBlogHtml(
                      autoEmbedYouTube(form.content || '<p>Start writing your article...</p>')
                    ),
                  }}
                />
              </div>
            </div>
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

        <div className="min-w-0 xl:col-span-1">
          <div className="space-y-6 xl:sticky xl:top-6">
            <div>
              <label className="text-xs text-foreground/50 mb-2 block">Cover Image</label>
              <ImageUpload
                existingImage={form.cover_image_url}
                onImageUploaded={(url) => setForm({ ...form, cover_image_url: url })}
                folder="blog"
              />
              {form.cover_image_url && (
                <div className="mt-3">
                  <label className="flex items-center gap-2 text-[10px] text-foreground/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customAlt}
                      onChange={(e) => {
                        const checked = e.target.checked
                        setCustomAlt(checked)
                        if (checked && !form.cover_image_alt) {
                          setForm((prev) => ({ ...prev, cover_image_alt: prev.title }))
                        }
                      }}
                      className="accent-current"
                    />
                    Use custom alt text (default: post title)
                  </label>
                  {customAlt && (
                    <input
                      type="text"
                      value={form.cover_image_alt}
                      onChange={(e) => setForm({ ...form, cover_image_alt: e.target.value })}
                      placeholder="Describe the image for screen readers"
                      className="w-full mt-2 bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    />
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Author</label>
              <select
                value={isKnownWriter(form.author_name) ? form.author_name : OTHER_WRITER}
                onChange={(e) => {
                  const value = e.target.value
                  if (value === OTHER_WRITER) {
                    setForm((prev) => ({
                      ...prev,
                      author_name: isKnownWriter(prev.author_name) ? '' : prev.author_name,
                    }))
                  } else {
                    setForm((prev) => ({
                      ...prev,
                      author_name: value,
                      author_role: '',
                      author_photo_url: '',
                    }))
                  }
                }}
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
              >
                {KNOWN_WRITERS.map((writer) => (
                  <option
                    key={writer.name}
                    value={writer.name}
                    className="bg-background text-foreground"
                  >
                    {writer.name}
                  </option>
                ))}
                <option value={OTHER_WRITER} className="bg-background text-foreground">
                  Other (guest writer)
                </option>
              </select>

              {!isKnownWriter(form.author_name) && (
                <div
                  className="mt-3 space-y-3 rounded-xl border p-3"
                  style={{ borderColor: gold.colors.border }}
                >
                  <input
                    type="text"
                    value={form.author_name}
                    onChange={(e) => setForm({ ...form, author_name: e.target.value })}
                    placeholder="Guest writer's name"
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                  <input
                    type="text"
                    value={form.author_role}
                    onChange={(e) => setForm({ ...form, author_role: e.target.value })}
                    placeholder="Role or bio line (optional)"
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                  <div>
                    <p className="text-[10px] text-foreground/40 mb-1.5">Photo (optional)</p>
                    <ImageUpload
                      existingImage={form.author_photo_url}
                      onImageUploaded={(url) => setForm({ ...form, author_photo_url: url })}
                      folder="blog-authors"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-foreground/50 block">Tags</label>
                <Link
                  href="/admin/blog/tags"
                  className="text-[10px] text-foreground/30 hover:text-foreground/60 transition-colors"
                >
                  Manage tags
                </Link>
              </div>
              <TagPicker value={form.tags} onChange={(tags) => setForm({ ...form, tags })} />
            </div>

            <div
              className="rounded-xl border p-4 space-y-3"
              style={{ borderColor: gold.colors.border }}
            >
              <p className="text-xs text-foreground/50">End-of-Post Quote CTA</p>
              <div
                className="flex rounded-full border p-0.5 text-[10px] uppercase tracking-wider"
                style={{ borderColor: gold.colors.border }}
              >
                <button
                  type="button"
                  onClick={() => setForm({ ...form, ctaMode: 'automatic' })}
                  className="flex-1 py-1.5 rounded-full transition-colors"
                  style={
                    form.ctaMode === 'automatic'
                      ? { background: gold.colors.metallic, color: '#000', fontWeight: 700 }
                      : { color: 'var(--foreground)', opacity: 0.5 }
                  }
                >
                  Automatic
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, ctaMode: 'manual' })}
                  className="flex-1 py-1.5 rounded-full transition-colors"
                  style={
                    form.ctaMode === 'manual'
                      ? { background: gold.colors.metallic, color: '#000', fontWeight: 700 }
                      : { color: 'var(--foreground)', opacity: 0.5 }
                  }
                >
                  Manual
                </button>
              </div>
              {form.ctaMode === 'automatic' ? (
                <p className="text-[10px] text-foreground/30">
                  Routed automatically from this post&apos;s tags (e.g. a Weddings-tagged post links
                  to the wedding quote flow) - fastest option, no extra input needed.
                </p>
              ) : (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={form.cta_label}
                    onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                    placeholder="Button label, e.g. Get Your Wedding Quote"
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                  <input
                    type="text"
                    value={form.cta_href}
                    onChange={(e) => setForm({ ...form, cta_href: e.target.value })}
                    placeholder="Link, e.g. /quote/wedding"
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>
              )}
            </div>

            <div
              className="rounded-xl border p-4 flex items-center justify-between"
              style={{ borderColor: gold.colors.border }}
            >
              <span className="text-xs text-foreground/50 flex items-center gap-1.5">
                <Eye size={12} /> Views
              </span>
              <span className="text-sm text-foreground text-right">
                {viewCount.toLocaleString()}
                <span className="block text-[10px] text-foreground/40 font-normal">
                  {monthlyViewCount.toLocaleString()} this month
                </span>
              </span>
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
