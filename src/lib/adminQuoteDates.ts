import { parseDbTimestamp } from './timestampUtils'

export function formatAdminQuoteDate(value: string | null): string {
  if (!value) return 'Not set'

  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : parseDbTimestamp(value)

  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(date)
}
