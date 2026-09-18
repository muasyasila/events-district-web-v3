import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { sendEmail } from '@/lib/emailSender'
import { getQuoteReadyEmail } from '@/lib/emailTemplates'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { validateText } from '@/lib/security'
import { supabase } from '@/lib/supabase'

type AutomationProfile = 'one_time' | 'assisted' | 'full_nurture'

interface SendQuoteBody {
  token: string
  customerName: string
  customerEmail: string
  quoteTotal: number
  expiresAt: string
  eventDate?: string | null
  clientNote?: string | null
  preparedByName?: string | null
  automationProfile: AutomationProfile
  quoteId: number
  clientId: string
}

function isAutomationProfile(value: unknown): value is AutomationProfile {
  return value === 'one_time' || value === 'assisted' || value === 'full_nurture'
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const body = (await request.json()) as Partial<SendQuoteBody>
    const customerName = validateText(body.customerName, 120)
    const preparedByName = validateText(body.preparedByName, 120) || 'Events District'
    const clientNote = validateText(body.clientNote, 2000)
    const token = validateText(body.token, 120)
    const emailValidation = validateAndFormatEmail(body.customerEmail || '')

    if (
      !customerName ||
      !token ||
      !emailValidation.valid ||
      !emailValidation.formattedEmail ||
      !Number.isInteger(body.quoteId) ||
      !body.clientId ||
      !Number.isFinite(body.quoteTotal) ||
      !body.expiresAt ||
      !isAutomationProfile(body.automationProfile)
    ) {
      return NextResponse.json({ error: 'Invalid quote delivery details' }, { status: 400 })
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
    const privateLink = `${baseUrl}/quote/build/${encodeURIComponent(token)}`
    const content = getQuoteReadyEmail({
      customerName,
      customerEmail: emailValidation.formattedEmail,
      quoteTotal: body.quoteTotal as number,
      privateLink,
      quoteToken: token,
      expiresAt: body.expiresAt,
      eventDate: body.eventDate || undefined,
      clientNote: clientNote || undefined,
      preparedByName,
      adminPrepared: true,
    })

    const result = await sendEmail(emailValidation.formattedEmail, content.subject, content.html)

    if (!result.success) {
      return NextResponse.json(
        {
          error:
            'The email provider rejected this recipient. Check the email address and try again.',
          code: 'recipient_rejected',
        },
        { status: 502 }
      )
    }

    const followUpDays =
      body.automationProfile === 'one_time'
        ? []
        : body.automationProfile === 'assisted'
          ? [3, 7, 14]
          : [3, 7, 9, 12, 14, 15]
    const rows = followUpDays.map((days, index) => {
      const scheduled = new Date()
      scheduled.setDate(scheduled.getDate() + days)
      return {
        quote_id: body.quoteId,
        client_id: body.clientId,
        quote_token: token,
        customer_email: emailValidation.formattedEmail,
        customer_name: customerName,
        email_type: days === 15 ? 'expired' : days === 14 ? 'final_warning' : 'check_in',
        scheduled_for: scheduled.toISOString(),
        sequence_key: 'admin_quote',
        sequence_step: index + 1,
      }
    })

    if (rows.length > 0) {
      // The cron-safe RPC owns queue writes. A database trigger added by the
      // migration enriches rows with quote/client foreign keys from the token.
      const { error: queueError } = await supabase.rpc('queue_quote_drip_emails', { p_rows: rows })
      if (queueError) console.error('[AdminQuoteSend] Failed to queue follow-ups:', queueError)
    }

    return NextResponse.json({ success: true, subject: content.subject })
  } catch (error) {
    console.error('[AdminQuoteSend] Unexpected error:', error)
    return NextResponse.json({ error: 'Failed to send quote email' }, { status: 500 })
  }
}
