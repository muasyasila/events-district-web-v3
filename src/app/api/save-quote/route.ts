// src/app/api/save-quote/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { getQuoteReadyEmail } from '@/lib/emailTemplates'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import type { QuoteRow } from '@/types/quote'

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
      expires_at,
    } = body

    // ─── Validate required fields ──────────────────────────────────────────
    if (!token || !customer_email || !guest_count || !items_snapshot || !total_price) {
      return NextResponse.json(
        {
          error: 'Missing required fields',
        },
        { status: 400 }
      )
    }

    // ─── Validate email ──────────────────────────────────────────────────────
    if (!customer_email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const emailValidation = validateAndFormatEmail(customer_email)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      return NextResponse.json(
        {
          error: emailValidation.error || 'Invalid email address',
          field: 'email',
        },
        { status: 400 }
      )
    }

    // Use the formatted email - now guaranteed to be defined
    const formattedEmail = emailValidation.formattedEmail

    // ─── 1. Insert quote into database ──────────────────────────────────────
    // Via a SECURITY DEFINER RPC — anon has no direct grant on `quotes`,
    // by design, so quote creation goes through this one narrow door.
    const { data: rpcData, error } = await supabase
      .rpc('create_quote', {
        p_data: {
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
          expires_at: expires_at || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        },
      })
      .single()

    if (error) {
      console.error('[SaveQuote] Supabase insert error:', error)
      return NextResponse.json({ error: 'Failed to save your quote' }, { status: 500 })
    }

    const data = rpcData as QuoteRow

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
          expiresAt: data.expires_at,
        })

        // Send immediately
        const result = await sendEmail(data.customer_email, emailContent.subject, emailContent.html)

        if (result.success) {
          console.log(`[SaveQuote] ✅ Quote ready email sent to ${data.customer_email}`)
        } else {
          console.error(`[SaveQuote] ❌ Failed to send quote ready email:`, result.error)
        }
      } catch (emailError) {
        console.error('[SaveQuote] ❌ Email error:', emailError)
      }

      // ─── 3. Schedule the remaining emails (Day 3, 7, 9, 12, 14, 15) ──────
      await scheduleFutureQuoteEmails(
        data.token,
        data.customer_email,
        data.customer_name || '',
        data.expires_at
      )
    }

    return NextResponse.json({ success: true, quote: data })
  } catch (error) {
    console.error('[SaveQuote] API error:', error)
    return NextResponse.json({ error: 'Failed to save your quote' }, { status: 500 })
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
    const daysUntilExpiry = Math.ceil(
      (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )

    // Only schedule if quote is valid for 15+ days
    if (daysUntilExpiry < 15) {
      console.log(`[SaveQuote] Quote expires in ${daysUntilExpiry} days - skipping future emails`)
      return
    }

    const emailTypes = [
      { type: 'check_in', days: 3 },
      { type: 'halfway_reminder', days: 7 },
      { type: 'nudge', days: 9 },
      { type: 'reminder', days: 12 },
      { type: 'final_warning', days: 14 },
      { type: 'expired', days: 15 },
    ]

    for (const { type, days } of emailTypes) {
      const date = new Date(now)
      date.setDate(date.getDate() + days)

      await queueEmail({
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: type,
        scheduled_for: date.toISOString(),
      })
    }

    console.log(`[SaveQuote] ✅ Scheduled 6 future emails for ${customerEmail}`)
  } catch (error) {
    console.error('[SaveQuote] Error scheduling future emails:', error)
  }
}

// ─── Helper: Queue email (for future emails) ────────────────────────────────
async function queueEmail(emailData: {
  quote_token: string
  customer_email: string
  customer_name: string
  email_type: string
  scheduled_for: string
}) {
  // No `.select()` after insert: the anon role's SELECT policy on this table
  // is admin-gated, so reading the just-inserted row back would fail RLS even
  // though the INSERT itself is allowed, and the caller doesn't need it back.
  try {
    const { error } = await supabase.from('email_queue').insert([
      {
        quote_token: emailData.quote_token,
        customer_email: emailData.customer_email,
        customer_name: emailData.customer_name || 'there',
        email_type: emailData.email_type,
        scheduled_for: emailData.scheduled_for,
        status: 'pending',
      },
    ])

    if (error) {
      console.error('[SaveQuote] Error queueing email:', error)
      return null
    }

    console.log(`[SaveQuote] ✅ Queued ${emailData.email_type} for ${emailData.customer_email}`)
    return null
  } catch (error) {
    console.error('[SaveQuote] Error:', error)
    return null
  }
}
