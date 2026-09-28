export interface CatalogOrderableItem {
  name: string
  categoryOrder: number
  id?: number
}

const TIER_PREFIX = /^(essential|signature|luxury|standalone|add[- ]?on)\s*[:\-–—]?\s*/i

export function normalizeCatalogItemName(name: string): string {
  const withoutTier = name.trim().replace(TIER_PREFIX, '')
  const tokens = withoutTier
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .match(/[a-z0-9]+/g)
  return (tokens || []).sort().join(' ')
}

export function sortCatalogItemsByCategoryAndName<T extends CatalogOrderableItem>(items: T[]): T[] {
  return [...items].sort((left, right) => {
    const categoryDifference = left.categoryOrder - right.categoryOrder
    if (categoryDifference !== 0) return categoryDifference

    const normalizedDifference = normalizeCatalogItemName(left.name).localeCompare(
      normalizeCatalogItemName(right.name),
      'en'
    )
    if (normalizedDifference !== 0) return normalizedDifference

    const nameDifference = left.name.localeCompare(right.name, 'en', { sensitivity: 'base' })
    if (nameDifference !== 0) return nameDifference
    return (left.id || 0) - (right.id || 0)
  })
}
