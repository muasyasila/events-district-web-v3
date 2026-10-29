import { describe, expect, it } from 'vitest'
import {
  clampAdminQuoteItemQuantity,
  clampPublicQuoteItemQuantity,
  isValidAdminQuoteGuestCount,
  isValidPublicQuoteItemQuantity,
  MAX_ADMIN_QUOTE_GUEST_COUNT,
  MAX_ADMIN_QUOTE_ITEM_QUANTITY,
  MAX_PUBLIC_QUOTE_ITEM_QUANTITY,
} from './quoteLimits'

describe('quote limits', () => {
  it('allows admin guest counts up to 10,000', () => {
    expect(isValidAdminQuoteGuestCount(1)).toBe(true)
    expect(isValidAdminQuoteGuestCount(MAX_ADMIN_QUOTE_GUEST_COUNT)).toBe(true)
    expect(isValidAdminQuoteGuestCount(MAX_ADMIN_QUOTE_GUEST_COUNT + 1)).toBe(false)
    expect(isValidAdminQuoteGuestCount(0)).toBe(false)
    expect(isValidAdminQuoteGuestCount(2.5)).toBe(false)
  })

  it('allows admin quote item quantities up to 10,000', () => {
    expect(clampAdminQuoteItemQuantity(2000)).toBe(2000)
    expect(clampAdminQuoteItemQuantity(MAX_ADMIN_QUOTE_ITEM_QUANTITY)).toBe(10_000)
    expect(clampAdminQuoteItemQuantity(MAX_ADMIN_QUOTE_ITEM_QUANTITY + 1)).toBe(10_000)
    expect(clampAdminQuoteItemQuantity(0)).toBe(1)
    expect(clampAdminQuoteItemQuantity(Number.NaN)).toBe(1)
  })

  it('keeps public quote item quantities capped at 1,000', () => {
    expect(isValidPublicQuoteItemQuantity(MAX_PUBLIC_QUOTE_ITEM_QUANTITY)).toBe(true)
    expect(isValidPublicQuoteItemQuantity(MAX_PUBLIC_QUOTE_ITEM_QUANTITY + 1)).toBe(false)
    expect(isValidPublicQuoteItemQuantity(0)).toBe(false)
    expect(isValidPublicQuoteItemQuantity(2.5)).toBe(false)
    expect(clampPublicQuoteItemQuantity(2000)).toBe(1000)
    expect(clampPublicQuoteItemQuantity(0)).toBe(1)
  })
})
