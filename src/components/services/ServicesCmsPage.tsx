'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowRight, Calculator, Calendar, MessageCircle, Search, X } from 'lucide-react'
import { toast, Toaster } from 'sonner'
import type { MarketingService, MarketingServiceCategory } from '@/lib/data'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
}

interface ServicesCmsPageProps {
  services: MarketingService[]
}

function ServiceImage({ service, sizes }: { service: MarketingService; sizes: string }) {
  if (!service.image_url) {
    return <div className="h-full w-full bg-foreground/5" aria-hidden="true" />
  }
  return (
    <Image
      src={service.image_url}
      alt={service.image_alt || service.name}
      fill
      sizes={sizes}
      className="object-cover transition-transform duration-500 group-hover:scale-105"
    />
  )
}

function InquiryModal({ service, onClose }: { service: MarketingService; onClose: () => void }) {
  const [mode, setMode] = useState<'custom_quote' | 'question'>('custom_quote')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    try {
      const response = await fetch('/api/consultation/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          tier: mode,
          tierLabel: mode === 'custom_quote' ? service.name : undefined,
          source: 'services_page_cms',
          message: form.message,
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.success) throw new Error(result.error || 'Request failed')
      toast.success(mode === 'question' ? 'Question sent.' : 'Custom quote request sent.')
      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to send request')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/80 p-3 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-inquiry-title"
        className="my-3 w-full max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border bg-background p-5 sm:my-6 sm:max-h-[calc(100dvh-3rem)] sm:p-6"
        style={{ borderColor: gold.border }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
              {mode === 'question' ? 'Quick question' : 'Custom quote'}
            </p>
            <h2 id="service-inquiry-title" className="mt-1 text-2xl font-light text-foreground">
              {service.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiry dialog"
            className="rounded-full p-2 hover:bg-foreground/5"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="Your name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="border-b border-foreground/20 bg-transparent py-2 text-sm focus:outline-none"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="border-b border-foreground/20 bg-transparent py-2 text-sm focus:outline-none"
            />
          </div>
          <input
            required
            type="tel"
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full border-b border-foreground/20 bg-transparent py-2 text-sm focus:outline-none"
          />
          <textarea
            required
            rows={4}
            placeholder={
              mode === 'question' ? 'What would you like to know?' : 'Tell us about your event'
            }
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full resize-none border-b border-foreground/20 bg-transparent py-2 text-sm focus:outline-none"
          />
          <button
            disabled={submitting}
            className="w-full rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-60"
            style={{ background: gold.metallic }}
          >
            {submitting ? 'Sending...' : 'Send request'}
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === 'question' ? 'custom_quote' : 'question')}
            className="w-full text-center text-xs text-foreground/50 underline underline-offset-4"
          >
            {mode === 'question'
              ? 'Request a custom quote instead'
              : 'Ask a quick question instead'}
          </button>
        </form>
      </div>
    </div>
  )
}

function ServiceCard({ service, onSelect }: { service: MarketingService; onSelect: () => void }) {
  return (
    <button type="button" onClick={onSelect} className="group text-left">
      <div
        className="relative aspect-[4/3] overflow-hidden rounded-xl border"
        style={{ borderColor: gold.border }}
      >
        <ServiceImage
          service={service}
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {service.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-black"
              style={{ background: gold.metallic }}
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="absolute inset-x-4 bottom-4 text-white">
          <h3 className="text-lg font-light">{service.name}</h3>
          <p className="mt-1 line-clamp-2 text-xs text-white/70">{service.short_description}</p>
        </div>
      </div>
    </button>
  )
}

export function ServicesCmsPage({ services }: ServicesCmsPageProps) {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<number | null>(null)
  const [selected, setSelected] = useState<MarketingService | null>(null)
  const [inquiryService, setInquiryService] = useState<MarketingService | null>(null)
  const categories = useMemo(() => {
    const map = new Map<number, MarketingServiceCategory>()
    services.forEach((service) => map.set(service.category.id, service.category))
    return Array.from(map.values()).sort((a, b) => a.display_order - b.display_order)
  }, [services])
  const filtered = services.filter((service) => {
    const query = search.trim().toLowerCase()
    const matchesCategory = activeCategory === null || service.category_id === activeCategory
    if (!query) return matchesCategory
    return (
      matchesCategory &&
      [
        service.name,
        service.short_description,
        service.full_description,
        ...service.tags,
        service.category.name,
      ].some((value) => value.toLowerCase().includes(query))
    )
  })

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-6 lg:px-8">
        <div className="mb-10 grid gap-6 md:grid-cols-[1.1fr_.9fr] md:items-end">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em]" style={{ color: gold.light }}>
              Our services
            </p>
            <h1 className="mt-4 text-4xl font-light leading-tight text-foreground md:text-6xl">
              Every event type.{' '}
              <span className="italic" style={{ color: gold.light }}>
                One standard.
              </span>
            </h1>
          </div>
          <div>
            <p className="text-sm leading-relaxed text-foreground/55">
              Explore the ways we shape spaces, celebrations, and experiences across Nairobi and
              Kenya.
            </p>
            <Link
              href="/quote"
              className="mt-4 inline-flex items-center gap-2 text-xs"
              style={{ color: gold.light }}
            >
              Explore instant quotes <Calculator size={13} />
            </Link>
          </div>
        </div>

        <div className="relative mb-6">
          <Search
            size={17}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/35"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services, event types, or tags"
            className="w-full rounded-xl border bg-transparent py-3.5 pl-11 pr-4 text-sm outline-none"
            style={{ borderColor: gold.border }}
          />
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            className="rounded-full px-4 py-2 text-xs"
            style={
              activeCategory === null
                ? { background: gold.metallic, color: 'black' }
                : { border: `1px solid ${gold.border}` }
            }
          >
            All services
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              onClick={() => setActiveCategory(category.id)}
              className="rounded-full px-4 py-2 text-xs"
              style={
                activeCategory === category.id
                  ? { background: gold.metallic, color: 'black' }
                  : { border: `1px solid ${gold.border}` }
              }
            >
              {category.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-20 text-center text-sm text-foreground/50">
            No services match that search.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onSelect={() => setSelected(service)}
              />
            ))}
          </div>
        )}

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <Link
            href="/quote"
            className="rounded-xl border p-6"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <Calculator size={20} style={{ color: gold.light }} />
            <h2 className="mt-3 text-lg font-light">Get an instant event quote</h2>
            <p className="mt-1 text-sm text-foreground/50">
              Build a starting point from our supported quote flows.
            </p>
            <ArrowRight size={16} className="mt-4" style={{ color: gold.light }} />
          </Link>
          <Link
            href="/contact"
            className="rounded-xl border p-6"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <Calendar size={20} style={{ color: gold.light }} />
            <h2 className="mt-3 text-lg font-light">Need something bespoke?</h2>
            <p className="mt-1 text-sm text-foreground/50">
              Tell the design team what you have in mind.
            </p>
            <ArrowRight size={16} className="mt-4" style={{ color: gold.light }} />
          </Link>
        </div>
      </div>
      {selected && (
        <div
          className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/80 p-3 sm:items-center sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-detail-title"
            className="my-3 w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border bg-background p-5 sm:my-6 sm:max-h-[calc(100dvh-3rem)] sm:p-8"
            style={{ borderColor: gold.border }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex justify-end sm:-mb-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close service details"
                className="rounded-full p-2 text-foreground/60 hover:bg-foreground/5 hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-6 sm:gap-8 md:grid-cols-2">
              <div className="relative aspect-[4/3] max-h-[42dvh] overflow-hidden rounded-xl md:max-h-none">
                <ServiceImage service={selected} sizes="(max-width: 768px) 100vw, 50vw" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
                  {selected.category.name}
                </p>
                <h2 id="service-detail-title" className="mt-2 text-2xl font-light sm:text-3xl">
                  {selected.name}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-foreground/60">
                  {selected.full_description}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {selected.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border px-3 py-1 text-[10px]"
                      style={{ borderColor: gold.border }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-6 space-y-3 sm:mt-7">
                  {selected.quote_href && (
                    <Link
                      href={selected.quote_href}
                      className="flex min-h-11 items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black"
                      style={{ background: gold.metallic }}
                    >
                      {selected.quote_cta || 'Explore quote'} <ArrowRight size={13} />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setInquiryService(selected)
                      setSelected(null)
                    }}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border py-3 text-[10px] uppercase tracking-widest"
                    style={{ borderColor: gold.border }}
                  >
                    <MessageCircle size={13} /> Request a conversation
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {inquiryService && (
        <InquiryModal service={inquiryService} onClose={() => setInquiryService(null)} />
      )}
      <Toaster position="top-center" richColors />
    </main>
  )
}
