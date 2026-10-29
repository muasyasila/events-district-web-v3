import { describe, expect, it } from 'vitest'
import { describeCatalogAuditEntry, formatCatalogPrice } from './catalogAuditHistory'

describe('catalog audit history', () => {
  it('describes an item price change with the transfer source and date metadata', () => {
    const changes = describeCatalogAuditEntry({
      id: 1,
      action: 'update',
      resource_type: 'items',
      details: {
        old: { base_price: 250 },
        new: { base_price: 300 },
        catalog_transfer: {
          source_service_name: 'Birthday',
          destination_service_name: 'Wedding',
          source_item_snapshot: { base_price: 300 },
        },
      },
      created_at: '2026-10-28T07:00:00.000Z',
      actor_email: 'admin@example.test',
    })

    expect(changes).toEqual(
      expect.arrayContaining([
        'Price: KES 250 → KES 300',
        'Transfer: Birthday → Wedding',
        'Source item price: KES 300',
      ])
    )
  })

  it('names package contents when describing quantity changes', () => {
    const changes = describeCatalogAuditEntry(
      {
        id: 2,
        action: 'update',
        resource_type: 'package_items',
        details: {
          old: { item_id: 7, quantity_included: 2 },
          new: { item_id: 7, quantity_included: 4 },
        },
        created_at: '2026-10-28T07:00:00.000Z',
        actor_email: null,
      },
      new Map([[7, 'Banquet Chair']])
    )

    expect(changes).toEqual(
      expect.arrayContaining(['Item: Banquet Chair', 'Included quantity: 2 → 4'])
    )
  })

  it('formats missing prices without treating zero as missing', () => {
    expect(formatCatalogPrice(0)).toBe('KES 0')
    expect(formatCatalogPrice(null)).toBe('—')
  })
})
