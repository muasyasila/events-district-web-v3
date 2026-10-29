export const MAX_ADMIN_QUOTE_ITEM_QUANTITY = 10_000
export const MAX_ADMIN_QUOTE_GUEST_COUNT = 10_000
export const MAX_PUBLIC_QUOTE_ITEM_QUANTITY = 1_000

export function isValidAdminQuoteGuestCount(guestCount: number): boolean {
  return (
    Number.isInteger(guestCount) && guestCount >= 1 && guestCount <= MAX_ADMIN_QUOTE_GUEST_COUNT
  )
}

export function clampAdminQuoteItemQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1
  return Math.min(MAX_ADMIN_QUOTE_ITEM_QUANTITY, Math.max(1, Math.floor(quantity)))
}

export function clampPublicQuoteItemQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1
  return Math.min(MAX_PUBLIC_QUOTE_ITEM_QUANTITY, Math.max(1, Math.floor(quantity)))
}

export function isValidPublicQuoteItemQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_PUBLIC_QUOTE_ITEM_QUANTITY
}
