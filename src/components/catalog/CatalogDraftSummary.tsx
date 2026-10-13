'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ShoppingCart, Trash2 } from 'lucide-react'
import type { PublicCatalogItem } from '@/lib/data'
import {
  CATALOG_DRAFT_EVENT,
  clearCatalogDrafts,
  readCatalogDrafts,
  writeCatalogDraft,
  type CatalogDraft,
} from '@/lib/catalogDraft'
import { quoteHrefForService } from './CatalogItemCard'
import { ItemThumbnail } from '@/components/quote/ItemThumbnail'

interface CatalogDraftSummaryProps {
  items: PublicCatalogItem[]
}

export function CatalogDraftSummary({ items }: CatalogDraftSummaryProps) {
  const [drafts, setDrafts] = useState<CatalogDraft[]>([])

  useEffect(() => {
    function syncDrafts() {
      setDrafts(readCatalogDrafts())
    }

    // Drafts live in browser storage and can change from card actions or another tab.
    syncDrafts()
    window.addEventListener(CATALOG_DRAFT_EVENT, syncDrafts)
    window.addEventListener('storage', syncDrafts)
    return () => {
      window.removeEventListener(CATALOG_DRAFT_EVENT, syncDrafts)
      window.removeEventListener('storage', syncDrafts)
    }
  }, [])

  const visibleDrafts = drafts.filter((draft) => draft.serviceSlug !== 'traditional-ceremony')
  const groups = visibleDrafts
    .map((draft) => ({
      draft,
      service: items.find((item) => item.serviceId === draft.serviceId),
      selectedItems: items.filter(
        (item) => item.serviceId === draft.serviceId && draft.itemIds.includes(item.id)
      ),
    }))
    .filter((group) => group.service && group.selectedItems.length > 0)

  if (groups.length === 0) return null

  return (
    <section
      id="your-build"
      className="mb-10 scroll-mt-24 rounded-2xl border p-5 md:p-6"
      style={{ borderColor: 'var(--gold-border)', background: 'var(--gold-glow)' }}
      aria-label="Your catalog selections"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShoppingCart size={18} className="mt-1 text-[var(--gold-light)]" />
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--gold-light)]">
              Saved inspiration
            </p>
            <h2 className="mt-1 text-xl font-light text-foreground">
              {visibleDrafts.reduce((count, draft) => count + draft.itemIds.length, 0)} item
              {visibleDrafts.reduce((count, draft) => count + draft.itemIds.length, 0) === 1
                ? ''
                : 's'}{' '}
              ready to build
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <p className="max-w-sm text-xs leading-5 text-foreground/50">
            Each event stays in its own build, so different styles never get mixed together.
          </p>
          <button
            type="button"
            onClick={() => clearCatalogDrafts()}
            className="inline-flex items-center rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-foreground/60 transition-colors hover:bg-foreground/5"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            Clear all
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {groups.map(({ draft, service, selectedItems }) => {
          if (!service) return null
          const quoteHref = quoteHrefForService(service.serviceSlug)
          return (
            <div
              key={draft.serviceId}
              className="rounded-xl border bg-background/50 p-4"
              style={{ borderColor: 'var(--gold-border)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{service.serviceName}</p>
                  <p className="mt-1 text-xs text-foreground/45">
                    {selectedItems.length} selected item{selectedItems.length === 1 ? '' : 's'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => writeCatalogDraft(draft.serviceId, [])}
                  className="rounded-full p-2 text-foreground/35 transition-colors hover:bg-red-500/10 hover:text-red-500"
                  aria-label={`Clear ${service.serviceName} selections`}
                  title="Clear selections"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="mt-3 line-clamp-2 text-xs leading-5 text-foreground/55">
                {selectedItems.map((item) => item.name).join(' · ')}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {selectedItems.map((item) => (
                  <div key={item.id} className="min-w-0" title={item.name}>
                    <div
                      className="aspect-square overflow-hidden rounded-lg border"
                      style={{ borderColor: 'var(--gold-border)' }}
                    >
                      <ItemThumbnail
                        src={item.imageUrl || undefined}
                        alt={item.name}
                        category={item.categoryName}
                        className="h-full w-full object-cover"
                        iconClassName="h-1/3 w-1/3"
                      />
                    </div>
                    <p className="mt-1 truncate text-[9px] text-foreground/45">{item.name}</p>
                  </div>
                ))}
              </div>
              {quoteHref && (
                <Link
                  href={quoteHref}
                  className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[9px] font-bold uppercase tracking-widest text-black"
                  style={{ background: 'var(--gold-metallic)' }}
                >
                  Continue building <ArrowRight size={12} />
                </Link>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
