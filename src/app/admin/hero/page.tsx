'use client'

import Image from 'next/image'
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react'
import { Check, ImageUp, Link as LinkIcon, Loader2, RotateCcw, Save, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { adminFetch } from '@/lib/adminFetch'
import { prepareImageForUpload, readImageUploadResponse } from '@/lib/imageUpload'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'

interface HeroSlide {
  slot: number
  tagline: string
  title: string
  subtitle: string
  description: string
  ctaText: string
  ctaLink: string
  secondaryCta: string
  secondaryLink: string
  tertiaryCta: string
  tertiaryLink: string
  features: Array<{ label: string; description: string }>
  stats: Array<{ value: string; label: string }>
  desktopImageUrl: string
  mobileImageUrl: string
  altText: string
}

interface HeroForm extends HeroSlide {
  desktopSource: 'upload' | 'url'
  mobileSource: 'upload' | 'url'
}

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    slot: 1,
    tagline: 'Event Design, Nairobi, Kenya',
    title: 'Plan Your Event.',
    subtitle: 'Effortlessly.',
    description:
      'Design your perfect event with our instant quote tool. Choose what you want, see pricing in real-time, and book with confidence.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    features: [
      { label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '10+', label: 'Years Experience' },
      { value: '150+', label: 'Events Delivered' },
      { value: '30+', label: 'Event Types' },
    ],
    desktopImageUrl: '/images/hero/desktop/dslide1.webp',
    mobileImageUrl: '/images/hero/mobile/mslide1.webp',
    altText: 'Events District event planning and decor in Nairobi',
  },
  {
    slot: 2,
    tagline: 'Plan Your Event in Minutes',
    title: 'Build Your Own',
    subtitle: 'Quote in 2 Minutes.',
    description:
      'Choose exactly what you want. Adjust quantities. See your price change in real time. No emails, no waiting, just instant, transparent event pricing.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    features: [
      { label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '4.9', label: 'From 150+ happy clients' },
      { value: '10+', label: 'Years' },
      { value: '150+', label: 'Events' },
    ],
    desktopImageUrl: '/images/hero/desktop/dslide2.webp',
    mobileImageUrl: '/images/hero/mobile/mslide2.webp',
    altText: 'Custom event quote planning with Events District',
  },
  {
    slot: 3,
    tagline: 'Live Pricing, No Surprises',
    title: 'Packages That',
    subtitle: 'Fit Your Budget.',
    description:
      'Choose from Essential, Signature, or Luxury tiers. Adjust guest count and see your exact price update instantly. No hidden fees, no fine print.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    features: [
      { label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '4.9', label: 'From 150+ happy clients' },
      { value: '10+', label: 'Years' },
      { value: '150+', label: 'Events' },
    ],
    desktopImageUrl: '/images/hero/desktop/birthdayhorizontal.webp',
    mobileImageUrl: '/images/hero/mobile/birthdayvertical.webp',
    altText: 'Birthday event decor by Events District',
  },
  {
    slot: 4,
    tagline: 'Designed by You, Delivered by Us',
    title: '30+ Event Types.',
    subtitle: 'One Platform.',
    description:
      'Weddings, corporate galas, graduations, birthdays, picnics, and more. Build your perfect event with our online tool, then let us handle the execution.',
    ctaText: 'Build Your Quote',
    ctaLink: '/quote/wedding?build=true',
    secondaryCta: 'View Packages',
    secondaryLink: '/quote/wedding',
    tertiaryCta: 'Free Consultation',
    tertiaryLink: '/contact',
    features: [
      { label: '2-Minute Quotes', description: 'Instant pricing, no waiting' },
      { label: 'Transparent Pricing', description: 'No hidden fees, ever' },
      { label: 'Nationwide', description: 'We deliver across Kenya' },
    ],
    stats: [
      { value: '4.9', label: 'From 150+ happy clients' },
      { value: '10+', label: 'Years' },
      { value: '150+', label: 'Events' },
    ],
    desktopImageUrl: '/images/hero/desktop/jphorizontal.webp',
    mobileImageUrl: '/images/hero/mobile/jpvertical.webp',
    altText: 'Event design and decor across Kenya',
  },
]

function createForm(slide: HeroSlide): HeroForm {
  return { ...slide, desktopSource: 'upload', mobileSource: 'upload' }
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function PreviewImage({ src, alt, className }: { src: string; alt: string; className: string }) {
  const isExternal = src.startsWith('http')
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, 50vw"
      className={className}
      unoptimized={isExternal}
    />
  )
}

export default function AdminHeroPage() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()
  const [slides, setSlides] = useState<HeroForm[]>(FALLBACK_SLIDES.map(createForm))
  const [loading, setLoading] = useState(true)
  const [savingSlot, setSavingSlot] = useState<number | null>(null)
  const desktopInputs = useRef<Record<number, HTMLInputElement | null>>({})
  const mobileInputs = useRef<Record<number, HTMLInputElement | null>>({})

  useEffect(() => {
    async function loadSlides() {
      const { data, error } = await supabase.from('site_hero_slides').select('*').order('slot')
      if (error) {
        toast.error('Could not load hero settings. Run the hero schema SQL first.')
      } else if (data) {
        const saved = new Map(data.map((row) => [row.slot, row]))
        setSlides(
          FALLBACK_SLIDES.map((fallback) => {
            const row = saved.get(fallback.slot)
            return createForm(
              row
                ? {
                    ...fallback,
                    slot: row.slot,
                    tagline: row.tagline || fallback.tagline,
                    title: row.title || fallback.title,
                    subtitle: row.subtitle || fallback.subtitle,
                    description: row.description || fallback.description,
                    ctaText: row.cta_text || fallback.ctaText,
                    ctaLink: row.cta_link || fallback.ctaLink,
                    secondaryCta: row.secondary_cta || fallback.secondaryCta,
                    secondaryLink: row.secondary_link || fallback.secondaryLink,
                    tertiaryCta: row.tertiary_cta || fallback.tertiaryCta,
                    tertiaryLink: row.tertiary_link || fallback.tertiaryLink,
                    features:
                      Array.isArray(row.features) && row.features.length
                        ? row.features
                        : fallback.features,
                    stats:
                      Array.isArray(row.stats) && row.stats.length ? row.stats : fallback.stats,
                    desktopImageUrl: row.desktop_image_url || fallback.desktopImageUrl,
                    mobileImageUrl: row.mobile_image_url || fallback.mobileImageUrl,
                    altText: row.alt_text || fallback.altText,
                  }
                : fallback
            )
          })
        )
      }
      setLoading(false)
    }
    loadSlides()
  }, [])

  function updateSlide(slot: number, patch: Partial<HeroForm>) {
    setSlides((current) =>
      current.map((slide) => (slide.slot === slot ? { ...slide, ...patch } : slide))
    )
  }

  async function uploadImage(file: File, preset: 'hero') {
    const preparedFile = await prepareImageForUpload(file, preset)
    const body = new FormData()
    body.append('file', preparedFile)
    body.append('folder', 'hero')
    body.append('preset', preset)
    const response = await adminFetch('/api/upload', { method: 'POST', body })
    const result = await readImageUploadResponse(response)
    if (!response.ok || !result.success || !result.url)
      throw new Error(result.error || 'Image upload failed')
    return result.url
  }

  async function handleFile(
    event: ChangeEvent<HTMLInputElement>,
    slot: number,
    target: 'desktopImageUrl' | 'mobileImageUrl'
  ) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const url = await uploadImage(file, 'hero')
      updateSlide(slot, { [target]: url })
      toast.success(`${target === 'desktopImageUrl' ? 'Desktop' : 'Mobile'} image uploaded.`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Image upload failed.')
    } finally {
      event.target.value = ''
    }
  }

  async function saveSlide(event: FormEvent, slide: HeroForm) {
    event.preventDefault()
    if (!slide.altText.trim()) {
      toast.error(`Add alt text for hero slide ${slide.slot}.`)
      return
    }
    if (!isHttpsUrl(slide.desktopImageUrl) && !slide.desktopImageUrl.startsWith('/')) {
      toast.error(`Use a valid desktop image URL for slide ${slide.slot}.`)
      return
    }
    if (!isHttpsUrl(slide.mobileImageUrl) && !slide.mobileImageUrl.startsWith('/')) {
      toast.error(`Use a valid mobile image URL for slide ${slide.slot}.`)
      return
    }

    setSavingSlot(slide.slot)
    const { error } = await supabase.from('site_hero_slides').upsert(
      {
        slot: slide.slot,
        tagline: slide.tagline.trim(),
        title: slide.title.trim(),
        subtitle: slide.subtitle.trim(),
        description: slide.description.trim(),
        cta_text: slide.ctaText.trim(),
        cta_link: slide.ctaLink.trim(),
        secondary_cta: slide.secondaryCta.trim(),
        secondary_link: slide.secondaryLink.trim(),
        tertiary_cta: slide.tertiaryCta.trim(),
        tertiary_link: slide.tertiaryLink.trim(),
        features: slide.features,
        stats: slide.stats,
        desktop_image_url: slide.desktopImageUrl,
        mobile_image_url: slide.mobileImageUrl,
        alt_text: slide.altText.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'slot' }
    )
    setSavingSlot(null)

    if (error) toast.error('Could not save this hero slide.')
    else toast.success(`Hero slide ${slide.slot} saved.`)
  }

  async function restoreSlide(slide: HeroForm) {
    const confirmed = await confirm({
      title: `Restore slide ${slide.slot} defaults?`,
      description:
        'This restores the original wording, links, features, statistics, alt text, and both images for this slide.',
      confirmLabel: 'Restore default',
    })
    if (!confirmed) return

    const defaultSlide = FALLBACK_SLIDES.find((item) => item.slot === slide.slot)
    if (!defaultSlide) return

    setSavingSlot(slide.slot)
    const { error } = await supabase.from('site_hero_slides').upsert(
      {
        slot: defaultSlide.slot,
        tagline: defaultSlide.tagline,
        title: defaultSlide.title,
        subtitle: defaultSlide.subtitle,
        description: defaultSlide.description,
        cta_text: defaultSlide.ctaText,
        cta_link: defaultSlide.ctaLink,
        secondary_cta: defaultSlide.secondaryCta,
        secondary_link: defaultSlide.secondaryLink,
        tertiary_cta: defaultSlide.tertiaryCta,
        tertiary_link: defaultSlide.tertiaryLink,
        features: defaultSlide.features,
        stats: defaultSlide.stats,
        desktop_image_url: defaultSlide.desktopImageUrl,
        mobile_image_url: defaultSlide.mobileImageUrl,
        alt_text: defaultSlide.altText,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'slot' }
    )
    setSavingSlot(null)

    if (error) {
      toast.error('Could not restore this hero slide.')
      return
    }

    updateSlide(slide.slot, createForm(defaultSlide))
    toast.success(`Hero slide ${slide.slot} restored to default.`)
  }

  if (loading)
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 size={22} className="animate-spin text-[var(--gold-light)]" />
      </div>
    )

  return (
    <div>
      <div className="mb-8">
        <p className="text-[10px] uppercase tracking-[0.35em] text-[var(--gold-light)]">
          Homepage photography
        </p>
        <h1 className="mt-2 text-2xl font-light">Hero Images</h1>
        <p className="mt-1 max-w-3xl text-sm text-foreground/45">
          Manage the four homepage hero slides. Desktop and mobile images are separate so each crop
          stays clear and intentional on every screen.
        </p>
      </div>

      <div className="space-y-8">
        {slides.map((slide) => (
          <form
            key={slide.slot}
            onSubmit={(event) => saveSlide(event, slide)}
            className="rounded-2xl border p-5 md:p-6"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--gold-light)]">
                  Slide {slide.slot} of 4
                </span>
                <h2 className="mt-1 text-lg font-light">Homepage hero image set</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => restoreSlide(slide)}
                  disabled={savingSlot === slide.slot}
                  className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-foreground/70 transition-colors hover:bg-foreground/5 disabled:opacity-50"
                  style={{ borderColor: gold.colors.border }}
                >
                  <RotateCcw size={14} /> Restore default
                </button>
                <button
                  type="submit"
                  disabled={savingSlot === slide.slot}
                  className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
                  style={{ background: gold.colors.metallic }}
                >
                  {savingSlot === slide.slot ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}{' '}
                  Save slide
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block text-xs text-foreground/60">
                Tagline
                <input
                  value={slide.tagline}
                  onChange={(event) => updateSlide(slide.slot, { tagline: event.target.value })}
                  className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-[var(--gold-light)]"
                />
              </label>
              <label className="block text-xs text-foreground/60">
                Title
                <input
                  value={slide.title}
                  onChange={(event) => updateSlide(slide.slot, { title: event.target.value })}
                  className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-[var(--gold-light)]"
                />
              </label>
              <label className="block text-xs text-foreground/60">
                Subtitle
                <input
                  value={slide.subtitle}
                  onChange={(event) => updateSlide(slide.slot, { subtitle: event.target.value })}
                  className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-[var(--gold-light)]"
                />
              </label>
              <label className="block text-xs text-foreground/60 md:col-span-2">
                Description
                <textarea
                  value={slide.description}
                  onChange={(event) => updateSlide(slide.slot, { description: event.target.value })}
                  rows={3}
                  className="mt-2 w-full resize-y rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-[var(--gold-light)]"
                />
              </label>
            </div>

            <div className="mt-5 rounded-xl border p-4" style={{ borderColor: gold.colors.border }}>
              <p className="mb-3 text-xs font-medium text-foreground/70">Call-to-action buttons</p>
              <div className="grid gap-3 md:grid-cols-3">
                {(
                  [
                    ['ctaText', 'ctaLink', 'Primary CTA'],
                    ['secondaryCta', 'secondaryLink', 'Secondary CTA'],
                    ['tertiaryCta', 'tertiaryLink', 'Tertiary CTA'],
                  ] as const
                ).map(([labelKey, linkKey, label]) => (
                  <div key={label} className="space-y-2">
                    <input
                      aria-label={`${label} label`}
                      value={slide[labelKey]}
                      onChange={(event) =>
                        updateSlide(slide.slot, { [labelKey]: event.target.value })
                      }
                      placeholder={`${label} label`}
                      className="w-full rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none focus:border-[var(--gold-light)]"
                    />
                    <input
                      aria-label={`${label} link`}
                      value={slide[linkKey]}
                      onChange={(event) =>
                        updateSlide(slide.slot, { [linkKey]: event.target.value })
                      }
                      placeholder="/contact or https://..."
                      className="w-full rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none focus:border-[var(--gold-light)]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {(['desktop', 'mobile'] as const).map((target) => {
                const urlKey = target === 'desktop' ? 'desktopImageUrl' : 'mobileImageUrl'
                const sourceKey = target === 'desktop' ? 'desktopSource' : 'mobileSource'
                const inputRefs = target === 'desktop' ? desktopInputs : mobileInputs
                return (
                  <div
                    key={target}
                    className="rounded-xl border p-4"
                    style={{ borderColor: gold.colors.border }}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-medium capitalize">{target} image</h3>
                        <p className="text-xs text-foreground/40">
                          {target === 'desktop' ? 'Wide landscape crop' : 'Square mobile crop'}
                        </p>
                      </div>
                      <ImageUp size={17} className="text-[var(--gold-light)]" />
                    </div>
                    <div
                      className={`relative overflow-hidden rounded-lg bg-black/10 ${target === 'desktop' ? 'aspect-[16/9]' : 'mx-auto aspect-square max-w-[220px]'}`}
                    >
                      <PreviewImage
                        src={slide[urlKey]}
                        alt={slide.altText}
                        className="object-cover"
                      />
                    </div>
                    <div
                      className="mt-3 flex gap-2 rounded-full border p-1"
                      style={{ borderColor: gold.colors.border }}
                    >
                      {(['upload', 'url'] as const).map((source) => (
                        <button
                          key={source}
                          type="button"
                          onClick={() => updateSlide(slide.slot, { [sourceKey]: source })}
                          className={`flex-1 rounded-full px-2 py-1.5 text-[9px] font-bold uppercase tracking-widest ${slide[sourceKey] === source ? 'text-black' : 'text-foreground/45'}`}
                          style={
                            slide[sourceKey] === source
                              ? { background: gold.colors.metallic }
                              : undefined
                          }
                        >
                          {source === 'upload' ? (
                            <>
                              <Upload size={12} className="mr-1 inline" /> Upload
                            </>
                          ) : (
                            <>
                              <LinkIcon size={12} className="mr-1 inline" /> URL
                            </>
                          )}
                        </button>
                      ))}
                    </div>
                    {slide[sourceKey] === 'upload' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => inputRefs.current[slide.slot]?.click()}
                          className="mt-3 w-full rounded-lg border border-dashed px-3 py-3 text-xs text-foreground/55 hover:bg-foreground/5"
                          style={{ borderColor: gold.colors.border }}
                        >
                          Choose optimized {target} image
                        </button>
                        <input
                          ref={(element) => {
                            inputRefs.current[slide.slot] = element
                          }}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          onChange={(event) => handleFile(event, slide.slot, urlKey)}
                          className="hidden"
                        />
                      </>
                    ) : (
                      <input
                        value={slide[urlKey]}
                        onChange={(event) =>
                          updateSlide(slide.slot, { [urlKey]: event.target.value })
                        }
                        className="mt-3 w-full rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none focus:border-[var(--gold-light)]"
                        placeholder="https://..."
                      />
                    )}
                  </div>
                )
              })}
            </div>

            <label className="mt-5 block text-xs text-foreground/60">
              Alt text
              <input
                value={slide.altText}
                onChange={(event) => updateSlide(slide.slot, { altText: event.target.value })}
                className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm text-foreground outline-none focus:border-[var(--gold-light)]"
              />
            </label>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border p-4" style={{ borderColor: gold.colors.border }}>
                <p className="mb-3 text-xs font-medium text-foreground/70">Feature highlights</p>
                <div className="space-y-3">
                  {slide.features.map((feature, index) => (
                    <div key={index} className="grid gap-2 sm:grid-cols-2">
                      <input
                        aria-label={`Feature ${index + 1} label`}
                        value={feature.label}
                        onChange={(event) =>
                          updateSlide(slide.slot, {
                            features: slide.features.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, label: event.target.value } : item
                            ),
                          })
                        }
                        placeholder="Feature label"
                        className="rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none focus:border-[var(--gold-light)]"
                      />
                      <input
                        aria-label={`Feature ${index + 1} description`}
                        value={feature.description}
                        onChange={(event) =>
                          updateSlide(slide.slot, {
                            features: slide.features.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, description: event.target.value }
                                : item
                            ),
                          })
                        }
                        placeholder="Feature description"
                        className="rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none focus:border-[var(--gold-light)]"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border p-4" style={{ borderColor: gold.colors.border }}>
                <p className="mb-3 text-xs font-medium text-foreground/70">Stats</p>
                <div className="space-y-3">
                  {slide.stats.map((stat, index) => (
                    <div key={index} className="grid gap-2 sm:grid-cols-2">
                      <input
                        aria-label={`Stat ${index + 1} value`}
                        value={stat.value}
                        onChange={(event) =>
                          updateSlide(slide.slot, {
                            stats: slide.stats.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, value: event.target.value } : item
                            ),
                          })
                        }
                        placeholder="Value"
                        className="rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none focus:border-[var(--gold-light)]"
                      />
                      <input
                        aria-label={`Stat ${index + 1} label`}
                        value={stat.label}
                        onChange={(event) =>
                          updateSlide(slide.slot, {
                            stats: slide.stats.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, label: event.target.value } : item
                            ),
                          })
                        }
                        placeholder="Stat label"
                        className="rounded-lg border bg-transparent px-3 py-2 text-xs text-foreground outline-none focus:border-[var(--gold-light)]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-[10px] text-foreground/40">
              <Check size={14} className="text-[var(--gold-light)]" /> Uploads are resized and
              converted to WebP before storage.
            </div>
          </form>
        ))}
      </div>
      {dialog}
    </div>
  )
}
