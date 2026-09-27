export type Service = {
  id: number
  name: string
}

export type Category = {
  id: number
  name: string
}

export type Package = {
  id: number
  name: string
  description: string
  base_price: number
  is_active: boolean
}

export type Item = {
  id: number
  service_id: number
  category_id: number | null
  name: string
  description: string
  base_price: number
  unit_type: string
  source_tier: string
  image_url: string
  popular: boolean
  is_active: boolean
  quantity_rule: string
  max_capacity: number
  default_auto_calculate?: boolean
}

export type PackageItem = {
  package_id: number
  item_id: number
  quantity_included: number
  setup_type: string
  is_manual_override?: boolean | null
  manual_quantity?: number | null
}

export type PackageImpactPreview = {
  packageName: string
  setupType: string
  currentTotal: number
  proposedTotal: number
}

export type ItemFormData = {
  service_id: number
  category_id: number | null
  name: string
  description: string
  base_price: number
  unit_type: string
  source_tier: string
  image_url: string
  popular: boolean
  is_active: boolean
  quantity_rule: string
  max_capacity: number
}

export const unitTypes = [
  { value: 'each', label: 'Each (per item)' },
  { value: 'per_guest', label: 'Per Guest' },
  { value: 'set', label: 'Set' },
]

export const sourceTiers = [
  { value: 'essential', label: 'Essential' },
  { value: 'signature', label: 'Signature' },
  { value: 'luxury', label: 'Luxury' },
  { value: 'standalone', label: 'Standalone (Add-on)' },
]

export const quantityRules = [
  { value: 'fixed', label: 'Fixed (1 item, e.g., Arch, Stage)' },
  { value: 'per_guest', label: 'Per Guest (e.g., Chairs, Plates)' },
  { value: 'per_table', label: 'Per Table (e.g., Centerpieces, Tablecloths)' },
  { value: 'per_capacity', label: 'Per Capacity (e.g., Tents, Marquees)' },
]

export type EnrichedItem = Item & {
  categoryName: string
  tierLabel: string
  unitLabel: string
  ruleLabel: string
  itemPackages: Package[]
}

export function enrichItem(
  item: Item,
  categories: Category[],
  packages: Package[],
  packageItems: PackageItem[]
): EnrichedItem {
  const category = categories.find((c) => c.id === item.category_id)
  const tierLabel = sourceTiers.find((t) => t.value === item.source_tier)?.label || item.source_tier
  const unitLabel = unitTypes.find((u) => u.value === item.unit_type)?.label || item.unit_type
  const ruleLabel =
    quantityRules.find((r) => r.value === item.quantity_rule)?.label || item.quantity_rule
  // dedupe by package id - an item can have separate package_items rows
  // per setup_type (theater/restaurant) within the same package
  const packageIds = new Set(
    packageItems.filter((pi) => pi.item_id === item.id).map((pi) => pi.package_id)
  )
  const itemPackages = [...packageIds]
    .map((id) => packages.find((p) => p.id === id))
    .filter((p): p is Package => Boolean(p))

  return {
    ...item,
    categoryName: category?.name || 'Uncategorised',
    tierLabel,
    unitLabel,
    ruleLabel,
    itemPackages,
  }
}
