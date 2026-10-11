import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { CatalogItemCard } from '@/components/catalog/CatalogItemCard'
import { CatalogToaster } from '@/components/catalog/CatalogToaster'
import type { PublicCatalogItem } from '@/lib/data'

const homeServicePriority: Record<string, number> = {
  wedding: 0,
  birthday: 1,
  graduation: 2,
}

const serviceNarratives: Record<string, { label: string; title: string; focus: string }> = {
  wedding: {
    label: 'Wedding',
    title: 'Wedding styling',
    focus: 'Arches, tablescapes, lounge styling, and elegant finishing details.',
  },
  birthday: {
    label: 'Birthday',
    title: 'Birthday styling',
    focus: 'Colourful statement pieces, playful backdrops, and celebration styling.',
  },
  graduation: {
    label: 'Graduation',
    title: 'Graduation styling',
    focus: 'Polished photo moments, themed details, and elevated event accents.',
  },
}

export function PopularCatalogSection({ items }: { items: PublicCatalogItem[] }) {
  const serviceCards = [...new Map(items.map((item) => [item.serviceSlug, item])).values()]
    .filter(
      (item) =>
        item.serviceSlug === 'wedding' ||
        item.serviceSlug === 'birthday' ||
        item.serviceSlug === 'graduation'
    )
    .sort((left, right) => {
      const leftPriority = homeServicePriority[left.serviceSlug] ?? 99
      const rightPriority = homeServicePriority[right.serviceSlug] ?? 99
      return leftPriority - rightPriority || left.serviceName.localeCompare(right.serviceName)
    })

  const weddingItems = items.filter((item) => item.serviceSlug === 'wedding')
  const weddingPopularItems = weddingItems.filter((item) => item.popular)
  const featuredItems = (weddingPopularItems.length ? weddingPopularItems : weddingItems).slice(
    0,
    4
  )

  const serviceHighlights = [...serviceCards]
    .map((item) => {
      const serviceItems = items.filter((candidate) => candidate.serviceSlug === item.serviceSlug)
      const narrative = serviceNarratives[item.serviceSlug] ?? {
        label: item.serviceName,
        title: item.serviceName,
        focus: 'Signature pieces and standout event styling for this occasion.',
      }
      const examples = [...new Set(serviceItems.map((candidate) => candidate.categoryName))].slice(
        0,
        2
      )

      return {
        ...item,
        label: narrative.label,
        title: narrative.title,
        focus: narrative.focus,
        examples,
      }
    })
    .sort((left, right) => {
      const leftPriority = homeServicePriority[left.serviceSlug] ?? 99
      const rightPriority = homeServicePriority[right.serviceSlug] ?? 99
      return (
        leftPriority - rightPriority ||
        Number(right.popular) - Number(left.popular) ||
        left.label.localeCompare(right.label)
      )
    })
    .slice(0, 3)

  return (
    <section
      className="w-full border-y py-16 md:py-24"
      style={{ borderColor: 'var(--gold-border)' }}
      aria-label="Curated event catalog"
    >
      <CatalogToaster />
      <div className="mx-auto max-w-6xl px-4 md:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-[var(--gold-light)]">
              Curated by event
            </p>
            <h2 className="mt-3 text-3xl font-light md:text-5xl">
              Browse your <span className="italic text-[var(--gold-light)]">event style</span> and
              build the look.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-foreground/55">
              Start with wedding styling, then explore birthday and graduation pieces. Save the
              looks that feel right and keep each event separate as you build.
            </p>
          </div>
          <Link
            href="/items"
            className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-foreground/55 hover:text-foreground"
          >
            View full collection <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-2">
          {serviceHighlights.map((item, index) => {
            const isFeaturedWedding = index === 0 && item.serviceSlug === 'wedding'
            return (
              <Link
                key={item.serviceSlug}
                href={`/items?event=${item.serviceSlug}`}
                className={`group rounded-[22px] border p-5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:bg-foreground/[0.02] ${
                  isFeaturedWedding ? 'sm:col-span-2 xl:col-span-2 xl:p-7' : ''
                }`}
                style={{
                  borderColor: 'var(--gold-border)',
                  background: isFeaturedWedding
                    ? 'linear-gradient(135deg, var(--gold-glow), transparent)'
                    : undefined,
                  boxShadow: isFeaturedWedding ? 'inset 0 1px 0 var(--gold-border)' : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--gold-light)]">
                    {item.label}
                  </p>
                  {isFeaturedWedding && (
                    <span
                      className="rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.2em] text-black"
                      style={{ background: 'var(--gold-metallic)' }}
                    >
                      Featured
                    </span>
                  )}
                </div>
                <h3
                  className={`mt-3 font-light text-foreground ${
                    isFeaturedWedding ? 'text-2xl md:text-3xl' : 'text-xl'
                  }`}
                  style={isFeaturedWedding ? { fontFamily: 'var(--font-playfair)' } : undefined}
                >
                  {item.title}
                </h3>
                <p
                  className={`mt-3 leading-6 text-foreground/55 ${
                    isFeaturedWedding ? 'max-w-xl text-sm md:text-base' : 'text-sm'
                  }`}
                >
                  {item.focus}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-[9px] uppercase tracking-[0.18em] text-foreground/45">
                  {item.examples.length ? (
                    item.examples.map((example) => (
                      <span
                        key={`${item.serviceSlug}-${example}`}
                        className="rounded-full border px-2 py-1"
                        style={{ borderColor: 'var(--gold-border)' }}
                      >
                        {example}
                      </span>
                    ))
                  ) : (
                    <span
                      className="rounded-full border px-2 py-1"
                      style={{ borderColor: 'var(--gold-border)' }}
                    >
                      Signature details
                    </span>
                  )}
                </div>
                <div
                  className="mt-6 flex items-center justify-between gap-3 border-t pt-3"
                  style={{ borderColor: 'var(--gold-border)' }}
                >
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground/60">
                    {isFeaturedWedding ? 'Explore wedding styling' : 'Explore'}
                  </span>
                  <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-foreground/60">
                    Discover <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>

        {featuredItems.length > 0 && (
          <div className="mt-12">
            <div className="mb-6 flex items-end justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--gold-light)]">
                  Wedding highlights
                </p>
                <h3 className="mt-2 text-2xl font-light text-foreground">Popular picks</h3>
              </div>
              <Link
                href="/items"
                className="hidden items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-foreground/55 hover:text-foreground sm:inline-flex"
              >
                See more <ArrowRight size={13} />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredItems.map((item) => (
                <CatalogItemCard key={item.id} item={item} compact />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
