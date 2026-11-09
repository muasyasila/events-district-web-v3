import { describe, expect, it } from 'vitest'
import { formatAdminQuoteDate } from './adminQuoteDates'

describe('admin quote date formatting', () => {
  it('formats date-only values without shifting their calendar day', () => {
    const expected = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(
      new Date('2026-11-09T12:00:00')
    )

    expect(formatAdminQuoteDate('2026-11-09')).toBe(expected)
  })

  it('formats timestamp values used by quote expiry dates', () => {
    const value = '2026-11-09T12:00:00.000Z'
    const expected = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(
      new Date(value)
    )

    expect(formatAdminQuoteDate(value)).toBe(expected)
  })

  it('labels absent or invalid dates instead of throwing', () => {
    expect(formatAdminQuoteDate(null)).toBe('Not set')
    expect(formatAdminQuoteDate('not-a-date')).toBe('Date unavailable')
  })
})
