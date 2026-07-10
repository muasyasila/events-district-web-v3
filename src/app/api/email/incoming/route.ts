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
    
    // Extract fields
    const from = emailData.from || body.from
    const to = Array.isArray(emailData.to) ? emailData.to.join(', ') : (emailData.to || body.to)
    const subject = emailData.subject || body.subject || '(No Subject)'
    
    // ─── IMPORTANT: Handle attachments ───
    const attachments = emailData.attachments || []
    let attachmentHtml = ''
    
    if (attachments.length > 0) {
      attachmentHtml = `<p><strong>📎 Attachments (${attachments.length}):</strong></p><ul>`
      attachments.forEach((att: any) => {
        attachmentHtml += `<li>${att.filename || 'attachment'} (${Math.round((att.size || 0) / 1024)} KB)</li>`
      })
      attachmentHtml += `</ul>`
      
      // Try to get content from attachments (if it's a text/XML file)
      attachments.forEach((att: any) => {
        if (att.content_type === 'text/plain' || att.content_type === 'text/xml') {
          const content = att.content || ''
          if (content) {
            attachmentHtml += `<pre style="background: #f5f5f5; padding: 10px; border-radius: 8px; overflow-x: auto; font-size: 12px; max-height: 400px;">${content.substring(0, 5000)}${content.length > 5000 ? '... (truncated)' : ''}</pre>`
          }
        }
      })
    }
    
    // ─── Get content from multiple sources ───
    let htmlContent = emailData.html || body.html || ''
    let textContent = emailData.text || body.text || ''
    let rawContent = emailData.raw_html || emailData.raw_text || ''
    
    // If no html/text content, use attachment content
    if (!htmlContent && !textContent && !rawContent && attachments.length > 0) {
      // Try to get content from the first text attachment
      const textAttachment = attachments.find((att: any) => 
        att.content_type === 'text/plain' || att.content_type === 'text/xml'
      )
      if (textAttachment && textAttachment.content) {
        htmlContent = `<pre style="background: #f5f5f5; padding: 10px; border-radius: 8px; overflow-x: auto; font-size: 12px;">${textAttachment.content}</pre>`
        textContent = textAttachment.content
      }
    }
    
    // ─── Build full HTML content ───
    let fullHtml = htmlContent || ''
    
    // If we have attachment info, add it
    if (attachments.length > 0) {
      fullHtml += attachmentHtml
    }
    
    // If no content at all, show a message
    if (!fullHtml && !textContent) {
      fullHtml = '<p><em>No content available. This email may contain only attachments.</em></p>'
      textContent = 'No content available. This email may contain only attachments.'
    }

    const headers = emailData.headers || body.headers || {}
    const email_id = emailData.email_id || emailData.id || body.id
    const created_at = emailData.created_at || body.created_at || new Date().toISOString()

    console.log('[Incoming Email] 📧 From:', from)
    console.log('[Incoming Email] 📧 To:', to)
    console.log('[Incoming Email] 📧 Subject:', subject)
    console.log('[Incoming Email] 📧 Attachments:', attachments.length)

    // ─── 2. Validate required fields ───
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
        html_content: fullHtml || htmlContent || '',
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

    // ─── 4. Forward to admin (optional) ───
    if (process.env.NEXT_PUBLIC_ADMIN_EMAIL) {
      try {
        const adminHtml = `
          <h1>📧 New Email Received</h1>
          <p><strong>From:</strong> ${from}</p>
          <p><strong>To:</strong> ${to}</p>
          <p><strong>Subject:</strong> ${subject || '(No Subject)'}</p>
          <p><strong>Attachments:</strong> ${attachments.length}</p>
          <hr>
          <div>${fullHtml || textContent || 'No content'}</div>
          <hr>
          <p style="font-size: 12px; color: #999;">
            View in admin: <a href="${process.env.NEXT_PUBLIC_BASE_URL}/admin/emails">Admin Dashboard</a>
          </p>
        `

        await sendEmail(
          process.env.NEXT_PUBLIC_ADMIN_EMAIL,
          `📧 New Email: ${subject || 'No Subject'}`,
          adminHtml
        )
        console.log('[Incoming Email] ✅ Admin notification sent')
      } catch (err) {
        console.error('[Incoming Email] ⚠️ Admin notification failed:', err)
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Email received and processed',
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