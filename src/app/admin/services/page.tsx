'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Edit2, Eye, EyeOff, Pin, PinOff, Plus, Search, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import { useConfirm } from '@/hooks/useConfirm'
import type { AdminDocumentData } from '@/lib/adminDocumentExport'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
}

type Category = {
  id: number
  name: string
  display_order: number
}

type Service = {
  id: number
  category_id: number
  slug: string
  name: string
  short_description: string
  full_description: string
  image_url: string | null
  image_alt: string
  tags: string[]
  related_services: string[]
  quote_href: string | null
  quote_cta: string | null
  has_packages: boolean
  has_build_your_own: boolean
  has_custom_quote: boolean
  is_published: boolean
  is_pinned: boolean
  display_order: number
}

type FormState = Omit<Service, 'id'>

const EMPTY_FORM: FormState = {
  category_id: 0,
  slug: '',
  name: '',
  short_description: '',
  full_description: '',
  image_url: null,
  image_alt: '',
  tags: [],
  related_services: [],
  quote_href: null,
  quote_cta: null,
  has_packages: false,
  has_build_your_own: false,
  has_custom_quote: true,
  is_published: true,
  is_pinned: false,
  display_order: 0,
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function ServiceTagPicker({
  value,
  onChange,
}: {
  value: string[]
  onChange: (tags: string[]) => void
}) {
  const [input, setInput] = useState('')

  function addTag() {
    const tag = input.trim()
    if (!tag || value.some((item) => item.toLowerCase() === tag.toLowerCase())) return
    onChange([...value, tag])
    setInput('')
  }

  return (
    <div className="rounded-lg border p-2" style={{ borderColor: gold.border }}>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {value.map((tag) => (
          <button
            type="button"
            key={tag}
            onClick={() => onChange(value.filter((item) => item !== tag))}
            className="rounded-full px-2 py-1 text-[10px]"
            style={{ background: gold.glow, color: gold.light }}
          >
            {tag} x
          </button>
        ))}
      </div>
      <input
        value={input}
        onChange={(event) => setInput(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault()
            addTag()
          }
        }}
        placeholder="Type a tag and press Enter"
        className="w-full bg-transparent text-sm outline-none"
      />
    </div>
  )
}

export default function AdminServicesPage() {
  const { confirm, dialog } = useConfirm()
  const [categories, setCategories] = useState<Category[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all')
  const [editing, setEditing] = useState<Service | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [categoryResult, serviceResult] = await Promise.all([
      supabase
        .from('marketing_service_categories')
        .select('id, name, display_order')
        .order('display_order'),
      supabase
        .from('marketing_services')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('display_order'),
    ])
    if (categoryResult.error || serviceResult.error) {
      toast.error('Apply the services CMS migration before using this screen.')
    } else {
      setCategories((categoryResult.data || []) as Category[])
      setServices((serviceResult.data || []) as Service[])
    }
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || 0,
      display_order: services.length + 1,
    })
  }

  function openEdit(service: Service) {
    setEditing(service)
    setForm({
      ...service,
      tags: service.tags || [],
      related_services: service.related_services || [],
    })
  }

  function closeEditor() {
    setEditing(null)
    setForm(EMPTY_FORM)
  }

  async function saveService(event: React.FormEvent) {
    event.preventDefault()
    if (!form.category_id || !form.name.trim() || !form.slug.trim()) {
      toast.error('Category, name, and slug are required.')
      return
    }
    setSaving(true)
    const payload = {
      ...form,
      name: form.name.trim(),
      slug: slugify(form.slug),
      image_alt: form.image_alt.trim() || form.name.trim(),
    }
    if (payload.is_pinned) {
      await supabase.from('marketing_services').update({ is_pinned: false }).eq('is_pinned', true)
    }
    const result = editing
      ? await supabase.from('marketing_services').update(payload).eq('id', editing.id)
      : await supabase.from('marketing_services').insert(payload)
    setSaving(false)
    if (result.error) {
      toast.error('Could not save service.')
      return
    }
    toast.success(editing ? 'Service updated.' : 'Service created.')
    closeEditor()
    await loadData()
  }

  async function togglePublished(service: Service) {
    const { error } = await supabase
      .from('marketing_services')
      .update({ is_published: !service.is_published })
      .eq('id', service.id)
    if (error) toast.error('Could not update publishing state.')
    else await loadData()
  }

  async function togglePinned(service: Service) {
    if (!service.is_pinned)
      await supabase.from('marketing_services').update({ is_pinned: false }).eq('is_pinned', true)
    const { error } = await supabase
      .from('marketing_services')
      .update({ is_pinned: !service.is_pinned })
      .eq('id', service.id)
    if (error) toast.error('Could not update pinned state.')
    else await loadData()
  }

  async function deleteService(service: Service) {
    const confirmed = await confirm({
      title: 'Delete service?',
      description: `Remove ${service.name} from the services catalog?`,
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return
    const { error } = await supabase.from('marketing_services').delete().eq('id', service.id)
    if (error) toast.error('Could not delete service.')
    else {
      toast.success('Service deleted.')
      await loadData()
    }
  }

  const filtered = services.filter((service) => {
    const query = search.trim().toLowerCase()
    const matchesSearch =
      !query ||
      [service.name, service.short_description, ...(service.tags || [])].some((value) =>
        value.toLowerCase().includes(query)
      )
    return matchesSearch && (categoryFilter === 'all' || service.category_id === categoryFilter)
  })
  const serviceExportData: AdminDocumentData = {
    title: 'Services CMS',
    subtitle: `Filtered services | ${filtered.length} record(s)`,
    filename: `eventsdistrict-services-${new Date().toISOString().slice(0, 10)}`,
    columns: [
      { key: 'name', label: 'Service', width: 1.5 },
      { key: 'category', label: 'Category' },
      { key: 'slug', label: 'Slug' },
      { key: 'status', label: 'Status' },
      { key: 'pinned', label: 'Pinned' },
      { key: 'tags', label: 'Tags', width: 1.5 },
      { key: 'description', label: 'Short description', width: 2.5 },
      { key: 'quote', label: 'Quote page' },
    ],
    rows: filtered.map((service) => ({
      name: service.name,
      category:
        categories.find((category) => category.id === service.category_id)?.name || 'Unknown',
      slug: service.slug,
      status: service.is_published ? 'Published' : 'Draft',
      pinned: service.is_pinned ? 'Yes' : 'No',
      tags: (service.tags || []).join(', '),
      description: service.short_description,
      quote: service.quote_href || '',
    })),
  }

  if (loading)
    return (
      <div className="flex h-64 items-center justify-center text-sm text-foreground/50">
        Loading services...
      </div>
    )

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-light text-foreground">Services CMS</h1>
          <p className="mt-1 text-sm text-foreground/40">
            Control the public services catalog, discovery tags, and imagery.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminDocumentExports data={serviceExportData} />
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-black"
            style={{ background: gold.metallic }}
          >
            <Plus size={14} /> Add service
          </button>
        </div>
      </div>

      <div className="mb-6 grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services or tags"
            className="w-full rounded-xl border bg-transparent py-3 pl-9 pr-3 text-sm outline-none"
            style={{ borderColor: gold.border }}
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="rounded-xl border bg-background px-3 text-sm outline-none"
          style={{ borderColor: gold.border }}
        >
          <option value="all">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4">
        {filtered.map((service) => (
          <div
            key={service.id}
            className="flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-lg bg-foreground/5 sm:w-40">
              {service.image_url && (
                <Image
                  src={service.image_url}
                  alt={service.image_alt || service.name}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
              )}
              {service.is_pinned && (
                <span
                  className="absolute left-2 top-2 rounded-full px-2 py-1 text-[8px] font-bold uppercase text-black"
                  style={{ background: gold.metallic }}
                >
                  Pinned
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-light text-foreground">{service.name}</h2>
                <span
                  className={`rounded-full px-2 py-1 text-[9px] ${service.is_published ? 'bg-green-500/15 text-green-600' : 'bg-foreground/10 text-foreground/50'}`}
                >
                  {service.is_published ? 'Published' : 'Draft'}
                </span>
              </div>
              <p className="mt-1 text-xs text-foreground/45">
                {categories.find((category) => category.id === service.category_id)?.name ||
                  'Uncategorized'}{' '}
                · Order {service.display_order}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(service.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border px-2 py-1 text-[9px] text-foreground/55"
                    style={{ borderColor: gold.border }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => void togglePinned(service)}
                aria-label={service.is_pinned ? 'Unpin service' : 'Pin service'}
                className="rounded-full p-2 hover:bg-foreground/10"
              >
                {service.is_pinned ? <PinOff size={16} /> : <Pin size={16} />}
              </button>
              <button
                type="button"
                onClick={() => void togglePublished(service)}
                aria-label={service.is_published ? 'Unpublish service' : 'Publish service'}
                className="rounded-full p-2 hover:bg-foreground/10"
              >
                {service.is_published ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              <button
                type="button"
                onClick={() => openEdit(service)}
                aria-label="Edit service"
                className="rounded-full p-2 hover:bg-foreground/10"
              >
                <Edit2 size={16} />
              </button>
              <button
                type="button"
                onClick={() => void deleteService(service)}
                aria-label="Delete service"
                className="rounded-full p-2 text-danger/70 hover:bg-danger/10"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing !== null || form.category_id !== 0 ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4">
          <div
            className="mx-auto my-6 max-w-3xl rounded-2xl border bg-background"
            style={{ borderColor: gold.border }}
          >
            <div
              className="flex items-center justify-between border-b p-5"
              style={{ borderColor: gold.border }}
            >
              <h2 className="text-xl font-light">{editing ? 'Edit service' : 'New service'}</h2>
              <button type="button" onClick={closeEditor} aria-label="Close editor">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveService} className="grid gap-6 p-5 lg:grid-cols-[1fr_280px]">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                        slug: editing ? form.slug : slugify(e.target.value),
                      })
                    }
                    placeholder="Service name"
                    className="border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                  />
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="Slug"
                    className="border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                  />
                </div>
                <select
                  required
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                  className="w-full rounded-lg border bg-background p-3 text-sm outline-none"
                  style={{ borderColor: gold.border }}
                >
                  <option value={0}>Choose category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <input
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  placeholder="Short description"
                  className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                />
                <textarea
                  required
                  rows={6}
                  value={form.full_description}
                  onChange={(e) => setForm({ ...form, full_description: e.target.value })}
                  placeholder="Full description"
                  className="w-full resize-none rounded-lg border bg-transparent p-3 text-sm outline-none"
                  style={{ borderColor: gold.border }}
                />
                <ServiceTagPicker
                  value={form.tags}
                  onChange={(tags) => setForm({ ...form, tags })}
                />
                <input
                  value={form.related_services.join(', ')}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      related_services: e.target.value
                        .split(',')
                        .map((value) => value.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Related services, separated by commas"
                  className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    value={form.quote_href || ''}
                    onChange={(e) => setForm({ ...form, quote_href: e.target.value || null })}
                    placeholder="Quote link, e.g. /quote/wedding"
                    className="border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                  />
                  <input
                    value={form.quote_cta || ''}
                    onChange={(e) => setForm({ ...form, quote_cta: e.target.value || null })}
                    placeholder="Quote button label"
                    className="border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    type="number"
                    value={form.display_order}
                    onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
                    placeholder="Display order"
                    className="border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                  />
                  <input
                    value={form.image_alt}
                    onChange={(e) => setForm({ ...form, image_alt: e.target.value })}
                    placeholder="Image alt text"
                    className="border-b border-foreground/20 bg-transparent py-2 text-sm outline-none"
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    ['has_packages', 'Has packages'],
                    ['has_build_your_own', 'Build your own'],
                    ['has_custom_quote', 'Custom quote'],
                    ['is_published', 'Published'],
                    ['is_pinned', 'Pin to top'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-sm text-foreground/65">
                      <input
                        type="checkbox"
                        checked={Boolean(form[key as keyof FormState])}
                        onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs text-foreground/50">Service image</p>
                <ImageUpload
                  existingImage={form.image_url || undefined}
                  onImageUploaded={(url) => setForm({ ...form, image_url: url || null })}
                  folder="items"
                  preset="card"
                />
                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={closeEditor}
                    className="flex-1 rounded-full border py-2 text-[10px] uppercase tracking-widest"
                    style={{ borderColor: gold.border }}
                  >
                    Cancel
                  </button>
                  <button
                    disabled={saving}
                    className="flex-1 rounded-full py-2 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-60"
                    style={{ background: gold.metallic }}
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {dialog}
    </div>
  )
}
