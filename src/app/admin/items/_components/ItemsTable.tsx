'use client'

import { Edit2, Eye, EyeOff, Trash2 } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { EnrichedItem } from './types'

interface ItemsTableProps {
  items: EnrichedItem[]
  onToggleActive: (item: EnrichedItem) => void
  onEdit: (item: EnrichedItem) => void
  onDelete: (item: EnrichedItem) => void
}

export function ItemsTable({ items, onToggleActive, onEdit, onDelete }: ItemsTableProps) {
  const gold = useGold()

  return (
    <div className="hidden md:block rounded-xl border overflow-hidden" style={{ borderColor: gold.colors.border }}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left" style={{ borderColor: gold.colors.border, background: gold.colors.glow }}>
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
            <tr key={item.id} className="border-b last:border-0 hover:bg-foreground/5 transition-colors" style={{ borderColor: gold.colors.border }}>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} className="w-9 h-9 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-foreground/5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-foreground truncate">{item.name}</p>
                    {item.itemPackages.length > 0 && (
                      <p className="text-[10px] text-foreground/30 truncate">
                        In {item.itemPackages.map((p) => p.name).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-foreground/60 whitespace-nowrap">{item.categoryName}</td>
              <td className="px-4 py-3 whitespace-nowrap" style={{ color: gold.colors.light }}>
                KES {item.base_price.toLocaleString()}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.popular && <span className="text-[9px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-500">🔥</span>}
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">{item.tierLabel}</span>
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">{item.ruleLabel}</span>
                </div>
              </td>
              <td className="px-4 py-3">
                <span
                  className={`text-[9px] px-2 py-0.5 rounded-full whitespace-nowrap ${
                    item.is_active ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                  }`}
                >
                  {item.is_active ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => onToggleActive(item)}
                    className="p-1.5 rounded-full hover:bg-foreground/10 transition-colors"
                    title={item.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {item.is_active ? <EyeOff size={14} className="text-foreground/40" /> : <Eye size={14} className="text-foreground/40" />}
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
