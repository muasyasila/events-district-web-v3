'use client'

import {
  Copy,
  Edit2,
  Eye,
  EyeOff,
  Flame,
  Image as ImageIcon,
  Loader2,
  Package as PackageIcon,
  Trash2,
} from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { formatCatalogPrice, formatNairobiDateTime } from '@/lib/catalogAuditHistory'
import { EnrichedItem } from './types'

interface ItemCardProps {
  item: EnrichedItem
  duplicatingItemId: number | null
  onToggleActive: (item: EnrichedItem) => void
  onDuplicate: (item: EnrichedItem) => void
  onEdit: (item: EnrichedItem) => void
  onDelete: (item: EnrichedItem) => void
  onView: (item: EnrichedItem) => void
}

export function ItemCard({
  item,
  duplicatingItemId,
  onToggleActive,
  onDuplicate,
  onEdit,
  onDelete,
  onView,
}: ItemCardProps) {
  const gold = useGold()
  const isDuplicating = duplicatingItemId === item.id

  return (
    <div
      className="min-w-0 rounded-xl border p-4 sm:p-5"
      style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
    >
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => onView(item)}
              className="text-left text-lg font-light text-foreground hover:underline focus:outline-none focus:underline"
              title={`View details for ${item.name}`}
            >
              {item.name}
            </button>
            <span
              className={`text-[9px] px-2 py-0.5 rounded-full ${
                item.is_active ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
              }`}
            >
              {item.is_active ? 'Active' : 'Inactive'}
            </span>
            {item.popular && (
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-500">
                <span className="inline-flex items-center gap-1">
                  <Flame size={10} aria-hidden="true" />
                  Popular
                </span>
              </span>
            )}
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">
              {item.tierLabel}
            </span>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-500">
              {item.unitLabel}
            </span>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">
              {item.ruleLabel}
            </span>
          </div>
          <p
            className="text-foreground/40 text-xs mt-1 truncate"
            title={`Category: ${item.categoryName}`}
          >
            Category: {item.categoryName}
          </p>
          {item.description && (
            <p className="text-foreground/60 text-sm mt-2 line-clamp-2" title={item.description}>
              {item.description}
            </p>
          )}
          <div className="flex items-center gap-4 mt-2 flex-wrap">
            <p className="text-sm font-medium" style={{ color: gold.colors.light }}>
              KES {item.base_price.toLocaleString()}
            </p>
            {item.latestPriceChange && (
              <p className="text-[10px] text-foreground/40">
                {item.latestPriceChange.action === 'update' ? 'Last changed' : 'Price recorded'}{' '}
                {formatNairobiDateTime(item.latestPriceChange.created_at)} EAT
                {' · '}
                {formatCatalogPrice(item.latestPriceChange.previous_price)}
                {' → '}
                {formatCatalogPrice(item.latestPriceChange.current_price)}
              </p>
            )}
            {item.quantity_rule === 'per_capacity' && item.max_capacity > 0 && (
              <p className="text-xs text-foreground/40">Max Capacity: {item.max_capacity} guests</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onView(item)}
            className="relative mt-3 block aspect-square w-full max-w-[10rem] overflow-hidden rounded-xl border bg-foreground/5 text-left focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            style={{ borderColor: gold.colors.border }}
            aria-label={`View details for ${item.name}`}
          >
            {item.image_url ? (
              <img src={item.image_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center">
                <ImageIcon size={28} className="text-foreground/20" />
              </span>
            )}
          </button>

          {item.itemPackages.length > 0 && (
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <PackageIcon size={12} className="text-foreground/30" />
              <span className="text-[9px] text-foreground/30">In:</span>
              {item.itemPackages.map((pkg) => (
                <span
                  key={pkg.id}
                  className="text-[9px] px-2 py-0.5 rounded-full bg-foreground/5 text-foreground/40 border border-foreground/10"
                >
                  {pkg.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onDuplicate(item)}
            disabled={duplicatingItemId !== null}
            className="p-2 rounded-full hover:bg-foreground/10 transition-colors disabled:opacity-40"
            title={isDuplicating ? `Duplicating ${item.name}` : `Duplicate ${item.name}`}
            aria-label={isDuplicating ? `Duplicating ${item.name}` : `Duplicate ${item.name}`}
          >
            {isDuplicating ? (
              <Loader2 size={16} className="animate-spin text-foreground/40" />
            ) : (
              <Copy size={16} className="text-foreground/40" />
            )}
          </button>
          <button
            onClick={() => onToggleActive(item)}
            className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
            title={item.is_active ? 'Deactivate' : 'Activate'}
          >
            {item.is_active ? (
              <EyeOff size={16} className="text-foreground/40" />
            ) : (
              <Eye size={16} className="text-foreground/40" />
            )}
          </button>
          <button
            onClick={() => onEdit(item)}
            className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
            title="Edit"
          >
            <Edit2 size={16} className="text-foreground/40" />
          </button>
          <button
            onClick={() => onDelete(item)}
            className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
            title="Delete"
          >
            <Trash2 size={16} className="text-red-500/60" />
          </button>
        </div>
      </div>
    </div>
  )
}
