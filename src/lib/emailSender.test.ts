import { beforeAll, describe, expect, it } from 'vitest'

let getDefaultCcRecipients: (recipient: string) => string[]

beforeAll(async () => {
  process.env.RESEND_API_KEY = 're_test_key'
  const emailSender = await import('./emailSender')
  getDefaultCcRecipients = emailSender.getDefaultCcRecipients
})

describe('getDefaultCcRecipients', () => {
  it('returns the two admin inboxes by default', () => {
    delete process.env.EMAIL_CC_RECIPIENTS

    expect(getDefaultCcRecipients('client@example.com')).toEqual([
      'curtis.muasya@eventsdistrict.co.ke',
      'rodah.sila@eventsdistrict.co.ke',
    ])
  })

  it('does not duplicate an admin inbox when it is the main recipient', () => {
    delete process.env.EMAIL_CC_RECIPIENTS

    expect(getDefaultCcRecipients('curtis.muasya@eventsdistrict.co.ke')).toEqual([
      'rodah.sila@eventsdistrict.co.ke',
    ])
  })

  it('supports a comma-separated production override', () => {
    process.env.EMAIL_CC_RECIPIENTS = 'one@example.com, TWO@example.com'

    expect(getDefaultCcRecipients('client@example.com')).toEqual([
      'one@example.com',
      'two@example.com',
    ])

    delete process.env.EMAIL_CC_RECIPIENTS
  })
})
