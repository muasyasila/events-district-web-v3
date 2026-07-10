// src/app/api/email/incoming/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { sendEmail } from '@/lib/emailSender'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    console.log('[Incoming Email] 📥 Received:', JSON.stringify(body, null, 2))

    // ─── 1. Extract email data from Resend webhook ───
    // The email is inside the 'data' field
    const emailData = body.data || body
    
    // Extract fields from emailData
    const from = emailData.from || body.from
    const to = Array.isArray(emailData.to) ? emailData.to.join(', ') : (emailData.to || body.to)
    const subject = emailData.subject || body.subject || '(No Subject)'
    const html = emailData.html || body.html || ''
    const text = emailData.text || body.text || ''
    const headers = emailData.headers || body.headers || {}
    const email_id = emailData.email_id || emailData.id || body.id
    const created_at = emailData.created_at || body.created_at || new Date().toISOString()

    console.log('[Incoming Email] 📧 From:', from)
    console.log('[Incoming Email] 📧 To:', to)
    console.log('[Incoming Email] 📧 Subject:', subject)
    console.log('[Incoming Email] 📧 Email ID:', email_id)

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
        html_content: html || '',
        text_content: text || '',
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
          <hr>
          <div>${html || text || 'No content'}</div>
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