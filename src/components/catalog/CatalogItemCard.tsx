'use client'

import Link from 'next/link'
import { ArrowRight, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { addToCatalogDraft, readCatalogDraft } from '@/lib/catalogDraft'
import type { PublicCatalogItem } from '@/lib/data'
import { ItemThumbnail } from '@/components/quote/ItemThumbnail'
import {
  getCatalogBudgetLabel,
  getCatalogStyleDisplay,
  getCatalogStyleLabel,
} from '@/lib/catalogGuidance'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
  glow: 'var(--gold-glow)',
}

export function quoteHrefForService(serviceSlug: string): string | null {
  if (
    ['wedding', 'birthday', 'graduation', 'picnic', 'traditional-ceremony'].includes(serviceSlug)
  ) {
    return `/quote/${serviceSlug}?build=true`
  }
  return null
}

function unitLabel(item: PublicCatalogItem): string {
  if (item.quantityRule === 'per_guest') return 'per guest'
  if (item.quantityRule === 'per_table') return 'per table'
  if (item.unitType === 'set') return 'per set'
  return 'per item'
}

interface CatalogItemCardProps {
  item: PublicCatalogItem
  compact?: boolean
}

export function CatalogItemCard({ item, compact = false }: CatalogItemCardProps) {
  const quoteHref = quoteHrefForService(item.serviceSlug)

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
    <article
      className={`group overflow-hidden rounded-2xl border ${compact ? '' : 'bg-foreground/[0.02]'}`}
      style={{ borderColor: gold.border }}
      data-style={getCatalogStyleLabel(item)}
    >
      <Link href={`/items/${item.id}`} className="block">
        <div className="relative aspect-square overflow-hidden">
          <ItemThumbnail
            src={item.imageUrl || undefined}
            alt={item.name}
            category={item.categoryName}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            iconClassName="h-1/4 w-1/4"
          />
          {item.popular && (
            <span
              className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-black"
              style={{ background: gold.metallic }}
            >
              Popular
            </span>
          )}
        </div>
      </Link>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-[0.2em] text-foreground/40">
              {item.serviceName} · {item.categoryName}
            </p>
            <Link
              href={`/items/${item.id}`}
              className="mt-1 block text-lg font-light text-foreground"
            >
              {item.name}
            </Link>
          </div>
          <ArrowRight size={15} className="mt-1 shrink-0 text-foreground/35" />
        </div>
        <p className="mt-3 text-sm text-foreground/55">
          KES {item.basePrice.toLocaleString('en-KE')}{' '}
          <span className="text-foreground/35">{unitLabel(item)}</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-[9px] uppercase tracking-[0.18em] text-foreground/45">
          <span className="rounded-full border px-2 py-1" style={{ borderColor: gold.border }}>
            {getCatalogBudgetLabel(item)}
          </span>
          <span className="rounded-full border px-2 py-1" style={{ borderColor: gold.border }}>
            {getCatalogStyleDisplay(item)}
          </span>
        </div>
        <div className="mt-5 border-t pt-3" style={{ borderColor: gold.border }}>
          <div className="flex flex-wrap justify-end gap-2">
            <Link
              href={`/items/${item.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-foreground/70 transition-colors hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              View details
            </Link>
            {quoteHref && (
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-black transition-transform hover:scale-[1.02]"
                style={{ background: gold.metallic }}
              >
                <Plus size={12} /> Add to build
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
