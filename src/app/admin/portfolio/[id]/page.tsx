'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Image as ImageIcon, MapPin, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { MultiImageUpload } from '@/components/admin/MultiImageUpload'
import type { PortfolioCategory } from '@/types/portfolio'

interface FormState {
  title: string
  category_id: number | null
  location: string
  guest_count: number | null
  event_date_label: string
  description: string
  highlights: string[]
  hero_image_url: string
  display_order: number
  is_published: boolean
}

const EMPTY_FORM: FormState = {
  title: '',
  category_id: null,
  location: '',
  guest_count: null,
  event_date_label: '',
  description: '',
  highlights: [],
  hero_image_url: '',
  display_order: 0,
  is_published: true,
}

export default function AdminPortfolioProjectPage() {
  const gold = useGold()
  const router = useRouter()
  const { confirm, dialog } = useConfirm()
  const params = useParams()
  const idParam = params.id as string
  const isNew = idParam === 'new'
  const projectId = isNew ? null : Number(idParam)

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<PortfolioCategory[]>([])
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [galleryImages, setGalleryImages] = useState<string[]>([])

  useEffect(() => {
    async function load() {
      const { data: categoriesData } = await supabase
        .from('portfolio_categories')
        .select('*')
        .order('display_order', { ascending: true })

      if (categoriesData) setCategories(categoriesData)

      if (!isNew && projectId) {
        const [{ data: project, error }, { data: images }] = await Promise.all([
          supabase.from('portfolio_projects').select('*').eq('id', projectId).single(),
          supabase
            .from('portfolio_images')
            .select('image_url, display_order')
            .eq('project_id', projectId)
            .order('display_order', { ascending: true }),
        ])

        if (error || !project) {
          toast.error('Project not found')
          router.push('/admin/portfolio')
          return
        }

        setForm({
          title: project.title,
          category_id: project.category_id,
          location: project.location || '',
          guest_count: project.guest_count,
          event_date_label: project.event_date_label || '',
          description: project.description || '',
          highlights: project.highlights || [],
          hero_image_url: project.hero_image_url || '',
          display_order: project.display_order,
          is_published: project.is_published,
        })
        setGalleryImages((images || []).map((img) => img.image_url))
      } else if (isNew) {
        const { count } = await supabase
          .from('portfolio_projects')
          .select('id', { count: 'exact', head: true })
        setForm((prev) => ({ ...prev, display_order: count || 0 }))
      }

      setLoading(false)
    }
    load()
  }, [isNew, projectId, router])

  function updateHighlight(index: number, value: string) {
    setForm((prev) => ({
      ...prev,
      highlights: prev.highlights.map((h, i) => (i === index ? value : h)),
    }))
  }

  function addHighlight() {
    setForm((prev) => ({ ...prev, highlights: [...prev.highlights, ''] }))
  }

  function removeHighlight(index: number) {
    setForm((prev) => ({ ...prev, highlights: prev.highlights.filter((_, i) => i !== index) }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.title.trim()) {
      toast.error('Title is required')
      return
    }

    setSaving(true)

    const payload = {
      title: form.title.trim(),
      category_id: form.category_id,
      location: form.location.trim() || null,
      guest_count: form.guest_count,
      event_date_label: form.event_date_label.trim() || null,
      description: form.description.trim() || null,
      highlights: form.highlights.map((h) => h.trim()).filter(Boolean),
      hero_image_url: form.hero_image_url || null,
      display_order: form.display_order,
      is_published: form.is_published,
    }

    let resolvedId = projectId

    if (isNew) {
      const { data, error } = await supabase
        .from('portfolio_projects')
        .insert([payload])
        .select()
        .single()
      if (error || !data) {
        toast.error(`Error creating project: ${error?.message}`)
        setSaving(false)
        return
      }
      resolvedId = data.id
    } else {
      const { error } = await supabase
        .from('portfolio_projects')
        .update(payload)
        .eq('id', resolvedId)
      if (error) {
        toast.error(`Error updating project: ${error.message}`)
        setSaving(false)
        return
      }
    }

    // Replace the gallery wholesale - simpler and safe for an infrequent admin save.
    const { error: deleteError } = await supabase
      .from('portfolio_images')
      .delete()
      .eq('project_id', resolvedId)
    if (deleteError) {
      toast.error(`Error saving gallery: ${deleteError.message}`)
      setSaving(false)
      return
    }

    if (galleryImages.length > 0) {
      const rows = galleryImages.map((image_url, display_order) => ({
        project_id: resolvedId,
        image_url,
        display_order,
      }))
      const { error: insertError } = await supabase.from('portfolio_images').insert(rows)
      if (insertError) {
        toast.error(`Error saving gallery: ${insertError.message}`)
        setSaving(false)
        return
      }
    }

    toast.success(isNew ? 'Project created' : 'Project updated')
    setSaving(false)
    router.push('/admin/portfolio')
  }

  async function handleDelete() {
    if (!projectId) return
    const confirmed = await confirm({
      title: 'Delete project?',
      description: `This removes "${form.title}" and its gallery from the portfolio permanently.`,
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('portfolio_projects').delete().eq('id', projectId)
    if (error) {
      toast.error(`Error deleting project: ${error.message}`)
      return
    }
    toast.success('Project deleted')
    router.push('/admin/portfolio')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  const selectedCategory = categories.find((cat) => cat.id === form.category_id)

  return (
    <div className="max-w-6xl">
      <Link
        href="/admin/portfolio"
        className="inline-flex items-center gap-1.5 text-xs text-foreground/40 hover:text-foreground/70 mb-4"
      >
        <ArrowLeft size={14} /> Back to Portfolio
      </Link>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-light text-foreground">
          {isNew ? 'New Project' : 'Edit Project'}
        </h1>
        {!isNew && (
          <button
            type="button"
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider border hover:bg-danger/10 transition-colors"
            style={{ borderColor: gold.colors.border }}
          >
            <Trash2 size={12} className="text-danger/70" /> Delete Project
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-3 gap-6 lg:gap-10">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs text-foreground/50 mb-1 block">Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Category</label>
                <select
                  value={form.category_id ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category_id: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                >
                  <option value="" className="bg-background">
                    No category
                  </option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-background">
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Nairobi, Kenya"
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Guest Count</label>
                <input
                  type="number"
                  min={0}
                  value={form.guest_count ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      guest_count: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                />
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Event Date</label>
                <input
                  type="text"
                  value={form.event_date_label}
                  onChange={(e) => setForm({ ...form, event_date_label: e.target.value })}
                  placeholder="March 2024"
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-1 block">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={4}
                className="w-full bg-transparent border rounded-lg p-3 text-sm text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
                style={{ borderColor: gold.colors.border }}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-foreground/50 block">Event Highlights</label>
                <button
                  type="button"
                  onClick={addHighlight}
                  className="flex items-center gap-1 text-[10px] uppercase tracking-wider"
                  style={{ color: gold.colors.light }}
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              <div className="space-y-2">
                {form.highlights.map((highlight, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={highlight}
                      onChange={(e) => updateHighlight(idx, e.target.value)}
                      className="flex-1 bg-transparent border-b border-foreground/20 py-1.5 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => removeHighlight(idx)}
                      className="p-1 rounded-full hover:bg-danger/10 transition-colors shrink-0"
                      aria-label="Remove highlight"
                    >
                      <Trash2 size={14} className="text-danger/60" />
                    </button>
                  </div>
                ))}
                {form.highlights.length === 0 && (
                  <p className="text-[10px] text-foreground/30">No highlights yet.</p>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs text-foreground/50 mb-2 block">Gallery</label>
              <MultiImageUpload
                images={galleryImages}
                onChange={setGalleryImages}
                folder="portfolio"
                preset="content"
              />
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-6 space-y-6">
              <div>
                <label className="text-xs text-foreground/50 mb-2 block">Hero Image</label>
                <p className="text-[10px] text-foreground/30 mb-3">
                  This is exactly how the hero image will appear on the public portfolio page.
                </p>

                <div
                  className="relative overflow-hidden rounded-xl aspect-[4/3] bg-foreground/5 border"
                  style={{ borderColor: gold.colors.border }}
                >
                  {form.hero_image_url ? (
                    <img
                      src={form.hero_image_url}
                      alt={form.title || 'Hero preview'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon size={28} className="text-foreground/20" />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <h3 className="text-white text-sm font-light mb-1 truncate">
                      {form.title || 'Untitled project'}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-white/70 text-[9px]">
                      {form.location && (
                        <span className="flex items-center gap-1">
                          <MapPin size={9} />
                          {form.location}
                        </span>
                      )}
                      {form.guest_count != null && (
                        <span className="flex items-center gap-1">
                          <Users size={9} />
                          {form.guest_count} guests
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="absolute top-2 left-2">
                    <span className="text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/60 text-white">
                      {selectedCategory?.name || 'Uncategorized'}
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <ImageUpload
                    existingImage={form.hero_image_url}
                    onImageUploaded={(url) => setForm({ ...form, hero_image_url: url })}
                    folder="portfolio"
                    preset="hero"
                  />
                </div>
              </div>

              <div
                className="flex items-center justify-between rounded-xl border p-4"
                style={{ borderColor: gold.colors.border }}
              >
                <div>
                  <p className="text-sm text-foreground">Published</p>
                  <p className="text-[10px] text-foreground/40">
                    Unpublished projects are hidden from the public portfolio page
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, is_published: !form.is_published })}
                  className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                    form.is_published ? '' : 'bg-foreground/20'
                  }`}
                  style={form.is_published ? gold.getMetallicStyle() : undefined}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${
                      form.is_published ? 'left-5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="flex gap-3">
                <Link
                  href="/admin/portfolio"
                  className="flex-1 py-2.5 rounded-full text-center text-[10px] uppercase tracking-wider font-medium border"
                  style={{ borderColor: gold.colors.border }}
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-60"
                  style={gold.getMetallicStyle()}
                >
                  {saving ? 'Saving...' : isNew ? 'Create Project' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {dialog}
    </div>
  )
}
