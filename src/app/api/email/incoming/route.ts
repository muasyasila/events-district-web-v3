// src/app/api/email/incoming/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { sendEmail } from '@/lib/emailSender'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    console.log('[Incoming Email] 📥 Received:', body)

    // ─── 1. Extract email data from Resend webhook ───
    const { 
      from, 
      to, 
      subject, 
      html, 
      text, 
      headers,
      email_id,
      created_at 
    } = body

    // ─── 2. Save to database ───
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
      // Still return 200 so Resend doesn't retry
      return NextResponse.json({ success: false, error: error.message }, { status: 200 })
    }

    console.log('[Incoming Email] ✅ Saved to database:', data.id)

    // ─── 3. Forward to admin (optional) ───
    // This sends a copy to your personal email so you see it immediately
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
    // Return 200 so Resend doesn't retry
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 200 })
  }
}