// src/lib/quoteCalculations.ts

import { getTableSize } from './settings'
import type { CartItem, ExtraService } from '@/types/quote'

export const DEFAULT_PACKAGE_GUEST_COUNT = 100

export function getItemPriceUnitLabel(
  quantityRule: string | null | undefined,
  unitType: string | null | undefined
): string {
  if (quantityRule === 'per_guest' || unitType === 'per_guest') return 'guest'
  if (quantityRule === 'per_table') return 'table'
  if (unitType === 'set') return 'set'
  return 'item'
}

export function getItemPriceQuantityLabel(
  quantity: number,
  quantityRule: string | null | undefined,
  unitType: string | null | undefined
): string {
  const unit = getItemPriceUnitLabel(quantityRule, unitType)
  return `${quantity} ${unit}${quantity === 1 ? '' : 's'}`
}

export function isScalableQuantityRule(rule: string | null | undefined): boolean {
  return rule === 'per_guest' || rule === 'per_table' || rule === 'per_capacity'
}

export function calculateExtraServiceTotal(quantity: number, unitPrice: number): number {
  return Math.max(1, Math.floor(quantity)) * Math.max(0, unitPrice)
}

export function calculateExtraServicesTotal(services: ExtraService[]): number {
  return services.reduce(
    (sum, service) => sum + calculateExtraServiceTotal(service.quantity, service.unitPrice),
    0
  )
}

export interface QuoteItem {
  id: number
  name: string
  basePrice: number
  unitType: string
  quantityRule: string
  maxCapacity: number
}

// ─── NEW: Calculation Context Interface ──────────────────────────────────────
export interface CalculationContext {
  guestCount: number
  tableCount: number
  fixedQuantity?: number
  item: {
    id: number
    name: string
    quantity_rule: string
    max_capacity: number
    default_auto_calculate: boolean
  }
  manualQuantity?: number
  isManualOverride?: boolean
}

function calculateQuantityFromRule(
  rule: string,
  guestCount: number,
  tableSize: number,
  maxCapacity: number,
  fallbackQuantity: number
): number {
  switch (rule) {
    case 'per_guest':
      return Math.ceil(guestCount)
    case 'per_table':
      return Math.ceil(guestCount / (tableSize > 0 ? tableSize : 9))
    case 'per_capacity':
      return maxCapacity > 0
        ? Math.ceil(guestCount / maxCapacity)
        : Math.max(1, Math.floor(fallbackQuantity || 1))
    case 'fixed':
    default:
      return Math.max(1, Math.floor(fallbackQuantity || 1))
  }
}

// ─── NEW: Calculate quantity with manual override support ────────────────────
/**
 * Calculate the final quantity for an item
 * Priority: Manual Override > Auto-Calculate > Default
 */
export async function calculateItemQuantity(context: CalculationContext): Promise<number> {
  const { guestCount, item, manualQuantity, isManualOverride, fixedQuantity } = context
  const rule = item.quantity_rule || 'fixed'
  const packageQuantity = Math.max(1, Math.floor(fixedQuantity || 1))

  if (rule === 'fixed') {
    return packageQuantity
  }

  // ─── 1. MANUAL OVERRIDE (Highest Priority for scalable rules) ────────────
  if (
    isScalableQuantityRule(rule) &&
    isManualOverride &&
    manualQuantity !== undefined &&
    manualQuantity > 0
  ) {
    return manualQuantity
  }

  // ─── 2. AUTO-CALCULATE ──────────────────────────────────────────────────
  // Check if the item has a quantity rule or default_auto_calculate flag
  const shouldAutoCalculate = item.default_auto_calculate !== false

  if (!shouldAutoCalculate) return packageQuantity

  const maxCapacity = item.max_capacity || 0
  const tableSize = rule === 'per_table' ? await getTableSize() : 9
  return calculateQuantityFromRule(rule, guestCount, tableSize, maxCapacity, packageQuantity)
}

// ─── NEW: Get display quantity ──────────────────────────────────────────────
/**
 * Get the display quantity for an item
 */
export function getDisplayQuantity(
  calculatedQuantity: number,
  isManualOverride: boolean,
  manualQuantity?: number
): number {
  if (isManualOverride && manualQuantity !== undefined) {
    return manualQuantity
  }
  return calculatedQuantity
}

// ─── NEW: Check if item is auto-calculated ──────────────────────────────────
/**
 * Check if an item is auto-calculated
 */
export function isAutoCalculated(item: {
  quantity_rule: string
  default_auto_calculate?: boolean
}): boolean {
  if (item.default_auto_calculate === false) {
    return false
  }
  return ['per_guest', 'per_table', 'per_capacity'].includes(item.quantity_rule)
}

// ─── NEW: Get the explanation for how quantity was calculated ──────────────
/**
 * Get the explanation for how quantity was calculated
 */
export function getQuantityExplanation(
  quantity: number,
  isManualOverride: boolean,
  manualQuantity: number | undefined,
  item: {
    name: string
    quantity_rule: string
    max_capacity: number
  }
): string {
  if (isManualOverride && manualQuantity !== undefined) {
    return `Quantity manually set to ${manualQuantity}`
  }

  const rule = item.quantity_rule || 'fixed'

  switch (rule) {
    case 'per_guest':
      return `1 per guest (${quantity} guests)`
    case 'per_table':
      return `1 per table (${quantity} tables)`
    case 'per_capacity':
      return `1 per ${item.max_capacity} guests (${quantity} items)`
    case 'fixed':
    default:
      return `Fixed quantity (${quantity})`
  }
}

// ─── EXISTING: Calculate quantity needed for an item ────────────────────────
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
      const tables = tablesCount || Math.ceil(guestCount / 9)
      return tables

    case 'per_capacity':
      if (maxCapacity <= 0) return 1
      return Math.ceil(guestCount / maxCapacity)

    case 'fixed':
    default:
      return 1
  }
}

// ─── EXISTING: Calculate total cost for an item ─────────────────────────────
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

// ─── EXISTING: Calculate number of tables needed ────────────────────────────
/**
 * Calculate number of tables needed
 */
export function calculateTablesNeeded(guestCount: number): number {
  return Math.ceil(guestCount / 9)
}

// ─── EXISTING: Format price for display ──────────────────────────────────────
/**
 * Format price for display
 */
export function formatPrice(price: number): string {
  return `KES ${price.toLocaleString()}`
}

// ─── NEW: Format price as a rounded/capped short string (e.g. "90K") ────────
/**
 * Format a price as a floored thousands-abbreviated string.
 * Floors (never rounds up) so a "from" price never overstates - e.g. 90,670 -> "90K".
 */
export function formatPriceShort(price: number): string {
  return `${Math.floor(price / 1000)}K`
}

export function getEffectiveItemPrice(basePrice: number, negotiatedPrice?: number): number {
  if (
    typeof negotiatedPrice === 'number' &&
    Number.isFinite(negotiatedPrice) &&
    negotiatedPrice >= 0
  ) {
    return negotiatedPrice
  }
  return basePrice
}

export function calculateOverrideTotal(
  basePrice: number,
  negotiatedPrice: number | undefined,
  quantity: number
): number {
  const effective = getEffectiveItemPrice(basePrice, negotiatedPrice)
  return effective * Math.max(1, quantity || 1)
}

// ─── NEW: Package-tier item cost calculator ──────────────────────────────────
/**
 * Shape of a package/tier item as needed to compute its total cost, matching
 * the fields QuoteEngineClient.tsx's getItemsForTier() builds for each
 * package_items row.
 */
export interface PackageTierItem {
  basePrice: number
  quantityRule: string
  maxCapacity: number
  quantityIncluded: number
  isManualOverride: boolean
  manualQuantity: number
  defaultAutoCalculate?: boolean
}

export interface PackageItemCalculation {
  quantity: number
  lineTotal: number
  mode: 'fixed' | 'manual_override' | 'item_rule' | 'package_quantity'
  explanation: string
}

export interface PackageCustomizationItem extends PackageTierItem {
  id: number
  name: string
  sourceTier: string
  unitType: string
  categoryName?: string
  description?: string
  imageUrl?: string | null
}

export function buildPackageCustomizationCart(
  items: PackageCustomizationItem[],
  guestCount: number,
  tableSize: number
): CartItem[] {
  return items.map((item) => {
    const calculation = calculatePackageItem(item, guestCount, tableSize)
    return {
      itemId: item.id,
      name: item.name,
      quantity: calculation.quantity,
      manualQuantity: calculation.quantity,
      isManual: calculation.mode === 'manual_override',
      unitPrice: item.basePrice,
      total: calculation.lineTotal,
      sourceTier: item.sourceTier,
      unitType: item.unitType,
      categoryName: item.categoryName,
      description: item.description,
      imageUrl: item.imageUrl || null,
      quantityRule: item.quantityRule,
      maxCapacity: item.maxCapacity,
      defaultAutoCalculate: item.defaultAutoCalculate !== false,
      packageManagedQuantity: true,
      quantityIncluded: item.quantityIncluded,
    }
  })
}

export function calculatePackageItem(
  item: PackageTierItem,
  pax: number,
  tableSize: number
): PackageItemCalculation {
  const rule = item.quantityRule || 'fixed'
  let quantity: number
  let mode: PackageItemCalculation['mode']
  let explanation: string

  if (rule === 'fixed' || !isScalableQuantityRule(rule)) {
    quantity = Math.max(1, Math.floor(item.quantityIncluded || 1))
    mode = rule === 'fixed' ? 'fixed' : 'package_quantity'
    explanation =
      rule === 'fixed'
        ? 'Fixed package quantity'
        : 'Saved package quantity (unrecognized item rule)'
  } else if (
    item.isManualOverride &&
    Number.isFinite(item.manualQuantity) &&
    item.manualQuantity > 0
  ) {
    quantity = Math.floor(item.manualQuantity)
    mode = 'manual_override'
    explanation = 'Package-specific manual quantity'
  } else if (item.defaultAutoCalculate === false) {
    quantity = Math.max(1, Math.floor(item.quantityIncluded || 1))
    mode = 'package_quantity'
    explanation = 'Saved package quantity (automatic calculation disabled)'
  } else {
    quantity = calculateQuantityFromRule(
      rule,
      pax,
      tableSize,
      item.maxCapacity || 0,
      item.quantityIncluded
    )
    switch (rule) {
      case 'per_guest':
        explanation = `Per guest (${quantity} guests)`
        break
      case 'per_table':
        explanation = `Per table (${quantity} tables)`
        break
      case 'per_capacity':
        explanation =
          item.maxCapacity > 0
            ? `Per capacity (${item.maxCapacity} guests per item)`
            : 'Saved package quantity (item capacity is not set)'
        break
      default:
        explanation = 'Saved package quantity (unrecognized item rule)'
    }
    mode = 'item_rule'
  }

  return {
    quantity,
    lineTotal: item.basePrice * quantity,
    mode,
    explanation,
  }
}

export function calculatePackageItemCost(
  item: PackageTierItem,
  pax: number,
  tableSize: number
): number {
  return calculatePackageItem(item, pax, tableSize).lineTotal
}

/**
 * Sum calculatePackageItemCost() across all items in a tier/package.
 */
export function calculatePackageTierTotal(
  items: PackageTierItem[],
  pax: number,
  tableSize: number
): number {
  return Math.round(
    items.reduce((sum, item) => sum + calculatePackageItemCost(item, pax, tableSize), 0)
  )
}
