'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { useGold } from '@/hooks/useGold'
import { ImageUpload } from '@/components/admin/ImageUpload'
import {
  getItemPricingDescription,
  Category,
  Item,
  ItemFormData,
  PackageImpactPreview,
  quantityRules,
  Service,
  sourceTiers,
  unitTypes,
} from './types'

interface ItemFormModalProps {
  open: boolean
  editingItem: Item | null
  formData: ItemFormData
  setFormData: (data: ItemFormData) => void
  services: Service[]
  categories: Category[]
  packageImpacts: PackageImpactPreview[]
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function ItemFormModal({
  open,
  editingItem,
  formData,
  setFormData,
  services,
  categories,
  packageImpacts,
  onSubmit,
  onClose,
}: ItemFormModalProps) {
  const gold = useGold()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="w-full h-full sm:h-auto sm:max-w-md rounded-none sm:rounded-2xl bg-background border flex flex-col"
            style={{ borderColor: gold.colors.border }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="border-b p-4 flex items-center justify-between shrink-0"
              style={{ borderColor: gold.colors.border }}
            >
              <h2 className="text-lg font-light text-foreground">
                {editingItem ? 'Edit Item' : 'New Item'}
              </h2>
              <button onClick={onClose} className="p-1 rounded-full hover:bg-foreground/10">
                <X size={18} className="text-foreground/50" />
              </button>
            </div>

            <form
              onSubmit={onSubmit}
              className="p-5 space-y-4 flex-1 overflow-y-auto sm:max-h-[70vh]"
            >
              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Service *</label>
                <select
                  value={formData.service_id}
                  onChange={(e) =>
                    setFormData({ ...formData, service_id: parseInt(e.target.value) })
                  }
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                >
                  {services.map((service) => (
                    <option key={service.id} value={service.id} className="bg-background">
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Category</label>
                <select
                  value={formData.category_id ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      category_id: e.target.value ? parseInt(e.target.value) : null,
                    })
                  }
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                >
                  <option value="" className="bg-background">
                    Uncategorised
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id} className="bg-background">
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Item Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors resize-none"
                />
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Base Price (KES) *</label>
                <input
                  type="number"
                  value={formData.base_price}
                  onChange={(e) =>
                    setFormData({ ...formData, base_price: parseInt(e.target.value) })
                  }
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Unit Type *</label>
                <select
                  value={formData.unit_type}
                  onChange={(e) => setFormData({ ...formData, unit_type: e.target.value })}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                >
                  {unitTypes.map((unit) => (
                    <option key={unit.value} value={unit.value} className="bg-background">
                      {unit.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[10px] text-foreground/40">
                  Price unit: {formData.unit_type.replace(/_/g, ' ')}. The quantity rule below
                  decides how many units a quote needs.
                </p>
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Source Tier</label>
                <select
                  value={formData.source_tier}
                  onChange={(e) => setFormData({ ...formData, source_tier: e.target.value })}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                >
                  {sourceTiers.map((tier) => (
                    <option key={tier.value} value={tier.value} className="bg-background">
                      {tier.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Item Image</label>
                <ImageUpload
                  onImageUploaded={(url) => setFormData({ ...formData, image_url: url })}
                  existingImage={formData.image_url}
                  folder="items"
                  preset="card"
                  square
                />
              </div>

              <div>
                <label className="text-xs text-foreground/50 mb-1 block">Quantity Rule</label>
                <select
                  value={formData.quantity_rule}
                  onChange={(e) => setFormData({ ...formData, quantity_rule: e.target.value })}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                >
                  {quantityRules.map((rule) => (
                    <option key={rule.value} value={rule.value} className="bg-background">
                      {rule.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg border p-3" style={{ borderColor: gold.colors.border }}>
                <p className="text-[9px] uppercase tracking-wider text-foreground/40">
                  Pricing rule preview
                </p>
                <p className="mt-1 text-sm text-foreground/70">
                  {getItemPricingDescription({
                    base_price: formData.base_price || 0,
                    unit_type: formData.unit_type,
                    quantity_rule: formData.quantity_rule,
                    max_capacity: formData.max_capacity,
                    default_auto_calculate: formData.default_auto_calculate,
                  })}
                </p>
              </div>

              {formData.quantity_rule !== 'fixed' && (
                <label className="flex items-start gap-3 text-xs text-foreground/60">
                  <input
                    type="checkbox"
                    checked={formData.default_auto_calculate}
                    onChange={(event) =>
                      setFormData({ ...formData, default_auto_calculate: event.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 accent-amber-500"
                  />
                  <span>
                    Calculate from guest count by default
                    <span className="mt-1 block text-[10px] text-foreground/40">
                      Turn off to use the quantity saved in each package unless that package has an
                      explicit override.
                    </span>
                  </span>
                </label>
              )}

              <div className="rounded-lg border p-3" style={{ borderColor: gold.colors.border }}>
                <p className="text-[9px] uppercase tracking-wider text-foreground/40">
                  Pricing rule preview
                </p>
                <p className="mt-1 text-sm text-foreground/70">
                  {getItemPricingDescription({
                    base_price: formData.base_price || 0,
                    unit_type: formData.unit_type,
                    quantity_rule: formData.quantity_rule,
                    max_capacity: formData.max_capacity,
                    default_auto_calculate: formData.default_auto_calculate,
                  })}
                </p>
              </div>

              {editingItem && packageImpacts.length > 0 && (
                <div className="rounded-lg border p-3" style={{ borderColor: gold.colors.border }}>
                  <p className="text-xs font-medium text-foreground">Package impact preview</p>
                  <p className="mt-1 text-[10px] text-foreground/40">
                    Estimated at 100 guests. Saving updates these package totals immediately.
                  </p>
                  {packageImpacts.length > 1 && (
                    <p className="mt-2 text-[10px] text-amber-600">
                      This item is used in {packageImpacts.length} package/setup combinations.
                    </p>
                  )}
                  {packageImpacts.some((impact) => impact.quantityRuleChanged) && (
                    <p className="mt-1 text-[10px] text-amber-600">
                      The quantity rule or capacity change can alter item quantities as guest counts
                      change.
                    </p>
                  )}
                  <div className="mt-3 space-y-2">
                    {packageImpacts.map((impact) => {
                      const delta = impact.proposedTotal - impact.currentTotal
                      return (
                        <div
                          key={`${impact.packageName}-${impact.setupType}`}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-foreground/60">
                            {impact.packageName} · {impact.setupType}
                          </span>
                          <span className="text-foreground">
                            KES {impact.currentTotal.toLocaleString('en-KE')} → KES{' '}
                            {impact.proposedTotal.toLocaleString('en-KE')}
                            <span className="ml-1 text-foreground/45">
                              ({delta > 0 ? '+' : ''}KES {delta.toLocaleString('en-KE')})
                            </span>
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {formData.quantity_rule === 'per_capacity' && (
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">
                    Max Capacity (guests per item)
                  </label>
                  <input
                    type="number"
                    value={formData.max_capacity}
                    onChange={(e) =>
                      setFormData({ ...formData, max_capacity: parseInt(e.target.value) || 0 })
                    }
                    placeholder="e.g., 100 for a 100-guest tent"
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                  <p className="text-[9px] text-foreground/30 mt-1">
                    Example: 150 guests ÷ 100 capacity = 2 tents needed
                  </p>
                </div>
              )}

              {formData.quantity_rule === 'per_table' && (
                <p className="text-[9px] text-foreground/30 mt-1">
                  Applies to tables, centerpieces, tablecloths. 9 guests per table.
                </p>
              )}

              {formData.quantity_rule === 'per_guest' && (
                <p className="text-[9px] text-foreground/30 mt-1">
                  Quantity equals guest count (e.g., 150 guests = 150 chairs).
                </p>
              )}

              {formData.quantity_rule === 'fixed' && (
                <p className="text-[9px] text-foreground/30 mt-1">
                  Fixed quantity of 1 item (e.g., arch, stage, backdrop).
                </p>
              )}

              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.popular}
                    onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                    className="w-4 h-4 rounded border-foreground/20 accent-amber-500"
                  />
                  <span className="text-sm text-foreground/60">Mark as Popular</span>
                </label>
              </div>

              <div className="flex gap-3 pt-4 pb-2 sm:pb-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
                  style={{ borderColor: gold.colors.border }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                  style={gold.getMetallicStyle()}
                >
                  <Check size={12} className="inline mr-1" /> Save
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
