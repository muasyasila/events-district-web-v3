// src/app/api/newsletter/send/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { requireAdmin } from '@/lib/adminAuth'
import { generateUnsubscribeToken } from '@/lib/unsubscribeToken'
import type { PlaceholderData } from '@/types/quote'

// Configuration
const BATCH_SIZE = 10 // Reduced for better reliability
const DELAY_MS = 2000 // Increased delay
const MAX_RETRIES = 3

// ─── Helper: Replace ALL placeholders ─────────────────────────────────────
function replaceAllPlaceholders(html: string, data: PlaceholderData): string {
  const now = new Date()

  // Log what we're replacing for debugging
  console.log('[Placeholder] Replacing for:', data.name || data.customerName || 'unknown')

  const result = html
    // User placeholders
    .replace(/\{\{name\}\}/g, data.name || data.customerName || data.customer_name || 'there')
    .replace(/\{\{email\}\}/g, data.email || data.customerEmail || data.customer_email || '')

    // Quote placeholders
    .replace(
      /\{\{total\}\}/g,
      data.total?.toLocaleString() ||
        data.quoteTotal?.toLocaleString() ||
        data.total_price?.toLocaleString() ||
        '0'
    )
    .replace(/\{\{link\}\}/g, data.link || data.privateLink || 'https://eventsdistrict.co.ke')
    .replace(
      /\{\{expires_at\}\}/g,
      data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : 'N/A'
    )
    .replace(/\{\{quote_token\}\}/g, data.quoteToken || data.token || '')

    // Timestamp placeholders
    .replace(/\{\{timestamp\}\}/g, now.toLocaleString())
    .replace(/\{\{date\}\}/g, now.toLocaleDateString())
    .replace(/\{\{time\}\}/g, now.toLocaleTimeString())
    .replace(/\{\{year\}\}/g, now.getFullYear().toString())

    // Site placeholders
    .replace(/\{\{site_name\}\}/g, 'Events District')
    .replace(/\{\{site_url\}\}/g, 'https://eventsdistrict.co.ke')
    .replace(/\{\{support_email\}\}/g, 'hello@eventsdistrict.co.ke')
    .replace(/\{\{phone\}\}/g, '+254 768 842 000')
    .replace(/\{\{whatsapp\}\}/g, '+254 768 842 000')

    // Unsubscribe link
    .replace(
      /\{\{unsubscribe_link\}\}/g,
      (() => {
        const recipient = data.email || data.customerEmail || data.customer_email || ''
        return recipient
          ? `https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${recipient}&token=${generateUnsubscribeToken(recipient)}`
          : 'https://eventsdistrict.co.ke'
      })()
    )

  // Log first few characters to verify replacement
  console.log('[Placeholder] Result preview:', result.substring(0, 200))

  return result
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const { campaignId } = await request.json()

    if (!campaignId) {
      return NextResponse.json({ error: 'Campaign ID required' }, { status: 400 })
    }

    // ─── 1. Get campaign details ──────────────────────────────────────────────
    const { data: campaign, error: campaignError } = await supabase
      .from('newsletter_campaigns')
      .select('*')
      .eq('id', campaignId)
      .single()

    if (campaignError) {
      console.error('[NewsletterSend] Campaign fetch error:', campaignError)
      return NextResponse.json({ error: 'Failed to load campaign' }, { status: 500 })
    }

    if (campaign.status === 'sent') {
      return NextResponse.json(
        {
          error: 'Campaign already sent',
          sentCount: campaign.sent_count,
        },
        { status: 400 }
      )
    }

    // ─── 2. Get active subscribers ────────────────────────────────────────────
    const { data: subscribers, error: subsError } = await supabase
      .from('newsletter_subscribers')
      .select('id, email, name')
      .eq('status', 'active')

    if (subsError) {
      console.error('[NewsletterSend] Subscriber fetch error:', subsError)
      return NextResponse.json({ error: 'Failed to load subscribers' }, { status: 500 })
    }

    if (!subscribers || subscribers.length === 0) {
      return NextResponse.json({ error: 'No active subscribers' }, { status: 400 })
    }

    console.log(
      `[Newsletter] 📧 Found ${subscribers.length} subscribers for campaign: ${campaign.name}`
    )

    // ─── 3. Update campaign status ──────────────────────────────────────────
    await supabase
      .from('newsletter_campaigns')
      .update({
        status: 'sending',
        updated_at: new Date().toISOString(),
      })
      .eq('id', campaignId)

    // ─── 4. Send emails ──────────────────────────────────────────────────────
    let sentCount = 0
    let failedCount = 0
    const errors: Array<{ email: string; error: string }> = []

    // Process each subscriber individually for better reliability
    for (let i = 0; i < subscribers.length; i++) {
      const subscriber = subscribers[i]

      try {
        console.log(
          `[Newsletter] 📧 Processing ${i + 1}/${subscribers.length}: ${subscriber.email}`
        )

        // Build data object for placeholders
        const data = {
          name: subscriber.name || 'there',
          email: subscriber.email,
          total: 0,
          link: 'https://eventsdistrict.co.ke',
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          quoteToken: '',
          token: '',
        }

        // Replace ALL placeholders
        const html = replaceAllPlaceholders(campaign.html_content, data)
        const subject = replaceAllPlaceholders(campaign.subject, data)

        // Send email
        const result = await sendEmail(subscriber.email, subject, html)

        if (result.success) {
          sentCount++
          await supabase.from('campaign_recipients').insert([
            {
              campaign_id: campaignId,
              subscriber_id: subscriber.id,
              status: 'sent',
              sent_at: new Date().toISOString(),
            },
          ])

          console.log(`[Newsletter] ✅ Sent to ${subscriber.email}`)
        } else {
          failedCount++
          const sendErrorMessage =
            typeof result.error === 'string' ? result.error : result.error?.message
          errors.push({ email: subscriber.email, error: sendErrorMessage || 'Send failed' })
          await supabase.from('campaign_recipients').insert([
            {
              campaign_id: campaignId,
              subscriber_id: subscriber.id,
              status: 'bounced',
            },
          ])
          console.log(`[Newsletter] ❌ Failed: ${subscriber.email}`)
        }
      } catch (err) {
        failedCount++
        errors.push({
          email: subscriber.email,
          error: err instanceof Error ? err.message : 'Unknown error',
        })
        console.log(`[Newsletter] ❌ Error: ${subscriber.email}`, err)
      }

      // Small delay between emails to avoid rate limits
      if (i < subscribers.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 500))
      }

      // Update progress every 10 emails
      if (i % 10 === 0 || i === subscribers.length - 1) {
        await supabase
          .from('newsletter_campaigns')
          .update({
            sent_count: sentCount,
            updated_at: new Date().toISOString(),
          })
          .eq('id', campaignId)
      }
    }

    // ─── 5. Update campaign status ──────────────────────────────────────────
    const finalStatus = failedCount > 0 ? 'sent_with_errors' : 'sent'

    await supabase
      .from('newsletter_campaigns')
      .update({
        status: finalStatus,
        sent_count: sentCount,
        sent_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', campaignId)

    console.log(`[Newsletter] ✅ Complete: ${sentCount} sent, ${failedCount} failed`)

    return NextResponse.json({
      success: true,
      campaignId,
      campaignName: campaign.name,
      sentCount,
      failedCount,
      totalSubscribers: subscribers.length,
      successRate: Math.round((sentCount / subscribers.length) * 100),
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
      status: finalStatus,
    })
  } catch (error) {
    console.error('[NewsletterSend] Newsletter send error:', error)
    return NextResponse.json(
      {
        error: 'Failed to send newsletter',
      },
      { status: 500 }
    )
  }
}
