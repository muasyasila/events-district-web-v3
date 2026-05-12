// src/lib/quoteCalculations.ts

export interface QuoteItem {
  id: number
  name: string
  basePrice: number
  unitType: string
  quantityRule: string
  maxCapacity: number
}

/**
 * Calculate quantity needed for an item based on guest count and item properties
 */
export function calculateQuantity(
  item: QuoteItem,
  guestCount: number,
  tablesCount?: number
): number {
  const rule = item.quantityRule || 'fixed'
  const maxCapacity = item.maxCapacity || 0

  switch (rule) {
    case 'per_guest':
      return Math.ceil(guestCount)

    case 'per_table':
      const tables = tablesCount || Math.ceil(guestCount / 8)
      return tables

    case 'per_capacity':
      if (maxCapacity <= 0) return 1
      return Math.ceil(guestCount / maxCapacity)

    case 'fixed':
    default:
      return 1
  }
}

/**
 * Calculate total cost for an item
 */
export function calculateItemTotal(
  item: QuoteItem,
  guestCount: number,
  tablesCount?: number
): number {
  const quantity = calculateQuantity(item, guestCount, tablesCount)
  return item.basePrice * quantity
}

/**
 * Calculate number of tables needed
 */
export function calculateTablesNeeded(guestCount: number): number {
  return Math.ceil(guestCount / 8)
}

/**
 * Format price for display
 */
export function formatPrice(price: number): string {
  return `KES ${price.toLocaleString()}`
}