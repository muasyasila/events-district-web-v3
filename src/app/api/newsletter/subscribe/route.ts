// src/app/api/newsletter/subscribe/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate, brand } from '@/lib/emailStyles'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { generateUnsubscribeToken } from '@/lib/unsubscribeToken'
import { escapeHtml, getClientIp, isRateLimited, validateText } from '@/lib/security'

export async function POST(request: Request) {
  try {
    const { email, name, source } = await request.json()

    if (isRateLimited(`newsletter:${getClientIp(request)}`, 3, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

    const safeName = validateText(name, 120)
    const safeSource = validateText(source, 80)

    // ─── 1. Validate email ──────────────────────────────────────────────────
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // ─── Validate and format email ──────────────────────────────────────────
    const emailValidation = validateAndFormatEmail(email)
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

    // ─── 2. Look up / reactivate / insert — one privileged RPC call ─────────
    // Direct anon SELECT/INSERT/UPDATE on newsletter_subscribers isn't granted
    // by RLS (and opening SELECT to anon would let anyone enumerate the
    // subscriber list), so this whole check-then-write sequence runs inside a
    // SECURITY DEFINER function instead — same pattern as `create_quote`.
    const { data: rpcResult, error: rpcError } = await supabase.rpc('subscribe_to_newsletter', {
      p_email: formattedEmail,
      p_name: safeName,
      p_source: safeSource || 'website',
    })

    if (rpcError) {
      console.error('[NewsletterSubscribe] Subscribe RPC error:', rpcError)
      return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
    }

    const result = rpcResult as {
      status: 'already_subscribed' | 'resubscribed' | 'subscribed'
      id: number
    }

    if (result.status === 'already_subscribed') {
      return NextResponse.json({
        success: true,
        message: 'Already subscribed',
        alreadySubscribed: true,
      })
    }

    if (result.status === 'resubscribed') {
      return NextResponse.json({
        success: true,
        message: 'Re-subscribed successfully',
      })
    }

    const data = result

    // ─── 4. Send welcome email ─────────────────────────────────────────────
    try {
      const content = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${escapeHtml(safeName || 'there')}! 👋</h2>
        <p>Thank you for subscribing to the <strong>Events District Newsletter</strong>.</p>
        <p>You'll receive monthly inspiration, planning tips, and exclusive offers.</p>

        <div style="background: #f8f6f3; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; font-weight: 600;">What to expect:</p>
          <ul style="color: #555; padding-left: 20px;">
            <li>Monthly design inspiration</li>
            <li>Expert planning tips</li>
            <li>Exclusive subscriber-only offers</li>
            <li>Real event showcases</li>
          </ul>
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <a href="https://eventsdistrict.co.ke" class="button">Explore Events District</a>
        </div>

        <p style="font-size: 12px; color: #888; text-align: center;">
          <a href="https://eventsdistrict.co.ke/api/newsletter/unsubscribe?email=${formattedEmail}&token=${generateUnsubscribeToken(formattedEmail)}" style="color: #888;">Unsubscribe anytime</a>
        </p>
      `

      const subject = 'Welcome to Events District Newsletter!'
      const html = wrapInEmailTemplate(content, subject)

      await sendEmail(formattedEmail, subject, html)
    } catch (welcomeError) {
      console.error('Welcome email error:', welcomeError)
      // Don't fail the subscription if welcome email fails
    }

    // ─── 5. Notify admin of the new subscriber ─────────────────────────────
    try {
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke'
      const adminContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New Newsletter Subscriber</h2>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
          <p style="margin: 8px 0;"><strong>Name:</strong> ${escapeHtml(safeName || 'Not provided')}</p>
          <p style="margin: 8px 0;"><strong>Email:</strong> ${formattedEmail}</p>
          <p style="margin: 8px 0;"><strong>Source:</strong> ${escapeHtml(safeSource || 'website')}</p>
        </div>
      `
      const adminSubject = `New Newsletter Subscriber: ${formattedEmail}`
      const adminHtml = wrapInEmailTemplate(adminContent, adminSubject)

      await sendEmail(adminEmail, adminSubject, adminHtml)
    } catch (adminError) {
      console.error('[NewsletterSubscribe] ⚠️ Failed to send admin notification:', adminError)
    }

    return NextResponse.json({
      success: true,
      message: 'Subscribed successfully',
      data,
    })
  } catch (error) {
    console.error('[NewsletterSubscribe] Subscribe error:', error)
    return NextResponse.json(
      {
        error: 'Failed to subscribe',
      },
      { status: 500 }
    )
  }
}
