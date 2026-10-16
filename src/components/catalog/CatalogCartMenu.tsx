'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ShoppingCart, Trash2, X } from 'lucide-react'
import {
  CATALOG_DRAFT_EVENT,
  clearCatalogDrafts,
  readCatalogDrafts,
  removeFromCatalogDraft,
  writeCatalogDraft,
  type CatalogDraft,
} from '@/lib/catalogDraft'
import type { PublicCatalogItem } from '@/lib/data'
import { getItemPriceUnitLabel } from '@/lib/quoteCalculations'
import { ItemThumbnail } from '@/components/quote/ItemThumbnail'
import { quoteHrefForService } from './CatalogItemCard'

interface CatalogCartMenuProps {
  mobile?: boolean
}

export function CatalogCartMenu({ mobile = false }: CatalogCartMenuProps) {
  const [drafts, setDrafts] = useState<CatalogDraft[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const visibleDrafts = drafts.filter((draft) => draft.serviceSlug !== 'traditional-ceremony')
  const itemCount = visibleDrafts.reduce((count, draft) => count + draft.itemIds.length, 0)
  const groups = visibleDrafts.map((draft) => ({
    draft,
    items: (draft.items || []).filter((item) => draft.itemIds.includes(item.itemId)),
    quoteHref: draft.serviceSlug ? quoteHrefForService(draft.serviceSlug) : null,
  }))

  useEffect(() => {
    async function syncDrafts() {
      const savedDrafts = readCatalogDrafts()
      const visibleSavedDrafts = savedDrafts.filter(
        (draft) => draft.serviceSlug !== 'traditional-ceremony'
      )
      setDrafts(visibleSavedDrafts)

      const missingIds = visibleSavedDrafts.flatMap((draft) =>
        draft.itemIds.filter((itemId) => !draft.items?.some((item) => item.itemId === itemId))
      )
      if (!missingIds.length) return

      try {
        const response = await fetch(`/api/catalog/items?ids=${missingIds.join(',')}`)
        if (!response.ok) return
        const result = (await response.json()) as { items?: PublicCatalogItem[] }
        if (!Array.isArray(result.items)) return

        readCatalogDrafts()
          .filter((draft) => draft.serviceSlug !== 'traditional-ceremony')
          .forEach((draft) => {
            const serviceItems =
              result.items?.filter(
                (item) => item.serviceId === draft.serviceId && draft.itemIds.includes(item.id)
              ) || []
            if (!serviceItems.length) return

            const refreshedItems = serviceItems.map((item) => ({
              itemId: item.id,
              name: item.name,
              categoryName: item.categoryName,
              imageUrl: item.imageUrl,
              basePrice: item.basePrice,
              unitType: item.unitType,
              quantityRule: item.quantityRule,
            }))
            const mergedItems = [
              ...(draft.items || []).filter(
                (item) => !refreshedItems.some((refreshed) => refreshed.itemId === item.itemId)
              ),
              ...refreshedItems,
            ]

            writeCatalogDraft(
              draft.serviceId,
              draft.itemIds,
              {
                serviceSlug: draft.serviceSlug || serviceItems[0].serviceSlug,
                serviceName: draft.serviceName || serviceItems[0].serviceName,
              },
              mergedItems
            )
          })
      } catch (error) {
        console.error('[CatalogCart] Failed to refresh saved item details:', error)
      }
    }

    // Browser storage is external state and can change from catalog actions or another tab.
    syncDrafts()
    window.addEventListener(CATALOG_DRAFT_EVENT, syncDrafts)
    window.addEventListener('storage', syncDrafts)
    return () => {
      window.removeEventListener(CATALOG_DRAFT_EVENT, syncDrafts)
      window.removeEventListener('storage', syncDrafts)
    }
  }, [])

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={`Open build cart, ${itemCount} selected item${itemCount === 1 ? '' : 's'}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative inline-flex items-center justify-center rounded-full transition-colors ${
          mobile
            ? 'h-10 w-10 text-foreground'
            : 'h-9 w-9 text-foreground/65 hover:bg-foreground/5 hover:text-foreground'
        }`}
      >
        <ShoppingCart size={mobile ? 17 : 16} />
        <span
          className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-black"
          style={{ background: 'var(--gold-metallic)' }}
        >
          {itemCount}
        </span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Your saved event builds"
          className={`${mobile ? 'fixed right-4 top-20' : 'absolute right-0 mt-3'} z-[230] flex max-h-[min(75vh,38rem)] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-background text-foreground shadow-2xl`}
          style={{ borderColor: 'var(--gold-border)' }}
        >
          <div
            className="flex items-start justify-between gap-3 border-b p-4"
            style={{ borderColor: 'var(--gold-border)' }}
          >
            <div>
              <p className="text-[9px] uppercase tracking-[0.24em] text-[var(--gold-light)]">
                Your build cart
              </p>
              <p className="mt-1 text-sm font-light">
                {itemCount} item{itemCount === 1 ? '' : 's'} across {drafts.length} event
                {drafts.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {itemCount > 0 && (
                <button
                  type="button"
                  onClick={clearCatalogDrafts}
                  className="rounded-full p-2 text-foreground/40 transition-colors hover:bg-foreground/5 hover:text-foreground"
                  aria-label="Clear all saved items"
                  title="Clear all"
                >
                  <Trash2 size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-foreground/40 transition-colors hover:bg-foreground/5 hover:text-foreground"
                aria-label="Close build cart"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {drafts.length ? (
            <div className="overflow-y-auto p-4">
              {groups.map(({ draft, items, quoteHref }) => (
                <section
                  key={draft.serviceId}
                  className="border-b py-3 first:pt-0 last:border-b-0"
                  style={{ borderColor: 'var(--gold-border)' }}
                  aria-label={`${draft.serviceName || 'Event'} selections`}
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--gold-light)]">
                      {draft.serviceName || 'Event build'}
                    </p>
                    <span className="text-[10px] text-foreground/40">
                      {draft.itemIds.length} item{draft.itemIds.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  {items.length ? (
                    <ul className="space-y-2">
                      {items.map((item) => (
                        <li key={item.itemId} className="flex min-w-0 items-center gap-2.5">
                          <div
                            className="h-11 w-11 shrink-0 overflow-hidden rounded-md border"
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
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs text-foreground">{item.name}</p>
                            <p className="truncate text-[10px] text-foreground/45">
                              {item.categoryName} · KES {item.basePrice.toLocaleString('en-KE')} per{' '}
                              {getItemPriceUnitLabel(item.quantityRule, item.unitType)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCatalogDraft(draft.serviceId, item.itemId)}
                            className="rounded-full p-1.5 text-foreground/35 transition-colors hover:bg-foreground/5 hover:text-foreground"
                            aria-label={`Remove ${item.name} from ${draft.serviceName || 'event'} build`}
                            title="Remove item"
                          >
                            <X size={13} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-2 text-xs text-foreground/45">
                      Some saved items are no longer in the active collection.
                    </p>
                  )}
                  {!items.length && (
                    <button
                      type="button"
                      onClick={() => writeCatalogDraft(draft.serviceId, [])}
                      className="mt-2 inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-foreground/45 hover:text-foreground"
                    >
                      <Trash2 size={12} /> Clear unavailable items
                    </button>
                  )}
                  {quoteHref && (
                    <Link
                      href={quoteHref}
                      onClick={() => setIsOpen(false)}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-black"
                      style={{ background: 'var(--gold-metallic)' }}
                    >
                      Build &amp; email {draft.serviceName || 'event'} quote{' '}
                      <ArrowRight size={12} />
                    </Link>
                  )}
                </section>
              ))}
            </div>
          ) : (
            <p className="px-4 py-6 text-center text-xs leading-5 text-foreground/45">
              Your saved items will appear here as you build.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
