// src/app/api/consultation/request/route.ts

import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { supabase } from '@/lib/supabase'
import { wrapInEmailTemplate, brand, formatCurrency } from '@/lib/emailStyles'
import { validateAndFormatEmail } from '@/lib/emailValidation'

export async function POST(request: Request) {
  try {
    const { name, email, phone, tier, tierLabel, total, guests, setup, message, source } =
      await request.json()

    // ─── Validate required fields ──────────────────────────────────────────────
    if (!name || !email || !tier) {
      return NextResponse.json(
        {
          error: 'Missing required fields: name, email, and tier are required',
        },
        { status: 400 }
      )
    }

    // ─── Validate email ──────────────────────────────────────────────────────────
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

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
    const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke'

    // ─── 1. Save consultation request to database ──────────────────────────────
    try {
      const { data: consultation, error: dbError } = await supabase
        .from('consultation_requests')
        .insert([
          {
            name: name.trim(),
            email: formattedEmail,
            phone: phone?.trim() || null,
            tier: tier,
            tier_label: tierLabel,
            total: total || 0,
            guests: guests || 0,
            setup: setup || 'theater',
            message: message?.trim() || null,
            source: source || 'wedding_quote_engine',
            status: 'new',
          },
        ])
        .select()
        .single()

      if (dbError) {
        console.error('[Consultation] ❌ Database insert error:', dbError)
        return NextResponse.json(
          { error: 'Failed to save your consultation request' },
          { status: 500 }
        )
      } else {
        console.log('[Consultation] ✅ Consultation request saved to database:', consultation.id)
      }
    } catch (dbError) {
      console.error('[Consultation] ❌ Database error:', dbError)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    // ─── 2. Send confirmation email to client ──────────────────────────────────
    try {
      const clientContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${name},</h2>
        <p>Thank you for requesting a consultation with <strong>Events District</strong>!</p>
        <p>We've received your request and will contact you within <strong>24 hours</strong> to schedule your consultation.</p>

        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
          <p style="margin: 0; color: #888; font-size: 14px;">Your Request Details</p>
          <p style="margin: 8px 0;"><strong>Package:</strong> ${tierLabel}</p>
          <p style="margin: 8px 0;"><strong>Total:</strong> <span style="color: ${brand.gold}; font-size: 24px; font-weight: 700;">${formatCurrency(total || 0)}</span></p>
          <p style="margin: 8px 0;"><strong>Guests:</strong> ${guests}</p>
          <p style="margin: 8px 0;"><strong>Setup:</strong> ${setup}</p>
          ${message ? `<p style="margin: 8px 0;"><strong>Message:</strong> ${message}</p>` : ''}
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <a href="${baseUrl}" class="button">Visit Our Website</a>
        </div>

        <p style="font-size: 14px; color: #666;">In the meantime, feel free to browse our portfolio for inspiration.</p>
      `

      const clientSubject = `Consultation Request Received - ${tierLabel} Package`
      const clientHtml = wrapInEmailTemplate(clientContent, clientSubject)

      await sendEmail(formattedEmail, clientSubject, clientHtml)
      console.log('[Consultation] ✅ Client confirmation sent to:', formattedEmail)
    } catch (clientError) {
      console.error('[Consultation] ❌ Failed to send client confirmation:', clientError)
      // Don't fail the request if client email fails
    }

    // ─── 3. Send admin notification ────────────────────────────────────────────
    try {
      const adminContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New Consultation Request</h2>

        <h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Client Information</h3>
        <div style="background: #fff8e1; border-radius: 8px; padding: 15px; border-left: 4px solid ${brand.gold};">
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${formattedEmail}</p>
          <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
        </div>

        <h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Package Details</h3>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; border-left: 4px solid ${brand.gold};">
          <p><strong>Package:</strong> ${tierLabel}</p>
          <p><strong>Total:</strong> ${formatCurrency(total || 0)}</p>
          <p><strong>Guests:</strong> ${guests}</p>
          <p><strong>Setup:</strong> ${setup}</p>
          ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <a href="${baseUrl}/admin/dashboard" class="button">View in Admin Dashboard</a>
        </div>

        <p style="font-size: 12px; color: #888; text-align: center;">Request received at ${new Date().toLocaleString()}</p>
      `

      const adminSubject = `New Consultation Request: ${tierLabel} Package - ${name}`
      const adminHtml = wrapInEmailTemplate(adminContent, adminSubject)

      await sendEmail(adminEmail, adminSubject, adminHtml)
      console.log('[Consultation] ✅ Admin notification sent to:', adminEmail)
    } catch (adminError) {
      console.error('[Consultation] ❌ Failed to send admin notification:', adminError)
      // Don't fail the request if admin email fails
    }

    // ─── 4. Return success response ────────────────────────────────────────────
    return NextResponse.json({
      success: true,
      message: 'Consultation request sent successfully!',
      data: {
        name,
        email: formattedEmail,
        tier,
        tierLabel,
        total,
        guests,
        setup,
      },
    })
  } catch (error) {
    console.error('[Consultation] ❌ Error:', error)
    return NextResponse.json(
      {
        error: 'Failed to send consultation request',
      },
      { status: 500 }
    )
  }
}
