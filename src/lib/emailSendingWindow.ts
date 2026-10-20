const NAIROBI_TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function isWithinEmailSendingWindow(date: Date): boolean {
  const parts = NAIROBI_TIME_FORMATTER.formatToParts(date)
  const hour = parts.find((part) => part.type === 'hour')
  const minute = parts.find((part) => part.type === 'minute')

  if (!hour || !minute) {
    throw new Error('Unable to determine the Nairobi email sending time.')
  }

  const minutesAfterMidnight = Number(hour.value) * 60 + Number(minute.value)
  return minutesAfterMidnight >= 9 * 60 && minutesAfterMidnight < 17 * 60
}
