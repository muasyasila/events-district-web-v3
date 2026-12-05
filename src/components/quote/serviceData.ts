import {
  Camera,
  Cake,
  ClipboardList,
  Flower2,
  Lamp,
  Music2,
  Package,
  PartyPopper,
  Sofa,
  Tent,
  Theater,
  Utensils,
  type LucideIcon,
} from 'lucide-react'

// ─── WEDDING ITEMS (unchanged from your existing) ─────────────────────────────
export const WEDDING_ITEMS = [
  {
    id: 1,
    name: 'BLine Tent 20x20',
    category: 'tents',
    sourceTier: 'signature',
    basePrice: 45000,
    unitType: 'each',
    popular: true,
  },
  {
    id: 2,
    name: 'Chiavari Chair',
    category: 'furniture',
    sourceTier: 'signature',
    basePrice: 350,
    unitType: 'per_guest',
    popular: true,
  },
  {
    id: 3,
    name: 'Tiffany Chair',
    category: 'furniture',
    sourceTier: 'luxury',
    basePrice: 500,
    unitType: 'per_guest',
    popular: false,
  },
  {
    id: 4,
    name: 'Round Table',
    category: 'furniture',
    sourceTier: 'essential',
    basePrice: 4000,
    unitType: 'each',
    popular: false,
  },
  {
    id: 5,
    name: 'Fairy Lights',
    category: 'decor',
    sourceTier: 'essential',
    basePrice: 8000,
    unitType: 'each',
    popular: false,
  },
  {
    id: 6,
    name: 'Centrepiece',
    category: 'florals',
    sourceTier: 'essential',
    basePrice: 2500,
    unitType: 'each',
    popular: false,
  },
  {
    id: 7,
    name: 'Floral Arch',
    category: 'florals',
    sourceTier: 'luxury',
    basePrice: 20000,
    unitType: 'each',
    popular: false,
  },
]

// ─── BIRTHDAY ITEMS (unique to birthday) ──────────────────────────────────────
export const BIRTHDAY_ITEMS = [
  {
    id: 101,
    name: 'Balloon Arch',
    category: 'balloons',
    sourceTier: 'standalone',
    basePrice: 12000,
    unitType: 'each',
    popular: true,
  },
  {
    id: 102,
    name: 'Balloon Column (set of 2)',
    category: 'balloons',
    sourceTier: 'standalone',
    basePrice: 5000,
    unitType: 'set',
    popular: false,
  },
  {
    id: 103,
    name: 'Happy Birthday Backdrop',
    category: 'backdrops',
    sourceTier: 'standalone',
    basePrice: 8000,
    unitType: 'each',
    popular: true,
  },
  {
    id: 104,
    name: 'Photo Booth Frame',
    category: 'backdrops',
    sourceTier: 'standalone',
    basePrice: 15000,
    unitType: 'each',
    popular: false,
  },
  {
    id: 105,
    name: 'Kids Folding Chair',
    category: 'furniture',
    sourceTier: 'standalone',
    basePrice: 150,
    unitType: 'per_guest',
    popular: false,
  },
  {
    id: 106,
    name: 'Birthday Cake Stand',
    category: 'dessert',
    sourceTier: 'standalone',
    basePrice: 2000,
    unitType: 'each',
    popular: false,
  },
  {
    id: 107,
    name: 'Candy Buffet Display',
    category: 'dessert',
    sourceTier: 'standalone',
    basePrice: 5000,
    unitType: 'set',
    popular: true,
  },
  {
    id: 108,
    name: 'Themed Tablecloth',
    category: 'tableware',
    sourceTier: 'standalone',
    basePrice: 1500,
    unitType: 'each',
    popular: false,
  },
]

// ─── GRADUATION ITEMS (unique to graduation) ──────────────────────────────────
export const GRADUATION_ITEMS = [
  {
    id: 201,
    name: 'Graduation Backdrop',
    category: 'backdrops',
    sourceTier: 'standalone',
    basePrice: 10000,
    unitType: 'each',
    popular: true,
  },
  {
    id: 202,
    name: 'Class of 2024 Sign',
    category: 'signage',
    sourceTier: 'standalone',
    basePrice: 3000,
    unitType: 'each',
    popular: false,
  },
  {
    id: 203,
    name: 'Memory Table Display',
    category: 'decor',
    sourceTier: 'standalone',
    basePrice: 7000,
    unitType: 'set',
    popular: false,
  },
  {
    id: 204,
    name: 'Graduation Cap Centerpiece',
    category: 'florals',
    sourceTier: 'standalone',
    basePrice: 1800,
    unitType: 'each',
    popular: false,
  },
  {
    id: 205,
    name: 'Photo Booth with Props',
    category: 'entertainment',
    sourceTier: 'standalone',
    basePrice: 20000,
    unitType: 'each',
    popular: true,
  },
  {
    id: 206,
    name: 'Guest Book Table',
    category: 'furniture',
    sourceTier: 'standalone',
    basePrice: 3500,
    unitType: 'each',
    popular: false,
  },
]

// ─── PICNIC ITEMS (unique to picnic) ─────────────────────────────────────────
export const PICNIC_ITEMS = [
  {
    id: 301,
    name: 'Picnic Basket (large)',
    category: 'gear',
    sourceTier: 'standalone',
    basePrice: 3000,
    unitType: 'each',
    popular: true,
  },
  {
    id: 302,
    name: 'Cooler Bag',
    category: 'gear',
    sourceTier: 'standalone',
    basePrice: 1500,
    unitType: 'each',
    popular: false,
  },
  {
    id: 303,
    name: 'Floor Cushion',
    category: 'comfort',
    sourceTier: 'standalone',
    basePrice: 800,
    unitType: 'each',
    popular: true,
  },
  {
    id: 304,
    name: 'Low Picnic Table',
    category: 'furniture',
    sourceTier: 'standalone',
    basePrice: 2500,
    unitType: 'each',
    popular: false,
  },
  {
    id: 305,
    name: 'Melamine Plates',
    category: 'dining',
    sourceTier: 'standalone',
    basePrice: 1200,
    unitType: 'set',
    popular: false,
  },
  {
    id: 306,
    name: 'Wine Glasses',
    category: 'dining',
    sourceTier: 'standalone',
    basePrice: 600,
    unitType: 'set',
    popular: false,
  },
  {
    id: 307,
    name: 'Fresh Flower Arrangement',
    category: 'decor',
    sourceTier: 'standalone',
    basePrice: 3500,
    unitType: 'each',
    popular: true,
  },
  {
    id: 308,
    name: 'Picnic Blanket',
    category: 'comfort',
    sourceTier: 'standalone',
    basePrice: 2000,
    unitType: 'each',
    popular: false,
  },
]

// ─── Categories per service ──────────────────────────────────────────────────
export const WEDDING_CATEGORIES = [
  { id: 'tents', name: 'Tents & Structures', icon: Tent },
  { id: 'furniture', name: 'Furniture', icon: Sofa },
  { id: 'decor', name: 'Decor & Lighting', icon: Lamp },
  { id: 'florals', name: 'Florals', icon: Flower2 },
]

export const BIRTHDAY_CATEGORIES = [
  { id: 'balloons', name: 'Balloons & Arches', icon: PartyPopper },
  { id: 'backdrops', name: 'Backdrops & Photo Ops', icon: Camera },
  { id: 'furniture', name: 'Party Furniture', icon: Sofa },
  { id: 'dessert', name: 'Cake & Dessert Display', icon: Cake },
  { id: 'tableware', name: 'Tableware & Linens', icon: Utensils },
]

export const GRADUATION_CATEGORIES = [
  { id: 'backdrops', name: 'Backdrops & Photo Ops', icon: Camera },
  { id: 'signage', name: 'Signage & Displays', icon: ClipboardList },
  { id: 'decor', name: 'Decor & Centerpieces', icon: Lamp },
  { id: 'florals', name: 'Florals & Arrangements', icon: Flower2 },
  { id: 'entertainment', name: 'Entertainment', icon: Music2 },
]

export const PICNIC_CATEGORIES = [
  { id: 'gear', name: 'Picnic Gear', icon: Package },
  { id: 'comfort', name: 'Comfort & Seating', icon: Sofa },
  { id: 'dining', name: 'Dining & Serveware', icon: Utensils },
  { id: 'decor', name: 'Decor & Florals', icon: Flower2 },
]

export function getQuoteCategoryIcon(categoryName: string): LucideIcon {
  const name = categoryName.toLowerCase()

  if (name.includes('tent')) return Tent
  if (name.includes('furniture') || name.includes('seating') || name.includes('comfort'))
    return Sofa
  if (name.includes('decor') || name.includes('light')) return Lamp
  if (name.includes('floral')) return Flower2
  if (name.includes('balloon')) return PartyPopper
  if (name.includes('backdrop') || name.includes('photo')) return Camera
  if (name.includes('dessert') || name.includes('cake')) return Cake
  if (name.includes('tableware') || name.includes('dining')) return Utensils
  if (name.includes('signage')) return ClipboardList
  if (name.includes('entertainment')) return Music2
  if (name.includes('picnic') || name.includes('gear')) return Package

  return Theater
}
