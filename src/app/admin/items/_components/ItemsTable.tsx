'use client'

import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Copy, Edit2, Eye, EyeOff, Flame, Loader2, Trash2 } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { formatCatalogPrice, formatNairobiDateTime } from '@/lib/catalogAuditHistory'
import { EnrichedItem } from './types'

interface ItemsTableProps {
  items: EnrichedItem[]
  duplicatingItemId: number | null
  onToggleActive: (item: EnrichedItem) => void
  onDuplicate: (item: EnrichedItem) => void
  onEdit: (item: EnrichedItem) => void
  onDelete: (item: EnrichedItem) => void
  onView: (item: EnrichedItem) => void
}

export function ItemsTable({
  items,
  duplicatingItemId,
  onToggleActive,
  onDuplicate,
  onEdit,
  onDelete,
  onView,
}: ItemsTableProps) {
  const gold = useGold()
  const [hoveredItem, setHoveredItem] = useState<EnrichedItem | null>(null)
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 })
  const hideTooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function showTooltip(item: EnrichedItem, target: HTMLElement) {
    if (hideTooltipTimer.current) clearTimeout(hideTooltipTimer.current)
    const bounds = target.getBoundingClientRect()
    const tooltipWidth = Math.min(420, window.innerWidth - 32)
    const left = Math.min(Math.max(16, bounds.left), window.innerWidth - tooltipWidth - 16)
    const estimatedHeight = item.description ? 230 : 180
    const top =
      bounds.bottom + estimatedHeight < window.innerHeight - 16
        ? bounds.bottom + 4
        : Math.max(16, bounds.top - estimatedHeight - 4)

    setTooltipPosition({ top, left })
    setHoveredItem(item)
  }

  function scheduleTooltipHide() {
    hideTooltipTimer.current = setTimeout(() => setHoveredItem(null), 100)
  }

  function keepTooltipOpen() {
    if (hideTooltipTimer.current) clearTimeout(hideTooltipTimer.current)
  }

  return (
    <div
      className="hidden overflow-x-auto rounded-xl border lg:block"
      style={{ borderColor: gold.colors.border }}
    >
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr
            className="border-b text-left"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Item</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Category</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Price</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Tags</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs">Status</th>
            <th className="px-4 py-3 font-medium text-foreground/50 text-xs text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.id}
              className="h-[68px] border-b last:border-0 hover:bg-foreground/5 transition-colors"
              style={{ borderColor: gold.colors.border }}
            >
              <td
                className="px-4 py-3 align-middle"
                onMouseEnter={(event) => showTooltip(item, event.currentTarget)}
                onMouseLeave={scheduleTooltipHide}
                onFocus={(event) => showTooltip(item, event.currentTarget)}
                onBlur={scheduleTooltipHide}
              >
                <div className="flex items-center gap-3">
                  {item.image_url ? (
                    <button
                      type="button"
                      onClick={() => onView(item)}
                      className="h-9 w-9 shrink-0 overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      aria-label={`View details for ${item.name}`}
                    >
                      <img src={item.image_url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-foreground/5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onView(item)}
                      className="block max-w-[220px] truncate text-left text-foreground hover:underline focus:outline-none focus:underline"
                      title={`View details for ${item.name}`}
                    >
                      {item.name}
                    </button>
                    {item.itemPackages.length > 0 && (
                      <p
                        className="text-[10px] text-foreground/30 truncate max-w-[220px]"
                        title={`In ${item.itemPackages.map((p) => p.name).join(', ')}`}
                      >
                        In {item.itemPackages.map((p) => p.name).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 align-middle text-foreground/60 whitespace-nowrap">
                {item.categoryName}
              </td>
              <td
                className="px-4 py-3 align-middle whitespace-nowrap"
                style={{ color: gold.colors.light }}
              >
                <p>KES {item.base_price.toLocaleString()}</p>
                {item.latestPriceChange && (
                  <p className="mt-1 text-[9px] text-foreground/40">
                    {item.latestPriceChange.action === 'update' ? 'Changed' : 'Recorded'}{' '}
                    {formatNairobiDateTime(item.latestPriceChange.created_at)} EAT ·{' '}
                    {formatCatalogPrice(item.latestPriceChange.previous_price)}
                    {' → '}
                    {formatCatalogPrice(item.latestPriceChange.current_price)}
                  </p>
                )}
              </td>
              <td className="px-4 py-3 align-middle">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.popular && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-500">
                      <Flame size={12} aria-hidden="true" />
                    </span>
                  )}
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">
                    {item.tierLabel}
                  </span>
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">
                    {item.ruleLabel}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 align-middle">
                <span
                  className={`text-[9px] px-2 py-0.5 rounded-full whitespace-nowrap ${
                    item.is_active ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                  }`}
                >
                  {item.is_active ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td className="px-4 py-3 align-middle">
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onDuplicate(item)}
                    disabled={duplicatingItemId !== null}
                    className="p-1.5 rounded-full hover:bg-foreground/10 transition-colors disabled:opacity-40"
                    title={
                      duplicatingItemId === item.id
                        ? `Duplicating ${item.name}`
                        : `Duplicate ${item.name}`
                    }
                    aria-label={
                      duplicatingItemId === item.id
                        ? `Duplicating ${item.name}`
                        : `Duplicate ${item.name}`
                    }
                  >
                    {duplicatingItemId === item.id ? (
                      <Loader2 size={14} className="animate-spin text-foreground/40" />
                    ) : (
                      <Copy size={14} className="text-foreground/40" />
                    )}
                  </button>
                  <button
                    onClick={() => onToggleActive(item)}
                    className="p-1.5 rounded-full hover:bg-foreground/10 transition-colors"
                    title={item.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {item.is_active ? (
                      <EyeOff size={14} className="text-foreground/40" />
                    ) : (
                      <Eye size={14} className="text-foreground/40" />
                    )}
                  </button>
                  <button
                    onClick={() => onEdit(item)}
                    className="p-1.5 rounded-full hover:bg-foreground/10 transition-colors"
                    title="Edit"
                  >
                    <Edit2 size={14} className="text-foreground/40" />
                  </button>
                  <button
                    onClick={() => onDelete(item)}
                    className="p-1.5 rounded-full hover:bg-red-500/10 transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={14} className="text-red-500/60" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {hoveredItem &&
        createPortal(
          <div
            role="tooltip"
            className="fixed z-[100] max-h-[calc(100dvh-2rem)] w-[min(420px,calc(100vw-2rem))] overflow-y-auto rounded-xl border bg-background p-4 shadow-2xl"
            style={{
              borderColor: gold.colors.border,
              top: tooltipPosition.top,
              left: tooltipPosition.left,
            }}
            onMouseEnter={keepTooltipOpen}
            onMouseLeave={() => setHoveredItem(null)}
          >
            <p className="text-sm font-medium text-foreground">{hoveredItem.name}</p>
            <p className="mt-1 text-xs text-foreground/50">{hoveredItem.categoryName}</p>
            {hoveredItem.description && (
              <p className="mt-3 whitespace-normal break-words text-sm leading-5 text-foreground/70">
                {hoveredItem.description}
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-foreground/60">
              <span>
                Price:{' '}
                <strong className="text-foreground">
                  KES {hoveredItem.base_price.toLocaleString()}
                </strong>
              </span>
              <span>Tier: {hoveredItem.tierLabel}</span>
              <span>Unit: {hoveredItem.unitLabel}</span>
              <span>Rule: {hoveredItem.ruleLabel}</span>
              {hoveredItem.max_capacity > 0 && (
                <span>Capacity: {hoveredItem.max_capacity} guests</span>
              )}
            </div>
            {hoveredItem.itemPackages.length > 0 && (
              <p className="mt-3 text-xs text-foreground/60">
                Packages: {hoveredItem.itemPackages.map((pkg) => pkg.name).join(', ')}
              </p>
            )}
          </div>,
          document.body
        )}
    </div>
  )
}
