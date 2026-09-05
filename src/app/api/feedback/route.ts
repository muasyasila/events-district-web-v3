// src/app/api/feedback/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { sendEmail } from '@/lib/emailSender'
import { wrapInEmailTemplate, brand } from '@/lib/emailStyles'
import { escapeHtml, getClientIp, isRateLimited } from '@/lib/security'

const FEEDBACK_CATEGORIES = [
  'bug',
  'confusing',
  'slow',
  'missing_feature',
  'pricing',
  'other',
] as const

type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]

function isFeedbackCategory(value: unknown): value is FeedbackCategory {
  return typeof value === 'string' && (FEEDBACK_CATEGORIES as readonly string[]).includes(value)
}

export async function POST(request: Request) {
  try {
    if (isRateLimited(`feedback:${getClientIp(request)}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

    const { category, message, name, email, pageUrl } = await request.json()

    // ─── Validate category ──────────────────────────────────────────────────
    if (!isFeedbackCategory(category)) {
      return NextResponse.json({ error: 'A valid feedback category is required' }, { status: 400 })
    }

    // ─── Validate message ───────────────────────────────────────────────────
    if (typeof message !== 'string') {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    const trimmedMessage = message.trim()
    if (trimmedMessage.length < 3 || trimmedMessage.length > 2000) {
      return NextResponse.json(
        { error: 'Message must be between 3 and 2000 characters' },
        { status: 400 }
      )
    }

    // ─── Validate optional email ────────────────────────────────────────────
    let formattedEmail: string | null = null
    if (typeof email === 'string' && email.trim().length > 0) {
      const emailValidation = validateAndFormatEmail(email)
      if (!emailValidation.valid || !emailValidation.formattedEmail) {
        return NextResponse.json(
          { error: emailValidation.error || 'Invalid email address' },
          { status: 400 }
        )
      }
      formattedEmail = emailValidation.formattedEmail
    }

    // ─── Validate optional name ─────────────────────────────────────────────
    const trimmedName =
      typeof name === 'string' && name.trim().length > 0 ? name.trim().slice(0, 200) : null

    // ─── Validate optional pageUrl (path only, not a full URL check) ──────
    const trimmedPageUrl =
      typeof pageUrl === 'string' && pageUrl.trim().length > 0 ? pageUrl.trim().slice(0, 500) : null

    // ─── Submit to database via SECURITY DEFINER RPC ──────────────────────
    const { error } = await supabase.rpc('submit_feedback', {
      p_category: category,
      p_message: trimmedMessage,
      p_name: trimmedName,
      p_email: formattedEmail,
      p_page_url: trimmedPageUrl,
    })

    if (error) {
      console.error('[Feedback] Failed to submit feedback:', error)
      return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 })
    }

    // ─── Notify admin of the new feedback submission ──────────────────────
    try {
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'hello@eventsdistrict.co.ke'
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'

      const adminContent = `
        <h2 style="font-size: 24px; font-weight: 300; margin: 0 0 10px 0;">New Feedback Submitted</h2>
        <div style="background: #f8f6f3; border-radius: 12px; padding: 20px; margin: 20px 0; border-left: 4px solid ${brand.gold};">
          <p style="margin: 8px 0;"><strong>Category:</strong> ${escapeHtml(category)}</p>
          <p style="margin: 8px 0;"><strong>Message:</strong> ${escapeHtml(trimmedMessage)}</p>
          <p style="margin: 8px 0;"><strong>Name:</strong> ${escapeHtml(trimmedName || 'Not provided')}</p>
          <p style="margin: 8px 0;"><strong>Email:</strong> ${escapeHtml(formattedEmail || 'Not provided')}</p>
          <p style="margin: 8px 0;"><strong>Page:</strong> ${escapeHtml(trimmedPageUrl || 'Not provided')}</p>
        </div>
        <div style="text-align: center; margin: 25px 0;">
          <a href="${baseUrl}/admin/dashboard" class="button">View in Admin Dashboard</a>
        </div>
      `
      const adminSubject = `New Feedback: ${category}`
      const adminHtml = wrapInEmailTemplate(adminContent, adminSubject)

      await sendEmail(adminEmail, adminSubject, adminHtml)
    } catch (adminError) {
      console.error('[Feedback] ⚠️ Failed to send admin notification:', adminError)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Feedback] Unexpected error:', error)
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 })
  }
}
