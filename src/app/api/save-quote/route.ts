// src/app/api/save-quote/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { getQuoteReadyEmail } from '@/lib/emailTemplates'
import { validateAndFormatEmail } from '@/lib/emailValidation'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    const { 
      token, 
      customer_name, 
      customer_email, 
      customer_phone,
      service_id,
      package_id,
      quote_type,
      guest_count,
      items_snapshot,
      total_price,
      expires_at
    } = body
    
    // Validate required fields
    if (!token || !customer_email || !guest_count || !items_snapshot || !total_price) {
      return NextResponse.json({ 
        error: 'Missing required fields' 
      }, { status: 400 })
    }
    
    // ─── Validate email ──────────────────────────────────────────────────────────
    if (!customer_email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const emailValidation = validateAndFormatEmail(customer_email)
    if (!emailValidation.valid) {
      return NextResponse.json({ 
        error: emailValidation.error,
        field: 'email'
      }, { status: 400 })
    }

    // Use the formatted email
    const formattedEmail = emailValidation.formattedEmail
    
    // ─── 1. Insert quote into database ──────────────────────────────────────
    const { data, error } = await supabase
      .from('quotes')
      .insert([{
        token,
        customer_name: customer_name || null,
        customer_email: formattedEmail,
        customer_phone: customer_phone || null,
        service_id: service_id || 1,
        package_id: package_id || null,
        quote_type: quote_type || 'build_your_own',
        guest_count,
        items_snapshot,
        total_price,
        setup_type: body.setup_type || 'theater', 
        status: 'active',
        viewed_count: 0,
        pdf_downloaded: false,
        expires_at: expires_at || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      console.error('Supabase insert error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    
    // ─── 2. 🚀 SEND QUOTE READY EMAIL IMMEDIATELY ──────────────────────────
    if (data) {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
        const privateLink = `${baseUrl}/quote/build/${data.token}`
        
        // Generate the email content
        const emailContent = getQuoteReadyEmail({
          customerName: data.customer_name || 'there',
          quoteTotal: data.total_price || 0,
          privateLink: privateLink,
          quoteToken: data.token,
          expiresAt: data.expires_at
        })
        
        // Send immediately
        const result = await sendEmail(
          data.customer_email,
          emailContent.subject,
          emailContent.html
        )
        
        if (result.success) {
          console.log(`[SaveQuote] ✅ Quote ready email sent to ${data.customer_email}`)
        } else {
          console.error(`[SaveQuote] ❌ Failed to send quote ready email:`, result.error)
        }
      } catch (emailError) {
        console.error('[SaveQuote] ❌ Email error:', emailError)
      }

      // ─── 3. Schedule the remaining emails (Day 3, 7, 9, 12, 14, 15) ──────
      // This function schedules the future emails (not quote_ready)
      await scheduleFutureQuoteEmails(
        data.token,
        data.customer_email,
        data.customer_name || '',
        data.expires_at
      )
    }
    
    return NextResponse.json({ success: true, quote: data })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// ─── Helper: Schedule only future emails (not quote_ready) ──────────────────
async function scheduleFutureQuoteEmails(
  quoteToken: string,
  customerEmail: string,
  customerName: string,
  expiresAt: string
) {
  try {
    const now = new Date()
    const expiryDate = new Date(expiresAt)
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    // Only schedule if quote is valid for 15+ days
    if (daysUntilExpiry < 15) {
      console.log(`[SaveQuote] Quote expires in ${daysUntilExpiry} days - skipping future emails`)
      return
    }

    // ─── Day 3: Midpoint Check-In ──────────────────────────────────────────
    const checkInDate = new Date(now)
    checkInDate.setDate(checkInDate.getDate() + 3)
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'check_in',
      scheduled_for: checkInDate.toISOString()
    })

    // ─── Day 7: Halfway Mark ──────────────────────────────────────────────
    const halfwayDate = new Date(now)
    halfwayDate.setDate(halfwayDate.getDate() + 7)
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'halfway_reminder',
      scheduled_for: halfwayDate.toISOString()
    })

    // ─── Day 9: Quick Nudge ───────────────────────────────────────────────
    const nudgeDate = new Date(now)
    nudgeDate.setDate(nudgeDate.getDate() + 9)
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'nudge',
      scheduled_for: nudgeDate.toISOString()
    })

    // ─── Day 12: Reminder ──────────────────────────────────────────────────
    const reminderDate = new Date(now)
    reminderDate.setDate(reminderDate.getDate() + 12)
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'reminder',
      scheduled_for: reminderDate.toISOString()
    })

    // ─── Day 14: Final Call ───────────────────────────────────────────────
    const finalDate = new Date(now)
    finalDate.setDate(finalDate.getDate() + 14)
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'final_warning',
      scheduled_for: finalDate.toISOString()
    })

    // ─── Day 15: Expired ──────────────────────────────────────────────────
    const expiredDate = new Date(now)
    expiredDate.setDate(expiredDate.getDate() + 15)
    await queueEmail({
      quote_token: quoteToken,
      customer_email: customerEmail,
      customer_name: customerName || 'there',
      email_type: 'expired',
      scheduled_for: expiredDate.toISOString()
    })

    console.log(`[SaveQuote] ✅ Scheduled 6 future emails for ${customerEmail}`)
  } catch (error) {
    console.error('[SaveQuote] Error scheduling future emails:', error)
  }
}

// ─── Helper: Queue email (for future emails) ────────────────────────────────
async function queueEmail(emailData: any) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .insert([{
        quote_token: emailData.quote_token,
        customer_email: emailData.customer_email,
        customer_name: emailData.customer_name || 'there',
        email_type: emailData.email_type,
        scheduled_for: emailData.scheduled_for,
        status: 'pending'
      }])
      .select()
      .single()
    
    if (error) {
      console.error('[SaveQuote] Error queueing email:', error)
      return null
    }
    
    return data
  } catch (error) {
    console.error('[SaveQuote] Error:', error)
    return null
  }
}