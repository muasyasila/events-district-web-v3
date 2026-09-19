import { describe, expect, it } from 'vitest'
import { buildTransportSummary, buildTransportDisclosure } from './transport'

describe('buildTransportSummary', () => {
  it('writes a clear non-included disclaimer for a client quote', () => {
    expect(
      buildTransportSummary({
        status: 'not_included',
        note: 'Final transport will be quoted after venue confirmation.',
      })
    ).toContain('Transport is not included')
  })

  it('adds the actual quoted amount when transport has been priced', () => {
    expect(
      buildTransportSummary({
        status: 'quoted',
        amount: 12000,
        note: 'Venue confirmed in Nairobi West.',
      })
    ).toContain('KES 12,000')
  })
})

describe('buildTransportDisclosure', () => {
  it('returns a client-friendly sentence for the quote review and email', () => {
    expect(
      buildTransportDisclosure({
        status: 'not_included',
        note: 'Distance-based quote to follow after consultation.',
      })
    ).toContain('separate transport quote')
  })
})
