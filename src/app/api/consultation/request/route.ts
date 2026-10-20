// src/app/api/consultation/request/route.ts

import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/emailSender'
import { supabase } from '@/lib/supabase'
import { wrapInEmailTemplate, brand, formatCurrency } from '@/lib/emailStyles'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { escapeHtml, getClientIp, isRateLimited, validateText } from '@/lib/security'
import { getPortfolioProjectById } from '@/lib/data'

export async function POST(request: Request) {
  try {
    if (isRateLimited(`consultation:${getClientIp(request)}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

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
      source,
      portfolioProjectId,
    } = await request.json()
    const safeName = validateText(name, 120)
    const safePhone = validateText(phone, 40)
    const safeMessage = validateText(message, 2000)
    const safeTierLabel = validateText(tierLabel, 120)
    const safeSource = validateText(source, 80)
    const isPortfolioInquiry = safeSource === 'portfolio_project'
    const numericGuests = Number(guests || 0)
    const numericTotal = Number(total || 0)

    // ─── Validate required fields ──────────────────────────────────────────────
    if (
      !safeName ||
      !email ||
      !safePhone ||
      !Number.isInteger(numericGuests) ||
      numericGuests < 0 ||
      numericGuests > 500 ||
      !Number.isFinite(numericTotal) ||
      numericTotal < 0
    ) {
      return NextResponse.json(
        {
          error: 'Missing required fields: name, email, and phone are required',
        },
        { status: 400 }
      )
    }

    // `tier`/`tierLabel` are only meaningful for the wedding-quote-engine
    // consultation flow (essential/signature/luxury). Callers with no package
    // tier to report fall back to one of three sentinels: 'question' (Just a
    // quick question - deliberately carries no tierLabel, since the visitor
    // didn't select any service/package), 'custom_quote' (Request Custom Quote,
    // tierLabel names the specific service asked about), or 'general' (a plain
    // contact-form message, tierLabel names the event type if one was picked).
    const resolvedTier = isPortfolioInquiry ? 'general' : tier || 'general'
    const isQuickQuestion = resolvedTier === 'question'
    const isCustomQuote = resolvedTier === 'custom_quote'
    const hasTierDetails =
      resolvedTier !== 'general' && resolvedTier !== 'question' && resolvedTier !== 'custom_quote'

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

    let portfolioProject: Awaited<ReturnType<typeof getPortfolioProjectById>> = null
    if (isPortfolioInquiry) {
      const projectId = Number(portfolioProjectId)
      if (!Number.isSafeInteger(projectId) || projectId <= 0) {
        return NextResponse.json({ error: 'Invalid portfolio project' }, { status: 400 })
      }

      portfolioProject = await getPortfolioProjectById(projectId)
      if (!portfolioProject) {
        return NextResponse.json({ error: 'Portfolio project not found' }, { status: 400 })
      }
    }

    const resolvedTierLabel = portfolioProject?.title || safeTierLabel || 'General Inquiry'
    const portfolioProjectPath = portfolioProject ? `/portfolio/${portfolioProject.id}` : null
    const storedMessage = portfolioProject
      ? `Portfolio project page: ${portfolioProjectPath}\n\nCustomer message:\n${safeMessage || 'Interested in this event.'}`
      : safeMessage

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
    const siteUrl = baseUrl.replace(/\/$/, '')
    const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke'

    // ─── 1. Save consultation request to database ──────────────────────────────
    // No `.select()` after insert: the anon role's SELECT policy on this table
    // is admin-gated, so reading the just-inserted row back would fail RLS even
    // though the INSERT itself is allowed. We don't need the row back anyway.
    try {
      const { error: dbError } = await supabase.from('consultation_requests').insert([
        {
          name: safeName,
          email: formattedEmail,
          phone: safePhone,
          tier: resolvedTier,
          tier_label: resolvedTierLabel,
          total: numericTotal,
          guests: numericGuests,
          setup: setup || '',
          message: storedMessage,
          source: safeSource || 'wedding_quote_engine',
          status: 'new',
        },
      ])

      if (dbError) {
        console.error('[Consultation] ❌ Database insert error:', dbError)
        return NextResponse.json(
          { error: 'Failed to save your consultation request' },
          { status: 500 }
        )
      } else {
        console.log('[Consultation] ✅ Consultation request saved to database')
      }
    } catch (dbError) {
      console.error('[Consultation] ❌ Database error:', dbError)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    // ─── 2. Send confirmation email to client ──────────────────────────────────
    try {
      const htmlName = escapeHtml(safeName)
      const htmlMessage = escapeHtml(safeMessage)
      const htmlTierLabel = escapeHtml(resolvedTierLabel)
      const htmlSetup = escapeHtml(validateText(setup, 40) || '')
      const clientIntro = isQuickQuestion
        ? `<p>Thanks for reaching out to <strong>Events District</strong>! We've received your question and will get back to you as soon as possible.</p>`
        : `<p>Thank you for requesting a consultation with <strong>Events District</strong>!</p>
        <p>We've received your request and will contact you within <strong>24 hours</strong> to schedule your consultation.</p>`

      const clientDetails = hasTierDetails
        ? `<p style="margin: 8px 0;"><strong>Package:</strong> ${htmlTierLabel}</p>
          <p style="margin: 8px 0;"><strong>Total:</strong> <span style="color: ${brand.gold}; font-size: 24px; font-weight: 700;">${formatCurrency(numericTotal)}</span></p>
          <p style="margin: 8px 0;"><strong>Guests:</strong> ${numericGuests}</p>
          <p style="margin: 8px 0;"><strong>Setup:</strong> ${htmlSetup}</p>
          ${safeMessage ? `<p style="margin: 8px 0;"><strong>Message:</strong> ${htmlMessage}</p>` : ''}`
        : `${resolvedTierLabel !== 'General Inquiry' ? `<p style="margin: 8px 0;"><strong>Regarding:</strong> ${resolvedTierLabel}</p>` : ''}
          ${safeMessage ? `<p style="margin: 8px 0;"><strong>${isQuickQuestion ? 'Your question' : 'Your message'}:</strong> ${htmlMessage}</p>` : ''}`

      const clientContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">Hi ${htmlName},</h2>
        ${clientIntro}

        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
          ${clientDetails}
        </div>

        <div style="text-align: center; margin: 25px 0;">
          <a href="${baseUrl}" class="button">Visit Our Website</a>
        </div>

        <p style="font-size: 14px; color: #666;">
          If you have a budget in mind, tell us. A displayed quote is a starting point for a
          conversation about your priorities and event scope; we will confirm any agreed changes
          before updating it.
        </p>

        <p style="font-size: 14px; color: #666;">In the meantime, feel free to browse our portfolio for inspiration.</p>
      `

      const clientSubject = isQuickQuestion
        ? `We got your question. Events District`
        : hasTierDetails
          ? `Consultation Request Received - ${resolvedTierLabel} Package`
          : isCustomQuote
            ? `Custom Quote Request Received - Events District`
            : isPortfolioInquiry
              ? `Enquiry Received - ${resolvedTierLabel} - Events District`
              : `Consultation Request Received - Events District`
      const clientHtml = wrapInEmailTemplate(clientContent, clientSubject)

      await sendEmail(formattedEmail, clientSubject, clientHtml)
      console.log('[Consultation] ✅ Client confirmation sent to:', formattedEmail)
    } catch (clientError) {
      console.error('[Consultation] ❌ Failed to send client confirmation:', clientError)
      // Don't fail the request if client email fails
    }

    // ─── 3. Send admin notification ────────────────────────────────────────────
    try {
      const adminHtmlName = escapeHtml(safeName)
      const adminHtmlEmail = escapeHtml(formattedEmail)
      const adminHtmlPhone = escapeHtml(safePhone)
      const adminHtmlTierLabel = escapeHtml(resolvedTierLabel)
      const adminHtmlMessage = escapeHtml(safeMessage)
      const adminHtmlSetup = escapeHtml(validateText(setup, 40) || '')
      const requestKindLabel = isQuickQuestion
        ? 'Quick Question'
        : isCustomQuote
          ? 'Custom Quote Request'
          : isPortfolioInquiry
            ? 'Portfolio Event Enquiry'
            : 'Consultation Request'
      const portfolioProjectDetails =
        portfolioProject && portfolioProjectPath
          ? `<p><strong>Portfolio project:</strong> <a href="${escapeHtml(`${siteUrl}${portfolioProjectPath}`)}">${escapeHtml(portfolioProject.title)}</a></p>`
          : ''

      const adminDetails = hasTierDetails
        ? `<h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Package Details</h3>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; border-left: 4px solid ${brand.gold};">
          <p><strong>Package:</strong> ${adminHtmlTierLabel}</p>
          <p><strong>Total:</strong> ${formatCurrency(numericTotal)}</p>
          <p><strong>Guests:</strong> ${numericGuests}</p>
          <p><strong>Setup:</strong> ${adminHtmlSetup}</p>
          ${safeMessage ? `<p><strong>Message:</strong> ${adminHtmlMessage}</p>` : ''}
        </div>`
        : `<h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">${isQuickQuestion ? 'Question' : 'Details'}</h3>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; border-left: 4px solid ${brand.gold};">
          ${portfolioProjectDetails}
          ${resolvedTierLabel !== 'General Inquiry' && !portfolioProject ? `<p><strong>Regarding:</strong> ${adminHtmlTierLabel}</p>` : ''}
          ${safeMessage ? `<p><strong>${isQuickQuestion ? 'Question' : 'Message'}:</strong> ${adminHtmlMessage}</p>` : '<p><em>No message provided.</em></p>'}
        </div>`

      const adminContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New ${escapeHtml(requestKindLabel)}</h2>

        <h3 style="font-size: 16px; font-weight: 600; margin: 20px 0 10px 0;">Client Information</h3>
        <div style="background: #fff8e1; border-radius: 8px; padding: 15px; border-left: 4px solid ${brand.gold};">
          <p><strong>Name:</strong> ${adminHtmlName}</p>
          <p><strong>Email:</strong> ${adminHtmlEmail}</p>
          <p><strong>Phone:</strong> ${adminHtmlPhone}</p>
        </div>

        ${adminDetails}

        <div style="text-align: center; margin: 25px 0;">
          <a href="${siteUrl}/admin/dashboard" class="button">View in Admin Dashboard</a>
        </div>

        <p style="font-size: 12px; color: #888; text-align: center;">Request received at ${new Date().toLocaleString()}</p>
      `

      const adminSubject = hasTierDetails
        ? `New ${requestKindLabel}: ${resolvedTierLabel} Package - ${name}`
        : `New ${requestKindLabel}: ${resolvedTierLabel} - ${name}`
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
