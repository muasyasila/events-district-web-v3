// src/app/api/consultation/request/route.ts

import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
  try {
    const { 
      name, 
      email, 
      phone, 
      tier, 
      tierLabel, 
      total, 
      guests, 
      setup, 
      message,
      source 
    } = await request.json()

    // ─── Validate required fields ──────────────────────────────────────────────
    if (!name || !email || !tier) {
      return NextResponse.json({ 
        error: 'Missing required fields: name, email, and tier are required' 
      }, { status: 400 })
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
    const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke'

    // ─── 1. Save consultation request to database ──────────────────────────────
    try {
      const { data: consultation, error: dbError } = await supabase
        .from('consultation_requests')
        .insert([{
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone?.trim() || null,
          tier: tier,
          tier_label: tierLabel,
          total: total || 0,
          guests: guests || 0,
          setup: setup || 'theater',
          message: message?.trim() || null,
          source: source || 'wedding_quote_engine',
          status: 'new'
        }])
        .select()
        .single()

      if (dbError) {
        console.error('[Consultation] ❌ Database insert error:', dbError)
        return NextResponse.json({ error: dbError.message }, { status: 500 })
      } else {
        console.log('[Consultation] ✅ Consultation request saved to database:', consultation.id)
      }
    } catch (dbError) {
      console.error('[Consultation] ❌ Database error:', dbError)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    // ─── 2. Send confirmation email to client ──────────────────────────────────
    try {
      const clientSubject = `📋 Consultation Request Received - ${tierLabel} Package`
      const clientHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Consultation Request Received</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f5f0; }
            .container { background: #fff; border-radius: 16px; padding: 30px; border: 1px solid rgba(212,175,55,0.15); }
            .header { text-align: center; border-bottom: 2px solid #D4AF37; padding-bottom: 20px; }
            .header h1 { color: #D4AF37; font-size: 24px; }
            .details { background: #f8f6f3; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #D4AF37; }
            .price { font-size: 28px; font-weight: 700; color: #D4AF37; }
            .button { display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%); color: #000; padding: 12px 32px; border-radius: 50px; text-decoration: none; font-weight: bold; }
            .footer { text-align: center; padding: 20px 0; border-top: 1px solid #eee; font-size: 12px; color: #999; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✨ Events District</h1>
            </div>
            <h2>Hi ${name},</h2>
            <p>Thank you for requesting a consultation with <strong>Events District</strong>!</p>
            <p>We've received your request and will contact you within <strong>24 hours</strong> to schedule your consultation.</p>
            
            <div class="details">
              <p><strong>📋 Your Request Details:</strong></p>
              <p><strong>Package:</strong> ${tierLabel}</p>
              <p><strong>Total:</strong> <span class="price">KES ${total?.toLocaleString() || '0'}</span></p>
              <p><strong>Guests:</strong> ${guests}</p>
              <p><strong>Setup:</strong> ${setup}</p>
              ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
            </div>
            
            <p style="text-align: center; margin: 20px 0;">
              <a href="${baseUrl}" class="button">Visit Our Website</a>
            </p>
            
            <p style="font-size: 14px; color: #666;">In the meantime, feel free to browse our portfolio for inspiration.</p>
            
            <div class="footer">
              <p>© ${new Date().getFullYear()} Events District. All rights reserved.</p>
              <p><a href="${baseUrl}" style="color: #D4AF37; text-decoration: none;">${baseUrl.replace('https://', '')}</a></p>
            </div>
          </div>
        </body>
        </html>
      `

      await sendEmail(email, clientSubject, clientHtml)
      console.log('[Consultation] ✅ Client confirmation sent to:', email)

    } catch (clientError) {
      console.error('[Consultation] ❌ Failed to send client confirmation:', clientError)
      // Don't fail the request if client email fails
    }

    // ─── 3. Send admin notification ────────────────────────────────────────────
    try {
      const adminSubject = `📋 New Consultation Request: ${tierLabel} Package - ${name}`
      const adminHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>New Consultation Request</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
            .container { background: #fff; border-radius: 16px; padding: 30px; border: 1px solid #D4AF37; }
            .header { text-align: center; border-bottom: 2px solid #D4AF37; padding-bottom: 20px; }
            .header h1 { color: #D4AF37; }
            .details { background: #f8f6f3; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #D4AF37; }
            .highlight { background: #fff8e1; padding: 10px 15px; border-radius: 8px; border-left: 4px solid #D4AF37; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 New Consultation Request</h1>
            </div>
            
            <h2>Client Information</h2>
            <div class="highlight">
              <p><strong>Name:</strong> ${name}</p>
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
            </div>
            
            <h2>Package Details</h2>
            <div class="details">
              <p><strong>Package:</strong> ${tierLabel}</p>
              <p><strong>Total:</strong> KES ${total?.toLocaleString() || '0'}</p>
              <p><strong>Guests:</strong> ${guests}</p>
              <p><strong>Setup:</strong> ${setup}</p>
              ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
            </div>
            
            <p style="text-align: center; margin: 20px 0;">
              <a href="${baseUrl}/admin/dashboard" style="display: inline-block; background: linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%); color: #000; padding: 12px 32px; border-radius: 50px; text-decoration: none; font-weight: bold;">
                📊 View in Admin Dashboard
              </a>
            </p>
            
            <p style="font-size: 12px; color: #999; text-align: center;">
              Request received at ${new Date().toLocaleString()}
            </p>
          </div>
        </body>
        </html>
      `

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
        email,
        tier,
        tierLabel,
        total,
        guests,
        setup
      }
    })

  } catch (error) {
    console.error('[Consultation] ❌ Error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Failed to send consultation request'
    }, { status: 500 })
  }
}