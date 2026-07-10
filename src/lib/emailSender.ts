// src/lib/emailSender.ts

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

// ─── THIS IS THE KEY: All emails come from this address ───
const DEFAULT_FROM = 'Events District <hello@eventsdistrict.co.ke>'

// Rate limiting configuration
const RESEND_RATE_LIMIT = 100 // emails per second
const BATCH_DELAY_MS = 1000 // 1 second between batches
const MAX_RETRIES = 3

interface SendEmailResult {
  success: boolean
  error?: any
  data?: any
  message?: string
}

interface AdminNotificationParams {
  customer_name?: string
  customer_email?: string
  total_price?: number
  service_id?: number
  token?: string
  [key: string]: any
}

/**
 * Send an email using Resend
 * 
 * @param to - Recipient email address
 * @param subject - Email subject line
 * @param html - HTML content of the email
 * @param from - Optional custom from address (defaults to Events District)
 * @returns Promise<SendEmailResult>
 */
export async function sendEmail(
  to: string, 
  subject: string, 
  html: string,
  from?: string
): Promise<SendEmailResult> {
  // Validate email
  if (!to || !to.includes('@')) {
    console.error('Invalid email address:', to)
    return { 
      success: false, 
      error: 'Invalid email address',
      message: 'Please provide a valid email address'
    }
  }

  // ─── ALWAYS USE hello@eventsdistrict.co.ke ───
  const fromAddress = from || DEFAULT_FROM

  // If no API key, log and return mock success (for development)
  if (!process.env.RESEND_API_KEY) {
    console.log('📧 [Mock Email] From:', fromAddress)
    console.log('📧 [Mock Email] To:', to)
    console.log('📧 [Mock Email] Subject:', subject)
    console.log('📧 [Mock Email] HTML length:', html.length)
    return { 
      success: true, 
      data: { id: 'mock_' + Date.now() },
      message: 'Mock email sent (no API key)'
    }
  }
  
  try {
    const { data, error } = await resend.emails.send({
      from: fromAddress,  // ← ALWAYS hello@eventsdistrict.co.ke
      to: [to.trim()],
      subject: subject.trim(),
      html: html,
    })
    
    if (error) {
      console.error('❌ Resend error:', error)
      return { 
        success: false, 
        error,
        message: error.message || 'Failed to send email via Resend'
      }
    }
    
    console.log(`✅ Email sent from ${fromAddress} to ${to} (ID: ${data?.id})`)
    return { 
      success: true, 
      data,
      message: 'Email sent successfully'
    }
  } catch (error) {
    console.error('❌ Email sending error:', error)
    return { 
      success: false, 
      error,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

/**
 * Send an email to multiple recipients (with rate limiting)
 * 
 * @param recipients - Array of email addresses
 * @param subject - Email subject line
 * @param html - HTML content of the email
 * @param batchSize - Number of emails to send per batch (default: 10)
 * @param delayMs - Delay between batches in milliseconds (default: 1000)
 * @returns Promise<{ sent: number, failed: number, errors: any[] }>
 */
export async function sendBulkEmail(
  recipients: string[],
  subject: string,
  html: string,
  batchSize: number = 10,
  delayMs: number = 1000
): Promise<{ sent: number; failed: number; errors: any[] }> {
  if (!recipients || recipients.length === 0) {
    return { sent: 0, failed: 0, errors: ['No recipients provided'] }
  }

  // Warn if sending to many recipients
  if (recipients.length > 1000) {
    console.warn(`⚠️ Sending to ${recipients.length} recipients may take a while. Consider splitting into multiple campaigns.`)
  }

  // Filter and clean email addresses
  const validRecipients = recipients
    .filter(email => email && email.includes('@'))
    .map(email => email.trim())

  if (validRecipients.length === 0) {
    return { sent: 0, failed: 0, errors: ['No valid email addresses'] }
  }

  console.log(`📧 Sending bulk email to ${validRecipients.length} recipients`)

  let sent = 0
  let failed = 0
  const errors: any[] = []

  // Process in batches
  for (let i = 0; i < validRecipients.length; i += batchSize) {
    const batch = validRecipients.slice(i, i + batchSize)
    
    console.log(`📧 Processing batch ${Math.floor(i / batchSize) + 1} (${batch.length} emails)`)

    // Send each email in the batch
    const batchPromises = batch.map(email => 
      sendEmail(email, subject, html)
    )

    const results = await Promise.all(batchPromises)

    results.forEach((result, index) => {
      if (result.success) {
        sent++
      } else {
        failed++
        errors.push({
          email: batch[index],
          error: result.error || result.message
        })
      }
    })

    // If there are more batches, wait before continuing
    if (i + batchSize < validRecipients.length) {
      console.log(`⏳ Waiting ${delayMs}ms before next batch...`)
      await new Promise(resolve => setTimeout(resolve, delayMs))
    }
  }

  console.log(`✅ Bulk email complete: ${sent} sent, ${failed} failed`)

  return { sent, failed, errors }
}

/**
 * Send a test email to verify Resend configuration
 * 
 * @param testEmail - Email address to send the test to
 * @returns Promise<SendEmailResult>
 */
export async function sendTestEmail(testEmail: string): Promise<SendEmailResult> {
  const subject = '✅ Email Configuration Test - Events District'
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Email Test</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; padding: 30px 0; border-bottom: 2px solid #D4AF37; }
        .header .gold { color: #D4AF37; font-size: 28px; }
        .content { padding: 30px 0; }
        .success { padding: 20px; background: #d4edda; border-radius: 8px; border-left: 4px solid #28a745; }
        .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; font-size: 12px; color: #999; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>✨ <span class="gold">Events District</span></h1>
      </div>
      <div class="content">
        <div class="success">
          <p><strong>✅ Email configuration is working!</strong></p>
          <p>This is a test email sent from your Events District application.</p>
          <p>Sent at: ${new Date().toLocaleString()}</p>
          <p>To: ${testEmail}</p>
        </div>
        <p style="color: #666; font-size: 14px;">If you received this email, your Resend integration is properly configured.</p>
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} Events District. All rights reserved.</p>
        <p><a href="https://eventsdistrict.co.ke" style="color: #D4AF37; text-decoration: none;">eventsdistrict.co.ke</a></p>
      </div>
    </body>
    </html>
  `

  return sendEmail(testEmail, subject, html)
}

/**
 * Send admin notification for new quote
 * 
 * @param quote - Quote data object
 * @param adminEmail - Optional override for admin email
 * @returns Promise<SendEmailResult>
 */
export async function sendAdminNotification(
  quote: AdminNotificationParams,
  adminEmail?: string
): Promise<SendEmailResult> {
  if (!quote) {
    console.error('❌ No quote data provided for admin notification')
    return { 
      success: false, 
      error: 'No quote data provided',
      message: 'Quote data is required for admin notification'
    }
  }

  const subject = `📋 New Quote: KES ${quote.total_price?.toLocaleString() || '0'}`
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>New Quote Notification</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; padding: 30px 0; border-bottom: 2px solid #D4AF37; }
        .header .gold { color: #D4AF37; font-size: 28px; }
        .content { padding: 30px 0; }
        .info-box { padding: 20px; background: #f9f5f0; border-radius: 8px; margin: 20px 0; }
        .info-box p { margin: 8px 0; }
        .button { display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%); color: #000; padding: 12px 24px; text-decoration: none; border-radius: 50px; font-weight: bold; }
        .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; font-size: 12px; color: #999; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>✨ <span class="gold">Events District</span></h1>
      </div>
      <div class="content">
        <h2>📋 New Quote Generated</h2>
        <div class="info-box">
          <p><strong>Customer:</strong> ${quote.customer_name || 'Anonymous'}</p>
          <p><strong>Email:</strong> ${quote.customer_email || 'N/A'}</p>
          <p><strong>Total:</strong> KES ${quote.total_price?.toLocaleString() || '0'}</p>
          <p><strong>Service:</strong> ${quote.service_id === 1 ? '🎭 Event Service' : '📦 Package'}</p>
          <p><strong>Token:</strong> ${quote.token || 'N/A'}</p>
        </div>
        <p style="text-align: center; margin: 30px 0;">
          <a href="https://eventsdistrict.co.ke/admin/dashboard" class="button">View in Admin Dashboard →</a>
        </p>
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} Events District. All rights reserved.</p>
        <p><a href="https://eventsdistrict.co.ke" style="color: #D4AF37; text-decoration: none;">eventsdistrict.co.ke</a></p>
      </div>
    </body>
    </html>
  `

  const to = adminEmail || process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@eventsdistrict.co.ke'
  
  return sendEmail(to, subject, html)
}

/**
 * Send welcome email to new subscriber
 * 
 * @param email - Subscriber email
 * @param name - Subscriber name (optional)
 * @returns Promise<SendEmailResult>
 */
export async function sendWelcomeEmail(email: string, name?: string): Promise<SendEmailResult> {
  const subject = '🎉 Welcome to Events District Newsletter!'
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Welcome to Events District</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { text-align: center; padding: 30px 0; border-bottom: 2px solid #D4AF37; }
        .header .gold { color: #D4AF37; font-size: 28px; }
        .content { padding: 30px 0; }
        .features { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
        .feature-item { padding: 15px; background: #f9f5f0; border-radius: 8px; text-align: center; }
        .button { display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%); color: #000; padding: 12px 24px; text-decoration: none; border-radius: 50px; font-weight: bold; }
        .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; font-size: 12px; color: #999; }
        .unsubscribe { color: #999; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>✨ <span class="gold">Events District</span></h1>
      </div>
      <div class="content">
        <h2>Hi ${name || 'there'}!</h2>
        <p>Thank you for subscribing to the <strong>Events District Newsletter</strong>.</p>
        <p>You'll receive monthly inspiration, planning tips, and exclusive offers.</p>
        <p><strong>Here's what you can expect:</strong></p>
        <div class="features">
          <div class="feature-item">🎨 Monthly design inspiration</div>
          <div class="feature-item">💡 Expert planning tips</div>
          <div class="feature-item">🎁 Exclusive subscriber-only offers</div>
          <div class="feature-item">📸 Real event showcases</div>
        </div>
        <p style="text-align: center; margin: 30px 0;">
          <a href="https://eventsdistrict.co.ke" class="button">Explore Events District</a>
        </p>
        <p class="unsubscribe">
          <a href="https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${email}" style="color: #999;">Unsubscribe anytime</a>
        </p>
      </div>
      <div class="footer">
        <p>© ${new Date().getFullYear()} Events District. All rights reserved.</p>
        <p><a href="https://eventsdistrict.co.ke" style="color: #D4AF37; text-decoration: none;">eventsdistrict.co.ke</a></p>
      </div>
    </body>
    </html>
  `
  
  return sendEmail(email, subject, html)
}