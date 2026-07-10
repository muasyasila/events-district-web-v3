// src/app/api/email/incoming/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { sendEmail } from '@/lib/emailSender'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    console.log('[Incoming Email] 📥 Received:', JSON.stringify(body, null, 2))

    // ─── 1. Extract email data from Resend webhook ───
    const emailData = body.data || body
    
    const from = emailData.from || body.from
    const to = Array.isArray(emailData.to) ? emailData.to.join(', ') : (emailData.to || body.to)
    const subject = emailData.subject || body.subject || '(No Subject)'
    
    // ─── Get content ───
    let htmlContent = emailData.html || body.html || ''
    let textContent = emailData.text || body.text || ''
    
    // ─── Handle attachments ───
    const attachments = emailData.attachments || []
    let attachmentHtml = ''
    
    if (attachments.length > 0) {
      attachmentHtml = `<p><strong>📎 Attachments (${attachments.length}):</strong></p><ul>`
      attachments.forEach((att: any) => {
        attachmentHtml += `<li>${att.filename || 'attachment'} (${Math.round((att.size || 0) / 1024)} KB)</li>`
      })
      attachmentHtml += `</ul>`
    }
    
    // ─── Build full content ───
    let fullHtml = htmlContent || textContent || ''
    if (attachmentHtml) {
      fullHtml += attachmentHtml
    }
    if (!fullHtml) {
      fullHtml = '<p><em>No content available.</em></p>'
    }

    const headers = emailData.headers || body.headers || {}
    const email_id = emailData.email_id || emailData.id || body.id
    const created_at = emailData.created_at || body.created_at || new Date().toISOString()

    // ─── 2. Validate ───
    if (!from || !to) {
      console.error('[Incoming Email] ❌ Missing from or to fields')
      return NextResponse.json({ 
        success: false, 
        error: 'Missing from or to fields' 
      }, { status: 200 })
    }

    // ─── 3. Save to database ───
    const { data, error } = await supabase
      .from('incoming_emails')
      .insert([{
        from_email: from,
        to_email: to,
        subject: subject || '(No Subject)',
        html_content: fullHtml,
        text_content: textContent || '',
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

    // ─── 4. ⭐ FORWARD TO GMAIL ⭐ ───
    try {
      // Build the forwarded email
      const forwardSubject = `📧 ${subject}`
      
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

      // Forward to your personal email
      await sendEmail(
        'curtissila4@gmail.com', // ← YOUR PERSONAL EMAIL
        forwardSubject,
        forwardHtml
      )
      console.log('[Incoming Email] ✅ Forwarded to curtissila4@gmail.com')

    } catch (forwardError) {
      console.error('[Incoming Email] ⚠️ Forward error:', forwardError)
      // Don't fail the whole process if forwarding fails
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Email received, saved, and forwarded',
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