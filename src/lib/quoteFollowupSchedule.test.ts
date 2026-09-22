import { describe, expect, it } from 'vitest'
import { planQuoteFollowups } from './quoteFollowupSchedule'

const now = new Date('2026-09-22T08:00:00.000Z')

function daysFromNow(days: number) {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
}

describe('planQuoteFollowups', () => {
  it('keeps the normal full nurture offsets when the quote has enough time', () => {
    const result = planQuoteFollowups({
      now,
      expiresAt: daysFromNow(15),
      profile: 'full_nurture',
    })

    expect(result.map((item) => item.emailType)).toEqual([
      'check_in',
      'halfway_reminder',
      'nudge',
      'reminder',
      'final_warning',
      'expired',
    ])
    expect(result[0].scheduledFor).toEqual(daysFromNow(3))
  })

  it('compresses follow-ups before an event that is sooner than the quote window', () => {
    const result = planQuoteFollowups({
      now,
      expiresAt: daysFromNow(15),
      eventDate: '2026-09-29',
      profile: 'assisted',
    })

    expect(result).toHaveLength(3)
    expect(result.every((item) => item.scheduledFor < new Date('2026-09-29T00:00:00.000Z'))).toBe(
      true
    )
    expect(result[0].scheduledFor < result[1].scheduledFor).toBe(true)
  })

  it('sends no follow-ups when there is no meaningful time before the event', () => {
    const result = planQuoteFollowups({
      now,
      expiresAt: daysFromNow(15),
      eventDate: '2026-09-22',
      profile: 'full_nurture',
    })

    expect(result).toEqual([])
  })

  it('does not schedule future messages for one-time delivery', () => {
    expect(planQuoteFollowups({ now, expiresAt: daysFromNow(15), profile: 'one_time' })).toEqual([])
  })
})
