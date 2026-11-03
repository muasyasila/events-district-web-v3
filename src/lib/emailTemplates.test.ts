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
  it('renders custom event names as escaped text in admin quote emails', () => {
    const template = getQuoteReadyEmail({
      customerName: 'Client',
      quoteTotal: 10000,
      privateLink: 'https://eventsdistrict.co.ke/quote',
      quoteToken: 'quote-token',
      expiresAt: '2026-12-01',
      eventType: 'Corporate <launch>',
      adminPrepared: true,
    })

    expect(template.html).toContain('Event type: Corporate &lt;launch&gt;')
    expect(template.html).not.toContain('Event type: Corporate <launch>')
  })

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

  it('invites budget discussion without claiming a date is available or reserved', () => {
    const quoteTemplates = [
      getQuoteReadyEmail({
        customerName: 'Client',
        quoteTotal: 10000,
        privateLink: 'https://eventsdistrict.co.ke/quote',
        quoteToken: 'quote-token',
        expiresAt: '2026-12-01',
      }),
      getCheckInEmail({ customerName: 'Client' }),
      getHalfwayReminderEmail({ customerName: 'Client', privateLink: 'https://example.com/quote' }),
      getNudgeEmail({ customerName: 'Client', privateLink: 'https://example.com/quote' }),
      getReminderEmail({ customerName: 'Client', privateLink: 'https://example.com/quote' }),
      getFinalWarningEmail({ customerName: 'Client', privateLink: 'https://example.com/quote' }),
      getExpiredEmail({
        customerName: 'Client',
        customerEmail: 'client@example.com',
        quoteToken: 'quote-token',
        quoteTotal: 10000,
      }),
    ]

    for (const template of quoteTemplates) {
      expect(template.html).toContain('Your budget is part of the conversation.')
      expect(template.html).toContain('starting point')
      expect(template.html).not.toMatch(/date is still (?:open|available)|kept the date reserved/i)
      expect(template.html).not.toMatch(/Secure My Event Date|Lock In My Date Now/i)
    }
  })
})
