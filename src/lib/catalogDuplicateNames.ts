function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, ' ')
}

function getDuplicateFamily(name: string) {
  const normalizedName = normalizeName(name)
  const suffixMatch = normalizedName.match(/ \((\d+)\)$/)

  if (!suffixMatch || Number(suffixMatch[1]) < 2) return normalizedName
  return normalizedName.slice(0, suffixMatch.index).trim()
}

export function buildCatalogDuplicateName(name: string, existingNames: string[]) {
  const baseName = getDuplicateFamily(name)
  const baseKey = baseName.toLowerCase()

  const highestSequence = existingNames.reduce((highest, existingName) => {
    const normalizedName = normalizeName(existingName)
    const suffixMatch = normalizedName.match(/ \((\d+)\)$/)
    const existingBase = getDuplicateFamily(normalizedName)

    if (existingBase.toLowerCase() !== baseKey) return highest

    const sequence = suffixMatch ? Number(suffixMatch[1]) : 1
    return Math.max(highest, sequence)
  }, 1)

  return `${baseName} (${highestSequence + 1})`
}
