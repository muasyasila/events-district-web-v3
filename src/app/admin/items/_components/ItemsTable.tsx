'use client'

import { Edit2, Eye, EyeOff, Trash2 } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { EnrichedItem } from './types'

interface ItemsTableProps {
  items: EnrichedItem[]
  onToggleActive: (item: EnrichedItem) => void
  onEdit: (item: EnrichedItem) => void
  onDelete: (item: EnrichedItem) => void
  onView: (item: EnrichedItem) => void
}

export function ItemsTable({ items, onToggleActive, onEdit, onDelete, onView }: ItemsTableProps) {
  const gold = useGold()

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
              <td className="relative px-4 py-3 align-middle group/item">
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
                <div
                  className="pointer-events-none invisible absolute left-4 top-[calc(100%-4px)] z-20 w-[min(420px,calc(100vw-3rem))] rounded-xl border bg-background p-4 opacity-0 shadow-xl transition-all duration-150 group-hover/item:visible group-hover/item:opacity-100"
                  style={{ borderColor: gold.colors.border }}
                >
                  <p className="text-sm font-medium text-foreground">{item.name}</p>
                  <p className="mt-1 text-xs text-foreground/50">{item.categoryName}</p>
                  {item.description && (
                    <p className="mt-3 whitespace-normal break-words text-sm leading-5 text-foreground/70">
                      {item.description}
                    </p>
                  )}
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-foreground/60">
                    <span>
                      Price:{' '}
                      <strong className="text-foreground">
                        KES {item.base_price.toLocaleString()}
                      </strong>
                    </span>
                    <span>Tier: {item.tierLabel}</span>
                    <span>Unit: {item.unitLabel}</span>
                    <span>Rule: {item.ruleLabel}</span>
                    {item.max_capacity > 0 && <span>Capacity: {item.max_capacity} guests</span>}
                  </div>
                  {item.itemPackages.length > 0 && (
                    <p className="mt-3 text-xs text-foreground/60">
                      Packages: {item.itemPackages.map((p) => p.name).join(', ')}
                    </p>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 align-middle text-foreground/60 whitespace-nowrap">
                {item.categoryName}
              </td>
              <td
                className="px-4 py-3 align-middle whitespace-nowrap"
                style={{ color: gold.colors.light }}
              >
                KES {item.base_price.toLocaleString()}
              </td>
              <td className="px-4 py-3 align-middle">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.popular && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-500">
                      🔥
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
    </div>
  )
}
