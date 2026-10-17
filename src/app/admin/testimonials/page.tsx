'use client'

import { FormEvent, useEffect, useState } from 'react'
import { GripVertical, Loader2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useConfirm } from '@/hooks/useConfirm'
import { useGold } from '@/hooks/useGold'
import { ImageUpload } from '@/components/admin/ImageUpload'
import type {
  HomepageTestimonial,
  HomepageTestimonialsSettings,
  HomepageTrustMetric,
} from '@/lib/data'

type TestimonialRow = HomepageTestimonial & { is_published: boolean; display_order: number }

const DEFAULT_SETTINGS: HomepageTestimonialsSettings = {
  eyebrow: 'Client stories',
  heading: 'What clients say',
  headingAccent: 'after.',
  ratingValue: '4.9',
  ratingDescription: 'Based on 150+ verified reviews',
  ctaDescription: 'Ready to become our next success story?',
  ctaLabel: 'Get Your Free Quote',
  ctaHref: '/quote',
  metrics: [
    { value: '150+', label: 'Events delivered', sub: 'across Kenya & beyond' },
    { value: '4.9/5', label: 'Average rating', sub: 'from 150+ reviews' },
    { value: '10+', label: 'Years expertise', sub: 'in luxury décor' },
    { value: '98%', label: 'Satisfaction rate', sub: 'or we make it right' },
  ],
}

function emptyTestimonial(displayOrder: number): TestimonialRow {
  return {
    id: -Date.now(),
    name: '',
    role: '',
    event: '',
    avatar: '',
    rating: 5,
    quote: '',
    keyWord: '',
    category: '',
    is_published: true,
    display_order: displayOrder,
  }
}

function Field({
  label,
  value,
  onChange,
  multiline = false,
  required = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  required?: boolean
}) {
  const className =
    'mt-1.5 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-[var(--gold-light)]'
  return (
    <label className="block text-xs text-foreground/60">
      {label}
      {multiline ? (
        <textarea
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={4}
          className={`${className} resize-y`}
        />
      ) : (
        <input
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={className}
        />
      )}
    </label>
  )
}

export default function AdminTestimonialsPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()
  const [settings, setSettings] = useState<HomepageTestimonialsSettings>(DEFAULT_SETTINGS)
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  async function loadContent() {
    const [settingsResult, testimonialsResult] = await Promise.all([
      supabase.from('homepage_testimonial_settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('homepage_testimonials')
        .select('*')
        .order('display_order', { ascending: true }),
    ])

    if (settingsResult.error || testimonialsResult.error) {
      toast.error('Could not load testimonial content. Apply the testimonials migration first.')
      setLoading(false)
      return
    }

    if (settingsResult.data) {
      setSettings({
        eyebrow: settingsResult.data.eyebrow,
        heading: settingsResult.data.heading,
        headingAccent: settingsResult.data.heading_accent,
        ratingValue: settingsResult.data.rating_value,
        ratingDescription: settingsResult.data.rating_description,
        ctaDescription: settingsResult.data.cta_description,
        ctaLabel: settingsResult.data.cta_label,
        ctaHref: settingsResult.data.cta_href,
        metrics: Array.isArray(settingsResult.data.metrics)
          ? (settingsResult.data.metrics as HomepageTrustMetric[])
          : DEFAULT_SETTINGS.metrics,
      })
    }

    if (testimonialsResult.data) {
      setTestimonials(
        testimonialsResult.data.map((row) => ({
          id: row.id,
          name: row.name,
          role: row.role,
          event: row.event,
          avatar: row.avatar_url,
          rating: row.rating,
          quote: row.quote,
          keyWord: row.key_word,
          category: row.category,
          is_published: row.is_published,
          display_order: row.display_order,
        }))
      )
    }
    setLoading(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount, same pattern as the existing admin CRUD pages
    loadContent()
  }, [])

  function updateTestimonial(id: number, patch: Partial<TestimonialRow>) {
    setTestimonials((current) =>
      current.map((testimonial) =>
        testimonial.id === id ? { ...testimonial, ...patch } : testimonial
      )
    )
  }

  function updateMetric(index: number, patch: Partial<HomepageTrustMetric>) {
    setSettings((current) => ({
      ...current,
      metrics: current.metrics.map((metric, metricIndex) =>
        metricIndex === index ? { ...metric, ...patch } : metric
      ),
    }))
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    const { error } = await supabase.from('homepage_testimonial_settings').upsert({
      id: 1,
      eyebrow: settings.eyebrow.trim(),
      heading: settings.heading.trim(),
      heading_accent: settings.headingAccent.trim(),
      rating_value: settings.ratingValue.trim(),
      rating_description: settings.ratingDescription.trim(),
      cta_description: settings.ctaDescription.trim(),
      cta_label: settings.ctaLabel.trim(),
      cta_href: settings.ctaHref.trim(),
      metrics: settings.metrics,
      updated_at: new Date().toISOString(),
    })
    setSaving(false)
    if (error) toast.error('Could not save section settings.')
    else toast.success('Testimonial section settings saved.')
  }

  async function restoreSettings() {
    const confirmed = await confirm({
      title: 'Restore testimonial section defaults?',
      description:
        'This restores the section copy, rating summary, call to action, and trust metrics.',
      confirmLabel: 'Restore defaults',
    })
    if (!confirmed) return

    setSaving(true)
    const { error } = await supabase.from('homepage_testimonial_settings').upsert({
      id: 1,
      eyebrow: DEFAULT_SETTINGS.eyebrow,
      heading: DEFAULT_SETTINGS.heading,
      heading_accent: DEFAULT_SETTINGS.headingAccent,
      rating_value: DEFAULT_SETTINGS.ratingValue,
      rating_description: DEFAULT_SETTINGS.ratingDescription,
      cta_description: DEFAULT_SETTINGS.ctaDescription,
      cta_label: DEFAULT_SETTINGS.ctaLabel,
      cta_href: DEFAULT_SETTINGS.ctaHref,
      metrics: DEFAULT_SETTINGS.metrics,
      updated_at: new Date().toISOString(),
    })
    setSaving(false)

    if (error) {
      toast.error('Could not restore section defaults.')
      return
    }

    setSettings(DEFAULT_SETTINGS)
    toast.success('Testimonial section restored to defaults.')
  }

  async function saveTestimonial(event: FormEvent, testimonial: TestimonialRow) {
    event.preventDefault()
    if (!testimonial.name.trim() || !testimonial.quote.trim()) {
      toast.error('Name and quote are required.')
      return
    }

    setSaving(true)
    const payload = {
      name: testimonial.name.trim(),
      role: testimonial.role.trim(),
      event: testimonial.event.trim(),
      avatar_url: testimonial.avatar.trim(),
      rating: Math.max(1, Math.min(5, testimonial.rating)),
      quote: testimonial.quote.trim(),
      key_word: testimonial.keyWord.trim(),
      category: testimonial.category.trim(),
      is_published: testimonial.is_published,
      display_order: testimonial.display_order,
      updated_at: new Date().toISOString(),
    }
    const result =
      testimonial.id > 0
        ? await supabase.from('homepage_testimonials').update(payload).eq('id', testimonial.id)
        : await supabase.from('homepage_testimonials').insert(payload).select('*').single()

    setSaving(false)
    if (result.error) {
      toast.error('Could not save this testimonial.')
      return
    }

    if (testimonial.id < 0 && result.data) {
      setTestimonials((current) =>
        current.map((item) =>
          item.id === testimonial.id
            ? {
                ...item,
                id: result.data.id,
              }
            : item
        )
      )
    }
    toast.success('Testimonial saved.')
  }

  async function deleteTestimonial(testimonial: TestimonialRow) {
    const confirmed = await confirm({
      title: 'Delete this testimonial?',
      description: 'This removes it from the homepage permanently.',
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    if (testimonial.id < 0) {
      setTestimonials((current) => current.filter((item) => item !== testimonial))
      return
    }

    const { error } = await supabase.from('homepage_testimonials').delete().eq('id', testimonial.id)
    if (error) toast.error('Could not delete this testimonial.')
    else {
      setTestimonials((current) => current.filter((item) => item.id !== testimonial.id))
      toast.success('Testimonial deleted.')
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 size={22} className="animate-spin text-[var(--gold-light)]" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[10px] uppercase tracking-[0.35em] text-[var(--gold-light)]">
          Homepage content
        </p>
        <h1 className="mt-2 text-2xl font-light text-foreground">Testimonials</h1>
        <p className="mt-1 max-w-3xl text-sm text-foreground/45">
          Edit the complete client-stories section, including its copy, trust metrics, call to
          action, and published testimonials.
        </p>
      </div>

      <form
        onSubmit={saveSettings}
        className="rounded-2xl border p-5 md:p-6"
        style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-light">Section settings</h2>
            <p className="text-xs text-foreground/40">
              These fields control the surrounding homepage content.
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={restoreSettings}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-foreground/70 disabled:opacity-50"
              style={{ borderColor: gold.colors.border }}
            >
              <RotateCcw size={14} /> Restore defaults
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
              style={{ background: gold.colors.metallic }}
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
              settings
            </button>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Eyebrow"
            value={settings.eyebrow}
            onChange={(value) => setSettings({ ...settings, eyebrow: value })}
            required
          />
          <Field
            label="Heading"
            value={settings.heading}
            onChange={(value) => setSettings({ ...settings, heading: value })}
            required
          />
          <Field
            label="Heading accent"
            value={settings.headingAccent}
            onChange={(value) => setSettings({ ...settings, headingAccent: value })}
            required
          />
          <Field
            label="Rating value"
            value={settings.ratingValue}
            onChange={(value) => setSettings({ ...settings, ratingValue: value })}
            required
          />
          <Field
            label="Rating description"
            value={settings.ratingDescription}
            onChange={(value) => setSettings({ ...settings, ratingDescription: value })}
            required
          />
          <Field
            label="CTA description"
            value={settings.ctaDescription}
            onChange={(value) => setSettings({ ...settings, ctaDescription: value })}
            required
          />
          <Field
            label="CTA label"
            value={settings.ctaLabel}
            onChange={(value) => setSettings({ ...settings, ctaLabel: value })}
            required
          />
          <Field
            label="CTA link"
            value={settings.ctaHref}
            onChange={(value) => setSettings({ ...settings, ctaHref: value })}
            required
          />
        </div>
        <div className="mt-6">
          <h3 className="mb-3 text-sm font-medium text-foreground/70">Trust metrics</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {settings.metrics.map((metric, index) => (
              <div
                key={index}
                className="grid gap-2 rounded-xl border p-3 sm:grid-cols-3"
                style={{ borderColor: gold.colors.border }}
              >
                <input
                  aria-label={`Metric ${index + 1} value`}
                  value={metric.value}
                  onChange={(event) => updateMetric(index, { value: event.target.value })}
                  placeholder="Value"
                  className="rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none"
                />
                <input
                  aria-label={`Metric ${index + 1} label`}
                  value={metric.label}
                  onChange={(event) => updateMetric(index, { label: event.target.value })}
                  placeholder="Label"
                  className="rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none"
                />
                <input
                  aria-label={`Metric ${index + 1} detail`}
                  value={metric.sub}
                  onChange={(event) => updateMetric(index, { sub: event.target.value })}
                  placeholder="Detail"
                  className="rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </form>

      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-light">Client stories</h2>
            <p className="text-xs text-foreground/40">
              Unpublished stories stay in admin but disappear from the homepage.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setTestimonials((current) => [...current, emptyTestimonial(current.length + 1)])
            }
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-foreground/70"
            style={{ borderColor: gold.colors.border }}
          >
            <Plus size={14} /> Add story
          </button>
        </div>

        {testimonials.map((testimonial, index) => (
          <form
            key={`${testimonial.id}-${index}`}
            onSubmit={(event) => saveTestimonial(event, testimonial)}
            className="rounded-2xl border p-5 md:p-6"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-foreground/40">
                <GripVertical size={15} /> Story {index + 1}
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs text-foreground/60">
                  <input
                    type="checkbox"
                    checked={testimonial.is_published}
                    onChange={(event) =>
                      updateTestimonial(testimonial.id, { is_published: event.target.checked })
                    }
                  />{' '}
                  Published
                </label>
                <button
                  type="button"
                  onClick={() => deleteTestimonial(testimonial)}
                  className="rounded-full p-2 text-red-500/70 hover:bg-red-500/10"
                  title="Delete testimonial"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
                  style={{ background: gold.colors.metallic }}
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}{' '}
                  Save story
                </button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Client name"
                value={testimonial.name}
                onChange={(value) => updateTestimonial(testimonial.id, { name: value })}
                required
              />
              <Field
                label="Role"
                value={testimonial.role}
                onChange={(value) => updateTestimonial(testimonial.id, { role: value })}
              />
              <Field
                label="Event"
                value={testimonial.event}
                onChange={(value) => updateTestimonial(testimonial.id, { event: value })}
              />
              <Field
                label="Category"
                value={testimonial.category}
                onChange={(value) => updateTestimonial(testimonial.id, { category: value })}
              />
              <div className="md:col-span-2">
                <p className="text-xs text-foreground/60">Profile image</p>
                <div className="mt-1.5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
                  <ImageUpload
                    existingImage={testimonial.avatar || undefined}
                    onImageUploaded={(url) => updateTestimonial(testimonial.id, { avatar: url })}
                    folder="testimonials"
                    preset="avatar"
                    square
                  />
                  <Field
                    label="Image URL"
                    value={testimonial.avatar}
                    onChange={(value) => updateTestimonial(testimonial.id, { avatar: value })}
                  />
                </div>
              </div>
              <label className="block text-xs text-foreground/60">
                Rating
                <select
                  value={testimonial.rating}
                  onChange={(event) =>
                    updateTestimonial(testimonial.id, { rating: Number(event.target.value) })
                  }
                  className="mt-1.5 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none"
                >
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <option key={rating} value={rating} className="bg-background">
                      {rating} stars
                    </option>
                  ))}
                </select>
              </label>
              <Field
                label="Highlight keyword"
                value={testimonial.keyWord}
                onChange={(value) => updateTestimonial(testimonial.id, { keyWord: value })}
              />
              <label className="block text-xs text-foreground/60">
                Display order
                <input
                  type="number"
                  min="0"
                  value={testimonial.display_order}
                  onChange={(event) =>
                    updateTestimonial(testimonial.id, { display_order: Number(event.target.value) })
                  }
                  className="mt-1.5 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none"
                />
              </label>
              <div className="md:col-span-2">
                <Field
                  label="Quote"
                  value={testimonial.quote}
                  onChange={(value) => updateTestimonial(testimonial.id, { quote: value })}
                  multiline
                  required
                />
              </div>
            </div>
          </form>
        ))}
      </div>
      {dialog}
    </div>
  )
}
