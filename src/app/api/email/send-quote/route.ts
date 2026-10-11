// src/app/api/email/send-quote/route.ts

import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { supabase } from '@/lib/supabase'
import { wrapInEmailTemplate, brand } from '@/lib/emailStyles'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { escapeHtml, getClientIp, isRateLimited, validateText } from '@/lib/security'
import { BUDGET_CONVERSATION_COPY } from '@/lib/quoteConversationCopy'

export async function POST(request: Request) {
  try {
    if (isRateLimited(`send-quote:${getClientIp(request)}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

    const body = await request.json()
    const to = body.to
    const name = validateText(body.name, 120) || 'there'
    const tier = validateText(body.tier, 40)
    const tierLabel = validateText(body.tierLabel, 120) || 'Selected'
    const setup = validateText(body.setup, 40) || 'theater'
    const guests = Number(body.guests)
    const total = Number(body.total)

    // ─── Validate required fields ──────────────────────────────────────────────
    if (
      !to ||
      !tier ||
      !Number.isFinite(guests) ||
      guests < 1 ||
      guests > 500 ||
      !Number.isFinite(total) ||
      total < 0
    ) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // ─── Validate email ──────────────────────────────────────────────────────────
    const emailValidation = validateAndFormatEmail(to)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      return NextResponse.json(
        {
          error: emailValidation.error || 'Invalid email address',
          field: 'email',
        },
        { status: 400 }
      )
    }

    const formattedEmail = emailValidation.formattedEmail
    const displayName = name
    const safeName = escapeHtml(displayName)
    const safeTierLabel = escapeHtml(tierLabel)
    const safeSetup = escapeHtml(setup)
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'

    // ─── Build email content using unified styles ─────────────────────────────
    const content = `
      <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${safeName},</h2>
      <p style="font-size: 16px; color: #555;">Here is your ${safeTierLabel} wedding package quote.</p>

      <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
        <p style="margin: 0; color: #888; font-size: 14px;">Package Details</p>
        <p style="margin: 8px 0;"><strong>Package:</strong> ${safeTierLabel}</p>
        <p style="margin: 8px 0;"><strong>Total:</strong> <span style="color: ${brand.gold}; font-size: 24px; font-weight: 700;">KES ${total.toLocaleString()}</span></p>
        <p style="margin: 8px 0;"><strong>Guests:</strong> ${guests}</p>
        <p style="margin: 8px 0;"><strong>Setup:</strong> ${safeSetup}</p>
      </div>
      <p style="font-size: 15px; color: #555; line-height: 1.7;">
        ${BUDGET_CONVERSATION_COPY}
      </p>

      <div style="text-align: center; margin: 25px 0;">
        <a href="${baseUrl}/contact?tier=${encodeURIComponent(tier)}&guests=${guests}&setup=${encodeURIComponent(setup)}" class="button">
          Book a Consultation
        </a>
      </div>

      <p style="font-size: 12px; color: #888; text-align: center;">This quote is valid for 15 days. Prices subject to change.</p>
    `

    const subject = `Your ${tierLabel} Wedding Package - KES ${total.toLocaleString()}`
    const html = wrapInEmailTemplate(content, subject)

    // ─── Send the email ─────────────────────────────────────────────────────────
    const result = await sendEmail(formattedEmail, subject, html)

    if (!result.success) {
      console.error('[SendQuote] ❌ Failed to send quote:', result.error)
      return NextResponse.json({ error: 'Failed to send quote' }, { status: 500 })
    }

    // ─── Log the quote request in the database ────────────────────────────────
    try {
      const { error: logError } = await supabase.from('quote_requests').insert([
        {
          email: formattedEmail,
          name: displayName,
          tier: tier,
          tier_label: tierLabel,
          total: total,
          guests: guests,
          setup: setup,
          source: 'email_quote',
          status: 'sent',
        },
      ])

      if (logError) {
        console.error('[SendQuote] ⚠️ Failed to log quote request:', logError)
      } else {
        console.log('[SendQuote] ✅ Quote request logged successfully')
      }
    } catch (logError) {
      console.error('[SendQuote] ⚠️ Error logging quote request:', logError)
    }

    // ─── Send admin notification ──────────────────────────────────────────────
    try {
      const adminSubject = `Quote Request: ${tierLabel} Package - ${displayName}`
      const adminContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New Quote Request</h2>
        <p><strong>Customer:</strong> ${safeName}</p>
        <p><strong>Email:</strong> ${escapeHtml(formattedEmail)}</p>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
          <p><strong>Package:</strong> ${safeTierLabel}</p>
          <p><strong>Total:</strong> KES ${total.toLocaleString()}</p>
          <p><strong>Guests:</strong> ${guests}</p>
          <p><strong>Setup:</strong> ${setup}</p>
        </div>
        <p style="text-align: center; margin: 25px 0;">
          <a href="${baseUrl}/admin/dashboard" class="button">View in Admin</a>
        </p>
      `

      const adminHtml = wrapInEmailTemplate(adminContent, 'New Quote Request')

      await sendEmail(
        process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke',
        adminSubject,
        adminHtml
      )
      console.log('[SendQuote] ✅ Admin notification sent')
    } catch (adminError) {
      console.error('[SendQuote] ⚠️ Failed to send admin notification:', adminError)
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      message: 'Quote sent successfully!',
    })
  } catch (error) {
    console.error('[SendQuote] ❌ Error:', error)
    return NextResponse.json(
      {
        error: 'Failed to send quote',
      },
      { status: 500 }
    )
  }
}
