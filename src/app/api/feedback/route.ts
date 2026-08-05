// src/app/api/feedback/route.ts

import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { validateAndFormatEmail } from '@/lib/emailValidation'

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

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Feedback] Unexpected error:', error)
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 })
  }
}
