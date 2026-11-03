// src/lib/emailTemplates.ts

import { brand, wrapInEmailTemplate, formatCurrency, formatDate } from './emailStyles'
import { escapeHtml } from './security'
import type { ExtraService } from '@/types/quote'

interface EmailTemplateProps {
  customerName: string
  quoteTotal: number
  privateLink: string
  quoteToken: string
  expiresAt: string
  customerEmail?: string
  preparedByName?: string
  eventType?: string
  eventDate?: string
  clientNote?: string
  transportSummary?: string
  extraServices?: ExtraService[]
  adminPrepared?: boolean
}

interface NewsletterTemplateProps {
  customerName: string
  content: string
}

const budgetConversationBlock = `
  <div style="background: #fff8e1; border-radius: 12px; padding: 16px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
    <p style="margin: 0; color: #555; font-size: 14px; line-height: 1.7;">
      <strong>Your budget is part of the conversation.</strong> The displayed price is a starting point, not a take-it-or-leave-it figure. Share your budget and priorities with us; we can discuss the event scope and suitable options together. We will confirm any agreed changes before updating your quote.
    </p>
  </div>
`

// ─── 1. Day 0: Quote Ready ──────────────────────────────────────────────────
export function getQuoteReadyEmail({
  customerName,
  quoteTotal,
  privateLink,
  quoteToken,
  expiresAt,
  preparedByName,
  eventType,
  eventDate,
  clientNote,
  transportSummary,
  extraServices = [],
  adminPrepared,
}: EmailTemplateProps): { subject: string; html: string } {
  const safeCustomerName = escapeHtml(customerName || 'there')
  const safePrivateLink = escapeHtml(privateLink)
  const safePreparedByName = escapeHtml(preparedByName || 'Events District')
  const safeEventType = eventType ? escapeHtml(eventType) : ''
  const safeEventDate = eventDate ? escapeHtml(formatDate(eventDate)) : ''
  const safeClientNote = clientNote ? escapeHtml(clientNote) : ''
  const introduction = adminPrepared
    ? `We've prepared a thoughtful proposal for your event, with the details gathered around your vision.`
    : `We've taken your selections and put together a personalised breakdown just for you.`
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${safeCustomerName},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      ${adminPrepared ? 'Your event proposal is ready to review.' : "We've calculated the numbers! Your custom quote is waiting for you."}
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      ${introduction}
      Take a look at the total and the items included - and remember, you can always make adjustments.
    </p>

    ${adminPrepared ? `<p style="font-size: 14px; color: #666; line-height: 1.7;">Prepared for you by <strong>${safePreparedByName}</strong>.</p>` : ''}
    ${safeClientNote ? `<div style="background: #fff8e1; border-radius: 12px; padding: 16px; margin: 20px 0; border-left: 4px solid ${brand.gold};"><p style="margin: 0; color: #555; line-height: 1.7;"><strong>A note for you:</strong><br>${safeClientNote}</p></div>` : ''}

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid ${brand.gold}; text-align: center;">
      <p style="margin: 0; color: #888; font-size: 14px;">Your Quote Total</p>
      <div style="font-size: 32px; font-weight: 300; color: ${brand.gold}; margin: 10px 0;">${formatCurrency(quoteTotal)}</div>
      <p style="margin: 0; font-size: 12px; color: #888;">Valid until ${formatDate(expiresAt)}</p>
      ${safeEventType ? `<p style="margin: 8px 0 0; font-size: 12px; color: #888;">Event type: ${safeEventType}</p>` : ''}
      ${safeEventDate ? `<p style="margin: 8px 0 0; font-size: 12px; color: #888;">Event date: ${safeEventDate}</p>` : ''}
    </div>

    ${transportSummary ? `<div style="background: #fff8e1; border-radius: 12px; padding: 16px; margin: 20px 0; border-left: 4px solid ${brand.gold};"><p style="margin: 0; color: #444; font-size: 14px; line-height: 1.7;"><strong>Transport:</strong> ${escapeHtml(transportSummary)}</p></div>` : ''}

    ${extraServices.length > 0 ? `<div style="background: #f8f6f3; border-radius: 12px; padding: 16px; margin: 20px 0; border-left: 4px solid ${brand.gold};"><p style="margin: 0 0 8px; color: #444; font-size: 14px;"><strong>Additional services:</strong></p><ul style="margin: 0; padding-left: 20px; color: #555;">${extraServices.map((service) => `<li style="margin: 5px 0;">${escapeHtml(service.name)} (${service.quantity} × ${formatCurrency(service.unitPrice)}): <strong>${formatCurrency(service.total)}</strong></li>`).join('')}</ul></div>` : ''}

    <div style="text-align: center; margin: 30px 0;">
      <a href="${safePrivateLink}" class="button">View My Quote</a>
    </div>

    ${budgetConversationBlock}

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      A quote does not reserve an event date. Contact us to discuss your date and next steps.
    </p>

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Questions? Reply to this email or chat with us on WhatsApp. We're here to help.
    </p>
  `

  return {
    subject: adminPrepared
      ? `Your event proposal is ready, ${customerName || 'there'}`
      : `Your event quote is ready, ${customerName || 'there'}!`,
    html: wrapInEmailTemplate(content, 'Your Event Quote is Ready'),
  }
}

// ─── 2. Day 3: The Midpoint Check-In ──────────────────────────────────────
export function getCheckInEmail({ customerName }: Partial<EmailTemplateProps>): {
  subject: string
  html: string
} {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hey ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Just checking in! Do you have any questions about the quote or our event space? 
      We are here to help, so reply directly to this email and let us know.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      Whether you need clarification on pricing, want to swap items, or just want to chat about your vision - 
      we're here for you. No pressure, just good conversation.
    </p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid ${brand.gold};">
      <p style="margin: 0; font-size: 14px; color: #555;">
        <strong>We are here for you:</strong>
      </p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
        • Got questions about pricing?<br>
        • Need help with the details?<br>
        • Want to make adjustments?
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="mailto:hello@eventsdistrict.co.ke" class="button">Reply to This Email</a>
    </div>

    ${budgetConversationBlock}

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      No pressure. We are here when you are ready.
    </p>
  `

  return {
    subject: `Have questions about your quote, ${customerName || 'there'}?`,
    html: wrapInEmailTemplate(content, 'Checking In'),
  }
}

// ─── 3. Day 7: The Halfway Mark ────────────────────────────────────────────
export function getHalfwayReminderEmail({
  customerName,
  privateLink,
  expiresAt,
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      <strong>Time flies!</strong> Your Events District quote is officially halfway through its validity period.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      If you have an event date in mind, contact us so we can check availability. A quote does not reserve or hold a date.
    </p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; text-align: center; border-left: 4px solid ${brand.gold};">
      <p style="margin: 0; font-size: 14px; color: #888;">Your quote is halfway expired</p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
        Expires: ${expiresAt ? formatDate(expiresAt) : 'soon'}
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">Review My Quote &amp; Discuss My Date</a>
    </div>

    ${budgetConversationBlock}

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Reply to this email to talk through your budget, priorities, and event plans.
    </p>
  `

  return {
    subject: `Your quote is halfway to expiring, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Quote Halfway Expired'),
  }
}

// ─── 4. Day 9: The Quick Nudge ─────────────────────────────────────────────
export function getNudgeEmail({ customerName, privateLink }: Partial<EmailTemplateProps>): {
  subject: string
  html: string
} {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      <strong>Still thinking about your event?</strong> We know planning takes time. If you have a
      preferred date, contact us so we can check availability; a quote does not reserve it.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      Every detail has been carefully selected for you - from the decor to the layout. 
      All we need is your confirmation to make it real.
    </p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid ${brand.gold};">
      <p style="margin: 0; font-size: 14px; color: #555;">
        <strong>What's included in your quote:</strong>
      </p>
      <ul style="color: #555; padding-left: 20px; margin: 8px 0 0 0;">
        <li>Personalised pricing</li>
        <li>Your selected items</li>
        <li>Professional event coordination</li>
      </ul>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">Review My Quote Details</a>
    </div>

    ${budgetConversationBlock}

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Take a moment to review. Reply to this email to discuss your plans.
    </p>
  `

  return {
    subject: `Still thinking about your event, ${customerName || 'there'}?`,
    html: wrapInEmailTemplate(content, 'Quick Nudge'),
  }
}

// ─── 5. Day 12: The Reminder ──────────────────────────────────────────────
export function getReminderEmail({
  customerName,
  privateLink,
  expiresAt,
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Your personalized quote expires in just <strong>2 days</strong>.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      Your quote remains available to review until it expires. It does not reserve an event date; contact us to check availability and discuss your plans.
    </p>

    <div style="background: #fff3e0; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid #ff9800;">
      <p style="margin: 0; font-size: 14px; color: #555;">
        <strong>2 days remaining</strong>
      </p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
        Expires: ${expiresAt ? formatDate(expiresAt) : 'soon'}
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">Review My Quote &amp; Discuss My Date</a>
    </div>

    ${budgetConversationBlock}

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Don't let it expire. Your dream event is just a click away.
    </p>
  `

  return {
    subject: `Don't let your quote expire, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Quote Expiring Soon'),
  }
}

// ─── 6. Day 14: Final Call ─────────────────────────────────────────────────
export function getFinalWarningEmail({ customerName, privateLink }: Partial<EmailTemplateProps>): {
  subject: string
  html: string
} {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      <strong>Tick tock!</strong> Your quote expires <strong>TOMORROW</strong>.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      The quote expires tomorrow. If you would like to discuss your budget, adjust the plan, or check an event date, contact us so we can talk through the next step.
    </p>

    <div style="background: #ffebee; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid #f44336;">
      <p style="margin: 0; font-size: 14px; color: #c62828;">
        <strong>FINAL REMINDER</strong>
      </p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
        Your quote expires tomorrow
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">Review My Quote &amp; Discuss My Date</a>
    </div>

    ${budgetConversationBlock}

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      A quote does not reserve an event date. Availability must be checked with our team.
    </p>
  `

  return {
    subject: `Your quote expires tomorrow, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Final Call'),
  }
}

// ─── 7. Day 15: Expired ────────────────────────────────────────────────────
export function getExpiredEmail({
  customerName,
  customerEmail,
  quoteToken,
  quoteTotal,
  expiresAt,
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
  const tokenDisplay = quoteToken ? quoteToken.slice(-8) : 'N/A'

  const whatsappMessage = `Hi Events District Team,

I would like to reactivate my expired quote.

Quote Token: ${quoteToken || 'N/A'}.
Customer Name: ${customerName || 'there'}.
Customer Email: ${customerEmail || ''}.
Original Total: KES ${(quoteTotal || 0).toLocaleString()}.
Expired On: ${expiresAt ? formatDate(expiresAt) : 'N/A'}.

Thank you!`

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Your quote has expired<strong> But </strong>don't worry, all hope isn't lost! 
      If you're still looking to host your event, let's talk.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      We've saved all your selections and we'd still love to work with you. 
      Whether you want to reactivate this quote or start fresh, tell us your budget and priorities so we can discuss a suitable plan.
    </p>

    ${budgetConversationBlock}

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid ${brand.gold};">
      <p style="margin: 0; font-size: 14px; color: #555;">
        <strong>Quote Details:</strong>
      </p>
      <ul style="color: #555; padding-left: 20px; margin: 8px 0 0 0;">
        <li><strong>Quote Token:</strong> ${tokenDisplay}</li>
        <li><strong>Customer:</strong> ${customerName || 'there'}</li>
        <li><strong>Total:</strong> KES ${(quoteTotal || 0).toLocaleString()}</li>
        <li><strong>Expired:</strong> ${expiresAt ? formatDate(expiresAt) : 'N/A'}</li>
      </ul>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="https://wa.me/254768842000?text=${encodeURIComponent(whatsappMessage)}" class="button">
        Request to Reactivate Your Quote
      </a>
    </div>

    <p style="text-align: center; margin-top: 20px;">
      <a href="${baseUrl}/quote/wedding" style="color: ${brand.gold}; text-decoration: underline;">Start a new quote</a>
    </p>

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      We would still love to work with you.
    </p>
  `

  return {
    subject: `Your Events District quote has expired, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Quote Expired'),
  }
}

// ─── 8. Newsletter Template ────────────────────────────────────────────────
export function getNewsletterEmail({ customerName, content }: NewsletterTemplateProps): {
  subject: string
  html: string
} {
  const monthYear = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const emailContent = `
    <h2 style="font-size: 22px; font-weight: 300;">Hi ${customerName || 'there'},</h2>
    ${content}
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://eventsdistrict.co.ke" class="button">Explore Events District</a>
    </div>
    <p style="text-align: center; font-size: 12px; color: #999; margin-top: 30px;">
      <a href="https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email={{email}}&token={{unsubscribe_token}}" style="color: #999;">Unsubscribe anytime</a>
    </p>
  `

  return {
    subject: `Events District Newsletter - ${monthYear}`,
    html: wrapInEmailTemplate(emailContent, `Events District Newsletter - ${monthYear}`),
  }
}
