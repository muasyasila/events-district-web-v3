import type { CartItem } from '@/types/quote'

export type TransportStatus = 'not_included' | 'pending' | 'quoted' | 'included'

export interface TransportDetails {
  status?: TransportStatus
  amount?: number
  note?: string
}

const formatKES = (value: number) =>
  `KES ${Number(value || 0).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`

export function buildTransportSummary(details: TransportDetails): string {
  const status = details.status ?? 'not_included'
  const note = details.note?.trim() || ''
  const amount = Number(details.amount || 0)

  switch (status) {
    case 'included':
      return `Transport is included in this quote${note ? ` • ${note}` : ''}`
    case 'pending':
      return `Transport is pending and will be quoted after venue confirmation${note ? ` • ${note}` : ''}`
    case 'quoted':
      return `Transport is quoted separately — ${formatKES(amount)}${note ? ` • ${note}` : ''}`
    case 'not_included':
    default:
      return `Transport is not included — a separate transport quote will be prepared after venue confirmation${note ? ` • ${note}` : ''}`
  }
}

export function buildTransportDisclosure(details: TransportDetails): string {
  const note = details.note?.trim() || ''
  const status = details.status ?? 'not_included'

  switch (status) {
    case 'included':
      return `Transport is included in this quote${note ? ` • ${note}` : ''}.`
    case 'pending':
      return `Transport is still being confirmed. We will prepare a separate transport quote once the venue and delivery details are confirmed.`
    case 'quoted':
      return `Transport has been quoted separately and is shown as a distinct line item on this proposal${note ? ` • ${note}` : ''}.`
    case 'not_included':
    default:
      return `Transport is not included in this quote. Final transport costs are calculated separately after venue confirmation and sent as a separate transport quote.`
  }
}

export function buildTransportLineItem(details: TransportDetails): CartItem | null {
  const status = details.status ?? 'not_included'
  const amount = Number(details.amount || 0)

  if (status !== 'quoted' && status !== 'included') {
    return null
  }

  return {
    itemId: -1,
    name: 'Transport',
    quantity: 1,
    manualQuantity: 1,
    isManual: true,
    unitPrice: amount,
    total: amount,
    sourceTier: 'standalone',
    unitType: 'each',
    basePrice: amount,
    negotiatedPrice: amount,
    discountAmount: 0,
    discountReason: details.note || '',
    imageUrl: null,
  }
}
