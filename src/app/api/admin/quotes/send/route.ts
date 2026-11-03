import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { getDefaultCcRecipients, sendEmail } from '@/lib/emailSender'
import { getQuoteReadyEmail } from '@/lib/emailTemplates'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { validateText } from '@/lib/security'
import { clampAdminQuoteItemQuantity } from '@/lib/quoteLimits'
import { supabase } from '@/lib/supabase'
import { createClient } from '@supabase/supabase-js'
import { getQuoteEventDeadline, planQuoteFollowups } from '@/lib/quoteFollowupSchedule'
import type { ExtraService } from '@/types/quote'

type AutomationProfile = 'one_time' | 'assisted' | 'full_nurture'

interface SendQuoteBody {
  token: string
  customerName: string
  customerEmail: string
  quoteTotal: number
  expiresAt: string
  eventDate?: string | null
  eventType?: string | null
  clientNote?: string | null
  preparedByName?: string | null
  automationProfile: AutomationProfile
  quoteId: number
  clientId: string
  revisionId?: number
  transport?: {
    status?: 'not_included' | 'pending' | 'quoted' | 'included'
    amount?: number
    note?: string
  }
  extraServices?: ExtraService[]
}

function getAuthenticatedSupabase(request: Request) {
  const authorization = request.headers.get('authorization') || ''
  const accessToken = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : ''
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  )
}

function isAutomationProfile(value: unknown): value is AutomationProfile {
  return value === 'one_time' || value === 'assisted' || value === 'full_nurture'
}

function normalizeExtraServices(value: unknown): ExtraService[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 20).flatMap((service) => {
    if (!service || typeof service !== 'object') return []
    const row = service as Record<string, unknown>
    const name = typeof row.name === 'string' ? row.name.trim().slice(0, 160) : ''
    const quantity = Number(row.quantity)
    const unitPrice = Number(row.unitPrice)
    if (
      !name ||
      !Number.isFinite(quantity) ||
      !Number.isFinite(unitPrice) ||
      quantity < 1 ||
      unitPrice < 0
    )
      return []
    const safeQuantity = clampAdminQuoteItemQuantity(quantity)
    const safeUnitPrice = Math.min(100000000, unitPrice)
    return [
      {
        name,
        quantity: safeQuantity,
        unitPrice: safeUnitPrice,
        total: safeQuantity * safeUnitPrice,
      },
    ]
  })
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin(request)
  if (unauthorized) return unauthorized

  try {
    const body = (await request.json()) as Partial<SendQuoteBody>
    const customerName = validateText(body.customerName, 120)
    const eventType = validateText(body.eventType, 120)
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
    const transportStatus = body.transport?.status || 'not_included'
    const extraServices = normalizeExtraServices(body.extraServices)
    const transportSummary =
      transportStatus === 'quoted'
        ? `Transport quoted separately at KES ${Number(body.transport?.amount || 0).toLocaleString('en-KE')}`
        : transportStatus === 'included'
          ? 'Transport is included in this quote.'
          : transportStatus === 'pending'
            ? 'Transport is pending and will be quoted after venue confirmation.'
            : 'Transport is not included in this quote. A separate transport quote will be prepared after venue confirmation.'
    const content = getQuoteReadyEmail({
      customerName,
      customerEmail: emailValidation.formattedEmail,
      quoteTotal: body.quoteTotal as number,
      privateLink,
      quoteToken: token,
      expiresAt: body.expiresAt,
      eventType: eventType || undefined,
      eventDate: body.eventDate || undefined,
      clientNote: clientNote || undefined,
      transportSummary: body.transport?.note
        ? `${transportSummary} • ${body.transport.note}`
        : transportSummary,
      preparedByName,
      adminPrepared: true,
      extraServices,
    })

    const authenticatedSupabase = getAuthenticatedSupabase(request)
    let claimedRevisionId: number | null = null
    let claimedQuoteId: number | null = null
    let quoteWasDraft = false
    if (!Number.isInteger(body.revisionId)) {
      const { data: targetQuote, error: targetQuoteError } = await authenticatedSupabase
        .from('quotes')
        .select('id, token, status')
        .eq('id', body.quoteId as number)
        .maybeSingle()
      if (targetQuoteError) {
        console.error('[AdminQuoteSend] Quote lookup failed:', targetQuoteError)
        return NextResponse.json(
          { error: 'Unable to verify this quote for delivery' },
          { status: 503 }
        )
      }
      if (!targetQuote || targetQuote.token !== token) {
        return NextResponse.json({ error: 'The quote could not be found' }, { status: 404 })
      }
      quoteWasDraft = targetQuote.status === 'draft'
    }

    if (Number.isInteger(body.revisionId)) {
      const { data: claimedRevision, error: claimError } = await authenticatedSupabase
        .from('quote_revisions')
        .update({
          status: 'sending',
          send_started_at: new Date().toISOString(),
          send_error: null,
        })
        .eq('id', body.revisionId as number)
        .eq('quote_id', body.quoteId as number)
        .in('status', ['approved', 'failed'])
        .is('sent_at', null)
        .select('id')
        .maybeSingle()

      if (claimError) {
        console.error('[AdminQuoteSend] Revision claim failed:', claimError)
        return NextResponse.json(
          {
            error:
              'Revision delivery protection is not ready. Apply the quote delivery migration first.',
          },
          { status: 503 }
        )
      }
      if (!claimedRevision) {
        const { data: currentRevision } = await authenticatedSupabase
          .from('quote_revisions')
          .select('status, sent_at')
          .eq('id', body.revisionId as number)
          .maybeSingle()
        const alreadySent = currentRevision?.status === 'sent' || Boolean(currentRevision?.sent_at)
        return NextResponse.json(
          {
            error: alreadySent
              ? 'This approved revision has already been sent to the client.'
              : 'This revision is already being sent by another admin. Refresh the quote before trying again.',
            code: alreadySent ? 'revision_already_sent' : 'revision_send_in_progress',
          },
          { status: 409 }
        )
      }
      claimedRevisionId = claimedRevision.id
    } else {
      const { data: claimedQuote, error: quoteClaimError } = await authenticatedSupabase
        .from('quotes')
        .update({
          ...(quoteWasDraft
            ? {
                status: 'active',
                automation_status: 'active',
                expires_at: body.expiresAt,
              }
            : {}),
          admin_email_status: 'sending',
          admin_email_started_at: new Date().toISOString(),
          admin_email_error: null,
        })
        .eq('id', body.quoteId as number)
        .in('admin_email_status', ['not_sent', 'failed'])
        .select('id')
        .maybeSingle()

      if (quoteClaimError) {
        console.error('[AdminQuoteSend] Quote claim failed:', quoteClaimError)
        return NextResponse.json(
          {
            error:
              'Quote delivery protection is not ready. Apply the quote delivery migration first.',
          },
          { status: 503 }
        )
      }
      if (!claimedQuote) {
        const { data: currentQuote } = await authenticatedSupabase
          .from('quotes')
          .select('admin_email_status')
          .eq('id', body.quoteId as number)
          .maybeSingle()
        const alreadySent = currentQuote?.admin_email_status === 'sent'
        return NextResponse.json(
          {
            error: alreadySent
              ? 'This quote email has already been sent to the client.'
              : 'This quote email is already being sent by another admin. Refresh before trying again.',
            code: alreadySent ? 'quote_already_sent' : 'quote_send_in_progress',
          },
          { status: 409 }
        )
      }
      claimedQuoteId = claimedQuote.id
    }

    const result = await sendEmail(emailValidation.formattedEmail, content.subject, content.html)

    if (!result.success) {
      if (claimedRevisionId) {
        await authenticatedSupabase
          .from('quote_revisions')
          .update({ status: 'failed', send_error: 'The email provider rejected this recipient.' })
          .eq('id', claimedRevisionId)
          .eq('status', 'sending')
      }
      if (claimedQuoteId) {
        await authenticatedSupabase
          .from('quotes')
          .update({
            ...(quoteWasDraft ? { status: 'draft', automation_status: 'paused' } : {}),
            admin_email_status: 'failed',
            admin_email_error: 'The email provider rejected this recipient.',
          })
          .eq('id', claimedQuoteId)
          .eq('admin_email_status', 'sending')
      }
      return NextResponse.json(
        {
          error:
            'The email provider rejected this recipient. Check the email address and try again.',
          code: 'recipient_rejected',
        },
        { status: 502 }
      )
    }

    await authenticatedSupabase.rpc('record_outbound_email_message', {
      p_client_id: body.clientId,
      p_quote_id: body.quoteId,
      p_email_queue_id: null,
      p_customer_email: emailValidation.formattedEmail,
      p_cc_emails: getDefaultCcRecipients(emailValidation.formattedEmail),
      p_subject: content.subject,
      p_html_body: content.html,
      p_text_body: null,
      p_status: 'sent',
      p_provider_message_id: result.data?.id || null,
      p_sent_at: new Date().toISOString(),
    })

    if (claimedRevisionId) {
      const { error: sentUpdateError } = await authenticatedSupabase
        .from('quote_revisions')
        .update({ status: 'sent', sent_at: new Date().toISOString(), send_error: null })
        .eq('id', claimedRevisionId)
        .eq('status', 'sending')
      if (sentUpdateError) {
        console.error('[AdminQuoteSend] Revision sent-state update failed:', sentUpdateError)
        return NextResponse.json(
          {
            error:
              'The email was sent, but the revision status could not be recorded. Refresh before retrying.',
          },
          { status: 500 }
        )
      }
      await authenticatedSupabase.from('quote_activity').insert({
        quote_id: body.quoteId,
        client_id: body.clientId,
        activity_type: 'quote_revision_sent',
        metadata: { delivery: 'one_time', revision_id: claimedRevisionId },
      })
    }
    if (claimedQuoteId) {
      const { error: sentUpdateError } = await authenticatedSupabase
        .from('quotes')
        .update({
          admin_email_status: 'sent',
          admin_email_sent_at: new Date().toISOString(),
          admin_email_error: null,
        })
        .eq('id', claimedQuoteId)
        .eq('admin_email_status', 'sending')
      if (sentUpdateError) {
        console.error('[AdminQuoteSend] Quote sent-state update failed:', sentUpdateError)
        return NextResponse.json(
          {
            error:
              'The email was sent, but its delivery status could not be recorded. Refresh before retrying.',
          },
          { status: 500 }
        )
      }
    }

    const plans = planQuoteFollowups({
      now: new Date(),
      expiresAt: new Date(body.expiresAt),
      eventDate: body.eventDate || null,
      profile: body.automationProfile,
    })
    const rows = plans.map((plan) => {
      return {
        quote_id: body.quoteId,
        client_id: body.clientId,
        quote_token: token,
        customer_email: emailValidation.formattedEmail,
        customer_name: customerName,
        email_type: plan.emailType,
        scheduled_for: plan.scheduledFor.toISOString(),
        sequence_key: 'admin_quote',
        sequence_step: plan.sequenceStep,
        event_deadline: body.eventDate
          ? getQuoteEventDeadline(body.eventDate)?.toISOString()
          : null,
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
