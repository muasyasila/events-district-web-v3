import { describe, expect, it } from 'vitest'
import { buildCatalogImportNames } from './catalogImportNames'

describe('buildCatalogImportNames', () => {
  it('keeps an exact name and tier match while disambiguating a different tier', () => {
    const sourceItems = [
      { id: 1, name: 'Floral Arch', source_tier: 'essential', base_price: 6000 },
      { id: 2, name: 'Floral Arch', source_tier: 'luxury', base_price: 15000 },
    ]
    const destinationItems = [
      { id: 10, name: 'Floral Arch', source_tier: 'essential', base_price: 6000 },
    ]

    const names = buildCatalogImportNames(sourceItems, destinationItems)

    expect(names.get(1)).toBe('Floral Arch')
    expect(names.get(2)).toBe('Floral Arch (Luxury, KES 15,000)')
  })

  it('disambiguates a name already used by a different destination tier', () => {
    const names = buildCatalogImportNames(
      [{ id: 2, name: 'Floral Arch', source_tier: 'luxury', base_price: 15000 }],
      [{ id: 10, name: 'Floral Arch', source_tier: 'essential', base_price: 6000 }]
    )

    expect(names.get(2)).toBe('Floral Arch (Luxury, KES 15,000)')
  })

  it('keeps unique names unchanged when there is no destination conflict', () => {
    const names = buildCatalogImportNames(
      [{ id: 1, name: 'Table Centerpiece', source_tier: 'signature', base_price: 3500 }],
      []
    )

    expect(names.get(1)).toBe('Table Centerpiece')
  })

  it('adds a source ID when a generated tier-and-price label is already taken', () => {
    const names = buildCatalogImportNames(
      [{ id: 2, name: 'Floral Arch', source_tier: 'luxury', base_price: 15000 }],
      [
        { id: 10, name: 'Floral Arch', source_tier: 'essential', base_price: 6000 },
        {
          id: 11,
          name: 'Floral Arch (Luxury, KES 15,000)',
          source_tier: 'essential',
          base_price: 9000,
        },
      ]
    )

    expect(names.get(2)).toBe('Floral Arch (Luxury, KES 15,000, source 2)')
  })

  it('does not use a label that is another source item name', () => {
    const names = buildCatalogImportNames(
      [
        { id: 2, name: 'Floral Arch', source_tier: 'luxury', base_price: 15000 },
        {
          id: 3,
          name: 'Floral Arch (Luxury, KES 15,000)',
          source_tier: 'standalone',
          base_price: 5000,
        },
      ],
      [{ id: 10, name: 'Floral Arch', source_tier: 'essential', base_price: 6000 }]
    )

    expect(names.get(2)).toBe('Floral Arch (Luxury, KES 15,000, source 2)')
    expect(names.get(3)).toBe('Floral Arch (Luxury, KES 15,000)')
  })
})
