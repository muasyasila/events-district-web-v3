export type QuoteAutomationProfile = 'one_time' | 'assisted' | 'full_nurture'

export interface QuoteFollowupInput {
  now: Date
  expiresAt: Date
  eventDate?: string | null
  profile: QuoteAutomationProfile
}

export interface PlannedFollowup {
  emailType: 'check_in' | 'halfway_reminder' | 'nudge' | 'reminder' | 'final_warning' | 'expired'
  scheduledFor: Date
  sequenceStep: number
}

const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000
const PROFILE_OFFSETS: Record<Exclude<QuoteAutomationProfile, 'one_time'>, number[]> = {
  assisted: [3, 7, 14],
  full_nurture: [3, 7, 9, 12, 14, 15],
}
const PROFILE_TYPES: Record<
  Exclude<QuoteAutomationProfile, 'one_time'>,
  PlannedFollowup['emailType'][]
> = {
  assisted: ['check_in', 'halfway_reminder', 'final_warning'],
  full_nurture: ['check_in', 'halfway_reminder', 'nudge', 'reminder', 'final_warning', 'expired'],
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
}

export function getQuoteEventDeadline(eventDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(eventDate)
  if (!match) return null
  const [, year, month, day] = match
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)) - NAIROBI_OFFSET_MS)
}

export function planQuoteFollowups(input: QuoteFollowupInput): PlannedFollowup[] {
  if (input.profile === 'one_time') return []

  const offsets = PROFILE_OFFSETS[input.profile]
  const types = PROFILE_TYPES[input.profile]
  const now = input.now.getTime()
  const quoteDeadline = input.expiresAt.getTime()
  const eventDateDeadline = input.eventDate
    ? getQuoteEventDeadline(input.eventDate)?.getTime()
    : null
  const deadline = Math.min(quoteDeadline, eventDateDeadline ?? Number.POSITIVE_INFINITY)
  const availableMs = deadline - now
  const minimumUsefulWindowMs = 60 * 60 * 1000

  if (availableMs <= minimumUsefulWindowMs) return []

  const normalWindowMs = 15 * 24 * 60 * 60 * 1000
  const compressed = availableMs < normalWindowMs
  const planned = compressed
    ? offsets.map((_, index) => new Date(now + (availableMs * (index + 1)) / (offsets.length + 1)))
    : offsets.map((offset) => addDays(input.now, offset))

  return planned
    .map((scheduledFor, index) => ({
      emailType: types[index],
      scheduledFor,
      sequenceStep: index + 1,
    }))
    .filter((item) =>
      eventDateDeadline === null
        ? item.scheduledFor.getTime() <= deadline
        : item.scheduledFor.getTime() < deadline
    )
}
