// src/lib/emailTemplates.ts

import { 
  brand, 
  wrapInEmailTemplate, 
  formatCurrency, 
  formatDate,
  getCardStyle,
  getPriceStyle,
  getHeadingStyle
} from './emailStyles'

interface EmailTemplateProps {
  customerName: string
  quoteTotal: number
  privateLink: string
  quoteToken: string
  expiresAt: string
}

interface NewsletterTemplateProps {
  customerName: string
  content: string
}

// ─── 1. Quote Ready Email ────────────────────────────────────────────────────
export function getQuoteReadyEmail({
  customerName,
  quoteTotal,
  privateLink,
  quoteToken,
  expiresAt
}: EmailTemplateProps): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    <p style="font-size: 16px; color: #555;">Your wedding decor quote is ready for review.</p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold}; text-align: center;">
      <p style="margin: 0; color: #888; font-size: 14px;">Quote Total</p>
      <div style="font-size: 32px; font-weight: 300; color: ${brand.gold}; margin: 10px 0;">${formatCurrency(quoteTotal)}</div>
      <p style="margin: 0; font-size: 12px; color: #888;">Valid until ${formatDate(expiresAt)}</p>
    </div>

    <div style="margin: 20px 0;">
      <p style="margin: 4px 0;"><strong>Quote ID:</strong> <span style="color: #666;">${quoteToken.slice(-8).toUpperCase()}</span></p>
    </div>

    <div style="text-align: center; margin: 25px 0;">
      <a href="${privateLink}" class="button">View Full Quote</a>
    </div>

    <div style="background: #f0f7ff; border-radius: 8px; padding: 15px; margin-top: 20px;">
      <p style="margin: 0; font-size: 14px; color: #555;">
        <strong>What's included:</strong> An itemised breakdown with quantities, prices, and images of each item.
        You can also share the private link with your partner or family.
      </p>
    </div>

    <div style="margin-top: 25px;">
      <p style="font-weight: 600; margin-bottom: 10px;">Next Steps:</p>
      <ol style="color: #555; padding-left: 20px;">
        <li>Review your quote using the link above</li>
        <li>Book a free consultation to lock in your pricing</li>
      </ol>
    </div>
  `

  return {
    subject: `Your Wedding Quote: ${formatCurrency(quoteTotal)}`,
    html: wrapInEmailTemplate(content, 'Your Wedding Quote')
  }
}

// ─── 2. Discount Offer Email ────────────────────────────────────────────────
export function getDiscountOfferEmail({
  customerName,
  privateLink
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    <p style="font-size: 16px; color: #555;">We're offering you a special discount on your wedding package.</p>

    <div style="background: linear-gradient(135deg, #fff8e1 0%, #fff3cd 100%); border-radius: 12px; padding: 25px; text-align: center; margin: 20px 0; border: 2px dashed ${brand.gold};">
      <p style="margin: 0; font-size: 14px; color: #666;">Special Limited Offer</p>
      <div style="font-size: 48px; font-weight: 700; color: ${brand.gold}; margin: 10px 0;">5% OFF</div>
      <p style="margin: 0; color: #666;">your entire wedding package</p>
      <div style="font-size: 24px; font-family: monospace; letter-spacing: 2px; background: #1a1a1a; color: ${brand.gold}; padding: 8px 16px; border-radius: 8px; display: inline-block; margin: 15px 0;">
        LOVE5
      </div>
      <p style="margin: 0; font-size: 12px; color: #888;">Valid for 7 days</p>
    </div>

    <div style="text-align: center; margin: 25px 0;">
      <a href="${privateLink}" class="button">View Your Quote</a>
    </div>

    <div style="background: #f5f5f5; border-radius: 8px; padding: 15px; margin-top: 20px;">
      <p style="margin: 0; font-size: 14px; color: #555;">Your quote expires in 14 days. Lock in these prices by booking a consultation.</p>
    </div>
  `

  return {
    subject: '5% Discount - Your Wedding Quote',
    html: wrapInEmailTemplate(content, '5% Discount')
  }
}

// ─── 3. Inspiration Email ────────────────────────────────────────────────────
export function getInspirationEmail({ customerName }: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const inspirations = [
    { title: "Hanging Floral Installations", description: "Ceiling-hung florals that create a magical canopy effect." },
    { title: "Gold Geometric Arches", description: "Modern yet timeless ceremony backdrops." },
    { title: "Candlelit Aisle Runners", description: "Intimate and romantic pathway lighting." },
    { title: "Luxury Lounge Areas", description: "Comfortable seating vignettes for guests." }
  ]

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    <p style="font-size: 16px; color: #555;">Here are some curated ideas to inspire your wedding decor.</p>

    ${inspirations.map(idea => `
      <div style="background: #f8f6f3; border-radius: 8px; padding: 15px; margin: 10px 0; border-left: 4px solid ${brand.gold};">
        <p style="font-weight: 600; margin: 0 0 5px 0;">${idea.title}</p>
        <p style="margin: 0; font-size: 14px; color: #666;">${idea.description}</p>
      </div>
    `).join('')}

    <div style="background: #f0f7ff; border-radius: 8px; padding: 15px; margin: 20px 0;">
      <p style="margin: 0 0 10px 0; font-weight: 600;">Want to see more?</p>
      <p style="margin: 0; font-size: 14px; color: #555;">Visit our portfolio to see real weddings we've designed.</p>
    </div>

    <div style="text-align: center; margin: 25px 0;">
      <a href="/portfolio" class="button">View Portfolio</a>
    </div>
  `

  return {
    subject: 'Wedding Inspiration: Curated Ideas',
    html: wrapInEmailTemplate(content, 'Wedding Inspiration')
  }
}

// ─── 4. Expiration Warning Email ────────────────────────────────────────────
export function getExpirationWarningEmail({
  customerName,
  privateLink,
  expiresAt
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const expiryDate = expiresAt ? formatDate(expiresAt) : 'soon'

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    <p style="font-size: 16px; color: #555;">Your wedding quote expires in 48 hours.</p>

    <div style="background: #fff3e0; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; border: 2px solid #ff9800;">
      <p style="margin: 0; font-size: 14px; color: #666;">Your quote expires on</p>
      <p style="font-size: 20px; font-weight: 600; margin: 5px 0; color: #e65100;">${expiryDate}</p>
    </div>

    <div style="text-align: center; margin: 25px 0;">
      <a href="${privateLink}" class="button">Review Your Quote</a>
    </div>

    <div style="background: #e8f5e9; border-radius: 8px; padding: 15px; margin-top: 20px;">
      <p style="margin: 0; font-size: 14px; color: #555;">
        <strong>Don't lose your pricing!</strong> Book a free consultation to lock in these rates.
      </p>
    </div>
  `

  return {
    subject: 'Your Quote Expires in 48 Hours',
    html: wrapInEmailTemplate(content, 'Quote Expiring Soon')
  }
}

// ─── 5. Final Warning Email ──────────────────────────────────────────────────
export function getFinalWarningEmail({
  customerName,
  privateLink
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    <p style="font-size: 16px; color: #555;">This is your final notice: Your quote expires in 24 hours.</p>

    <div style="background: #ffebee; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; border: 2px solid #f44336;">
      <p style="margin: 0; font-size: 14px; color: #666;">Final Notice</p>
      <p style="font-size: 20px; font-weight: 600; margin: 5px 0; color: #c62828;">Your quote expires tomorrow</p>
    </div>

    <div style="text-align: center; margin: 25px 0;">
      <a href="${privateLink}" class="button">View Your Quote Now</a>
    </div>

    <div style="text-align: center; margin-top: 20px;">
      <a href="https://wa.me/254768842000?text=Hi%2C%20I%20have%20an%20expiring%20quote" style="display: inline-block; background: #25D366; color: white; text-decoration: none; padding: 10px 24px; border-radius: 50px; font-size: 14px; font-weight: 600;">
        Contact Us on WhatsApp
      </a>
      &nbsp;
      <a href="tel:+254768842000" style="display: inline-block; background: #333; color: white; text-decoration: none; padding: 10px 24px; border-radius: 50px; font-size: 14px; font-weight: 600;">
        Call Us
      </a>
    </div>
  `

  return {
    subject: 'Final Warning: Your Quote Expires Tomorrow',
    html: wrapInEmailTemplate(content, 'Final Warning')
  }
}

// ─── 6. Expired Email ────────────────────────────────────────────────────────
export function getExpiredEmail({
  customerName
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h2>
    <p style="font-size: 16px; color: #555;">Your quote has expired, but we've saved your selections.</p>

    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
      <p style="margin: 0; font-size: 16px; font-weight: 600;">Contact us for updated pricing</p>
      <p style="margin: 5px 0 0; font-size: 14px; color: #666;">We'll honor your original selections with current pricing.</p>
    </div>

    <div style="text-align: center; margin: 25px 0;">
      <a href="https://wa.me/254768842000?text=Hi%2C%20I%20had%20an%20expired%20quote%20and%20would%20like%20updated%20pricing" class="button">Contact Us on WhatsApp</a>
    </div>

    <p style="margin-top: 20px; font-size: 14px; color: #666; text-align: center;">Or build a new quote with our latest packages.</p>

    <div style="text-align: center; margin-top: 15px;">
      <a href="${baseUrl}/quote/wedding" style="color: ${brand.gold}; text-decoration: none;">Start a New Quote →</a>
    </div>
  `

  return {
    subject: 'Your Quote Has Expired',
    html: wrapInEmailTemplate(content, 'Quote Expired')
  }
}

// ─── 7. Newsletter Template ──────────────────────────────────────────────────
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