// src/app/api/newsletter/unsubscribe/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { verifyUnsubscribeToken } from '@/lib/unsubscribeToken'

function confirmationPage(message: string, ok: boolean) {
  return new NextResponse(
    `<!doctype html>
<html><head><meta charset="utf-8"><title>Events District Newsletter</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font-family:system-ui,sans-serif;background:#0a0a0a;color:#f5f0e6;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}
p{max-width:420px;line-height:1.5}</style></head>
<body><p>${message}</p></body></html>`,
    { status: ok ? 200 : 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  )
}

async function unsubscribe(email: string) {
  const { data: existing, error: checkError } = await supabase
    .from('newsletter_subscribers')
    .select('id, status')
    .eq('email', email)
    .single()

  if (checkError || !existing) {
    return { ok: false, status: 404 as const, message: 'Email not found in subscribers list' }
  }

  if (existing.status === 'unsubscribed') {
    return { ok: true, status: 200 as const, message: 'Already unsubscribed' }
  }

  const { error } = await supabase
    .from('newsletter_subscribers')
    .update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString() })
    .eq('id', existing.id)

  if (error) {
    console.error('[NewsletterUnsubscribe] Update error:', error)
    return {
      ok: false,
      status: 500 as const,
      message: 'Failed to unsubscribe. Please try again or contact us.',
    }
  }

  return { ok: true, status: 200 as const, message: 'Unsubscribed successfully' }
}

// The link inside every newsletter/quote-lifecycle email is a GET — this is
// what actually gets hit when a recipient clicks "Unsubscribe anytime".
export async function GET(request: Request) {
  const url = new URL(request.url)
  const email = url.searchParams.get('email')
  const token = url.searchParams.get('token')

  if (!email || !verifyUnsubscribeToken(email, token)) {
    return confirmationPage(
      "This unsubscribe link is invalid or has expired. Please contact us if you'd like to be removed from the list.",
      false
    )
  }

  const result = await unsubscribe(email)
  return confirmationPage(
    result.ok ? "You've been unsubscribed from the Events District newsletter." : result.message,
    result.ok
  )
}

// Kept for any programmatic caller (e.g. a future in-page unsubscribe form);
// still requires the same signed token as the emailed link.
export async function POST(request: Request) {
  try {
    const { email, token } = await request.json()

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    if (!verifyUnsubscribeToken(email, token)) {
      return NextResponse.json({ error: 'Invalid or missing unsubscribe token' }, { status: 401 })
    }

    const result = await unsubscribe(email)
    return NextResponse.json(
      result.ok ? { success: true, message: result.message } : { error: result.message },
      { status: result.status }
    )
  } catch (error) {
    console.error('[NewsletterUnsubscribe] Unsubscribe error:', error)
    return NextResponse.json(
      {
        error: 'Failed to unsubscribe',
      },
      { status: 500 }
    )
  }
}
