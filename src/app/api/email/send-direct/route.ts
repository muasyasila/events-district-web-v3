// src/app/api/email/send-direct/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { getDefaultCcRecipients, sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate } from '@/lib/emailStyles'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { requireAdmin } from '@/lib/adminAuth'
import { replaceAllPlaceholders } from '@/lib/emailPlaceholders'
import { validateText } from '@/lib/security'

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const { to, subject, html, schedule, name } = await request.json()
    const safeSubject = validateText(subject, 200)
    const safeHtml = validateText(html, 100_000)
    const safeName = validateText(name, 120) || 'there'

    if (!to || !safeSubject || !safeHtml) {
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
      name: safeName,
      email: formattedEmail,
      total: 0,
      link: 'https://eventsdistrict.co.ke',
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      quoteToken: '',
    }

    // ─── Process HTML: Replace all placeholders ────────────────────────────
    const processedHtml = replaceAllPlaceholders(safeHtml, data)
    const processedSubject = replaceAllPlaceholders(safeSubject, data)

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
          customer_name: safeName,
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

      await supabase.rpc('record_outbound_email_message', {
        p_client_id: null,
        p_quote_id: null,
        p_email_queue_id: queueData.id,
        p_customer_email: formattedEmail,
        p_cc_emails: getDefaultCcRecipients(formattedEmail),
        p_subject: processedSubject,
        p_html_body: processedHtml,
        p_text_body: null,
        p_status: 'queued',
      })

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
    const { data: queueData } = await supabase
      .from('email_queue')
      .insert({
        customer_email: formattedEmail,
        customer_name: safeName,
        email_type: 'direct',
        scheduled_for: new Date().toISOString(),
        status: 'sent',
        sent_at: new Date().toISOString(),
        subject: processedSubject,
        html_content: processedHtml,
      })
      .select('id')
      .single()

    await supabase.rpc('record_outbound_email_message', {
      p_client_id: null,
      p_quote_id: null,
      p_email_queue_id: queueData?.id || null,
      p_customer_email: formattedEmail,
      p_cc_emails: getDefaultCcRecipients(formattedEmail),
      p_subject: processedSubject,
      p_html_body: wrappedHtml,
      p_text_body: null,
      p_status: 'sent',
      p_sent_at: new Date().toISOString(),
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
