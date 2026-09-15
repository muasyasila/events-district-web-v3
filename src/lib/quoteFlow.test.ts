import { describe, expect, it } from 'vitest'
import { buildQuotePrivateLink, resolveQuoteToken } from './quoteFlow'

describe('quote flow continuity', () => {
  it('builds a stable private link from a quote token', () => {
    expect(buildQuotePrivateLink('qt_abc123')).toBe(
      'https://eventsdistrict.co.ke/quote/build/qt_abc123'
    )
  })

  it('prefers the source booking token and falls back to the quote row token', () => {
    expect(
      resolveQuoteToken(
        { source_quote_token: 'qt_booking_token', token: 'qt_quote_row_token' },
        { source_quote_token: 'qt_booking_token', token: 'qt_quote_row_token' }
      )
    ).toBe('qt_booking_token')

    expect(resolveQuoteToken({ token: 'qt_quote_row_token' }, undefined)).toBe('qt_quote_row_token')
  })
})
