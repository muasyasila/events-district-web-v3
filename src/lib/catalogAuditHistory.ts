export type AuditSnapshot = Record<string, unknown> | null

export interface CatalogAuditEntry {
  id: number
  action: string
  resource_type: string
  details: {
    old?: AuditSnapshot
    new?: AuditSnapshot
    catalog_transfer?: Record<string, unknown> | null
  }
  created_at: string
  actor_email: string | null
}

export interface CatalogPriceHistory {
  record_id: number
  action: string
  created_at: string
  previous_price: number | null
  current_price: number | null
  actor_email: string | null
}

const itemFields: Record<string, string> = {
  name: 'Name',
  description: 'Description',
  base_price: 'Price',
  unit_type: 'Unit type',
  source_tier: 'Tier',
  image_url: 'Image',
  popular: 'Popular',
  is_active: 'Active',
  quantity_rule: 'Quantity rule',
  max_capacity: 'Max capacity',
  default_auto_calculate: 'Auto-calculate quantity',
}

const packageFields: Record<string, string> = {
  name: 'Name',
  description: 'Description',
  base_price: 'Stored base price',
  display_order: 'Display order',
  is_active: 'Active',
  source_tier: 'Tier',
}

const packageItemFields: Record<string, string> = {
  quantity_included: 'Included quantity',
  setup_type: 'Setup type',
  is_manual_override: 'Manual override',
  manual_quantity: 'Manual quantity',
}

export function formatCatalogPrice(price: number | null | undefined): string {
  return price === null || price === undefined ? '—' : `KES ${price.toLocaleString('en-KE')}`
}

export function formatNairobiDateTime(value: string): string {
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatAuditValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (field === 'base_price' && typeof value === 'number') return formatCatalogPrice(value)
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export function describeCatalogAuditEntry(
  entry: CatalogAuditEntry,
  itemNames: ReadonlyMap<number, string> = new Map()
): string[] {
  const oldSnapshot = entry.details.old
  const newSnapshot = entry.details.new
  const fields =
    entry.resource_type === 'package_items'
      ? packageItemFields
      : entry.resource_type === 'packages'
        ? packageFields
        : itemFields
  const changes = Object.entries(fields)
    .filter(([field]) => {
      const oldValue = oldSnapshot?.[field]
      const newValue = newSnapshot?.[field]
      return JSON.stringify(oldValue) !== JSON.stringify(newValue)
    })
    .map(([field, label]) => {
      const oldValue = oldSnapshot?.[field]
      const newValue = newSnapshot?.[field]
      const from = oldSnapshot ? formatAuditValue(field, oldValue) : '—'
      const to = newSnapshot ? formatAuditValue(field, newValue) : '—'
      return `${label}: ${from} → ${to}`
    })

  if (entry.resource_type === 'package_items') {
    const itemId = newSnapshot?.item_id ?? oldSnapshot?.item_id
    if (typeof itemId === 'number') {
      const itemName = itemNames.get(itemId)
      changes.unshift(itemName ? `Item: ${itemName}` : `Item ID: ${itemId}`)
    }
  } else if (entry.resource_type === 'items' && itemNames.size > 0) {
    const itemId = newSnapshot?.id ?? oldSnapshot?.id
    if (typeof itemId === 'number') {
      changes.unshift(`Item: ${itemNames.get(itemId) || `Item ID: ${itemId}`}`)
    }
  }

  const transfer = entry.details.catalog_transfer
  const sourceName = transfer?.source_service_name
  const destinationName = transfer?.destination_service_name
  if (typeof sourceName === 'string' && typeof destinationName === 'string') {
    changes.unshift(`Transfer: ${sourceName} → ${destinationName}`)
  }

  const sourceItemSnapshot = transfer?.source_item_snapshot
  if (
    typeof sourceItemSnapshot === 'object' &&
    sourceItemSnapshot !== null &&
    'base_price' in sourceItemSnapshot &&
    typeof sourceItemSnapshot.base_price === 'number'
  ) {
    changes.unshift(`Source item price: ${formatCatalogPrice(sourceItemSnapshot.base_price)}`)
  }

  const sourcePackageSnapshot = transfer?.source_package_snapshot
  if (
    typeof sourcePackageSnapshot === 'object' &&
    sourcePackageSnapshot !== null &&
    'base_price' in sourcePackageSnapshot &&
    typeof sourcePackageSnapshot.base_price === 'number'
  ) {
    changes.unshift(
      `Source package base price: ${formatCatalogPrice(sourcePackageSnapshot.base_price)}`
    )
  }

  return changes.length > 0 ? changes : ['Audit event recorded.']
}
