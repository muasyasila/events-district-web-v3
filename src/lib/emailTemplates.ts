// src/lib/emailTemplates.ts

import { 
  brand, 
  wrapInEmailTemplate, 
  formatCurrency, 
  formatDate,
} from './emailStyles'

interface EmailTemplateProps {
  customerName: string
  quoteTotal: number
  privateLink: string
  quoteToken: string
  expiresAt: string
  customerEmail?: string
}

interface NewsletterTemplateProps {
  customerName: string
  content: string
}

// ─── Helper: Create progress bar ──────────────────────────────────────────────
function getProgressBar(daysRemaining: number, totalDays: number = 15): string {
  const filled = Math.max(0, Math.min(totalDays, daysRemaining))
  const total = totalDays
  const barLength = 10
  const filledBars = Math.round((filled / total) * barLength)
  const emptyBars = barLength - filledBars
  return `[${'▓'.repeat(filledBars)}${'░'.repeat(emptyBars)}]`
}

// ─── 1. Day 0: Quote Ready ──────────────────────────────────────────────────
export function getQuoteReadyEmail({
  customerName,
  quoteTotal,
  privateLink,
  quoteToken,
  expiresAt
}: EmailTemplateProps): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      We've calculated the numbers. Your custom quote for Events District is ready for review.
    </p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid ${brand.gold}; text-align: center;">
      <p style="margin: 0; color: #888; font-size: 14px;">Your Quote Total</p>
      <div style="font-size: 32px; font-weight: 300; color: ${brand.gold}; margin: 10px 0;">${formatCurrency(quoteTotal)}</div>
      <p style="margin: 0; font-size: 12px; color: #888;">Valid until ${formatDate(expiresAt)}</p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">View My Quote</a>
    </div>

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Questions? Reply to this email or chat with us on WhatsApp.
    </p>
  `

  return {
    subject: `Your event quote is ready, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Your Event Quote is Ready')
  }
}

// ─── 2. Day 3: The Midpoint Check-In ──────────────────────────────────────
export function getCheckInEmail({
  customerName
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Just checking in. Do you have any questions about the quote or our services? 
      We are here to help, so reply directly to this email and let us know.
    </p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid ${brand.gold};">
      <p style="margin: 0; font-size: 14px; color: #555;">
        We are here for you:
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

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      No pressure. We are here when you are ready.
    </p>
  `

  return {
    subject: `Have questions about your quote, ${customerName || 'there'}?`,
    html: wrapInEmailTemplate(content, 'Checking In')
  }
}

// ─── 3. Day 7: The Halfway Mark ────────────────────────────────────────────
export function getHalfwayReminderEmail({
  customerName,
  privateLink,
  expiresAt
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const daysRemaining = expiresAt ? Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 7
  const progressBar = getProgressBar(daysRemaining)

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Time flies. Your Events District quote is officially halfway through its validity period. 
      Secure your date before someone else takes it.
    </p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; text-align: center; border-left: 4px solid ${brand.gold};">
      <p style="margin: 0; font-size: 13px; color: #888; font-family: monospace; letter-spacing: 2px;">${progressBar}</p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
        <strong>Your quote is half expired</strong>
      </p>
      <p style="margin: 8px 0 0 0; font-size: 13px; color: #888;">
        Expires: ${expiresAt ? formatDate(expiresAt) : 'soon'}
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">Lock In My Date Now</a>
    </div>

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Your date is still available.
    </p>
  `

  return {
    subject: `Your quote is halfway to expiring, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Quote Halfway Expired')
  }
}

// ─── 4. Day 9: The Quick Nudge ─────────────────────────────────────────────
export function getNudgeEmail({
  customerName,
  privateLink
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Still thinking about your event? We know planning takes time, 
      but your spot is not locked in yet. Do not let your ideal date slip away.
    </p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid ${brand.gold};">
      <p style="margin: 0; font-size: 14px; color: #555;">
        What's included in your quote:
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

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Take a moment to review. Your event is waiting.
    </p>
  `

  return {
    subject: `Still thinking about your event, ${customerName || 'there'}?`,
    html: wrapInEmailTemplate(content, 'Quick Nudge')
  }
}

// ─── 5. Day 12: The Reminder ──────────────────────────────────────────────
export function getReminderEmail({
  customerName,
  privateLink,
  expiresAt
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Your date is still open. But your personalized quote expires in just 2 days.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      Secure your spot before it is gone.
    </p>

    <div style="background: #fff3e0; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid #ff9800;">
      <p style="margin: 0; font-size: 14px; color: #555;">
        <strong>2 days left</strong>
      </p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
        Expires: ${expiresAt ? formatDate(expiresAt) : 'soon'}
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">Keep My Quote Alive</a>
    </div>

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      Do not let it expire. Your dream event is just a click away.
    </p>
  `

  return {
    subject: `Don't let your quote expire, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Quote Expiring Soon')
  }
}

// ─── 6. Day 14: Final Call ─────────────────────────────────────────────────
export function getFinalWarningEmail({
  customerName,
  privateLink,
  expiresAt
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Your quote expires tomorrow.
    </p>

    <p style="font-size: 16px; color: #555; line-height: 1.8; margin-top: 10px;">
      Do not lose your preferred date and pricing. Confirm today.
    </p>

    <div style="background: #ffebee; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid #f44336;">
      <p style="margin: 0; font-size: 14px; color: #c62828;">
        <strong>Final Call</strong>
      </p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
        Your quote expires tomorrow
      </p>
    </div>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${privateLink}" class="button">Secure My Event Date</a>
    </div>

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      This is the last chance to lock in your date.
    </p>
  `

  return {
    subject: `Your quote expires tomorrow, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Final Call')
  }
}

// ─── 7. Day 15: Expired ────────────────────────────────────────────────────
export function getExpiredEmail({
  customerName,
  customerEmail,
  quoteToken,
  quoteTotal,
  expiresAt
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
  const tokenDisplay = quoteToken ? quoteToken.slice(-8) : 'N/A'

  const whatsappMessage = `Hi Events District Team,

I would like to reactivate my expired quote.

Quote Token: ${quoteToken || 'N/A'}
Customer Name: ${customerName || 'there'}
Customer Email: ${customerEmail || ''}
Original Total: KES ${(quoteTotal || 0).toLocaleString()}
Expired On: ${expiresAt ? formatDate(expiresAt) : 'N/A'}

Thank you!`

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555; line-height: 1.8;">
      Your quote has expired, but if you are still looking to host your event, let's talk.
    </p>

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
        Request to Reactivate
      </a>
    </div>

    <p style="text-align: center; margin-top: 20px;">
      <a href="${baseUrl}/quote/wedding" style="color: ${brand.gold}; text-decoration: none;">Start a new quote →</a>
    </p>

    <p style="font-size: 13px; color: #888; text-align: center; margin-top: 20px;">
      We would still love to work with you.
    </p>
  `

  return {
    subject: `Your Events District quote has expired, ${customerName || 'there'}`,
    html: wrapInEmailTemplate(content, 'Quote Expired')
  }
}

// ─── 8. Newsletter Template ────────────────────────────────────────────────
export function getNewsletterEmail({
  customerName,
  content
}: NewsletterTemplateProps): { subject: string; html: string } {
  const monthYear = new Date().toLocaleDateString('en-US', { 
    month: 'long', 
    year: 'numeric' 
  })

  const emailContent = `
    <h2 style="font-size: 22px; font-weight: 300;">Hi ${customerName || 'there'},</h2>
    ${content}
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://eventsdistrict.co.ke" class="button">Explore Events District</a>
    </div>
    <p style="text-align: center; font-size: 12px; color: #999; margin-top: 30px;">
      <a href="https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email={{email}}" style="color: #999;">Unsubscribe anytime</a>
    </p>
  `

  return {
    subject: `Events District Newsletter - ${monthYear}`,
    html: wrapInEmailTemplate(emailContent, `Events District Newsletter - ${monthYear}`)
  }
}