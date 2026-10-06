// src/lib/emailSender.ts

import { Resend } from 'resend'
import { stripEmailEmoji, wrapInEmailTemplate, brand } from './emailStyles'
import { generateUnsubscribeToken } from './unsubscribeToken'

const resend = new Resend(process.env.RESEND_API_KEY)

// ─── THIS IS THE KEY: All emails come from this address ───
const DEFAULT_FROM = 'Events District <hello@eventsdistrict.co.ke>'
const DEFAULT_CC_RECIPIENTS = [
  'curtis.sila@eventsdistrict.co.ke',
  'rodah.sila@eventsdistrict.co.ke',
]

export function getDefaultCcRecipients(recipient: string): string[] {
  const configured = process.env.EMAIL_CC_RECIPIENTS?.split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
  const ccRecipients = configured && configured.length > 0 ? configured : DEFAULT_CC_RECIPIENTS
  const normalizedRecipient = recipient.trim().toLowerCase()
  return ccRecipients.filter((email) => email !== normalizedRecipient)
}

// Rate limiting configuration
const RESEND_RATE_LIMIT = 100 // emails per second
const BATCH_DELAY_MS = 1000 // 1 second between batches
const MAX_RETRIES = 3

interface SendEmailResult {
  success: boolean
  error?: string | { message?: string; name?: string }
  data?: { id: string } | null
  message?: string
}

interface AdminNotificationParams {
  customer_name?: string
  customer_email?: string
  total_price?: number
  quote_type?: string
  token?: string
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
      message: 'Please provide a valid email address',
    }
  }

  // ─── ALWAYS USE hello@eventsdistrict.co.ke ───
  const fromAddress = from || DEFAULT_FROM
  const ccRecipients = getDefaultCcRecipients(to)
  const emailSubject = stripEmailEmoji(subject)
  const emailHtml = stripEmailEmoji(html)

  // If no API key, log and return mock success (for development)
  if (!process.env.RESEND_API_KEY) {
    console.log('📧 [Mock Email] From:', fromAddress)
    console.log('📧 [Mock Email] Recipient domain:', to.split('@')[1] || 'unknown')
    console.log('📧 [Mock Email] Subject length:', emailSubject.length)
    console.log('📧 [Mock Email] HTML length:', emailHtml.length)
    console.log('📧 [Mock Email] CC count:', ccRecipients.length)
    return {
      success: true,
      data: { id: 'mock_' + Date.now() },
      message: 'Mock email sent (no API key)',
    }
  }

  try {
    console.log('[sendEmail] 📤 Attempting to send via Resend...')
    const { data, error } = await resend.emails.send({
      from: fromAddress, // ← ALWAYS hello@eventsdistrict.co.ke
      to: [to.trim()],
      cc: ccRecipients,
      subject: emailSubject.trim(),
      html: emailHtml,
    })

    if (error) {
      console.error('❌ Resend error:', error)
      console.error('❌ Resend error details:', JSON.stringify(error, null, 2))
      return {
        success: false,
        error,
        message: error.message || 'Failed to send email via Resend',
      }
    }

    console.log(
      `✅ Email sent from ${fromAddress} (recipient domain: ${to.split('@')[1] || 'unknown'}, ID: ${data?.id})`
    )
    return {
      success: true,
      data,
      message: 'Email sent successfully',
    }
  } catch (error) {
    console.error('❌ Email sending error:', error)
    console.error('❌ Error details:', JSON.stringify(error, null, 2))
    return {
      success: false,
      error: error instanceof Error ? { message: error.message, name: error.name } : String(error),
      message: error instanceof Error ? error.message : 'Unknown error occurred',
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
 * @returns Promise<{ sent: number, failed: number, errors: Array<{ email: string; error: string }> }>
 */
export async function sendBulkEmail(
  recipients: string[],
  subject: string,
  html: string,
  batchSize: number = 10,
  delayMs: number = 1000
): Promise<{ sent: number; failed: number; errors: Array<{ email: string; error: string }> }> {
  if (!recipients || recipients.length === 0) {
    return { sent: 0, failed: 0, errors: [{ email: '', error: 'No recipients provided' }] }
  }

  // Warn if sending to many recipients
  if (recipients.length > 1000) {
    console.warn(
      `⚠️ Sending to ${recipients.length} recipients may take a while. Consider splitting into multiple campaigns.`
    )
  }

  // Filter and clean email addresses
  const validRecipients = recipients
    .filter((email) => email && email.includes('@'))
    .map((email) => email.trim())

  if (validRecipients.length === 0) {
    return { sent: 0, failed: 0, errors: [{ email: '', error: 'No valid email addresses' }] }
  }

  console.log(`📧 Sending bulk email to ${validRecipients.length} recipients`)

  let sent = 0
  let failed = 0
  const errors: Array<{ email: string; error: string }> = []

  // Process in batches
  for (let i = 0; i < validRecipients.length; i += batchSize) {
    const batch = validRecipients.slice(i, i + batchSize)

    console.log(`📧 Processing batch ${Math.floor(i / batchSize) + 1} (${batch.length} emails)`)

    // Send each email in the batch
    const batchPromises = batch.map((email) => sendEmail(email, subject, html))

    const results = await Promise.all(batchPromises)

    results.forEach((result, index) => {
      if (result.success) {
        sent++
      } else {
        failed++
        const errorMessage =
          typeof result.error === 'string'
            ? result.error
            : result.error?.message || result.message || 'Failed to send email'
        errors.push({
          email: batch[index],
          error: errorMessage,
        })
      }
    })

    // If there are more batches, wait before continuing
    if (i + batchSize < validRecipients.length) {
      console.log(`⏳ Waiting ${delayMs}ms before next batch...`)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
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
  const subject = 'Email Configuration Test - Events District'

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Email Configuration Test</h2>
    
    <div style="background: #d4edda; border-radius: 12px; padding: 20px; border-left: 4px solid #28a745; margin: 20px 0;">
      <p style="margin: 0 0 8px 0;"><strong>Email configuration is working.</strong></p>
      <p style="margin: 0 0 8px 0;">This is a test email sent from your Events District application.</p>
      <p style="margin: 0;"><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
      <p style="margin: 0;"><strong>To:</strong> ${testEmail}</p>
    </div>
    
    <p style="color: #666; font-size: 14px; margin-top: 20px;">
      If you received this email, your Resend integration is properly configured.
    </p>
  `

  const html = wrapInEmailTemplate(content, subject)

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
      message: 'Quote data is required for admin notification',
    }
  }

  const subject = `New Quote: KES ${quote.total_price?.toLocaleString() || '0'}`

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New Quote Generated</h2>
    
    <div style="background: #f9f5f0; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
      <p style="margin: 8px 0;"><strong>Customer:</strong> ${quote.customer_name || 'Anonymous'}</p>
      <p style="margin: 8px 0;"><strong>Email:</strong> ${quote.customer_email || 'N/A'}</p>
      <p style="margin: 8px 0;"><strong>Total:</strong> KES ${quote.total_price?.toLocaleString() || '0'}</p>
      <p style="margin: 8px 0;"><strong>Type:</strong> ${quote.quote_type === 'build_your_own' ? 'Build Your Own' : quote.quote_type || 'Quote'}</p>
      <p style="margin: 8px 0;"><strong>Token:</strong> ${quote.token || 'N/A'}</p>
    </div>
    
    <div style="text-align: center; margin: 25px 0;">
      <a href="https://eventsdistrict.co.ke/admin/dashboard" class="button">View in Admin Dashboard</a>
    </div>
  `

  const html = wrapInEmailTemplate(content, subject)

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
  const subject = 'Welcome to Events District Newsletter'

  const content = `
    <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${name || 'there'},</h2>
    
    <p style="font-size: 16px; color: #555;">Thank you for subscribing to the <strong>Events District Newsletter</strong>.</p>
    <p style="font-size: 16px; color: #555;">You'll receive monthly inspiration, planning tips, and exclusive offers.</p>
    
    <p style="font-weight: 600; margin: 20px 0 10px 0;">Here's what you can expect:</p>
    
    <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 0 0 20px 0; border-left: 4px solid ${brand.gold};">
      <ul style="color: #555; padding-left: 20px; margin: 0;">
        <li style="margin: 8px 0;">Monthly design inspiration</li>
        <li style="margin: 8px 0;">Expert planning tips</li>
        <li style="margin: 8px 0;">Exclusive subscriber-only offers</li>
        <li style="margin: 8px 0;">Real event showcases</li>
      </ul>
    </div>
    
    <div style="text-align: center; margin: 25px 0;">
      <a href="https://eventsdistrict.co.ke" class="button">Explore Events District</a>
    </div>
    
    <p style="font-size: 12px; color: #888; text-align: center; margin-top: 20px;">
      <a href="https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${email}&token=${generateUnsubscribeToken(email)}" style="color: #888;">Unsubscribe anytime</a>
    </p>
  `

  const html = wrapInEmailTemplate(content, subject)

  return sendEmail(email, subject, html)
}
