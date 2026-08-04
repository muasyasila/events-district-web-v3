// src/app/api/process-emails/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import {
  getQuoteReadyEmail,
  getCheckInEmail,
  getHalfwayReminderEmail,
  getNudgeEmail,
  getReminderEmail,
  getFinalWarningEmail,
  getExpiredEmail,
} from '@/lib/emailTemplates'
import { formatCurrency, formatDate } from '@/lib/emailStyles'
import { generateUnsubscribeToken } from '@/lib/unsubscribeToken'
import type { PlaceholderData, QuoteRow } from '@/types/quote'

// ─── Helper: Replace ALL placeholders ─────────────────────────────────────
function replaceAllPlaceholders(html: string, data: PlaceholderData): string {
  const now = new Date()

  return html
    .replace(/\{\{name\}\}/g, data.customerName || data.name || data.customer_name || 'there')
    .replace(/\{\{email\}\}/g, data.customerEmail || data.email || data.customer_email || '')
    .replace(
      /\{\{total\}\}/g,
      data.quoteTotal?.toLocaleString() ||
        data.total_price?.toLocaleString() ||
        data.total?.toLocaleString() ||
        '0'
    )
    .replace(/\{\{link\}\}/g, data.privateLink || data.link || 'https://eventsdistrict.co.ke')
    .replace(/\{\{expires_at\}\}/g, data.expiresAt ? formatDate(data.expiresAt) : 'N/A')
    .replace(/\{\{timestamp\}\}/g, now.toLocaleString())
    .replace(/\{\{date\}\}/g, now.toLocaleDateString())
    .replace(/\{\{time\}\}/g, now.toLocaleTimeString())
    .replace(/\{\{year\}\}/g, now.getFullYear().toString())
    .replace(/\{\{site_name\}\}/g, 'Events District')
    .replace(/\{\{site_url\}\}/g, 'https://eventsdistrict.co.ke')
    .replace(/\{\{support_email\}\}/g, 'hello@eventsdistrict.co.ke')
    .replace(/\{\{phone\}\}/g, '+254 768 842 000')
    .replace(/\{\{whatsapp\}\}/g, '+254 768 842 000')
    .replace(/\{\{quote_token\}\}/g, data.quoteToken || data.token || '')
    .replace(
      /\{\{unsubscribe_link\}\}/g,
      (() => {
        const recipient = data.customerEmail || data.email || ''
        return recipient
          ? `https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${recipient}&token=${generateUnsubscribeToken(recipient)}`
          : 'https://eventsdistrict.co.ke'
      })()
    )
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET is not configured' }, { status: 500 })
  }

  const url = new URL(request.url)
  const authHeader = request.headers.get('authorization') || ''
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null
  const providedSecret = url.searchParams.get('secret') || bearerToken

  if (providedSecret !== cronSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('[ProcessEmails] 🔄 Starting email queue processing...')

    // ─── 1. Get pending emails that are due ────────────────────────────────
    const { data: pendingEmails, error } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .limit(20)

    if (error) {
      console.error('[ProcessEmails] ❌ Error fetching pending emails:', error)
      return NextResponse.json({ error: 'Failed to fetch pending emails' }, { status: 500 })
    }

    if (!pendingEmails || pendingEmails.length === 0) {
      console.log('[ProcessEmails] 📭 No pending emails to process')
      return NextResponse.json({
        message: 'No pending emails to process',
        processed: 0,
        timestamp: new Date().toISOString(),
      })
    }

    console.log(`[ProcessEmails] 📧 Found ${pendingEmails.length} pending emails`)

    let processed = 0
    let failed = 0

    // ─── 2. Process each email ────────────────────────────────────────────────
    for (const email of pendingEmails) {
      console.log(`[ProcessEmails] 📧 Processing: ${email.email_type} to ${email.customer_email}`)

      try {
        let quote: QuoteRow | null = null
        if (email.quote_token) {
          const { data: quoteData, error: quoteError } = await supabase
            .rpc('get_quote_by_token', { p_token: email.quote_token })
            .single()

          if (!quoteError) {
            quote = quoteData as QuoteRow
          } else {
            console.warn(`[ProcessEmails] ⚠️ Quote not found for token ${email.quote_token}`)
          }
        }

        let emailContent
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
        const privateLink = quote?.token ? `${baseUrl}/quote/build/${quote.token}` : '#'

        // ─── Build template data (no duplicates) ──────────────────────────────
        const templateData = {
          customerName: quote?.customer_name || email.customer_name || 'there',
          customerEmail: email.customer_email,
          quoteTotal: quote?.total_price || 0,
          privateLink: privateLink,
          quoteToken: quote?.token || '',
          expiresAt:
            quote?.expires_at || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        }

        // ─── Generate email content based on type ──────────────────────────
        switch (email.email_type) {
          case 'quote_ready':
            emailContent = getQuoteReadyEmail(templateData)
            break
          case 'check_in':
            emailContent = getCheckInEmail(templateData)
            break
          case 'halfway_reminder':
            emailContent = getHalfwayReminderEmail(templateData)
            break
          case 'nudge':
            emailContent = getNudgeEmail(templateData)
            break
          case 'reminder':
            emailContent = getReminderEmail(templateData)
            break
          case 'final_warning':
            emailContent = getFinalWarningEmail(templateData)
            break
          case 'expired':
            // ─── Pass all data for expired email ────────────────────────────
            const expiredData = {
              customerName: quote?.customer_name || email.customer_name || 'there',
              customerEmail: email.customer_email,
              quoteTotal: quote?.total_price || 0,
              privateLink: privateLink,
              quoteToken: quote?.token || email.quote_token || '',
              expiresAt:
                quote?.expires_at || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            }
            emailContent = getExpiredEmail(expiredData)
            break
          case 'direct':
          case 'newsletter':
            emailContent = {
              subject: email.subject || 'Scheduled Email',
              html:
                email.html_content ||
                email.content ||
                '<h1>Scheduled Email</h1><p>This is a scheduled email.</p>',
            }
            break
          default:
            console.log(`[ProcessEmails] ❌ Unknown email type: ${email.email_type}`)
            await supabase.from('email_queue').update({ status: 'failed' }).eq('id', email.id)
            failed++
            continue
        }

        // ─── Check if content was generated ────────────────────────────────
        if (!emailContent || !emailContent.subject || !emailContent.html) {
          console.error(`[ProcessEmails] ❌ Invalid email content for ${email.email_type}`)
          await supabase
            .from('email_queue')
            .update({
              status: 'failed',
              subject: emailContent?.subject || null,
              html_content: emailContent?.html || null,
            })
            .eq('id', email.id)
          failed++
          continue
        }

        // ─── Replace all placeholders ─────────────────────────────────────────
        const finalSubject = replaceAllPlaceholders(emailContent.subject, templateData)
        const finalHtml = replaceAllPlaceholders(emailContent.html, templateData)

        // ─── Send email ────────────────────────────────────────────────────────
        console.log(`[ProcessEmails] 📧 Sending to ${email.customer_email}...`)
        console.log(`[ProcessEmails] 📧 Subject: ${finalSubject}`)
        console.log(`[ProcessEmails] 📧 HTML length: ${finalHtml.length}`)

        const result = await sendEmail(email.customer_email, finalSubject, finalHtml)

        if (result.success) {
          await supabase
            .from('email_queue')
            .update({
              status: 'sent',
              sent_at: new Date().toISOString(),
              subject: finalSubject,
              html_content: finalHtml,
            })
            .eq('id', email.id)
          processed++
          console.log(`[ProcessEmails] ✅ Sent ${email.email_type} to ${email.customer_email}`)
        } else {
          console.error(
            `[ProcessEmails] ❌ Failed to send ${email.email_type} to ${email.customer_email}:`,
            result.error
          )
          await supabase
            .from('email_queue')
            .update({
              status: 'failed',
              subject: finalSubject,
              html_content: finalHtml,
            })
            .eq('id', email.id)
          failed++
        }
      } catch (err) {
        console.error(`[ProcessEmails] ❌ Error processing email ${email.id}:`, err)
        try {
          await supabase.from('email_queue').update({ status: 'failed' }).eq('id', email.id)
        } catch (updateError) {
          console.error(`[ProcessEmails] ❌ Failed to update status:`, updateError)
        }
        failed++
      }
    }

    console.log(`[ProcessEmails] ✅ Complete: ${processed} sent, ${failed} failed`)

    return NextResponse.json({
      message: `Processed ${processed} emails, ${failed} failed`,
      processed,
      failed,
      total: processed + failed,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[ProcessEmails] ❌ Critical error:', error)
    return NextResponse.json(
      {
        error: 'Failed to process email queue',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}
