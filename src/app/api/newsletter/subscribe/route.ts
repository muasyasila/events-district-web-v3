// src/app/api/newsletter/subscribe/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate } from '@/lib/emailStyles'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { generateUnsubscribeToken } from '@/lib/unsubscribeToken'

export async function POST(request: Request) {
  try {
    const { email, name, source } = await request.json()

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

    // ─── 2. Check if already subscribed ─────────────────────────────────────
    const { data: existing, error: checkError } = await supabase
      .from('newsletter_subscribers')
      .select('id, status')
      .eq('email', formattedEmail)
      .single()

    if (existing) {
      if (existing.status === 'active') {
        return NextResponse.json({
          success: true,
          message: 'Already subscribed',
          alreadySubscribed: true,
        })
      } else {
        // Reactivate
        await supabase
          .from('newsletter_subscribers')
          .update({
            status: 'active',
            subscribed_at: new Date().toISOString(),
          })
          .eq('id', existing.id)

        return NextResponse.json({
          success: true,
          message: 'Re-subscribed successfully',
        })
      }
    }

    // ─── 3. Insert new subscriber ──────────────────────────────────────────
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .insert([
        {
          email: formattedEmail,
          name: name || null,
          source: source || 'website',
          status: 'active',
        },
      ])
      .select()
      .single()

    if (error) {
      console.error('[NewsletterSubscribe] Subscribe insert error:', error)
      return NextResponse.json({ error: 'Failed to subscribe' }, { status: 500 })
    }

    // ─── 4. Send welcome email ─────────────────────────────────────────────
    try {
      const content = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${name || 'there'}! 👋</h2>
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
