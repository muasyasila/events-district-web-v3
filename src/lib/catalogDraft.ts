export interface CatalogDraft {
  serviceId: number
  itemIds: number[]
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

    return {
      serviceId,
      itemIds: [...new Set(itemIds)],
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
    }
  } catch {
    return { serviceId, itemIds: [], updatedAt: new Date(0).toISOString() }
  }
}

export function writeCatalogDraft(serviceId: number, itemIds: number[]): void {
  if (typeof window === 'undefined') return

  try {
    const draft: CatalogDraft = {
      serviceId,
      itemIds: [...new Set(itemIds.filter((itemId) => Number.isInteger(itemId) && itemId > 0))],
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

export function addToCatalogDraft(serviceId: number, itemId: number): CatalogDraft {
  const draft = readCatalogDraft(serviceId)
  const itemIds = draft.itemIds.includes(itemId) ? draft.itemIds : [...draft.itemIds, itemId]
  writeCatalogDraft(serviceId, itemIds)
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
