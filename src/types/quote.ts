// src/types/quote.ts

// All items from all tiers + metadata
export interface BuildableItem {
  id: number
  name: string
  category: string
  sourceTier: 'essential' | 'signature' | 'luxury' | 'standalone'
  basePrice: number
  unitType: 'each' | 'per_guest' | 'set'
  image?: string
  description?: string
  popular?: boolean
  quantityRule?: string
  maxCapacity?: number
}

// User's cart item
export interface CartItem {
  itemId: number
  name: string
  quantity: number  // ← Final calculated quantity
  manualQuantity: number  // ← NEW: Admin-set quantity
  isManual: boolean  // ← NEW: True if manually overridden
  unitPrice: number
  total: number
  sourceTier: string
  unitType: string
}

// Saved quote (for localStorage and database)
export interface SavedQuote {
  id: string
  token: string
  createdAt: string
  expiresAt: string
  customerEmail: string
  customerName?: string
  items: CartItem[]
  guestCount: number
  total: number
  viewedCount: number
  pdfDownloaded: boolean
}

// Tier configuration for display
export interface TierConfig {
  label: string
  color: string
  bg: string
  icon: React.ComponentType<{ size?: number }> | null
}

// Category for Build Your Own sidebar
export interface BuildCategory {
  id: string
  name: string
  icon: React.ComponentType<{ size?: number }>
  color: string
}

// Service category for BuildYourOwn component
export interface ServiceCategory {
  id: string
  name: string
  icon: React.ComponentType<{ size?: number }>
}

// ─── NEW: Package Item with manual override support ──────────────────────────
export interface PackageItem {
  id: number
  package_id: number
  item_id: number
  quantity_included: number
  setup_type: string
  is_manual_override: boolean  // ← NEW: True if admin manually set quantity
  manual_quantity: number      // ← NEW: Admin-set quantity when override is true
  items: {
    id: number
    name: string
    base_price: number
    unit_type: string
    quantity_rule: string
    max_capacity: number
    default_auto_calculate: boolean  // ← NEW: Default behavior for auto-calculation
  }
}

// ─── NEW: Quote calculation result with override info ────────────────────────
export interface QuoteCalculationResult {
  itemId: number
  itemName: string
  quantity: number  // Final calculated quantity
  isManualOverride: boolean  // Whether admin manually set this
  manualQuantity: number  // Admin-set quantity if overridden
  autoCalculatedQuantity: number  // What the system would calculate
  unitPrice: number
  total: number
}

// ─── NEW: Package with items for display ──────────────────────────────────────
export interface PackageWithItems {
  id: number
  name: string
  description: string
  base_price: number
  display_order: number
  is_active: boolean
  package_items: PackageItem[]
}