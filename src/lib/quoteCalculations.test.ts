import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./settings', () => ({
  getTableSize: vi.fn(),
}))

import { getTableSize } from './settings'
import {
  calculateItemQuantity,
  calculatePackageItem,
  calculatePackageItemCost,
  calculatePackageTierTotal,
  buildPackageCustomizationCart,
  isScalableQuantityRule,
  getDisplayQuantity,
  getItemPriceQuantityLabel,
  getItemPriceUnitLabel,
  isAutoCalculated,
  getQuantityExplanation,
  calculateQuantity,
  calculateItemTotal,
  calculateTablesNeeded,
  formatPrice,
  getEffectiveItemPrice,
  calculateOverrideTotal,
} from './quoteCalculations'
import { normalizeCatalogItemName, sortCatalogItemsByCategoryAndName } from './catalogOrdering'

const baseItem = {
  id: 1,
  name: 'Chiavari Chair',
  quantity_rule: 'fixed',
  max_capacity: 0,
  default_auto_calculate: true,
}

describe('item price labels', () => {
  it('shows a per-guest unit price and guest count', () => {
    expect(getItemPriceUnitLabel('per_guest', 'each')).toBe('guest')
    expect(getItemPriceQuantityLabel(200, 'per_guest', 'each')).toBe('200 guests')
  })

  it('uses the calculation rule for table quantities and the catalog unit for sets', () => {
    expect(getItemPriceUnitLabel('per_table', 'each')).toBe('table')
    expect(getItemPriceQuantityLabel(12, 'per_table', 'each')).toBe('12 tables')
    expect(getItemPriceUnitLabel('fixed', 'set')).toBe('set')
  })
})

describe('calculateItemQuantity', () => {
  beforeEach(() => {
    vi.mocked(getTableSize).mockResolvedValue(9)
  })

  it('uses the manual override for a scalable item when manualQuantity > 0', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 50,
      tableCount: 6,
      item: { ...baseItem, quantity_rule: 'per_guest' },
      isManualOverride: true,
      manualQuantity: 7,
    })
    expect(quantity).toBe(7)
  })

  it('uses the included package quantity for Fixed items, even if a stale override exists', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 50,
      tableCount: 6,
      item: { ...baseItem, quantity_rule: 'fixed' },
      isManualOverride: true,
      manualQuantity: 7,
      fixedQuantity: 4,
    })
    expect(quantity).toBe(4)
  })

  it('falls through to auto-calculate when isManualOverride is true but manualQuantity is undefined', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 50,
      tableCount: 6,
      item: { ...baseItem, quantity_rule: 'per_guest' },
      isManualOverride: true,
      manualQuantity: undefined,
    })
    expect(quantity).toBe(50)
  })

  it('returns guestCount for the per_guest rule', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 120,
      tableCount: 14,
      item: { ...baseItem, quantity_rule: 'per_guest' },
    })
    expect(quantity).toBe(120)
  })

  it('calls getTableSize for the per_table rule and divides guestCount by it', async () => {
    vi.mocked(getTableSize).mockResolvedValue(10)
    const quantity = await calculateItemQuantity({
      guestCount: 95,
      tableCount: 10,
      item: { ...baseItem, quantity_rule: 'per_table' },
    })
    expect(quantity).toBe(10) // ceil(95 / 10)
    expect(getTableSize).toHaveBeenCalled()
  })

  it('falls back to a table size of 9 when getTableSize resolves to 0', async () => {
    vi.mocked(getTableSize).mockResolvedValue(0)
    const quantity = await calculateItemQuantity({
      guestCount: 90,
      tableCount: 10,
      item: { ...baseItem, quantity_rule: 'per_table' },
    })
    expect(quantity).toBe(10) // ceil(90 / 9)
  })

  it('divides guestCount by max_capacity for the per_capacity rule', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 250,
      tableCount: 28,
      item: { ...baseItem, quantity_rule: 'per_capacity', max_capacity: 100 },
    })
    expect(quantity).toBe(3) // ceil(250 / 100)
  })

  it('returns 1 for per_capacity when max_capacity is 0', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 250,
      tableCount: 28,
      item: { ...baseItem, quantity_rule: 'per_capacity', max_capacity: 0 },
    })
    expect(quantity).toBe(1)
  })

  it('uses one for Fixed items when no package quantity is provided', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 500,
      tableCount: 56,
      item: { ...baseItem, quantity_rule: 'fixed' },
    })
    expect(quantity).toBe(1)
  })

  it('uses the package quantity for Fixed items regardless of guest count', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 500,
      tableCount: 56,
      fixedQuantity: 3,
      item: { ...baseItem, quantity_rule: 'fixed' },
    })
    expect(quantity).toBe(3)
  })

  it('always returns 1 when default_auto_calculate is false, even for per_guest', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 200,
      tableCount: 23,
      item: { ...baseItem, quantity_rule: 'per_guest', default_auto_calculate: false },
    })
    expect(quantity).toBe(1)
  })

  it('uses the provided package quantity when automatic calculation is disabled', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 200,
      tableCount: 23,
      fixedQuantity: 6,
      item: { ...baseItem, quantity_rule: 'per_guest', default_auto_calculate: false },
    })
    expect(quantity).toBe(6)
  })

  it('treats a missing default_auto_calculate as auto-calculate enabled', async () => {
    const quantity = await calculateItemQuantity({
      guestCount: 40,
      tableCount: 5,
      item: {
        ...baseItem,
        quantity_rule: 'per_guest',
        default_auto_calculate: undefined as unknown as boolean,
      },
    })
    expect(quantity).toBe(40)
  })
})

describe('package item pricing', () => {
  const packageItem = {
    basePrice: 4000,
    quantityRule: 'fixed',
    maxCapacity: 0,
    quantityIncluded: 3,
    isManualOverride: false,
    manualQuantity: 8,
  }

  it('uses the saved included quantity for Fixed items and ignores legacy override flags', () => {
    expect(calculatePackageItemCost({ ...packageItem, isManualOverride: true }, 100, 10)).toBe(
      12000
    )
  })

  it('uses the explicit package override for scalable items', () => {
    expect(
      calculatePackageItemCost(
        { ...packageItem, quantityRule: 'per_guest', isManualOverride: true },
        100,
        10
      )
    ).toBe(32000)
  })

  it('uses guest-count scaling for scalable items in item-rule mode', () => {
    expect(calculatePackageItemCost({ ...packageItem, quantityRule: 'per_guest' }, 100, 10)).toBe(
      400000
    )
  })

  it('uses the saved package quantity when automatic calculation is disabled', () => {
    expect(
      calculatePackageItem(
        { ...packageItem, quantityRule: 'per_guest', defaultAutoCalculate: false },
        100,
        10
      )
    ).toMatchObject({
      quantity: 3,
      lineTotal: 12000,
      mode: 'package_quantity',
    })
  })

  it('uses the included quantity for per-capacity items with no capacity configured', () => {
    expect(
      calculatePackageItem(
        { ...packageItem, quantityRule: 'per_capacity', maxCapacity: 0 },
        100,
        10
      )
    ).toMatchObject({ quantity: 3, lineTotal: 12000, mode: 'item_rule' })
  })

  it('treats unknown quantity rules conservatively as package quantity', () => {
    expect(
      calculatePackageItem(
        { ...packageItem, quantityRule: 'unknown', isManualOverride: true },
        100,
        10
      )
    ).toMatchObject({ quantity: 3, lineTotal: 12000, mode: 'package_quantity' })
  })

  it.each(['per_guest', 'per_table', 'per_capacity'])(
    'recognizes %s as a scalable quantity rule',
    (rule) => expect(isScalableQuantityRule(rule)).toBe(true)
  )

  it.each(['fixed', 'unknown', null, undefined])(
    'does not allow manual override for non-scalable rule %s',
    (rule) => expect(isScalableQuantityRule(rule)).toBe(false)
  )

  it('returns the quantity explanation together with the resolved line total', () => {
    expect(calculatePackageItem({ ...packageItem, quantityRule: 'per_guest' }, 100, 10)).toEqual({
      quantity: 100,
      lineTotal: 400000,
      mode: 'item_rule',
      explanation: 'Per guest (100 guests)',
    })
  })

  it('sums Fixed and scalable package-item totals consistently', () => {
    expect(
      calculatePackageTierTotal(
        [packageItem, { ...packageItem, quantityRule: 'per_guest' }],
        100,
        10
      )
    ).toBe(412000)
  })
})

describe('buildPackageCustomizationCart', () => {
  const packageRows = [
    {
      id: 1,
      name: 'Fixed Arch',
      sourceTier: 'signature',
      unitType: 'each',
      basePrice: 12000,
      quantityRule: 'fixed',
      maxCapacity: 0,
      quantityIncluded: 2,
      isManualOverride: true,
      manualQuantity: 9,
      defaultAutoCalculate: true,
    },
    {
      id: 2,
      name: 'Chairs',
      sourceTier: 'signature',
      unitType: 'each',
      basePrice: 300,
      quantityRule: 'per_guest',
      maxCapacity: 0,
      quantityIncluded: 20,
      isManualOverride: true,
      manualQuantity: 75,
      defaultAutoCalculate: true,
    },
  ]

  it('seeds fixed and overridden package rows with authoritative quantities and pricing metadata', () => {
    const cart = buildPackageCustomizationCart(packageRows, 100, 10)
    expect(cart).toMatchObject([
      {
        itemId: 1,
        quantity: 2,
        total: 24000,
        isManual: false,
        packageManagedQuantity: true,
      },
      {
        itemId: 2,
        quantity: 75,
        total: 22500,
        isManual: true,
        packageManagedQuantity: true,
      },
    ])
  })
})

describe('getDisplayQuantity', () => {
  it('returns the manual quantity when overridden and defined', () => {
    expect(getDisplayQuantity(5, true, 12)).toBe(12)
  })

  it('falls back to the calculated quantity when overridden but manualQuantity is undefined', () => {
    expect(getDisplayQuantity(5, true, undefined)).toBe(5)
  })

  it('returns the calculated quantity when not overridden', () => {
    expect(getDisplayQuantity(5, false, 12)).toBe(5)
  })
})

describe('isAutoCalculated', () => {
  it('returns false when default_auto_calculate is false, regardless of the rule', () => {
    expect(isAutoCalculated({ quantity_rule: 'per_guest', default_auto_calculate: false })).toBe(
      false
    )
  })

  it.each(['per_guest', 'per_table', 'per_capacity'])('returns true for the %s rule', (rule) => {
    expect(isAutoCalculated({ quantity_rule: rule })).toBe(true)
  })

  it('returns false for the fixed rule', () => {
    expect(isAutoCalculated({ quantity_rule: 'fixed' })).toBe(false)
  })

  it('returns false for an unrecognized rule', () => {
    expect(isAutoCalculated({ quantity_rule: 'not-a-real-rule' })).toBe(false)
  })
})

describe('getQuantityExplanation', () => {
  const explanationItem = { name: 'Round Table', quantity_rule: 'per_table', max_capacity: 9 }

  it('reports the manual override even when manualQuantity is 0 (unlike calculateItemQuantity)', () => {
    const text = getQuantityExplanation(0, true, 0, explanationItem)
    expect(text).toContain('manually set to 0')
  })

  it('does not treat an undefined manualQuantity as an override', () => {
    const text = getQuantityExplanation(3, true, undefined, explanationItem)
    expect(text).not.toContain('manually set')
  })

  it('describes the per_capacity rule using max_capacity', () => {
    const text = getQuantityExplanation(3, false, undefined, {
      name: 'Tent',
      quantity_rule: 'per_capacity',
      max_capacity: 100,
    })
    expect(text).toContain('100')
  })

  it('defaults to the fixed-quantity explanation for an unknown rule', () => {
    const text = getQuantityExplanation(1, false, undefined, {
      name: 'Cake Stand',
      quantity_rule: 'weird-rule',
      max_capacity: 0,
    })
    expect(text).toContain('Fixed quantity')
  })
})

describe('calculateQuantity (legacy)', () => {
  const legacyItem = {
    id: 1,
    name: 'Round Table',
    basePrice: 4000,
    unitType: 'each',
    quantityRule: 'fixed',
    maxCapacity: 0,
  }

  it('returns guestCount for per_guest', () => {
    expect(calculateQuantity({ ...legacyItem, quantityRule: 'per_guest' }, 80)).toBe(80)
  })

  it('derives tables from guestCount / 9 when tablesCount is omitted', () => {
    expect(calculateQuantity({ ...legacyItem, quantityRule: 'per_table' }, 90)).toBe(10)
  })

  it('uses the provided tablesCount when given', () => {
    expect(calculateQuantity({ ...legacyItem, quantityRule: 'per_table' }, 90, 12)).toBe(12)
  })

  it('returns 1 for per_capacity when maxCapacity is 0 or negative', () => {
    expect(
      calculateQuantity({ ...legacyItem, quantityRule: 'per_capacity', maxCapacity: 0 }, 200)
    ).toBe(1)
  })

  it('returns 1 for an unknown rule', () => {
    expect(calculateQuantity({ ...legacyItem, quantityRule: 'mystery' }, 200)).toBe(1)
  })
})

describe('calculateItemTotal', () => {
  it('multiplies basePrice by the calculated quantity', () => {
    const item = {
      id: 1,
      name: 'Chair',
      basePrice: 350,
      unitType: 'per_guest',
      quantityRule: 'per_guest',
      maxCapacity: 0,
    }
    expect(calculateItemTotal(item, 100)).toBe(35000)
  })
})

describe('calculateTablesNeeded', () => {
  it('rounds up to the nearest table of 9', () => {
    expect(calculateTablesNeeded(90)).toBe(10)
    expect(calculateTablesNeeded(91)).toBe(11)
    expect(calculateTablesNeeded(0)).toBe(0)
  })
})

describe('catalog display ordering', () => {
  it('normalizes tier prefixes, punctuation, case, accents, and word order for matching names', () => {
    expect(normalizeCatalogItemName('Signature: Kitchen Tent')).toBe(
      normalizeCatalogItemName('KITCHEN-TÉNT')
    )
  })

  it('sorts categories by admin order and matching item names consistently', () => {
    const essential = sortCatalogItemsByCategoryAndName([
      { id: 2, name: 'Kitchen Tent', categoryOrder: 1 },
      { id: 1, name: 'Chair', categoryOrder: 1 },
      { id: 3, name: 'Table', categoryOrder: 0 },
    ])
    const signature = sortCatalogItemsByCategoryAndName([
      { id: 2, name: 'Kitchen-Tent', categoryOrder: 1 },
      { id: 4, name: 'Chiavari Chair', categoryOrder: 1 },
      { id: 3, name: 'Table', categoryOrder: 0 },
    ])

    expect(essential.map((item) => item.name)).toEqual(['Table', 'Chair', 'Kitchen Tent'])
    expect(signature.map((item) => item.name)).toEqual(['Table', 'Chiavari Chair', 'Kitchen-Tent'])
    expect(normalizeCatalogItemName(essential[2].name)).toBe(
      normalizeCatalogItemName(signature[2].name)
    )
  })
})

describe('formatPrice', () => {
  it('formats with the KES prefix and thousands separators', () => {
    expect(formatPrice(45000)).toBe('KES 45,000')
  })

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('KES 0')
  })
})
