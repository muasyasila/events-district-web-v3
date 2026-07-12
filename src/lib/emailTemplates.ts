// src/lib/emailTemplates.ts

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)'
}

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

export function getQuoteReadyEmail({
  customerName,
  quoteTotal,
  privateLink,
  quoteToken,
  expiresAt
}: EmailTemplateProps): { subject: string; html: string } {
  const expiryDate = new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  })
  
  return {
    subject: `Your Events District Quote: KES ${quoteTotal.toLocaleString()}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Your Quote from Events District</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1a1a1a; margin: 0; padding: 0; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
          .header { text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%); border-bottom: 2px solid ${gold.light}; }
          .logo { font-size: 24px; font-weight: 300; letter-spacing: 4px; color: #ffffff; }
          .logo span { color: ${gold.light}; font-weight: 700; }
          .content { padding: 30px 20px; }
          .quote-box { background: #f8f8f8; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; border: 1px solid #e0e0e0; }
          .price { font-size: 32px; font-weight: 300; color: ${gold.light}; margin: 10px 0; }
          .button { display: inline-block; background: ${gold.metallic}; color: #000000; text-decoration: none; padding: 12px 30px; border-radius: 30px; font-weight: 600; font-size: 14px; margin: 15px 0; }
          .button:hover { opacity: 0.9; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #e0e0e0; margin-top: 20px; }
          .badge { display: inline-block; background: #e8f5e9; color: #2e7d32; font-size: 12px; padding: 4px 12px; border-radius: 20px; margin-bottom: 15px; }
          .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e0e0e0; }
          .info-label { font-weight: 600; color: #666; }
          .info-value { color: #333; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Events<span>District</span></div>
            <p style="color: #888; font-size: 12px; margin-top: 10px;">Luxury Event Design</p>
          </div>
          
          <div class="content">
            <div class="badge">✓ Quote Generated</div>
            
            <h1 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${customerName || 'there'},</h1>
            <p style="font-size: 16px; color: #555;">Your wedding decor quote is ready! Here's what you need to know:</p>
            
            <div class="quote-box">
              <p style="margin: 0; color: #888;">Your Quote Total</p>
              <div class="price">KES ${quoteTotal.toLocaleString()}</div>
              <p style="margin: 5px 0 0 0; font-size: 12px; color: #888;">Valid for 15 days</p>
            </div>
            
            <div style="margin: 20px 0;">
              <div class="info-row">
                <span class="info-label">Quote ID:</span>
                <span class="info-value">${quoteToken.slice(-8).toUpperCase()}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Valid Until:</span>
                <span class="info-value">${expiryDate}</span>
              </div>
            </div>
            
            <div style="text-align: center;">
              <a href="${privateLink}" class="button">View Your Full Quote →</a>
            </div>
            
            <div style="background: #f0f7ff; border-radius: 8px; padding: 15px; margin-top: 20px;">
              <p style="margin: 0 0 10px 0; font-weight: 600;">📋 What's included in your quote?</p>
              <p style="margin: 0; font-size: 14px; color: #555;">Your quote includes an itemised breakdown with quantities, prices, and images of each item. You can also share the private link with your partner or family.</p>
            </div>
            
            <div style="margin-top: 25px;">
              <p style="font-weight: 600; margin-bottom: 10px;">✨ Next steps:</p>
              <ol style="color: #555; padding-left: 20px;">
                <li>Review your quote using the private link above</li>
                <li>Make adjustments by building a new quote or <a href="${privateLink}" style="color: ${gold.light}">edit your saved quote</a></li>
                <li>Book a free consultation to lock in your pricing</li>
              </ol>
            </div>
            
            <div style="background: #fff8e1; border-radius: 8px; padding: 15px; margin-top: 20px; border-left: 3px solid ${gold.light};">
              <p style="margin: 0; font-size: 14px;"><strong>🎁 Special Offer:</strong> Book your consultation within 7 days and receive 5% off your total package. Use code: <strong style="color: ${gold.light};">LOVE5</strong></p>
            </div>
          </div>
          
          <div class="footer">
            <p>Events District — Creating extraordinary moments</p>
            <p>📞 +254 768 842 000 | 💬 WhatsApp: +254 768 842 000 | ✉️ hello@eventsdistrict.co.ke</p>
            <p style="font-size: 11px;">This private link is valid for 15 days. After expiration, prices may change.</p>
            <p style="font-size: 10px;">© ${new Date().getFullYear()} Events District. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }
}

export function getDiscountOfferEmail({
  customerName,
  privateLink,
  quoteToken
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  return {
    subject: `🎉 5% OFF your wedding decor – just for you`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Special Offer from Events District</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1a1a1a; margin: 0; padding: 0; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
          .header { text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%); border-bottom: 2px solid ${gold.light}; }
          .logo { font-size: 24px; font-weight: 300; letter-spacing: 4px; color: #ffffff; }
          .logo span { color: ${gold.light}; font-weight: 700; }
          .content { padding: 30px 20px; }
          .offer-box { background: linear-gradient(135deg, #fff8e1 0%, #fff3cd 100%); border-radius: 12px; padding: 25px; text-align: center; margin: 20px 0; border: 2px dashed ${gold.light}; }
          .discount { font-size: 48px; font-weight: 700; color: ${gold.light}; margin: 10px 0; }
          .code { font-size: 24px; font-family: monospace; letter-spacing: 2px; background: #1a1a1a; color: ${gold.light}; padding: 8px 16px; border-radius: 8px; display: inline-block; margin: 15px 0; }
          .button { display: inline-block; background: ${gold.metallic}; color: #000000; text-decoration: none; padding: 12px 30px; border-radius: 30px; font-weight: 600; font-size: 14px; margin: 15px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #e0e0e0; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Events<span>District</span></div>
          </div>
          
          <div class="content">
            <h1 style="font-size: 24px; font-weight: 300;">Still planning ${customerName ? `, ${customerName}` : ''}?</h1>
            <p style="font-size: 16px; color: #555;">Here's something to help make your decision easier.</p>
            
            <div class="offer-box">
              <p style="margin: 0; font-size: 14px;">Special Limited Offer</p>
              <div class="discount">5% OFF</div>
              <p>your entire wedding decor package</p>
              <div class="code">LOVE5</div>
              <p style="font-size: 12px; margin: 5px 0 0 0;">Valid for 7 days</p>
            </div>
            
            <div style="text-align: center;">
              <a href="${privateLink}" class="button">View Your Quote →</a>
            </div>
            
            <div style="background: #f5f5f5; border-radius: 8px; padding: 15px; margin-top: 20px;">
              <p style="margin: 0; font-size: 14px;"><strong>⚡ Quick reminder:</strong> Your quote expires in 14 days. Lock in these prices by booking a consultation.</p>
            </div>
          </div>
          
          <div class="footer">
            <p>Events District — Creating extraordinary moments</p>
            <p>📞 +254 768 842 000 | 💬 WhatsApp: +254 768 842 000</p>
          </div>
        </div>
      </body>
      </html>
    `
  }
}

export function getInspirationEmail({ customerName }: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const inspirations = [
    { title: "Hanging Floral Installations", description: "Ceiling-hung florals that create a magical canopy effect." },
    { title: "Gold Geometric Arches", description: "Modern yet timeless ceremony backdrops." },
    { title: "Candlelit Aisle Runners", description: "Intimate and romantic pathway lighting." },
    { title: "Themed Sweetheart Tables", description: "A dedicated space for the couple of honour." },
    { title: "Suspended Lighting", description: "Dramatic chandeliers and fairy light curtains." },
    { title: "Luxury Lounge Areas", description: "Comfortable seating vignettes for guests." }
  ]
  
  const randomInspirations = inspirations.sort(() => 0.5 - Math.random()).slice(0, 4)
  
  return {
    subject: `✨ 10 wedding decor ideas you haven't seen`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Wedding Inspiration from Events District</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1a1a1a; margin: 0; padding: 0; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
          .header { text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%); }
          .logo { font-size: 24px; font-weight: 300; letter-spacing: 4px; color: #ffffff; }
          .logo span { color: ${gold.light}; font-weight: 700; }
          .content { padding: 30px 20px; }
          .inspiration-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
          .inspiration-card { background: #f8f8f8; padding: 15px; border-radius: 8px; border-left: 3px solid ${gold.light}; }
          .inspiration-title { font-weight: 600; margin-bottom: 5px; }
          .button { display: inline-block; background: ${gold.metallic}; color: #000000; text-decoration: none; padding: 12px 30px; border-radius: 30px; font-weight: 600; font-size: 14px; margin: 15px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #e0e0e0; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Events<span>District</span></div>
          </div>
          
          <div class="content">
            <h1 style="font-size: 24px; font-weight: 300;">Wedding Inspiration ${customerName ? `for ${customerName}` : ''}</h1>
            <p style="font-size: 16px; color: #555;">Here are some ideas to spark your creativity:</p>
            
            <div class="inspiration-grid">
              ${randomInspirations.map(idea => `
                <div class="inspiration-card">
                  <div class="inspiration-title">${idea.title}</div>
                  <p style="margin: 5px 0 0 0; font-size: 12px; color: #666;">${idea.description}</p>
                </div>
              `).join('')}
            </div>
            
            <div style="background: #f0f7ff; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <p style="margin: 0 0 10px 0; font-weight: 600;">🎨 Want to see more?</p>
              <p style="margin: 0; font-size: 14px;">Visit our portfolio to see real weddings we've designed.</p>
            </div>
            
            <div style="text-align: center;">
              <a href="/portfolio" class="button">View Portfolio →</a>
            </div>
          </div>
          
          <div class="footer">
            <p>Events District — Creating extraordinary moments</p>
            <p>📞 +254 768 842 000 | 💬 WhatsApp: +254 768 842 000</p>
          </div>
        </div>
      </body>
      </html>
    `
  }
}

export function getExpirationWarningEmail({
  customerName,
  privateLink,
  expiresAt
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  const expiryDate = expiresAt ? new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric'
  }) : 'soon'
  
  return {
    subject: `⚠️ Your wedding quote expires in 48 hours`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Quote Expiration Warning - Events District</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
          .header { text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%); }
          .logo { font-size: 24px; font-weight: 300; letter-spacing: 4px; color: #ffffff; }
          .logo span { color: ${gold.light}; font-weight: 700; }
          .warning-box { background: #fff3e0; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; border: 2px solid #ff9800; }
          .button { display: inline-block; background: ${gold.metallic}; color: #000000; text-decoration: none; padding: 12px 30px; border-radius: 30px; font-weight: 600; font-size: 14px; margin: 15px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #e0e0e0; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Events<span>District</span></div>
          </div>
          
          <div class="content">
            <div class="warning-box">
              <span style="font-size: 40px;">⚠️</span>
              <h2 style="margin: 10px 0;">Your Quote Expires Soon!</h2>
              <p>Your wedding decor quote expires on <strong>${expiryDate}</strong></p>
            </div>
            
            <p>Hi ${customerName || 'there'},</p>
            <p>This is a reminder that your quote will expire in 48 hours. After expiration, prices may change.</p>
            
            <div style="text-align: center;">
              <a href="${privateLink}" class="button">View My Quote →</a>
            </div>
            
            <div style="background: #e8f5e9; border-radius: 8px; padding: 15px; margin-top: 20px;">
              <p style="margin: 0;"><strong>💡 Don't lose your pricing!</strong> Book a free 15-minute consultation to lock in these rates.</p>
            </div>
          </div>
          
          <div class="footer">
            <p>Events District — Creating extraordinary moments</p>
            <p>📞 +254 768 842 000 | 💬 WhatsApp: +254 768 842 000</p>
          </div>
        </div>
      </body>
      </html>
    `
  }
}

export function getFinalWarningEmail({
  customerName,
  privateLink,
  expiresAt
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  return {
    subject: `⏰ LAST CHANCE – Your wedding quote expires tomorrow`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Final Notice - Events District</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
          .header { text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%); }
          .logo { font-size: 24px; font-weight: 300; letter-spacing: 4px; color: #ffffff; }
          .logo span { color: ${gold.light}; font-weight: 700; }
          .urgent-box { background: #ffebee; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; border: 2px solid #f44336; }
          .button { display: inline-block; background: ${gold.metallic}; color: #000000; text-decoration: none; padding: 12px 30px; border-radius: 30px; font-weight: 600; font-size: 14px; margin: 15px 0; }
          .whatsapp-btn { display: inline-block; background: #25D366; color: white; text-decoration: none; padding: 10px 20px; border-radius: 30px; font-size: 12px; margin: 10px 5px; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #e0e0e0; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Events<span>District</span></div>
          </div>
          
          <div class="content">
            <div class="urgent-box">
              <span style="font-size: 40px;">⏰</span>
              <h2 style="margin: 10px 0; color: #c62828;">Final Notice</h2>
              <p><strong>Your quote expires in 24 hours</strong></p>
            </div>
            
            <p>Hi ${customerName || 'there'},</p>
            <p>This is your final reminder. Your wedding decor quote expires tomorrow at midnight.</p>
            
            <div style="text-align: center;">
              <a href="${privateLink}" class="button">View My Quote Now →</a>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
              <p style="margin-bottom: 10px;">Or contact us directly:</p>
              <a href="https://wa.me/+254768842000?text=Hi%2C%20I%20have%20an%20expiring%20quote" class="whatsapp-btn">💬 WhatsApp Us</a>
              <a href="tel:++254768842000" class="whatsapp-btn" style="background: #333;">📞 Call Us</a>
            </div>
          </div>
          
          <div class="footer">
            <p>Events District — Creating extraordinary moments</p>
          </div>
        </div>
      </body>
      </html>
    `
  }
}

export function getExpiredEmail({
  customerName
}: Partial<EmailTemplateProps>): { subject: string; html: string } {
  // Get the base URL from environment
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
  
  return {
    subject: `Your quote has expired – but we saved it for you`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Quote Expired - Events District</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; margin: 0; padding: 0; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
          .header { text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%); }
          .logo { font-size: 24px; font-weight: 300; letter-spacing: 4px; color: #ffffff; }
          .logo span { color: ${gold.light}; font-weight: 700; }
          .button { display: inline-block; background: ${gold.metallic}; color: #000000; text-decoration: none; padding: 12px 30px; border-radius: 30px; font-weight: 600; font-size: 14px; margin: 15px 0; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #e0e0e0; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Events<span>District</span></div>
          </div>
          
          <div class="content">
            <h1 style="font-size: 24px; font-weight: 300;">Your quote has expired</h1>
            <p>Hi ${customerName || 'there'},</p>
            <p>Your 15-day quote window has ended. But don't worry – we've saved your selections.</p>
            
            <div style="background: #f5f5f5; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
              <p style="margin-bottom: 10px;"><strong>📞 Contact us for updated pricing</strong></p>
              <p style="margin: 5px 0;">We'll honor your original selections with current pricing.</p>
            </div>
            
            <div style="text-align: center;">
              <a href="https://wa.me/254768842000?text=Hi%2C%20I%20had%20an%20expired%20quote%20and%20would%20like%20updated%20pricing" class="button">Contact Us on WhatsApp</a>
            </div>
            
            <p style="margin-top: 20px; font-size: 14px; color: #666;">Or build a new quote with our latest packages.</p>
            
            <div style="text-align: center; margin-top: 15px;">
              <!-- ✅ FIXED: Use full URL with baseUrl -->
              <a href="${baseUrl}/quote/wedding" style="color: ${gold.light};">Start a New Quote →</a>
            </div>
          </div>
          
          <div class="footer">
            <p>Events District — Creating extraordinary moments</p>
          </div>
        </div>
      </body>
      </html>
    `
  }
}

// ─── NEW: Newsletter Template ──────────────────────────────────────────────

export function getNewsletterEmail({
  customerName,
  content
}: NewsletterTemplateProps): { subject: string; html: string } {
  return {
    subject: `📧 Events District Newsletter - ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Events District Newsletter</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; margin: 0; padding: 0; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff; }
          .header { text-align: center; padding: 30px 20px; background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%); border-bottom: 2px solid #D4AF37; }
          .logo { font-size: 24px; font-weight: 300; letter-spacing: 4px; color: #ffffff; }
          .logo span { color: #D4AF37; font-weight: 700; }
          .content { padding: 30px 20px; }
          .button { display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%); color: #000000; text-decoration: none; padding: 12px 30px; border-radius: 30px; font-weight: 600; font-size: 14px; }
          .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #e0e0e0; margin-top: 20px; }
          .unsubscribe { color: #999; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Events<span>District</span></div>
            <p style="color: #888; font-size: 12px; margin-top: 10px;">Luxury Event Design</p>
          </div>
          
          <div class="content">
            <h2 style="font-size: 22px; font-weight: 300;">Hi ${customerName || 'there'}! 👋</h2>
            ${content}
            <p style="margin-top: 30px; text-align: center;">
              <a href="https://eventsdistrict.co.ke" class="button">Explore Events District</a>
            </p>
            <p class="unsubscribe" style="text-align: center; margin-top: 30px;">
              <a href="https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email={{email}}" style="color: #999;">Unsubscribe anytime</a>
            </p>
          </div>
          
          <div class="footer">
            <p>Events District — Creating extraordinary moments</p>
            <p>📞 +254 768 842 000 | 💬 WhatsApp: +254 768 842 000</p>
            <p style="font-size: 10px;">© ${new Date().getFullYear()} Events District. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }
}