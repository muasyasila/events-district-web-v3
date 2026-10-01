import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { CatalogItemCard } from '@/components/catalog/CatalogItemCard'
import { CatalogToaster } from '@/components/catalog/CatalogToaster'
import type { PublicCatalogItem } from '@/lib/data'

export function PopularCatalogSection({ items }: { items: PublicCatalogItem[] }) {
  if (items.length === 0) return null

  return (
    <section
      className="w-full border-y py-16 md:py-24"
      style={{ borderColor: 'var(--gold-border)' }}
      aria-label="Popular event items"
    >
      <CatalogToaster />
      <div className="mx-auto max-w-6xl px-4 md:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.35em] text-[var(--gold-light)]">
              From the collection
            </p>
            <h2 className="mt-3 text-3xl font-light md:text-4xl">
              Start with what&apos;s{' '}
              <span className="italic text-[var(--gold-light)]">popular.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-foreground/55">
              Browse real catalog items, then carry your selections into a live quote built around
              your event.
            </p>
          </div>
          <Link
            href="/items"
            className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-foreground/55 hover:text-foreground"
          >
            View the full collection <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((item) => (
            <CatalogItemCard key={item.id} item={item} compact />
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Link
            href="/items"
            className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-foreground/65 transition-colors hover:bg-foreground/5"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            View the full collection <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  )
}
