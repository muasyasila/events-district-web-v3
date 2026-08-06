import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate, brand } from '@/lib/emailStyles'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const {
      service_id,
      service_name_other,
      customer_name,
      customer_email,
      customer_phone,
      event_type,
      event_date,
      guest_count,
      budget_range,
      message,
    } = body

    // Validate required fields
    if (!customer_name || !customer_email || !customer_phone) {
      return NextResponse.json(
        {
          error: 'Name, email, and phone are required',
        },
        { status: 400 }
      )
    }

    // Insert custom quote request into database. No `.select()` after insert:
    // the anon role's SELECT policy on this table is admin-gated, so reading
    // the just-inserted row back would fail RLS even though the INSERT itself
    // is allowed, and the caller doesn't need the row back.
    const { error } = await supabase.from('custom_quote_requests').insert([
      {
        service_id: service_id || null,
        service_name_other: service_name_other || null,
        customer_name,
        customer_email,
        customer_phone,
        event_type: event_type || null,
        event_date: event_date || null,
        guest_count: guest_count || null,
        budget_range: budget_range || null,
        message: message || null,
        status: 'pending',
        created_at: new Date().toISOString(),
      },
    ])

    if (error) {
      console.error('[SaveCustomQuote] Supabase insert error:', error)
      return NextResponse.json({ error: 'Failed to save your request' }, { status: 500 })
    }

    // ─── Notify admin of the new custom quote request ────────────────────
    try {
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke'
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'

      const adminContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New Custom Quote Request</h2>

        <h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Client Information</h3>
        <div style="background: #fff8e1; border-radius: 8px; padding: 15px; border-left: 4px solid ${brand.gold};">
          <p><strong>Name:</strong> ${customer_name}</p>
          <p><strong>Email:</strong> ${customer_email}</p>
          <p><strong>Phone:</strong> ${customer_phone}</p>
        </div>

        <h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Request Details</h3>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; border-left: 4px solid ${brand.gold};">
          <p><strong>Service:</strong> ${service_name_other || 'Not specified'}</p>
          <p><strong>Event type:</strong> ${event_type || 'Not specified'}</p>
          <p><strong>Event date:</strong> ${event_date || 'Not specified'}</p>
          <p><strong>Guests:</strong> ${guest_count || 'Not specified'}</p>
          <p><strong>Budget range:</strong> ${budget_range || 'Not specified'}</p>
          ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <a href="${baseUrl}/admin/dashboard" class="button">View in Admin Dashboard</a>
        </div>

        <p style="font-size: 12px; color: #888; text-align: center;">Request received at ${new Date().toLocaleString()}</p>
      `

      const adminSubject = `New Custom Quote Request - ${customer_name}`
      const adminHtml = wrapInEmailTemplate(adminContent, adminSubject)

      await sendEmail(adminEmail, adminSubject, adminHtml)
      console.log('[SaveCustomQuote] ✅ Admin notification sent')
    } catch (adminError) {
      console.error('[SaveCustomQuote] ⚠️ Failed to send admin notification:', adminError)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[SaveCustomQuote] API error:', error)
    return NextResponse.json({ error: 'Failed to save your request' }, { status: 500 })
  }
}
