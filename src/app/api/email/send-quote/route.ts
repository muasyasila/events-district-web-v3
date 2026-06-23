// src/app/api/email/send-quote/route.ts

import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
  try {
    const { to, name, tier, tierLabel, total, guests, setup } = await request.json()

    // ─── Validate required fields ──────────────────────────────────────────────
    if (!to || !tier) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const displayName = name || 'there'
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'

    const subject = `✨ Your ${tierLabel} Wedding Package - KES ${total.toLocaleString()}`

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Your Wedding Package Quote</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f5f0; }
          .container { background: #fff; border-radius: 16px; padding: 30px; border: 1px solid rgba(212,175,55,0.15); }
          .header { text-align: center; border-bottom: 2px solid #D4AF37; padding-bottom: 20px; }
          .header h1 { color: #D4AF37; font-size: 24px; }
          .price { font-size: 32px; font-weight: 700; color: #D4AF37; }
          .details { background: #f8f6f3; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #D4AF37; }
          .button { display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%); color: #000; padding: 12px 32px; border-radius: 50px; text-decoration: none; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✨ Events District</h1>
          </div>
          <h2>Hi ${displayName},</h2>
          <p>Here's your <strong>${tierLabel}</strong> wedding package quote:</p>
          <div class="details">
            <p><strong>Package:</strong> ${tierLabel}</p>
            <p><strong>Total:</strong> <span class="price">KES ${total.toLocaleString()}</span></p>
            <p><strong>Guests:</strong> ${guests}</p>
            <p><strong>Setup:</strong> ${setup}</p>
          </div>
          <p style="text-align: center; margin: 20px 0;">
            <a href="${baseUrl}/contact?tier=${tier}&guests=${guests}&setup=${setup}" class="button">
              📅 Book Consultation
            </a>
          </p>
          <p style="font-size: 12px; color: #999; text-align: center;">
            This quote is valid for 15 days. Prices subject to change.
          </p>
        </div>
      </body>
      </html>
    `

    // ─── Send the email ─────────────────────────────────────────────────────────
    const result = await sendEmail(to, subject, html)

    if (!result.success) {
      console.error('[SendQuote] ❌ Failed to send quote:', result.error)
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    // ─── Log the quote request in the database ────────────────────────────────
    try {
      const { error: logError } = await supabase
        .from('quote_requests')
        .insert([{
          email: to,
          name: displayName,
          tier: tier,
          tier_label: tierLabel,
          total: total,
          guests: guests,
          setup: setup,
          source: 'email_quote',
          status: 'sent'
        }])

      if (logError) {
        console.error('[SendQuote] ⚠️ Failed to log quote request:', logError)
        // Don't fail the request if logging fails
      } else {
        console.log('[SendQuote] ✅ Quote request logged successfully')
      }
    } catch (logError) {
      console.error('[SendQuote] ⚠️ Error logging quote request:', logError)
    }

    // ─── Also send a notification to the admin ────────────────────────────────
    try {
      const adminSubject = `📧 Quote Request: ${tierLabel} Package - ${displayName}`
      const adminHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Quote Request Notification</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
            .container { background: #fff; border-radius: 16px; padding: 30px; border: 1px solid #D4AF37; }
            .header { text-align: center; border-bottom: 2px solid #D4AF37; padding-bottom: 20px; }
            .header h1 { color: #D4AF37; }
            .details { background: #f8f6f3; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #D4AF37; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📧 Quote Request</h1>
            </div>
            <h2>New Quote Request</h2>
            <p><strong>Customer:</strong> ${displayName}</p>
            <p><strong>Email:</strong> ${to}</p>
            <div class="details">
              <p><strong>Package:</strong> ${tierLabel}</p>
              <p><strong>Total:</strong> KES ${total.toLocaleString()}</p>
              <p><strong>Guests:</strong> ${guests}</p>
              <p><strong>Setup:</strong> ${setup}</p>
            </div>
            <p><a href="${baseUrl}/admin/dashboard" style="color: #D4AF37;">View in Admin →</a></p>
          </div>
        </body>
        </html>
      `

      await sendEmail(
        process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke',
        adminSubject,
        adminHtml
      )
      console.log('[SendQuote] ✅ Admin notification sent')
    } catch (adminError) {
      console.error('[SendQuote] ⚠️ Failed to send admin notification:', adminError)
      // Don't fail the request if admin notification fails
    }

    return NextResponse.json({ 
      success: true, 
      data: result.data,
      message: 'Quote sent successfully!'
    })

  } catch (error) {
    console.error('[SendQuote] ❌ Error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Failed to send quote' 
    }, { status: 500 })
  }
}