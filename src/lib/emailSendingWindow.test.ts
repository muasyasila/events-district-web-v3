import { describe, expect, it } from 'vitest'
import { isWithinEmailSendingWindow } from './emailSendingWindow'

describe('isWithinEmailSendingWindow', () => {
  it.each([
    ['before the window opens', '2026-10-20T05:59:00.000Z', false],
    ['at the window opening', '2026-10-20T06:00:00.000Z', true],
    ['before the window closes', '2026-10-20T13:59:00.000Z', true],
    ['at the window closing', '2026-10-20T14:00:00.000Z', false],
  ])('returns the correct result %s', (_description, timestamp, expected) => {
    expect(isWithinEmailSendingWindow(new Date(timestamp))).toBe(expected)
  })
})
