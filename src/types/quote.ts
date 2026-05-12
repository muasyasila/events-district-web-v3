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
  quantity: number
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