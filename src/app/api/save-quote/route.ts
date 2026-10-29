// src/app/api/save-quote/route.ts

import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { getDefaultCcRecipients, sendEmail, sendAdminNotification } from '@/lib/emailSender'
import { getQuoteReadyEmail } from '@/lib/emailTemplates'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import type { QuoteRow } from '@/types/quote'
import { getClientIp, isRateLimited, validateText } from '@/lib/security'
import {
  calculateItemQuantity,
  calculatePackageItem,
  isScalableQuantityRule,
} from '@/lib/quoteCalculations'
import { getTableSize } from '@/lib/settings'
import { getQuoteEventDeadline, planQuoteFollowups } from '@/lib/quoteFollowupSchedule'
import { clampPublicQuoteItemQuantity, isValidPublicQuoteItemQuantity } from '@/lib/quoteLimits'

interface SubmittedQuoteItem {
  itemId: number
  name?: string
  quantity?: number
  manualQuantity?: number
  isManual?: boolean
  unitPrice?: number
  total?: number
  sourceTier?: string
  unitType?: string
}

interface CatalogItem {
  id: number
  name: string
  base_price: number
  quantity_rule: string | null
  max_capacity: number | null
  default_auto_calculate: boolean | null
  service_id: number
}

interface PackageItemRow {
  item_id: number
  quantity_included: number | null
  is_manual_override: boolean | null
  manual_quantity: number | null
}

export async function POST(request: Request) {
  try {
    if (isRateLimited(`save-quote:${getClientIp(request)}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
    }

    const body = await request.json()

    const {
      token,
      customer_name,
      customer_email,
      customer_phone,
      service_id,
      package_id,
      quote_type,
      guest_count,
      items_snapshot,
      expires_at,
      transport,
    } = body

    // ─── Validate required fields ──────────────────────────────────────────
    if (!token || !customer_email || !guest_count || !items_snapshot) {
      return NextResponse.json(
        {
          error: 'Missing required fields',
        },
        { status: 400 }
      )
    }

    // ─── Validate email ──────────────────────────────────────────────────────
    if (!customer_email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const emailValidation = validateAndFormatEmail(customer_email)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      return NextResponse.json(
        {
          error: emailValidation.error || 'Invalid email address',
          field: 'email',
        },
        { status: 400 }
      )
    }

    // Use the formatted email - now guaranteed to be defined
    const formattedEmail = emailValidation.formattedEmail
    const safeCustomerName = validateText(customer_name, 120)
    const safeCustomerPhone = validateText(customer_phone, 40)
    const safeServiceId = Number(service_id || 1)
    const transportStatus =
      transport && typeof transport === 'object' && 'status' in transport
        ? String(transport.status)
        : 'not_included'
    const transportAmount =
      transport && typeof transport === 'object' && 'amount' in transport
        ? Number(transport.amount || 0)
        : 0
    const transportNote =
      transport && typeof transport === 'object' && 'note' in transport
        ? validateText(String(transport.note || ''), 500)
        : ''

    if (!Number.isInteger(safeServiceId) || safeServiceId < 1) {
      return NextResponse.json({ error: 'Invalid service' }, { status: 400 })
    }

    if (
      !Number.isInteger(guest_count) ||
      guest_count < 1 ||
      guest_count > 500 ||
      !Array.isArray(items_snapshot) ||
      items_snapshot.length === 0 ||
      items_snapshot.length > 100
    ) {
      return NextResponse.json({ error: 'Invalid quote details' }, { status: 400 })
    }

    const setupType = body.setup_type || 'theater'
    if (!['theater', 'restaurant'].includes(setupType)) {
      return NextResponse.json({ error: 'Invalid setup type' }, { status: 400 })
    }
    const safePackageId =
      package_id === null || package_id === undefined ? null : Number(package_id)
    if (safePackageId !== null && (!Number.isInteger(safePackageId) || safePackageId < 1)) {
      return NextResponse.json({ error: 'Invalid package' }, { status: 400 })
    }

    const submittedItems = items_snapshot as SubmittedQuoteItem[]
    if (
      submittedItems.some(
        (item) =>
          !Number.isInteger(item.itemId) ||
          item.itemId <= 0 ||
          (item.isManual && item.quantity === undefined) ||
          (item.quantity !== undefined && !isValidPublicQuoteItemQuantity(item.quantity))
      )
    ) {
      return NextResponse.json({ error: 'Invalid quote items' }, { status: 400 })
    }

    const itemIds = [...new Set(submittedItems.map((item) => item.itemId))]
    const { data: catalogItems, error: catalogError } = await supabase
      .from('items')
      .select(
        'id, name, base_price, quantity_rule, max_capacity, default_auto_calculate, service_id'
      )
      .in('id', itemIds)
      .eq('service_id', safeServiceId)
      .eq('is_active', true)

    if (catalogError || !catalogItems || catalogItems.length !== itemIds.length) {
      console.error('[SaveQuote] Catalog validation failed:', catalogError)
      return NextResponse.json(
        { error: 'Some quote items are no longer available' },
        { status: 400 }
      )
    }

    const catalogById = new Map((catalogItems as CatalogItem[]).map((item) => [item.id, item]))
    const configuredTableSize = await getTableSize()
    const tableSize = configuredTableSize > 0 ? configuredTableSize : 9
    const packageRowsByItemId = new Map<number, PackageItemRow>()
    if (safePackageId !== null) {
      const { data: packageRecord, error: packageError } = await supabase
        .from('packages')
        .select('id')
        .eq('id', safePackageId)
        .eq('service_id', safeServiceId)
        .eq('is_active', true)
        .maybeSingle()
      if (packageError || !packageRecord) {
        return NextResponse.json({ error: 'Selected package is unavailable' }, { status: 400 })
      }

      const { data: packageRows, error: packageRowsError } = await supabase
        .from('package_items')
        .select('item_id, quantity_included, is_manual_override, manual_quantity')
        .eq('package_id', safePackageId)
        .eq('setup_type', setupType)
        .in('item_id', itemIds)
      if (packageRowsError) {
        console.error('[SaveQuote] Package item validation failed:', packageRowsError)
        return NextResponse.json({ error: 'Unable to validate package items' }, { status: 500 })
      }
      for (const row of (packageRows || []) as PackageItemRow[]) {
        packageRowsByItemId.set(row.item_id, row)
      }
    }
    const normalizedItems = await Promise.all(
      submittedItems.map(async (submittedItem) => {
        const catalogItem = catalogById.get(submittedItem.itemId) as CatalogItem
        const quantityRule = catalogItem.quantity_rule || 'fixed'
        const packageRow = packageRowsByItemId.get(catalogItem.id)
        const fallbackQuantity = clampPublicQuoteItemQuantity(submittedItem.quantity ?? 1)
        const packageCalculation = calculatePackageItem(
          {
            basePrice: catalogItem.base_price,
            quantityRule,
            maxCapacity: catalogItem.max_capacity || 0,
            quantityIncluded: packageRow?.quantity_included || fallbackQuantity,
            isManualOverride: packageRow
              ? isScalableQuantityRule(quantityRule) && Boolean(packageRow.is_manual_override)
              : isScalableQuantityRule(quantityRule) && Boolean(submittedItem.isManual),
            manualQuantity: packageRow
              ? packageRow.manual_quantity || packageRow.quantity_included || fallbackQuantity
              : fallbackQuantity,
            defaultAutoCalculate: catalogItem.default_auto_calculate !== false,
          },
          guest_count,
          tableSize
        )
        const calculatedQuantity = packageRow
          ? packageCalculation.quantity
          : await calculateItemQuantity({
              guestCount: guest_count,
              tableCount: Math.ceil(guest_count / tableSize),
              fixedQuantity: fallbackQuantity,
              manualQuantity: fallbackQuantity,
              isManualOverride:
                isScalableQuantityRule(quantityRule) && Boolean(submittedItem.isManual),
              item: {
                id: catalogItem.id,
                name: catalogItem.name,
                quantity_rule: quantityRule,
                max_capacity: catalogItem.max_capacity || 0,
                default_auto_calculate: catalogItem.default_auto_calculate !== false,
              },
            })
        const quantity = clampPublicQuoteItemQuantity(calculatedQuantity)

        return {
          ...submittedItem,
          itemId: catalogItem.id,
          name: catalogItem.name,
          quantity,
          manualQuantity: quantity,
          isManual: false,
          unitPrice: catalogItem.base_price,
          total: catalogItem.base_price * quantity,
        }
      })
    )
    const calculatedTotal = normalizedItems.reduce((sum, item) => sum + item.total, 0)

    // ─── 1. Insert quote into database ──────────────────────────────────────
    // Via a SECURITY DEFINER RPC - anon has no direct grant on `quotes`,
    // by design, so quote creation goes through this one narrow door.
    const serverToken = `qt_${crypto.randomUUID()}`
    const requestedExpiry = new Date(expires_at || '')
    const maxExpiry = Date.now() + 15 * 24 * 60 * 60 * 1000
    const safeExpiry =
      Number.isFinite(requestedExpiry.getTime()) && requestedExpiry.getTime() > Date.now()
        ? new Date(Math.min(requestedExpiry.getTime(), maxExpiry)).toISOString()
        : new Date(maxExpiry).toISOString()

    const { data: rpcData, error } = await supabase
      .rpc('create_quote', {
        p_data: {
          token: serverToken,
          customer_name: safeCustomerName,
          customer_email: formattedEmail,
          customer_phone: safeCustomerPhone,
          service_id: safeServiceId,
          package_id: package_id || null,
          quote_type: quote_type || 'build_your_own',
          guest_count,
          items_snapshot: normalizedItems,
          total_price: calculatedTotal,
          transport_status: ['not_included', 'pending', 'quoted', 'included'].includes(
            transportStatus
          )
            ? transportStatus
            : 'not_included',
          transport_amount:
            transportStatus === 'quoted' || transportStatus === 'included' ? transportAmount : 0,
          transport_note: transportNote || null,
          setup_type: setupType,
          expires_at: safeExpiry,
        },
      })
      .single()

    if (error) {
      console.error('[SaveQuote] Supabase insert error:', error)
      return NextResponse.json({ error: 'Failed to save your quote' }, { status: 500 })
    }

    const data = rpcData as QuoteRow

    // ─── 2. 🚀 SEND QUOTE READY EMAIL IMMEDIATELY ──────────────────────────
    let emailSent = false
    if (data) {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'
        const privateLink = `${baseUrl}/quote/build/${data.token}`

        // Generate the email content
        const emailContent = getQuoteReadyEmail({
          customerName: data.customer_name || 'there',
          quoteTotal: data.total_price || 0,
          privateLink: privateLink,
          quoteToken: data.token,
          expiresAt: data.expires_at,
          transportSummary:
            data.transport_status && data.transport_status !== 'not_included'
              ? `Transport ${data.transport_status === 'quoted' ? `quoted at ${new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Number(data.transport_amount || 0))}` : 'is included'}${data.transport_note ? ` • ${data.transport_note}` : ''}`
              : 'Transport is not included. A separate transport quote will be prepared after venue confirmation.',
        })

        // Send immediately
        const result = await sendEmail(formattedEmail, emailContent.subject, emailContent.html)

        if (result.success) {
          emailSent = true
          await supabase.rpc('record_outbound_email_message', {
            p_client_id: data.client_id || null,
            p_quote_id: data.id || null,
            p_email_queue_id: null,
            p_customer_email: formattedEmail,
            p_cc_emails: getDefaultCcRecipients(formattedEmail),
            p_subject: emailContent.subject,
            p_html_body: emailContent.html,
            p_text_body: null,
            p_status: 'sent',
            p_provider_message_id: result.data?.id || null,
            p_sent_at: new Date().toISOString(),
          })
          console.log(`[SaveQuote] ✅ Quote ready email sent to ${formattedEmail}`)
        } else {
          console.error(`[SaveQuote] ❌ Failed to send quote ready email:`, result.error)
        }
      } catch (emailError) {
        console.error('[SaveQuote] ❌ Email error:', emailError)
      }

      // ─── 2b. Notify admin of the new quote ─────────────────────────────
      try {
        await sendAdminNotification({
          customer_name: data.customer_name || undefined,
          customer_email: formattedEmail,
          total_price: data.total_price,
          quote_type: quote_type || 'build_your_own',
          token: data.token,
        })
        console.log('[SaveQuote] ✅ Admin notification sent')
      } catch (adminError) {
        console.error('[SaveQuote] ❌ Failed to send admin notification:', adminError)
      }

      // ─── 3. Schedule the remaining emails (Day 3, 7, 9, 12, 14, 15) ──────
      await scheduleFutureQuoteEmails(
        data.token,
        formattedEmail,
        data.customer_name || '',
        data.expires_at,
        body.event_date || null
      )
    }

    return NextResponse.json({ success: true, email_sent: emailSent, quote: data })
  } catch (error) {
    console.error('[SaveQuote] API error:', error)
    return NextResponse.json({ error: 'Failed to save your quote' }, { status: 500 })
  }
}

// ─── Helper: Schedule only future emails (not quote_ready) ──────────────────
async function scheduleFutureQuoteEmails(
  quoteToken: string,
  customerEmail: string,
  customerName: string,
  expiresAt: string,
  eventDate: string | null
) {
  try {
    const now = new Date()
    const expiryDate = new Date(expiresAt)
    const plans = planQuoteFollowups({
      now,
      expiresAt: expiryDate,
      eventDate,
      profile: 'full_nurture',
    })
    const rows = plans.map((plan) => {
      return {
        quote_token: quoteToken,
        customer_email: customerEmail,
        customer_name: customerName || 'there',
        email_type: plan.emailType,
        scheduled_for: plan.scheduledFor.toISOString(),
        sequence_step: plan.sequenceStep,
        event_deadline: eventDate ? getQuoteEventDeadline(eventDate)?.toISOString() : null,
      }
    })

    if (rows.length === 0) return

    // A direct anon insert into email_queue is rejected by RLS (42501)
    // regardless of row shape - goes through a SECURITY DEFINER RPC instead,
    // same pattern as create_quote / subscribe_to_newsletter / the newsletter
    // pipeline's queue_newsletter_emails.
    const { error } = await supabase.rpc('queue_quote_drip_emails', { p_rows: rows })

    if (error) {
      console.error('[SaveQuote] Error queueing drip emails:', error)
      return
    }

    console.log(`[SaveQuote] ✅ Scheduled ${rows.length} future emails for ${customerEmail}`)
  } catch (error) {
    console.error('[SaveQuote] Error scheduling future emails:', error)
  }
}
