export interface CatalogDraftItem {
  itemId: number
  name: string
  categoryName: string
  imageUrl: string | null
  basePrice: number
  unitType: string
  quantityRule: string
}

export interface CatalogDraft {
  serviceId: number
  serviceSlug?: string
  serviceName?: string
  itemIds: number[]
  items?: CatalogDraftItem[]
  updatedAt: string
}

const STORAGE_PREFIX = 'events-district-catalog-draft:'
export const CATALOG_DRAFT_EVENT = 'events-district:catalog-draft-changed'

function storageKey(serviceId: number): string {
  return `${STORAGE_PREFIX}${serviceId}`
}

export function readCatalogDraft(serviceId: number): CatalogDraft {
  if (typeof window === 'undefined') {
    return { serviceId, itemIds: [], updatedAt: new Date(0).toISOString() }
  }

  try {
    const raw = window.localStorage.getItem(storageKey(serviceId))
    if (!raw) return { serviceId, itemIds: [], updatedAt: new Date(0).toISOString() }

    const parsed = JSON.parse(raw) as Partial<CatalogDraft>
    const itemIds = Array.isArray(parsed.itemIds)
      ? parsed.itemIds.filter((itemId): itemId is number => Number.isInteger(itemId) && itemId > 0)
      : []
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter(
          (item): item is CatalogDraftItem =>
            Number.isInteger(item.itemId) &&
            item.itemId > 0 &&
            typeof item.name === 'string' &&
            typeof item.categoryName === 'string' &&
            (typeof item.imageUrl === 'string' || item.imageUrl === null) &&
            Number.isFinite(item.basePrice) &&
            typeof item.unitType === 'string' &&
            typeof item.quantityRule === 'string'
        )
      : []
    const validItemIds = [...new Set(itemIds)]

    return {
      serviceId,
      serviceSlug: typeof parsed.serviceSlug === 'string' ? parsed.serviceSlug : undefined,
      serviceName: typeof parsed.serviceName === 'string' ? parsed.serviceName : undefined,
      itemIds: validItemIds,
      items: items.filter((item) => validItemIds.includes(item.itemId)),
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
    }
  } catch {
    return { serviceId, itemIds: [], updatedAt: new Date(0).toISOString() }
  }
}

export function writeCatalogDraft(
  serviceId: number,
  itemIds: number[],
  service?: { serviceSlug: string; serviceName: string },
  items?: CatalogDraftItem[]
): void {
  if (typeof window === 'undefined') return

  try {
    const existing = readCatalogDraft(serviceId)
    const validItemIds = [
      ...new Set(itemIds.filter((itemId) => Number.isInteger(itemId) && itemId > 0)),
    ]
    const draftItems = validItemIds
      .map((itemId) => {
        const previous = existing.items?.find((item) => item.itemId === itemId)
        const current = items?.find((item) => item.itemId === itemId)
        if (!current) return previous
        if (!previous) return current

        return {
          ...previous,
          ...current,
          categoryName:
            current.categoryName === 'Event styling' ? previous.categoryName : current.categoryName,
          imageUrl: current.imageUrl || previous.imageUrl,
        }
      })
      .filter((item): item is CatalogDraftItem => Boolean(item))
    const draft: CatalogDraft = {
      serviceId,
      serviceSlug: service?.serviceSlug || existing.serviceSlug,
      serviceName: service?.serviceName || existing.serviceName,
      itemIds: validItemIds,
      items: draftItems,
      updatedAt: new Date().toISOString(),
    }
    window.localStorage.setItem(storageKey(serviceId), JSON.stringify(draft))
    window.dispatchEvent(new CustomEvent(CATALOG_DRAFT_EVENT))
  } catch {
    // A draft is a convenience; storage failures must not block quote building.
  }
}

export function readCatalogDrafts(): CatalogDraft[] {
  if (typeof window === 'undefined') return []

  const drafts: CatalogDraft[] = []
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index)
    if (!key?.startsWith(STORAGE_PREFIX)) continue
    const serviceId = Number(key.slice(STORAGE_PREFIX.length))
    if (Number.isInteger(serviceId) && serviceId > 0) drafts.push(readCatalogDraft(serviceId))
  }
  return drafts.filter((draft) => draft.itemIds.length > 0)
}

export function getCatalogDraftItemCount(): number {
  return readCatalogDrafts().reduce((count, draft) => count + draft.itemIds.length, 0)
}

export function clearCatalogDrafts(): void {
  if (typeof window === 'undefined') return

  try {
    const keys: string[] = []
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key?.startsWith(STORAGE_PREFIX)) keys.push(key)
    }
    keys.forEach((key) => window.localStorage.removeItem(key))
    window.dispatchEvent(new CustomEvent(CATALOG_DRAFT_EVENT))
  } catch {
    // Storage failures should not break the browsing flow.
  }
}

export function addToCatalogDraft(
  serviceId: number,
  itemId: number,
  service?: { serviceSlug: string; serviceName: string },
  item?: CatalogDraftItem
): CatalogDraft {
  const draft = readCatalogDraft(serviceId)
  const itemIds = draft.itemIds.includes(itemId) ? draft.itemIds : [...draft.itemIds, itemId]
  const items = [...(draft.items || [])]
  if (item) {
    const existingIndex = items.findIndex((candidate) => candidate.itemId === itemId)
    if (existingIndex >= 0) items[existingIndex] = item
    else items.push(item)
  }
  writeCatalogDraft(serviceId, itemIds, service, items)
  return readCatalogDraft(serviceId)
}

export function removeFromCatalogDraft(serviceId: number, itemId: number): CatalogDraft {
  const draft = readCatalogDraft(serviceId)
  writeCatalogDraft(
    serviceId,
    draft.itemIds.filter((candidate) => candidate !== itemId)
  )
  return readCatalogDraft(serviceId)
}
