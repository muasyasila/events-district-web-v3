'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check, Eye, EyeOff, Image as ImageIcon, Package as PackageIcon, X } from 'lucide-react'
import Image from 'next/image'
import { useGold } from '@/hooks/useGold'
import type { CatalogAuditEntry } from '@/lib/catalogAuditHistory'
import { CatalogAuditTimeline } from '@/components/admin/CatalogAuditTimeline'
import { EnrichedItem } from './types'

interface ItemDetailsModalProps {
  item: EnrichedItem | null
  history: CatalogAuditEntry[]
  historyLoading: boolean
  onClose: () => void
  onEdit: (item: EnrichedItem) => void
}

export function ItemDetailsModal({
  item,
  history,
  historyLoading,
  onClose,
  onEdit,
}: ItemDetailsModalProps) {
  const gold = useGold()

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border bg-background"
            style={{ borderColor: gold.colors.border }}
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="flex shrink-0 items-center justify-between gap-3 border-b p-4"
              style={{ borderColor: gold.colors.border }}
            >
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/40">
                  Item details
                </p>
                <h2 className="mt-1 truncate text-lg font-light text-foreground">{item.name}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-full p-2 transition-colors hover:bg-foreground/10"
                aria-label="Close item details"
              >
                <X size={18} className="text-foreground/50" />
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
              <div className="grid gap-5 sm:grid-cols-[minmax(0,9rem)_1fr] sm:items-start">
                <div
                  className="relative aspect-square w-full overflow-hidden rounded-xl border bg-foreground/5 sm:w-36"
                  style={{ borderColor: gold.colors.border }}
                >
                  {item.image_url ? (
                    <Image
                      src={item.image_url}
                      alt={item.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 144px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <ImageIcon size={30} className="text-foreground/20" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-[9px] text-foreground/60">
                      {item.categoryName}
                    </span>
                    <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[9px] text-blue-500">
                      {item.tierLabel}
                    </span>
                    <span
                      className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] ${
                        item.is_active
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-red-500/20 text-red-500'
                      }`}
                    >
                      {item.is_active ? <Check size={10} /> : <EyeOff size={10} />}
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-2xl font-light" style={{ color: gold.colors.light }}>
                    KES {item.base_price.toLocaleString()}
                  </p>
                  {item.description ? (
                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground/65">
                      {item.description}
                    </p>
                  ) : (
                    <p className="text-sm text-foreground/35">No description added.</p>
                  )}
                </div>
              </div>

              <dl
                className="mt-5 grid grid-cols-1 gap-3 border-t pt-4 text-sm sm:grid-cols-2"
                style={{ borderColor: gold.colors.border }}
              >
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-foreground/35">Unit</dt>
                  <dd className="mt-1 text-foreground/70">{item.unitLabel}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-foreground/35">
                    Quantity rule
                  </dt>
                  <dd className="mt-1 text-foreground/70">{item.ruleLabel}</dd>
                </div>
                {item.max_capacity > 0 && (
                  <div>
                    <dt className="text-[10px] uppercase tracking-wider text-foreground/35">
                      Max capacity
                    </dt>
                    <dd className="mt-1 text-foreground/70">{item.max_capacity} guests</dd>
                  </div>
                )}
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-foreground/35">
                    Popular
                  </dt>
                  <dd className="mt-1 flex items-center gap-1 text-foreground/70">
                    {item.popular ? (
                      <Check size={13} className="text-green-500" />
                    ) : (
                      <Eye size={13} className="text-foreground/30" />
                    )}
                    {item.popular ? 'Yes' : 'No'}
                  </dd>
                </div>
              </dl>

              {item.itemPackages.length > 0 && (
                <div className="mt-5 border-t pt-4" style={{ borderColor: gold.colors.border }}>
                  <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-foreground/35">
                    <PackageIcon size={12} /> Included in packages
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.itemPackages.map((pkg) => (
                      <span
                        key={pkg.id}
                        className="rounded-full border px-2.5 py-1 text-xs text-foreground/60"
                        style={{ borderColor: gold.colors.border }}
                      >
                        {pkg.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <section className="mt-5 border-t pt-4" style={{ borderColor: gold.colors.border }}>
                <h3 className="mb-3 text-[10px] uppercase tracking-wider text-foreground/45">
                  Price and change history
                </h3>
                <CatalogAuditTimeline entries={history} loading={historyLoading} />
              </section>
            </div>

            <div
              className="flex shrink-0 flex-col-reverse gap-2 border-t p-4 sm:flex-row sm:justify-end"
              style={{ borderColor: gold.colors.border }}
            >
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border px-4 py-2 text-[10px] uppercase tracking-wider text-foreground/60 transition-colors hover:bg-foreground/5"
                style={{ borderColor: gold.colors.border }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-black"
                style={gold.getMetallicStyle()}
              >
                Edit item
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
