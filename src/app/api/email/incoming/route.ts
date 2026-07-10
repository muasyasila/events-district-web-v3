// src/app/api/email/incoming/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { sendEmail } from '@/lib/emailSender'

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
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      }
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
    const body = await request.json()
    
    console.log('[Incoming Email] 📥 Received webhook:', JSON.stringify(body, null, 2))

    // ─── Extract from webhook ───
    const emailData = body.data || body
    const from = emailData.from || body.from || 'unknown'
    const to = Array.isArray(emailData.to) ? emailData.to.join(', ') : (emailData.to || body.to || 'unknown')
    const subject = emailData.subject || body.subject || '(No Subject)'
    const email_id = emailData.email_id || emailData.id || body.id
    const created_at = emailData.created_at || body.created_at || new Date().toISOString()
    const attachments = emailData.attachments || []

    let htmlContent = ''
    let textContent = ''

    // ─── If we have an email_id, fetch the full content ───
    if (email_id) {
      console.log('[Incoming Email] 📧 Fetching content for email_id:', email_id)
      const emailContent = await fetchEmailContent(email_id)
      
      if (emailContent) {
        htmlContent = emailContent.html || emailContent.body_html || ''
        textContent = emailContent.text || emailContent.body_text || ''
        console.log('[Incoming Email] 📝 Fetched HTML length:', htmlContent.length)
        console.log('[Incoming Email] 📝 Fetched Text length:', textContent.length)
      }
    }

    // ─── If no content from API, try webhook fields ───
    if (!htmlContent && !textContent) {
      htmlContent = emailData.html || body.html || ''
      textContent = emailData.text || body.text || ''
      
      // Try other possible field names
      if (!htmlContent) {
        htmlContent = emailData.body_html || emailData.content || emailData.raw_html || ''
      }
      if (!textContent) {
        textContent = emailData.body_text || emailData.plain_text || emailData.raw_text || ''
      }
    }

    // ─── Handle attachments ───
    let attachmentHtml = ''
    if (attachments.length > 0) {
      attachmentHtml = `<p><strong>📎 Attachments (${attachments.length}):</strong></p><ul>`
      attachments.forEach((att: any) => {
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

    console.log('[Incoming Email] 📝 Final HTML length:', fullHtml.length)

    // ─── Save to database ───
    const { data, error } = await supabase
      .from('incoming_emails')
      .insert([{
        from_email: from,
        to_email: to,
        subject: subject || '(No Subject)',
        html_content: fullHtml,
        text_content: textContent || '',
        headers: {},
        resend_email_id: email_id,
        received_at: created_at || new Date().toISOString(),
        status: 'new'
      }])
      .select()
      .single()

    if (error) {
      console.error('[Incoming Email] ❌ Database error:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 200 })
    }

    console.log('[Incoming Email] ✅ Saved to database ID:', data.id)

    // ─── Forward to Gmail with FULL content ───
    try {
      const forwardHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f5f0; }
            .container { background: #fff; border-radius: 16px; padding: 30px; border: 1px solid rgba(212,175,55,0.15); }
            .header { border-bottom: 2px solid #D4AF37; padding-bottom: 15px; margin-bottom: 20px; }
            .header h1 { color: #D4AF37; font-size: 18px; margin: 0; }
            .meta { background: #f8f6f3; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #D4AF37; }
            .meta p { margin: 5px 0; font-size: 14px; }
            .content { padding: 15px 0; }
            .content p { line-height: 1.6; }
            .footer { text-align: center; padding: 15px 0 0; border-top: 1px solid #eee; font-size: 12px; color: #999; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📧 New Email from ${from}</h1>
            </div>
            
            <div class="meta">
              <p><strong>From:</strong> ${from}</p>
              <p><strong>To:</strong> ${to}</p>
              <p><strong>Subject:</strong> ${subject}</p>
              <p><strong>Received:</strong> ${new Date(created_at).toLocaleString()}</p>
              ${attachments.length > 0 ? `<p><strong>Attachments:</strong> ${attachments.map((a: any) => a.filename).join(', ')}</p>` : ''}
            </div>
            
            <div class="content">
              ${fullHtml}
            </div>
            
            <div class="footer">
              <p>📬 This email was forwarded from hello@eventsdistrict.co.ke</p>
              <p><a href="${process.env.NEXT_PUBLIC_BASE_URL}/admin" style="color: #D4AF37;">View in Admin Dashboard</a></p>
            </div>
          </div>
        </body>
        </html>
      `

      await sendEmail(
        'curtissila4@gmail.com',
        `📧 ${subject}`,
        forwardHtml
      )
      console.log('[Incoming Email] ✅ Forwarded to Gmail')
    } catch (forwardError) {
      console.error('[Incoming Email] ⚠️ Forward error:', forwardError)
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Email processed',
      id: data?.id 
    })

  } catch (error) {
    console.error('[Incoming Email] ❌ Error:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 200 })
  }
}