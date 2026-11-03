import { describe, expect, it } from 'vitest'
import { buildCatalogDuplicateName } from './catalogDuplicateNames'

describe('buildCatalogDuplicateName', () => {
  it('numbers the first duplicate as (2)', () => {
    expect(buildCatalogDuplicateName('Floral Arch', ['Floral Arch'])).toBe('Floral Arch (2)')
  })

  it('continues the sequence when duplicating an already duplicated item', () => {
    expect(buildCatalogDuplicateName('Floral Arch (2)', ['Floral Arch', 'Floral Arch (2)'])).toBe(
      'Floral Arch (3)'
    )
  })

  it('uses the highest existing sequence without reusing a removed number', () => {
    expect(
      buildCatalogDuplicateName('Floral Arch', [
        'Floral Arch',
        'Floral Arch (2)',
        'Floral Arch (4)',
      ])
    ).toBe('Floral Arch (5)')
  })

  it('matches duplicate names without regard to case or repeated whitespace', () => {
    expect(buildCatalogDuplicateName('Floral Arch (2)', ['floral   arch', 'FLORAL ARCH (2)'])).toBe(
      'Floral Arch (3)'
    )
  })

  it('keeps a nonnumeric parenthetical suffix as part of the name', () => {
    expect(buildCatalogDuplicateName('Floral Arch (gold)', ['Floral Arch (gold)'])).toBe(
      'Floral Arch (gold) (2)'
    )
  })
})
