import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate, brand } from '@/lib/emailStyles'
import { escapeHtml, getClientIp, isRateLimited, validateText } from '@/lib/security'
import { validateAndFormatEmail } from '@/lib/emailValidation'

export async function POST(request: Request) {
  try {
    if (isRateLimited(`custom-quote:${getClientIp(request)}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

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
      request_kind,
      source,
      quote_token,
      preferred_channel,
      requested_items_snapshot,
    } = body

    // Validate required fields
    const safeName = validateText(customer_name, 120)
    const safePhone = validateText(customer_phone, 40)
    const safeMessage = validateText(message, 2000)
    const safeBudgetRange = validateText(budget_range, 120)
    const safeRequestKind = request_kind === 'assisted_quote' ? 'assisted_quote' : 'custom_quote'
    const safeSource = validateText(source, 80) || 'custom_quote_form'
    const safeQuoteToken = validateText(quote_token, 160) || null
    const safePreferredChannel = ['email', 'phone', 'whatsapp'].includes(preferred_channel)
      ? preferred_channel
      : 'email'
    const safeRequestedItems = Array.isArray(requested_items_snapshot)
      ? requested_items_snapshot.slice(0, 100)
      : []
    const emailValidation = validateAndFormatEmail(customer_email)
    if (!safeName || !safePhone || !emailValidation.valid || !emailValidation.formattedEmail) {
      return NextResponse.json(
        {
          error: 'Name, email, and phone are required',
        },
        { status: 400 }
      )
    }
    const formattedEmail = emailValidation.formattedEmail

    // Insert custom quote request into database. No `.select()` after insert:
    // the anon role's SELECT policy on this table is admin-gated, so reading
    // the just-inserted row back would fail RLS even though the INSERT itself
    // is allowed, and the caller doesn't need the row back.
    const { error } = await supabase.from('custom_quote_requests').insert([
      {
        service_id: service_id || null,
        service_name_other: service_name_other || null,
        customer_name: safeName,
        customer_email: formattedEmail,
        customer_phone: safePhone,
        event_type: event_type || null,
        event_date: event_date || null,
        guest_count: guest_count || null,
        budget_range: safeBudgetRange || null,
        message: safeMessage,
        status: 'pending',
        request_kind: safeRequestKind,
        source: safeSource,
        quote_token: safeQuoteToken,
        preferred_channel: safePreferredChannel,
        requested_items_snapshot: safeRequestedItems,
        created_at: new Date().toISOString(),
      },
    ])

    if (error) {
      console.error('[SaveCustomQuote] Supabase insert error:', error)
      return NextResponse.json({ error: 'Failed to save your request' }, { status: 500 })
    }

    const htmlName = escapeHtml(safeName)
    const htmlEmail = escapeHtml(formattedEmail)
    const htmlPhone = escapeHtml(safePhone)
    const htmlMessage = escapeHtml(safeMessage)
    const htmlService = escapeHtml(validateText(service_name_other, 120) || 'Not specified')
    const htmlEventType = escapeHtml(validateText(event_type, 120) || 'Not specified')
    const htmlEventDate = escapeHtml(validateText(event_date, 40) || 'Not specified')
    const htmlGuests = escapeHtml(
      typeof guest_count === 'number' || typeof guest_count === 'string'
        ? String(guest_count)
        : 'Not specified'
    )
    const htmlBudget = escapeHtml(safeBudgetRange || 'Not specified')

    // ─── Notify admin of the new custom quote request ────────────────────
    try {
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke'
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'

      const requestLabel =
        safeRequestKind === 'assisted_quote' ? 'Assisted Quote Request' : 'Custom Quote Request'
      const adminContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New ${requestLabel}</h2>

        <h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Client Information</h3>
        <div style="background: #fff8e1; border-radius: 8px; padding: 15px; border-left: 4px solid ${brand.gold};">
          <p><strong>Name:</strong> ${htmlName}</p>
          <p><strong>Email:</strong> ${htmlEmail}</p>
          <p><strong>Phone:</strong> ${htmlPhone}</p>
        </div>

        <h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Request Details</h3>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; border-left: 4px solid ${brand.gold};">
          <p><strong>Service:</strong> ${htmlService}</p>
          <p><strong>Event type:</strong> ${htmlEventType}</p>
          <p><strong>Event date:</strong> ${htmlEventDate}</p>
          <p><strong>Guests:</strong> ${htmlGuests}</p>
          <p><strong>Budget range:</strong> ${htmlBudget}</p>
          ${safeMessage ? `<p><strong>Message:</strong> ${htmlMessage}</p>` : ''}
          <p><strong>Preferred contact:</strong> ${escapeHtml(safePreferredChannel)}</p>
          ${safeQuoteToken ? `<p><strong>Existing quote:</strong> ${escapeHtml(safeQuoteToken)}</p>` : ''}
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <a href="${baseUrl}/admin/dashboard" class="button">View in Admin Dashboard</a>
        </div>

        <p style="font-size: 12px; color: #888; text-align: center;">Request received at ${new Date().toLocaleString()}</p>
      `

      const adminSubject = `New ${requestLabel} - ${customer_name}`
      const adminHtml = wrapInEmailTemplate(adminContent, adminSubject)

      await sendEmail(adminEmail, adminSubject, adminHtml)
      console.log('[SaveCustomQuote] ✅ Admin notification sent')
    } catch (adminError) {
      console.error('[SaveCustomQuote] ⚠️ Failed to send admin notification:', adminError)
    }

    try {
      const requestLabel =
        safeRequestKind === 'assisted_quote' ? 'assisted quote request' : 'custom quote request'
      const clientSubject = 'Your Events District request is with us'
      const clientContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${escapeHtml(safeName)},</h2>
        <p>Thank you. We have received your ${requestLabel} and shared it with the Events District team.</p>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
          <p style="margin: 8px 0;"><strong>Event:</strong> ${htmlEventType}</p>
          ${htmlEventDate !== 'Not specified' ? `<p style="margin: 8px 0;"><strong>Event date:</strong> ${htmlEventDate}</p>` : ''}
          ${htmlGuests !== 'Not specified' ? `<p style="margin: 8px 0;"><strong>Guests:</strong> ${htmlGuests}</p>` : ''}
          ${safeMessage ? `<p style="margin: 8px 0;"><strong>Your note:</strong> ${htmlMessage}</p>` : ''}
        </div>
        <p>We will review your details and confirm the next step with you. This request does not create an automatic price or booking.</p>
        <p>Your budget and priorities are part of the conversation. We can discuss the event scope and suitable options together, then confirm any agreed changes before preparing or updating a quote.</p>
        <p style="font-size: 13px; color: #666;">If you already have a saved quote, please keep using its private link while we review your request.</p>
      `
      await sendEmail(
        formattedEmail,
        clientSubject,
        wrapInEmailTemplate(clientContent, clientSubject)
      )
    } catch (clientError) {
      console.error('[SaveCustomQuote] Failed to send client confirmation:', clientError)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[SaveCustomQuote] API error:', error)
    return NextResponse.json({ error: 'Failed to save your request' }, { status: 500 })
  }
}
