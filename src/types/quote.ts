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
  quantityIncluded?: number
  isManualOverride?: boolean
  manualQuantity?: number
  // Not populated by any current row-mapping function (getItemsForService,
  // BuildYourOwn/QuoteEngineClient's mappedItems, etc.) - always undefined
  // today. Declared so BuildYourOwn.tsx can read it without an `any` cast;
  // see context/04-code-standards.md's `any`-cleanup notes for the latent
  // gap this reveals (the flag never actually reaches this type from the DB).
  default_auto_calculate?: boolean
}

// User's cart item
export interface CartItem {
  itemId: number
  name: string
  quantity: number // Final calculated quantity
  manualQuantity: number // Admin-set quantity
  isManual: boolean // True if manually overridden
  unitPrice: number // Effective quote price used for this quote
  total: number
  sourceTier: string
  unitType: string
  serviceName?: string
  categoryName?: string
  description?: string | null
  basePrice?: number
  negotiatedPrice?: number
  discountAmount?: number
  discountReason?: string
  imageUrl?: string | null
  quantityRule?: string
  maxCapacity?: number
  defaultAutoCalculate?: boolean
  packageManagedQuantity?: boolean
  quantityIncluded?: number
}

export interface ExtraService {
  name: string
  quantity: number
  unitPrice: number
  total: number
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
  displayOrder?: number
}

// ─── NEW: Package Item with manual override support ──────────────────────────
export interface PackageItem {
  id?: number
  package_id?: number
  item_id?: number
  quantity_included: number
  setup_type: string
  is_manual_override: boolean // ← NEW: True if admin manually set quantity
  manual_quantity: number // ← NEW: Admin-set quantity when override is true
  items: {
    id: number
    name: string
    base_price: number
    unit_type: string
    quantity_rule: string
    max_capacity: number
    default_auto_calculate?: boolean // ← NEW: Default behavior for auto-calculation
    image_url?: string
    description?: string
    source_tier: string
    category_id: number
    is_active: boolean
  }
}

// ─── NEW: Quote calculation result with override info ────────────────────────
export interface QuoteCalculationResult {
  itemId: number
  itemName: string
  quantity: number // Final calculated quantity
  isManualOverride: boolean // Whether admin manually set this
  manualQuantity: number // Admin-set quantity if overridden
  autoCalculatedQuantity: number // What the system would calculate
  unitPrice: number
  total: number
}

// ─── NEW: Package with items for display ──────────────────────────────────────
export interface PackageWithItems {
  id: number
  name: string
  description: string
  base_price: number
  source_tier?: 'essential' | 'signature' | 'luxury' | null
  display_order?: number
  is_active?: boolean
  package_items: PackageItem[]
}

// ─── Shared Supabase row shapes ────────────────────────────────────────────────
// Raw `categories` table row, as read across BuildYourOwn.tsx, QuoteEngineClient.tsx,
// and the Birthday/Graduation/Picnic quote-wizard components before being mapped
// into BuildCategory/ServiceCategory for display.
export interface CategoryRow {
  id: number
  name: string
  icon?: string
  display_order?: number
}

// Raw `items` table row, as read across the same set of components before being
// mapped into BuildableItem.
export interface ItemRow {
  id: number
  name: string
  category_id: number
  source_tier: 'essential' | 'signature' | 'luxury' | 'standalone'
  base_price: number
  unit_type: 'each' | 'per_guest' | 'set'
  image_url?: string
  description?: string
  popular?: boolean
  quantity_rule?: string
  max_capacity?: number
  default_auto_calculate?: boolean
}

// Raw `quotes` table row as returned by the `create_quote`/`get_quote_by_token`
// RPCs - the shape `save-quote`, `process-emails`, and the quote-build page all
// read from an `as any`-cast RPC result today.
export interface QuoteRow {
  id?: number
  token: string
  status?: string
  client_id?: string | null
  created_by_type?: 'customer' | 'admin'
  source?: string
  customer_name?: string
  customer_email: string | null
  customer_phone?: string
  event_date?: string | null
  client_note?: string | null
  prepared_by_name?: string | null
  automation_profile?: 'one_time' | 'assisted' | 'full_nurture'
  automation_status?: 'active' | 'paused' | 'cancelled' | 'completed'
  guest_count?: number
  total_price?: number
  transport_status?: 'not_included' | 'pending' | 'quoted' | 'included'
  transport_amount?: number | null
  transport_note?: string | null
  items_snapshot?: CartItem[]
  created_at?: string
  expires_at: string
}

// Placeholder data passed into the three near-identical `replaceAllPlaceholders`
// helpers (email/send-direct, newsletter/send, process-emails route handlers).
// Every field is optional and duck-typed on purpose - each call site builds a
// slightly different subset, and the helpers already fall back across
// camelCase/snake_case variants of the same value.
export interface PlaceholderData {
  name?: string
  customerName?: string
  customer_name?: string
  email?: string
  customerEmail?: string
  customer_email?: string
  total?: number
  quoteTotal?: number
  total_price?: number
  link?: string
  privateLink?: string
  expiresAt?: string
  quoteToken?: string
  token?: string
}
