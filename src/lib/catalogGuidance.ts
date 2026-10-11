import type { PublicCatalogItem } from '@/lib/data'

export type CatalogBudgetTier = 'intimate' | 'mid-range' | 'statement'

const STATEMENT_KEYWORDS = [
  'arch',
  'backdrop',
  'stage',
  'ceremony',
  'lighting',
  'lounge',
  'canopy',
  'installation',
  'photo',
  'floral',
  'balloon',
  'greenery',
  'signage',
  'entrance',
  'veneer',
]

const TABLE_KEYWORDS = [
  'table',
  'chair',
  'candle',
  'centerpiece',
  'linens',
  'runner',
  'vase',
  'napkin',
  'place',
  'dinner',
  'cover',
]

const DETAIL_KEYWORDS = ['sign', 'card', 'box', 'tray', 'display', 'cake', 'gift', 'badge']

export function getCatalogBudgetTier(
  item: Pick<PublicCatalogItem, 'basePrice'>
): CatalogBudgetTier {
  if (item.basePrice <= 12000) return 'intimate'
  if (item.basePrice <= 40000) return 'mid-range'
  return 'statement'
}

export function getCatalogBudgetLabel(item: Pick<PublicCatalogItem, 'basePrice'>): string {
  const tier = getCatalogBudgetTier(item)
  if (tier === 'intimate') return 'Intimate budget'
  if (tier === 'mid-range') return 'Balanced budget'
  return 'Statement piece'
}

export function getCatalogStyleLabel(
  item: Pick<PublicCatalogItem, 'name' | 'categoryName'>
): string {
  const haystack = `${item.name} ${item.categoryName}`.toLowerCase()

  if (STATEMENT_KEYWORDS.some((keyword) => haystack.includes(keyword))) return 'statement'
  if (TABLE_KEYWORDS.some((keyword) => haystack.includes(keyword))) return 'table styling'
  if (DETAIL_KEYWORDS.some((keyword) => haystack.includes(keyword))) return 'details'
  if (haystack.includes('lighting') || haystack.includes('lounge')) return 'lighting & lounge'

  return 'details'
}

export function getCatalogStyleDisplay(
  item: Pick<PublicCatalogItem, 'name' | 'categoryName'>
): string {
  const label = getCatalogStyleLabel(item)
  if (label === 'statement') return 'Statement styling'
  if (label === 'table styling') return 'Table styling'
  if (label === 'lighting & lounge') return 'Lighting & lounge'
  return 'Details & finishes'
}

export function getCatalogGuestFit(
  item: Pick<PublicCatalogItem, 'maxCapacity' | 'quantityRule'>
): string {
  if (item.maxCapacity >= 120 || item.quantityRule === 'per_guest') return 'large-group'
  if (item.maxCapacity <= 60 || item.quantityRule === 'per_table') return 'intimate'
  return 'balanced'
}

export function getCatalogRecommendations(
  item: PublicCatalogItem,
  items: PublicCatalogItem[],
  limit = 4
): PublicCatalogItem[] {
  const sameService = items.filter(
    (candidate) => candidate.serviceId === item.serviceId && candidate.id !== item.id
  )

  return sameService
    .sort((left, right) => {
      const leftMatch =
        Number(left.categoryName === item.categoryName) * 3 +
        Number(getCatalogStyleLabel(left) === getCatalogStyleLabel(item)) * 2 +
        Number(getCatalogBudgetTier(left) === getCatalogBudgetTier(item)) +
        Number(left.popular) * 2
      const rightMatch =
        Number(right.categoryName === item.categoryName) * 3 +
        Number(getCatalogStyleLabel(right) === getCatalogStyleLabel(item)) * 2 +
        Number(getCatalogBudgetTier(right) === getCatalogBudgetTier(item)) +
        Number(right.popular) * 2

      return rightMatch - leftMatch || right.basePrice - left.basePrice
    })
    .slice(0, limit)
}
