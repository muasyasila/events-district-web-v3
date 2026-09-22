// src/app/api/email/incoming/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate, brand } from '@/lib/emailStyles'
import { Webhook } from 'svix'
import { escapeHtml } from '@/lib/security'

// Resend inbound-webhook attachment entry - only filename/size are read here.
interface ResendAttachment {
  filename?: string
  size?: number
}

// ─── Helper: Fetch email content from Resend ───
async function fetchEmailContent(emailId: string) {
  try {
    const resendApiKey = process.env.RESEND_API_KEY

    if (!resendApiKey) {
      console.error('[Incoming Email] ❌ No Resend API key found')
      return null
    }

    // Don't fetch if running in build mode (preview)
    if (process.env.NODE_ENV === 'production' && !process.env.VERCEL_ENV) {
      console.log('[Incoming Email] ⏭️ Skipping API fetch during build')
      return null
    }

    const response = await fetch(`https://api.resend.com/emails/${emailId}`, {
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      console.error('[Incoming Email] ❌ Failed to fetch email:', response.status)
      return null
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.error('[Incoming Email] ❌ Error fetching email:', error)
    return null
  }
}

export async function POST(request: Request) {
  try {
    const webhookSecret = process.env.RESEND_WEBHOOK_SECRET
    if (!webhookSecret) {
      return NextResponse.json({ error: 'Webhook is not configured' }, { status: 503 })
    }

    const rawBody = await request.text()
    if (rawBody.length > 512 * 1024) {
      return NextResponse.json({ error: 'Webhook payload too large' }, { status: 413 })
    }

    let body: Record<string, unknown>
    try {
      body = new Webhook(webhookSecret).verify(
        rawBody,
        Object.fromEntries(request.headers.entries())
      ) as unknown as Record<string, unknown>
    } catch {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 })
    }

    const webhookId = request.headers.get('svix-id')

    console.log('[Incoming Email] Received verified webhook')

    // ─── Extract from webhook ───
    const emailData = (body.data as Record<string, unknown> | undefined) || body
    const asString = (value: unknown, fallback: string) =>
      typeof value === 'string' ? value : fallback
    const from = asString(emailData.from || body.from, 'unknown')
    const to = Array.isArray(emailData.to)
      ? emailData.to.join(', ')
      : asString(emailData.to || body.to, 'unknown')
    const subject = asString(emailData.subject || body.subject, '(No Subject)')
    const email_id = asString(emailData.email_id || emailData.id || body.id, '')
    const created_at = asString(emailData.created_at || body.created_at, new Date().toISOString())
    const inReplyTo = asString(emailData.in_reply_to || emailData.inReplyTo, '')
    const attachments = Array.isArray(emailData.attachments)
      ? (emailData.attachments as ResendAttachment[])
      : []

    let htmlContent = ''
    let textContent = ''

    // ─── If we have an email_id, fetch the full content ───
    if (email_id && /^[0-9a-f-]{20,100}$/i.test(email_id)) {
      console.log('[Incoming Email] 📧 Fetching content for email_id:', email_id)
      const emailContent = await fetchEmailContent(email_id)

      if (emailContent) {
        htmlContent = asString(emailContent.html || emailContent.body_html, '')
        textContent = asString(emailContent.text || emailContent.body_text, '')
        console.log('[Incoming Email] 📝 Fetched HTML length:', htmlContent.length)
        console.log('[Incoming Email] 📝 Fetched Text length:', textContent.length)
      }
    }

    // ─── If no content from API, try webhook fields ───
    if (!htmlContent && !textContent) {
      htmlContent = asString(emailData.html || body.html, '')
      textContent = asString(emailData.text || body.text, '')

      if (!htmlContent) {
        htmlContent = asString(emailData.body_html || emailData.content || emailData.raw_html, '')
      }
      if (!textContent) {
        textContent = asString(
          emailData.body_text || emailData.plain_text || emailData.raw_text,
          ''
        )
      }
    }

    // ─── Handle attachments ───
    let attachmentHtml = ''
    if (attachments.length > 0) {
      attachmentHtml = `<p><strong>Attachments (${attachments.length}):</strong></p><ul style="color: #555;">`
      attachments.forEach((att: ResendAttachment) => {
        attachmentHtml += `<li>${att.filename || 'attachment'} (${Math.round((att.size || 0) / 1024)} KB)</li>`
      })
      attachmentHtml += `</ul>`
    }

    // ─── Build final content ───
    let fullHtml = htmlContent || textContent || ''
    if (attachmentHtml) {
      fullHtml += attachmentHtml
    }
    if (!fullHtml) {
      fullHtml = '<p><em>No content available.</em></p>'
    }

    // Inbound content is untrusted. Store and forward it as escaped text so a
    // spoofed or compromised sender cannot inject HTML into admin email/views.
    fullHtml = `<pre style="white-space: pre-wrap; font-family: inherit;">${escapeHtml(fullHtml)}</pre>`

    console.log('[Incoming Email] 📝 Final HTML length:', fullHtml.length)

    // ─── Save to database ───
    const { data: ingestion, error } = await supabase.rpc('ingest_incoming_email', {
      p_from_email: from,
      p_to_email: to,
      p_subject: subject || '(No Subject)',
      p_html_body: fullHtml,
      p_text_body: textContent || '',
      p_received_at: created_at || new Date().toISOString(),
      p_provider_message_id: email_id || null,
      p_webhook_event_id: webhookId || null,
      p_in_reply_to: inReplyTo || null,
      p_raw_event: body,
    })

    if (error) {
      console.error('[Incoming Email] ❌ Database error:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to save incoming email' },
        { status: 200 }
      )
    }

    console.log('[Incoming Email] ✅ Saved to database ID:', ingestion?.id)

    // ─── Forward to Gmail with FULL content ───
    try {
      const forwardContent = `
        <h2 style="font-size: 20px; font-weight: 300; margin: 0 0 15px 0;">New Email from ${from}</h2>

        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 15px 0; border-left: 4px solid ${brand.gold};">
          <p style="margin: 5px 0;"><strong>From:</strong> ${from}</p>
          <p style="margin: 5px 0;"><strong>To:</strong> ${to}</p>
          <p style="margin: 5px 0;"><strong>Subject:</strong> ${subject}</p>
          <p style="margin: 5px 0;"><strong>Received:</strong> ${new Date(created_at).toLocaleString()}</p>
          ${attachments.length > 0 ? `<p style="margin: 5px 0;"><strong>Attachments:</strong> ${attachments.map((a: ResendAttachment) => a.filename).join(', ')}</p>` : ''}
        </div>

        <div style="padding: 15px 0;">
          ${fullHtml}
        </div>

        <p style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">
          📬 This email was forwarded from hello@eventsdistrict.co.ke
          <br>
          <a href="${process.env.NEXT_PUBLIC_BASE_URL}/admin" style="color: ${brand.gold}; text-decoration: none;">View in Admin Dashboard</a>
        </p>
      `

      const forwardSubject = `New Email: ${subject}`
      const forwardHtml = wrapInEmailTemplate(forwardContent, forwardSubject)

      await sendEmail('curtissila4@gmail.com', forwardSubject, forwardHtml)
      console.log('[Incoming Email] ✅ Forwarded to Gmail')
    } catch (forwardError) {
      console.error('[Incoming Email] ⚠️ Forward error:', forwardError)
    }

    return NextResponse.json({
      success: true,
      message: 'Email processed',
      id: ingestion?.id,
      duplicate: ingestion?.duplicate || false,
      conversationId: ingestion?.conversation_id || null,
    })
  } catch (error) {
    console.error('[Incoming Email] ❌ Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to process incoming email',
      },
      { status: 200 }
    )
  }
}
