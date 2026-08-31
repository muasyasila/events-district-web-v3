import { describe, expect, it, vi } from 'vitest'
import { getEffectiveQuoteStatus, isQuoteExpired } from './quoteExpiry'

describe('quote lifecycle expiry rules', () => {
  it('treats a stale active status as expired when the timestamp is in the past', () => {
    const now = new Date('2026-08-31T12:00:00.000Z')
    vi.setSystemTime(now)

    const quote = {
      status: 'active',
      expires_at: '2026-08-30T12:00:00.000Z',
    }

    expect(isQuoteExpired(quote)).toBe(true)
    expect(getEffectiveQuoteStatus(quote)).toBe('expired')
  })

  it('keeps future-dated active quotes active even if a stale status is present', () => {
    const now = new Date('2026-08-01T12:00:00.000Z')
    vi.setSystemTime(now)

    const quote = {
      status: 'active',
      expires_at: '2026-08-16T12:00:00.000Z',
    }

    expect(isQuoteExpired(quote)).toBe(false)
    expect(getEffectiveQuoteStatus(quote)).toBe('active')
  })

  it('preserves an explicit expired status when the quote has not yet rolled past its timestamp', () => {
    const now = new Date('2026-08-01T12:00:00.000Z')
    vi.setSystemTime(now)

    const quote = {
      status: 'expired',
      expires_at: '2026-08-16T12:00:00.000Z',
    }

    expect(getEffectiveQuoteStatus(quote)).toBe('expired')
  })
})
