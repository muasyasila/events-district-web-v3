'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { addToCatalogDraft, readCatalogDraft } from '@/lib/catalogDraft'
import type { PublicCatalogItem } from '@/lib/data'
import { CatalogItemCard, quoteHrefForService } from './CatalogItemCard'
import { CatalogToaster } from './CatalogToaster'
import { ItemThumbnail } from '@/components/quote/ItemThumbnail'
import {
  getCatalogBudgetLabel,
  getCatalogGuestFit,
  getCatalogRecommendations,
  getCatalogStyleDisplay,
} from '@/lib/catalogGuidance'

interface ItemDetailClientProps {
  item: PublicCatalogItem
  relatedItems: PublicCatalogItem[]
}

function unitLabel(item: PublicCatalogItem): string {
  if (item.quantityRule === 'per_guest') return 'per guest'
  if (item.quantityRule === 'per_table') return 'per table'
  if (item.unitType === 'set') return 'per set'
  return 'per item'
}

export function ItemDetailClient({ item, relatedItems }: ItemDetailClientProps) {
  const quoteHref = quoteHrefForService(item.serviceSlug)
  const recommendationSet = getCatalogRecommendations(
    item,
    relatedItems.length ? relatedItems : [],
    4
  )
  const guestFit = getCatalogGuestFit(item)
  const styleLabel = getCatalogStyleDisplay(item)
  const budgetLabel = getCatalogBudgetLabel(item)

  function addItem() {
    if (!quoteHref) return
    const alreadySelected = readCatalogDraft(item.serviceId).itemIds.includes(item.id)
    if (alreadySelected) {
      toast.info('Already in your build', {
        description: `${item.name} is already selected for your ${item.serviceName.toLowerCase()} event.`,
        action: {
          label: 'Continue building',
          onClick: () => window.location.assign(quoteHref),
        },
      })
      return
    }
    addToCatalogDraft(
      item.serviceId,
      item.id,
      {
        serviceSlug: item.serviceSlug,
        serviceName: item.serviceName,
      },
      {
        itemId: item.id,
        name: item.name,
        categoryName: item.categoryName,
        imageUrl: item.imageUrl,
        basePrice: item.basePrice,
        unitType: item.unitType,
        quantityRule: item.quantityRule,
      }
    )
    toast.success('Added to your build', {
      description: `${item.name} is ready in your ${item.serviceName.toLowerCase()} selections.`,
      action: {
        label: 'Continue building',
        onClick: () => window.location.assign(quoteHref),
      },
    })
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <CatalogToaster />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 md:px-6 md:pt-16 lg:px-8">
        <Link
          href="/items"
          className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest text-foreground/45 hover:text-foreground"
        >
          <ArrowLeft size={13} /> Back to collection
        </Link>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div
            className="relative aspect-square overflow-hidden rounded-2xl border"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            <ItemThumbnail
              src={item.imageUrl || undefined}
              alt={item.name}
              category={item.categoryName}
              className="h-full w-full object-cover"
              iconClassName="h-1/5 w-1/5"
            />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--gold-light)]">
              {item.serviceName} · {item.categoryName}
            </p>
            <h1 className="mt-4 text-4xl font-light leading-tight md:text-5xl">{item.name}</h1>
            {item.description && (
              <p className="mt-5 max-w-xl text-base leading-7 text-foreground/60">
                {item.description}
              </p>
            )}
            <div className="mt-8 border-y py-5" style={{ borderColor: 'var(--gold-border)' }}>
              <p className="text-3xl font-light text-[var(--gold-light)]">
                KES {item.basePrice.toLocaleString('en-KE')}
              </p>
              <p className="mt-1 text-sm text-foreground/45">
                {unitLabel(item)}
                {item.maxCapacity > 0 ? ` · supports up to ${item.maxCapacity} guests` : ''}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[9px] uppercase tracking-[0.18em] text-foreground/50">
                <span
                  className="rounded-full border px-2 py-1"
                  style={{ borderColor: 'var(--gold-border)' }}
                >
                  {budgetLabel}
                </span>
                <span
                  className="rounded-full border px-2 py-1"
                  style={{ borderColor: 'var(--gold-border)' }}
                >
                  {styleLabel}
                </span>
                <span
                  className="rounded-full border px-2 py-1"
                  style={{ borderColor: 'var(--gold-border)' }}
                >
                  {guestFit === 'large-group'
                    ? 'Large-group fit'
                    : guestFit === 'intimate'
                      ? 'Intimate fit'
                      : 'Balanced fit'}
                </span>
              </div>
              <p className="mt-3 text-xs leading-5 text-foreground/45">
                Your final event total is calculated in the quote builder from your guest count and
                the item&apos;s quantity rule.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              {quoteHref && (
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-black"
                  style={{ background: 'var(--gold-metallic)' }}
                >
                  <Plus size={14} /> Add to build
                </button>
              )}
              {quoteHref && (
                <Link
                  href={quoteHref}
                  className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-foreground/70"
                  style={{ borderColor: 'var(--gold-border)' }}
                >
                  Continue building <ArrowRight size={14} />
                </Link>
              )}
              {!quoteHref && (
                <Link
                  href={`/contact?source=item-${item.id}`}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-black"
                  style={{ background: 'var(--gold-metallic)' }}
                >
                  Request this service <ArrowRight size={14} />
                </Link>
              )}
            </div>
          </div>
        </div>

        {recommendationSet.length > 0 && (
          <section className="mt-20 border-t pt-10" style={{ borderColor: 'var(--gold-border)' }}>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--gold-light)]">
                  Complete the composition
                </p>
                <h2 className="mt-3 text-3xl font-light">Works beautifully with</h2>
              </div>
              {quoteHref && (
                <Link
                  href={quoteHref}
                  className="hidden items-center gap-2 text-[10px] uppercase tracking-widest text-foreground/50 hover:text-foreground sm:inline-flex"
                >
                  Open builder <ArrowRight size={13} />
                </Link>
              )}
            </div>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recommendationSet.map((related) => (
                <CatalogItemCard key={related.id} item={related} compact />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
