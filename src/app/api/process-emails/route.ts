// src/app/api/process-emails/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { getDefaultCcRecipients, sendEmail } from '@/lib/emailSender'
import {
  getQuoteReadyEmail,
  getCheckInEmail,
  getHalfwayReminderEmail,
  getNudgeEmail,
  getReminderEmail,
  getFinalWarningEmail,
  getExpiredEmail,
} from '@/lib/emailTemplates'
import { replaceAllPlaceholders } from '@/lib/emailPlaceholders'
import { isWithinEmailSendingWindow } from '@/lib/emailSendingWindow'
import {
  enqueueCampaignSend,
  finalizeCampaignIfComplete,
  recordCampaignRecipientResult,
} from '@/lib/newsletterCampaigns'
import type { QueuedEmail } from '@/lib/emailQueue'
import type { QuoteRow } from '@/types/quote'

// Picks up any newsletter campaign whose scheduled_for has arrived and turns
// it into per-subscriber email_queue rows - this is what makes "Schedule"
// actually fire, using the same cron tick that already drains the queue
// below (no separate cron job needed).
async function promoteDueScheduledCampaigns(): Promise<void> {
  const { data: dueCampaigns, error } = await supabase
    .from('newsletter_campaigns')
    .select('id')
    .eq('status', 'scheduled')
    .lte('scheduled_for', new Date().toISOString())

  if (error) {
    console.error('[ProcessEmails] ❌ Error fetching due scheduled campaigns:', error)
    return
  }

  for (const campaign of (dueCampaigns as { id: number }[] | null) || []) {
    console.log(`[ProcessEmails] 📅 Promoting scheduled campaign ${campaign.id}`)
    const result = await enqueueCampaignSend(campaign.id)
    if (!result.success) {
      console.error(`[ProcessEmails] ❌ Failed to promote campaign ${campaign.id}:`, result.error)
    }
  }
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

    await promoteDueScheduledCampaigns()

    // ─── 1. Get pending emails that are due ────────────────────────────────
    // A plain SELECT here runs as anon and gets silently filtered to zero
    // rows by RLS (no error - that's what made this look like "there's
    // nothing to process" rather than "this query is blocked"). Same for
    // the status-update calls below. get_due_pending_emails/
    // update_email_queue_status are SECURITY DEFINER RPCs for that reason.
    const { data: pendingEmailsData, error } = await supabase.rpc('get_due_pending_emails', {
      p_limit: 20,
    })

    if (error) {
      console.error('[ProcessEmails] ❌ Error fetching pending emails:', error)
      return NextResponse.json({ error: 'Failed to fetch pending emails' }, { status: 500 })
    }

    const pendingEmails = (pendingEmailsData || []) as QueuedEmail[]

    if (pendingEmails.length === 0) {
      console.log('[ProcessEmails] 📭 No pending emails to process')
      return NextResponse.json({
        message: 'No pending emails to process',
        processed: 0,
        deferred: 0,
        failed: 0,
        total: 0,
        timestamp: new Date().toISOString(),
      })
    }

    console.log(`[ProcessEmails] 📧 Found ${pendingEmails.length} pending emails`)

    let processed = 0
    let deferred = 0
    let failed = 0

    // ─── 2. Process each email ────────────────────────────────────────────────
    for (const email of pendingEmails) {
      if (email.email_type !== 'quote_ready' && !isWithinEmailSendingWindow(new Date())) {
        deferred++
        continue
      }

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
            await supabase.rpc('update_email_queue_status', { p_id: email.id, p_status: 'failed' })
            failed++
            continue
        }

        // ─── Check if content was generated ────────────────────────────────
        if (!emailContent || !emailContent.subject || !emailContent.html) {
          console.error(`[ProcessEmails] ❌ Invalid email content for ${email.email_type}`)
          await supabase.rpc('update_email_queue_status', {
            p_id: email.id,
            p_status: 'failed',
            p_subject: emailContent?.subject || null,
            p_html_content: emailContent?.html || null,
          })
          failed++
          if (email.email_type === 'newsletter' && email.campaign_id && email.subscriber_id) {
            await recordCampaignRecipientResult(email.campaign_id, email.subscriber_id, 'failed')
            await finalizeCampaignIfComplete(email.campaign_id)
          }
          continue
        }

        // ─── Newsletter/direct emails are already fully rendered when queued;
        // everything else still needs placeholder substitution ────────────
        const needsPlaceholders = email.email_type !== 'newsletter' && email.email_type !== 'direct'
        const finalSubject = needsPlaceholders
          ? replaceAllPlaceholders(emailContent.subject, templateData)
          : emailContent.subject
        const finalHtml = needsPlaceholders
          ? replaceAllPlaceholders(emailContent.html, templateData)
          : emailContent.html

        if (email.email_type !== 'quote_ready' && !isWithinEmailSendingWindow(new Date())) {
          deferred++
          continue
        }

        // ─── Send email ────────────────────────────────────────────────────────
        console.log(`[ProcessEmails] 📧 Sending to ${email.customer_email}...`)
        console.log(`[ProcessEmails] 📧 Subject: ${finalSubject}`)
        console.log(`[ProcessEmails] 📧 HTML length: ${finalHtml.length}`)

        const { data: isStillDue, error: queueStatusError } = await supabase.rpc(
          'is_due_pending_email_queue_row',
          { p_id: email.id }
        )
        if (queueStatusError) {
          console.error(
            `[ProcessEmails] ❌ Unable to recheck queue status for email ${email.id}:`,
            queueStatusError
          )
          deferred++
          continue
        }
        if (isStillDue !== true) {
          deferred++
          continue
        }

        if (email.quote_token) {
          const { data: currentQuoteData, error: currentQuoteError } = await supabase
            .rpc('get_quote_by_token', { p_token: email.quote_token })
            .single()

          if (currentQuoteError) {
            console.error(
              `[ProcessEmails] ❌ Unable to recheck quote automation for email ${email.id}:`,
              currentQuoteError
            )
            deferred++
            continue
          }

          const currentQuote = currentQuoteData as QuoteRow
          if (currentQuote.automation_status && currentQuote.automation_status !== 'active') {
            const queueStatus = currentQuote.automation_status === 'paused' ? 'paused' : 'cancelled'
            const { error: statusError } = await supabase.rpc('update_email_queue_status', {
              p_id: email.id,
              p_status: queueStatus,
            })
            if (statusError) {
              console.error(
                `[ProcessEmails] ❌ Unable to defer email ${email.id} after quote automation changed:`,
                statusError
              )
            }
            deferred++
            continue
          }
        }

        const result = await sendEmail(email.customer_email, finalSubject, finalHtml)

        if (result.success) {
          await supabase.rpc('update_email_queue_status', {
            p_id: email.id,
            p_status: 'sent',
            p_subject: finalSubject,
            p_html_content: finalHtml,
          })
          if (!email.message_id) {
            await supabase.rpc('record_outbound_email_message', {
              p_client_id: email.client_id || null,
              p_quote_id: email.quote_id || null,
              p_email_queue_id: email.id || null,
              p_customer_email: email.customer_email,
              p_cc_emails: getDefaultCcRecipients(email.customer_email),
              p_subject: finalSubject,
              p_html_body: finalHtml,
              p_text_body: null,
              p_status: 'sent',
              p_provider_message_id: result.data?.id || null,
              p_sent_at: new Date().toISOString(),
            })
          }
          processed++
          console.log(`[ProcessEmails] ✅ Sent ${email.email_type} to ${email.customer_email}`)

          if (email.email_type === 'newsletter' && email.campaign_id && email.subscriber_id) {
            await recordCampaignRecipientResult(email.campaign_id, email.subscriber_id, 'sent')
            await finalizeCampaignIfComplete(email.campaign_id)
          }
        } else {
          console.error(
            `[ProcessEmails] ❌ Failed to send ${email.email_type} to ${email.customer_email}:`,
            result.error
          )
          await supabase.rpc('update_email_queue_status', {
            p_id: email.id,
            p_status: 'failed',
            p_subject: finalSubject,
            p_html_content: finalHtml,
          })
          if (!email.message_id) {
            await supabase.rpc('record_outbound_email_message', {
              p_client_id: email.client_id || null,
              p_quote_id: email.quote_id || null,
              p_email_queue_id: email.id || null,
              p_customer_email: email.customer_email,
              p_cc_emails: getDefaultCcRecipients(email.customer_email),
              p_subject: finalSubject,
              p_html_body: finalHtml,
              p_text_body: null,
              p_status: 'failed',
              p_sent_at: null,
            })
          }
          failed++

          if (email.email_type === 'newsletter' && email.campaign_id && email.subscriber_id) {
            await recordCampaignRecipientResult(email.campaign_id, email.subscriber_id, 'failed')
            await finalizeCampaignIfComplete(email.campaign_id)
          }
        }
      } catch (err) {
        console.error(`[ProcessEmails] ❌ Error processing email ${email.id}:`, err)
        try {
          await supabase.rpc('update_email_queue_status', { p_id: email.id, p_status: 'failed' })
          if (email.email_type === 'newsletter' && email.campaign_id && email.subscriber_id) {
            await recordCampaignRecipientResult(email.campaign_id, email.subscriber_id, 'failed')
            await finalizeCampaignIfComplete(email.campaign_id)
          }
        } catch (updateError) {
          console.error(`[ProcessEmails] ❌ Failed to update status:`, updateError)
        }
        failed++
      }
    }

    console.log(
      `[ProcessEmails] ✅ Complete: ${processed} sent, ${deferred} deferred, ${failed} failed`
    )

    return NextResponse.json({
      message: `Processed ${processed} emails, ${deferred} deferred, ${failed} failed`,
      processed,
      deferred,
      failed,
      total: processed + deferred + failed,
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
