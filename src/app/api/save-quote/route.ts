// src/app/api/save-quote/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail, sendAdminNotification } from '@/lib/emailSender'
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

      // ─── 2b. Notify admin of the new quote ─────────────────────────────
      try {
        await sendAdminNotification({
          customer_name: data.customer_name || undefined,
          customer_email: data.customer_email,
          total_price: data.total_price,
          quote_type: quote_type || 'build_your_own',
          token: data.token,
        })
        console.log('[SaveQuote] ✅ Admin notification sent')
      } catch (adminError) {
        console.error('[SaveQuote] ❌ Failed to send admin notification:', adminError)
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

    const rows = emailTypes.map(({ type, days }) => {
      const date = new Date(now)
      date.setDate(date.getDate() + days)
      return {
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: type,
        scheduled_for: date.toISOString(),
      }
    })

    // A direct anon insert into email_queue is rejected by RLS (42501)
    // regardless of row shape — goes through a SECURITY DEFINER RPC instead,
    // same pattern as create_quote / subscribe_to_newsletter / the newsletter
    // pipeline's queue_newsletter_emails.
    const { error } = await supabase.rpc('queue_quote_drip_emails', { p_rows: rows })

    if (error) {
      console.error('[SaveQuote] Error queueing drip emails:', error)
      return
    }

    console.log(`[SaveQuote] ✅ Scheduled 6 future emails for ${customerEmail}`)
  } catch (error) {
    console.error('[SaveQuote] Error scheduling future emails:', error)
  }
}
