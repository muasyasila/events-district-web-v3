export function reorderArray<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex) return items
  const next = items.slice()
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved)
  return next
}

export function moveToStart<T>(items: T[], index: number): T[] {
  return reorderArray(items, index, 0)
}

export function moveToEnd<T>(items: T[], index: number): T[] {
  return reorderArray(items, index, items.length - 1)
}
