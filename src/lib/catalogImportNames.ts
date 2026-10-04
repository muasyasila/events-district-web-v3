export interface CatalogImportNameItem {
  id: number
  name: string
  source_tier: string
  base_price: number
}

function normalize(value: string | null | undefined) {
  return (value || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

function getTierLabel(tier: string) {
  const label = tier.trim().replace(/[_-]+/g, ' ')
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : 'Unassigned tier'
}

export function buildCatalogImportNames(
  sourceItems: CatalogImportNameItem[],
  destinationItems: CatalogImportNameItem[]
) {
  const sourceItemsByName = new Map<string, CatalogImportNameItem[]>()
  for (const item of sourceItems) {
    const key = normalize(item.name)
    sourceItemsByName.set(key, [...(sourceItemsByName.get(key) || []), item])
  }

  const destinationItemsByName = new Map<string, CatalogImportNameItem[]>()
  for (const item of destinationItems) {
    const key = normalize(item.name)
    destinationItemsByName.set(key, [...(destinationItemsByName.get(key) || []), item])
  }

  const reservedNames = new Set(
    [...destinationItems, ...sourceItems].map((item) => normalize(item.name))
  )
  const importNames = new Map<number, string>()

  for (const item of sourceItems) {
    const nameKey = normalize(item.name)
    const destinationMatches = destinationItemsByName.get(nameKey) || []
    const hasExactDestination = destinationMatches.some(
      (destination) => normalize(destination.source_tier) === normalize(item.source_tier)
    )
    const sameNameSourceCount = sourceItemsByName.get(nameKey)?.length || 0

    if (hasExactDestination || (sameNameSourceCount === 1 && destinationMatches.length === 0)) {
      importNames.set(item.id, item.name)
      reservedNames.add(nameKey)
      continue
    }

    const tierLabel = getTierLabel(item.source_tier)
    const formattedPrice = item.base_price.toLocaleString('en-KE')
    const baseName = `${item.name.trim()} (${tierLabel}, KES ${formattedPrice}`
    let candidate = `${baseName})`
    let collisionIndex = 0

    const hasExactCandidate = (name: string) =>
      destinationItems.some(
        (destination) =>
          normalize(destination.name) === normalize(name) &&
          normalize(destination.source_tier) === normalize(item.source_tier)
      )

    while (reservedNames.has(normalize(candidate)) && !hasExactCandidate(candidate)) {
      collisionIndex += 1
      const suffix =
        collisionIndex === 1 ? `, source ${item.id}` : `, source ${item.id}-${collisionIndex}`
      candidate = `${baseName}${suffix})`
    }

    importNames.set(item.id, candidate)
    reservedNames.add(normalize(candidate))
  }

  return importNames
}
