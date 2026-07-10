// src/app/api/email/incoming/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { sendEmail } from '@/lib/emailSender'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    // ─── LOG EVERYTHING TO SEE WHAT'S AVAILABLE ───
    console.log('[Incoming Email] 📥 FULL BODY:', JSON.stringify(body, null, 2))
    console.log('[Incoming Email] 📥 Body keys:', Object.keys(body))
    
    const emailData = body.data || body
    console.log('[Incoming Email] 📥 EmailData keys:', Object.keys(emailData))

    // ─── Extract ALL possible content fields ───
    const from = emailData.from || body.from || 'unknown'
    const to = Array.isArray(emailData.to) ? emailData.to.join(', ') : (emailData.to || body.to || 'unknown')
    const subject = emailData.subject || body.subject || '(No Subject)'
    
    // ─── TRY ALL POSSIBLE CONTENT FIELDS ───
    const html = emailData.html || body.html || ''
    const text = emailData.text || body.text || ''
    const rawHtml = emailData.raw_html || body.raw_html || ''
    const rawText = emailData.raw_text || body.raw_text || ''
    const content = emailData.content || body.content || ''
    const bodyHtml = emailData.body_html || body.body_html || ''
    const bodyText = emailData.body_text || body.body_text || ''
    const plainText = emailData.plain_text || body.plain_text || ''
    const message = emailData.message || body.message || ''
    
    // ─── Also check nested fields ───
    let deepHtml = ''
    let deepText = ''
    
    if (emailData.content && typeof emailData.content === 'object') {
      deepHtml = emailData.content.html || ''
      deepText = emailData.content.text || ''
    }
    
    if (emailData.body && typeof emailData.body === 'object') {
      deepHtml = deepHtml || emailData.body.html || ''
      deepText = deepText || emailData.body.text || ''
    }

    // ─── ASSEMBLE THE BEST CONTENT ───
    let bestHtml = html || rawHtml || bodyHtml || deepHtml || content || message || ''
    let bestText = text || rawText || bodyText || plainText || deepText || content || message || ''

    // If we have HTML but it's escaped, unescape it
    if (bestHtml && bestHtml.includes('&lt;')) {
      bestHtml = bestHtml.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    }

    console.log('[Incoming Email] 📝 HTML length:', bestHtml.length)
    console.log('[Including first 200 chars:', bestHtml.substring(0, 200))

    // ─── Also handle attachments ───
    const attachments = emailData.attachments || []
    let attachmentHtml = ''
    
    if (attachments.length > 0) {
      attachmentHtml = `<p><strong>📎 Attachments (${attachments.length}):</strong></p><ul>`
      attachments.forEach((att: any) => {
        attachmentHtml += `<li>${att.filename || 'attachment'} (${Math.round((att.size || 0) / 1024)} KB)</li>`
      })
      attachmentHtml += `</ul>`
    }

    // ─── Build final HTML ───
    let fullHtml = bestHtml || bestText || ''
    if (attachmentHtml) {
      fullHtml += attachmentHtml
    }
    if (!fullHtml) {
      fullHtml = '<p><em>No content available.</em></p>'
    }

    const headers = emailData.headers || body.headers || {}
    const email_id = emailData.email_id || emailData.id || body.id
    const created_at = emailData.created_at || body.created_at || new Date().toISOString()

    // ─── Save to database ───
    const { data, error } = await supabase
      .from('incoming_emails')
      .insert([{
        from_email: from,
        to_email: to,
        subject: subject || '(No Subject)',
        html_content: fullHtml,
        text_content: bestText || '',
        headers: headers || {},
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
      console.log('[Incoming Email] ✅ Forwarded to Gmail with content')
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