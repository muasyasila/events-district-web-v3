// src/app/api/email/send-direct/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate } from '@/lib/emailStyles'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { requireAdmin } from '@/lib/adminAuth'
import { generateUnsubscribeToken } from '@/lib/unsubscribeToken'
import type { PlaceholderData } from '@/types/quote'

// ─── Helper: Replace all placeholders ─────────────────────────────────────
function replaceAllPlaceholders(html: string, data: PlaceholderData): string {
  const now = new Date()
  return html
    .replace(/\{\{name\}\}/g, data.name || 'there')
    .replace(/\{\{email\}\}/g, data.email || '')
    .replace(/\{\{total\}\}/g, data.total?.toLocaleString() || '0')
    .replace(/\{\{link\}\}/g, data.link || 'https://eventsdistrict.co.ke')
    .replace(
      /\{\{expires_at\}\}/g,
      data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : 'N/A'
    )
    .replace(/\{\{timestamp\}\}/g, now.toLocaleString())
    .replace(/\{\{date\}\}/g, now.toLocaleDateString())
    .replace(/\{\{time\}\}/g, now.toLocaleTimeString())
    .replace(/\{\{year\}\}/g, now.getFullYear().toString())
    .replace(/\{\{site_name\}\}/g, 'Events District')
    .replace(/\{\{site_url\}\}/g, 'https://eventsdistrict.co.ke')
    .replace(/\{\{support_email\}\}/g, 'hello@eventsdistrict.co.ke')
    .replace(/\{\{phone\}\}/g, '+254 768 842 000')
    .replace(/\{\{whatsapp\}\}/g, '+254 768 842 000')
    .replace(/\{\{quote_token\}\}/g, data.quoteToken || '')
    .replace(
      /\{\{unsubscribe_link\}\}/g,
      (() => {
        const recipient = data.email || ''
        return recipient
          ? `https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${recipient}&token=${generateUnsubscribeToken(recipient)}`
          : 'https://eventsdistrict.co.ke'
      })()
    )
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const { to, subject, html, schedule, name } = await request.json()

    if (!to || !subject || !html) {
      return NextResponse.json(
        {
          error: 'Missing required fields: to, subject, html',
        },
        { status: 400 }
      )
    }

    // ─── Validate email ──────────────────────────────────────────────────────────
    const emailValidation = validateAndFormatEmail(to)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      return NextResponse.json(
        {
          error: emailValidation.error || 'Invalid email address',
          field: 'email',
        },
        { status: 400 }
      )
    }

    const formattedEmail = emailValidation.formattedEmail

    // ─── Build data object for placeholders ──────────────────────────────
    const data = {
      name: name || 'there',
      email: formattedEmail,
      total: 0,
      link: 'https://eventsdistrict.co.ke',
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      quoteToken: '',
    }

    // ─── Process HTML: Replace all placeholders ────────────────────────────
    const processedHtml = replaceAllPlaceholders(html, data)
    const processedSubject = replaceAllPlaceholders(subject, data)

    // ─── If scheduled, add to queue ─────────────────────────────────────────
    if (schedule && new Date(schedule) > new Date()) {
      const scheduleDate = new Date(schedule)
      const scheduledForISO = scheduleDate.toISOString()

      console.log(
        `[SendDirect] 📅 Scheduling email for ${scheduledForISO} (local: ${schedule}) to ${formattedEmail}`
      )

      const { data: queueData, error: queueError } = await supabase
        .from('email_queue')
        .insert({
          customer_email: formattedEmail,
          customer_name: name || 'Specific Recipient',
          email_type: 'direct',
          scheduled_for: scheduledForISO,
          status: 'pending',
          subject: processedSubject,
          html_content: processedHtml,
        })
        .select()
        .single()

      if (queueError) {
        console.error('[SendDirect] ❌ Queue insert error:', queueError)
        return NextResponse.json(
          {
            success: false,
            error: 'Failed to schedule email',
          },
          { status: 500 }
        )
      }

      console.log(`[SendDirect] ✅ Email scheduled with ID: ${queueData.id}`)

      return NextResponse.json({
        success: true,
        message: 'Email scheduled successfully',
        recipient: formattedEmail,
        scheduled_for: schedule,
        queueId: queueData.id,
      })
    }

    // ─── Send immediately ──────────────────────────────────────────────────
    console.log(`[SendDirect] 📧 Sending immediately to ${formattedEmail}`)

    // Wrap the email in the unified template
    const wrappedHtml = wrapInEmailTemplate(processedHtml, processedSubject)

    const result = await sendEmail(formattedEmail, processedSubject, wrappedHtml)

    if (!result.success) {
      console.error('[SendDirect] ❌ Send error:', result.error)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to send email',
        },
        { status: 500 }
      )
    }

    // ─── Log to queue history ──────────────────────────────────────────────
    await supabase.from('email_queue').insert({
      customer_email: formattedEmail,
      customer_name: name || 'Specific Recipient',
      email_type: 'direct',
      scheduled_for: new Date().toISOString(),
      status: 'sent',
      sent_at: new Date().toISOString(),
      subject: processedSubject,
      html_content: processedHtml,
    })

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully',
      recipient: formattedEmail,
      data: result.data,
    })
  } catch (error) {
    console.error('[SendDirect] ❌ Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send email',
      },
      { status: 500 }
    )
  }
}
