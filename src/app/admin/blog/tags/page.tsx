// src/app/admin/blog/tags/page.tsx
// Admin screen for the blog_tags registry that powers the post editor's tag
// picker (TagPicker.tsx). Direct-to-Supabase, RLS-protected — same pattern
// as every other admin CRUD screen (AGENTS.md Invariant #1/#3). Deleting a
// tag here only removes it from the picker's suggestions; it does not touch
// any post that already has it, since a post's own `tags` array is
// independent of this table.

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Hash, Plus, Tag as TagIcon, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { EmptyState } from '@/components/admin/EmptyState'

interface BlogTag {
  id: number
  name: string
  usageCount: number
}

export default function BlogTagsPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()
  const [tags, setTags] = useState<BlogTag[]>([])
  const [loading, setLoading] = useState(true)
  const [newTag, setNewTag] = useState('')
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    fetchTags()
  }, [])

  async function fetchTags() {
    const [tagsResult, postsResult] = await Promise.all([
      supabase.from('blog_tags').select('id, name').order('name'),
      supabase.from('blog_posts').select('tags'),
    ])

    if (tagsResult.error) {
      toast.error('Failed to load tags')
      setLoading(false)
      return
    }

    // Usage counts are a nice-to-have (informs whether deleting a tag is
    // safe) — a failed fetch here shouldn't block the registry itself from
    // loading, it just falls back to 0 for every tag.
    const usage = new Map<string, number>()
    if (!postsResult.error) {
      for (const row of postsResult.data || []) {
        for (const tag of (row.tags as string[]) || []) {
          usage.set(tag, (usage.get(tag) ?? 0) + 1)
        }
      }
    }

    setTags(
      (tagsResult.data || []).map((row) => ({
        id: row.id,
        name: row.name,
        usageCount: usage.get(row.name) ?? 0,
      }))
    )
    setLoading(false)
  }

  async function handleAdd() {
    const name = newTag.trim()
    if (!name) return
    if (tags.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      toast.error('That tag already exists')
      return
    }
    setAdding(true)
    const { error } = await supabase.from('blog_tags').insert([{ name }])
    setAdding(false)
    if (error) {
      toast.error(`Error adding tag: ${error.message}`)
      return
    }
    toast.success('Tag added')
    setNewTag('')
    fetchTags()
  }

  async function handleDelete(tag: BlogTag) {
    const usageNote =
      tag.usageCount > 0
        ? ` It's currently used by ${tag.usageCount} post${tag.usageCount === 1 ? '' : 's'} — they'll keep it unchanged.`
        : ''
    const confirmed = await confirm({
      title: 'Delete tag?',
      description: `"${tag.name}" will no longer appear as a pickable option.${usageNote}`,
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('blog_tags').delete().eq('id', tag.id)
    if (error) {
      toast.error(`Error deleting tag: ${error.message}`)
      return
    }
    toast.success('Tag deleted')
    fetchTags()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  const unusedCount = tags.filter((t) => t.usageCount === 0).length
  const topTag = tags.slice().sort((a, b) => b.usageCount - a.usageCount)[0]

  return (
    <div>
      <Link
        href="/admin/blog"
        className="inline-flex items-center gap-1.5 text-xs text-foreground/40 hover:text-foreground/70 mb-4"
      >
        <ArrowLeft size={14} /> Back to Blog
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-light text-foreground">Blog Tags</h1>
        <p className="text-foreground/40 text-sm mt-1">
          Manage the tags available when writing a post. Adding one here makes it pickable right
          away — typing a brand-new tag while writing a post adds it here too.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {tags.length}
            </span>
            <TagIcon size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider">Total Tags</p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {unusedCount}
            </span>
            <Hash size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider">Unused</p>
        </div>

        <div
          className="rounded-xl border p-4 col-span-2 lg:col-span-1"
          style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
        >
          <div className="flex items-center justify-between mb-1">
            <span
              className="text-lg font-light truncate"
              style={{ color: gold.colors.light }}
              title={topTag?.name}
            >
              {topTag && topTag.usageCount > 0 ? topTag.name : '—'}
            </span>
            <TagIcon size={18} className="text-foreground/40 shrink-0" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider">Most Used</p>
        </div>
      </div>

      <div
        className="rounded-xl border p-4 flex flex-col sm:flex-row gap-2 mb-6"
        style={{ borderColor: gold.colors.border }}
      >
        <input
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleAdd()
            }
          }}
          placeholder="New tag name, e.g. Weddings"
          className="flex-1 bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
        />
        <button
          onClick={handleAdd}
          disabled={adding || !newTag.trim()}
          className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-50 shrink-0"
          style={gold.getMetallicStyle()}
        >
          <Plus size={14} /> Add Tag
        </button>
      </div>

      {tags.length === 0 ? (
        <EmptyState
          icon={TagIcon}
          title="No tags yet"
          description="Add one above, or just type a new tag while writing a post."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="rounded-xl border p-3.5 flex items-center justify-between gap-2 hover:bg-foreground/5 transition-colors"
              style={{ borderColor: gold.colors.border }}
            >
              <div className="min-w-0">
                <p className="text-sm text-foreground truncate">{tag.name}</p>
                <p className="text-[10px] text-foreground/40 mt-0.5">
                  {tag.usageCount === 0
                    ? 'Unused'
                    : `${tag.usageCount} post${tag.usageCount === 1 ? '' : 's'}`}
                </p>
              </div>
              <button
                onClick={() => handleDelete(tag)}
                className="p-1.5 rounded-full hover:bg-danger/10 transition-colors shrink-0"
                aria-label={`Delete ${tag.name}`}
              >
                <Trash2 size={13} className="text-danger/60" />
              </button>
            </div>
          ))}
        </div>
      )}

      {dialog}
    </div>
  )
}
