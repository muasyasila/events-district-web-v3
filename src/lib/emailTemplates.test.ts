import { describe, expect, it } from 'vitest'
import {
  getCheckInEmail,
  getExpiredEmail,
  getFinalWarningEmail,
  getHalfwayReminderEmail,
  getNewsletterEmail,
  getNudgeEmail,
  getQuoteReadyEmail,
  getReminderEmail,
} from './emailTemplates'

describe('client email templates', () => {
  it('keeps built-in copy and subjects free of emoji', () => {
    const templates = [
      getQuoteReadyEmail({
        customerName: 'Client',
        quoteTotal: 10000,
        privateLink: 'https://eventsdistrict.co.ke/quote',
        quoteToken: 'quote-token',
        expiresAt: '2026-12-01',
      }),
      getCheckInEmail({ customerName: 'Client' }),
      getHalfwayReminderEmail({ customerName: 'Client' }),
      getNudgeEmail({ customerName: 'Client', privateLink: 'https://eventsdistrict.co.ke/quote' }),
      getReminderEmail({
        customerName: 'Client',
        privateLink: 'https://eventsdistrict.co.ke/quote',
      }),
      getFinalWarningEmail({
        customerName: 'Client',
        privateLink: 'https://eventsdistrict.co.ke/quote',
      }),
      getExpiredEmail({
        customerName: 'Client',
        customerEmail: 'client@example.com',
        quoteToken: 'quote-token',
        quoteTotal: 10000,
      }),
      getNewsletterEmail({ customerName: 'Client', content: '<p>Newsletter content</p>' }),
    ]

    for (const template of templates) {
      expect(`${template.subject}${template.html}`).not.toMatch(
        /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u
      )
    }
  })
})
