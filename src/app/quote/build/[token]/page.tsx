'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Calendar,
  ArrowLeft,
  AlertTriangle,
  Package,
  Eye,
  Download,
  Phone,
  MessageCircle,
  Mail,
  Clock,
  RefreshCw,
  Copy,
  Copyright,
  X,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { ExpirationTimer } from '@/components/ui/ExpirationTimer'
import { ItemThumbnail } from '@/components/quote/ItemThumbnail'
import { AssistedQuoteRequest } from '@/components/quote/AssistedQuoteRequest'
import { getEffectiveQuoteStatus, isQuoteExpired } from '@/lib/quoteExpiry'
import { getItemPriceQuantityLabel, getItemPriceUnitLabel } from '@/lib/quoteCalculations'
import { BUDGET_CONVERSATION_COPY } from '@/lib/quoteConversationCopy'
import { FLOOR_PLAN_COPYRIGHT_NOTICE } from '@/lib/floorPlan'
import type { CartItem, ExtraService, SavedQuote } from '@/types/quote'

// This page reads a quote from two different sources with two different casings:
// the `get_quote_by_token` RPC (snake_case DB row) or a localStorage fallback
// (camelCase SavedQuote). Every field the render logic touches is optional here
// because only one "side" is ever actually populated, depending on the source.
interface ViewableQuote {
  status?: string
  token?: string
  expires_at?: string
  expiresAt?: string
  total_price?: number
  total?: number
  customer_name?: string
  customerName?: string
  customer_email?: string
  customerEmail?: string
  customer_phone?: string
  event_date?: string
  client_note?: string
  prepared_by_name?: string
  floor_plan_url?: string | null
  transport_status?: 'not_included' | 'pending' | 'quoted' | 'included'
  transport_amount?: number | null
  transport_note?: string | null
  extra_services?: ExtraService[]
  created_by_type?: string
  service_id?: number | null
  event_type?: string | null
  client_edit_status?: 'closed' | 'open' | 'pending_review'
  client_edit_expires_at?: string | null
  current_revision_id?: number | null
  guest_count?: number
  guestCount?: number
  created_at?: string
  createdAt?: string
  items_snapshot?: CartItem[]
  items?: CartItem[]
}

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

export default function ViewBuildQuotePage() {
  const params = useParams()
  const token = params.token as string

  const [quote, setQuote] = useState<ViewableQuote | null>(null)
  const [loading, setLoading] = useState(true)
  const [expired, setExpired] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedItem, setSelectedItem] = useState<CartItem | null>(null)

  useEffect(() => {
    document.body.style.overflow = selectedItem ? 'hidden' : ''
    document.body.style.touchAction = selectedItem ? 'none' : ''

    return () => {
      document.body.style.overflow = ''
      document.body.style.touchAction = ''
    }
  }, [selectedItem])

  useEffect(() => {
    async function fetchQuote() {
      try {
        setLoading(true)

        // First try to fetch from database - via a SECURITY DEFINER RPC so an
        // anonymous visitor can only ever look up the exact quote whose token
        // they already have, not browse/dump the quotes table directly.
        const { data, error: dbError } = await supabase
          .rpc('get_quote_by_token', { p_token: token })
          .single()
        const dbQuote = data as ViewableQuote

        if (dbQuote) {
          const { data: editState } = await supabase.rpc('get_quote_edit_state', { p_token: token })
          if (editState && typeof editState === 'object') {
            Object.assign(dbQuote, editState as Partial<ViewableQuote>)
          }

          const snapshotItems = dbQuote.items_snapshot || []
          if (snapshotItems.length > 0) {
            const catalogQuery = supabase.from('items').select('id, image_url, category_id')
            const { data: catalogItems } = await (
              dbQuote.service_id ? catalogQuery.eq('service_id', dbQuote.service_id) : catalogQuery
            ).in(
              'id',
              snapshotItems.map((item) => item.itemId)
            )
            const catalogById = new Map((catalogItems || []).map((item) => [item.id, item]))
            dbQuote.items_snapshot = snapshotItems.map((item) => ({
              ...item,
              imageUrl: item.imageUrl || catalogById.get(item.itemId)?.image_url || null,
            }))
          }
        }

        if (dbQuote) {
          const isExpired = isQuoteExpired(dbQuote)

          if (isExpired) {
            setExpired(true)
            setQuote(dbQuote)
          } else {
            setQuote(dbQuote)
            await supabase.rpc('increment_quote_view', { p_token: token })
          }
          setLoading(false)
          return
        }

        // If not in database, try localStorage (fallback)
        const savedQuotes: SavedQuote[] = JSON.parse(
          localStorage.getItem('savedBuildQuotes') || '[]'
        )
        const localQuote = savedQuotes.find((q) => q.token === token)

        if (localQuote) {
          const expiresAt = new Date(localQuote.expiresAt)
          if (expiresAt < new Date()) {
            setExpired(true)
            setQuote(localQuote) // Keep quote data for displaying expiry date
          } else {
            setQuote(localQuote)
          }
        } else {
          setError('Quote not found')
        }
      } catch (err) {
        console.error('Error fetching quote:', err)
        setError('Failed to load quote')
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      fetchQuote()
    }
  }, [token])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (error || (!quote && !expired)) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-32 text-center">
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle size={32} className="text-red-500" />
          </div>
          <h1 className="text-3xl font-light text-foreground mb-3">Quote Not Found</h1>
          <p className="text-foreground/60 mb-8">
            The quote you&apos;re looking for doesn&apos;t exist or has been removed.
          </p>
          <Link
            href="/quote"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium"
            style={{ background: gold.metallic, color: 'black' }}
          >
            <ArrowLeft size={14} /> Start a New Quote
          </Link>
        </div>
      </div>
    )
  }

  // ─── Enhanced Expired Quote UI ───
  if (expired) {
    const expiryDate = quote?.expires_at
      ? new Date(quote.expires_at).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : 'a previous date'

    const totalAmount = quote?.total_price || quote?.total || 0
    const customerName = quote?.customer_name || quote?.customerName || 'a customer'
    const customerEmail = quote?.customer_email || quote?.customerEmail || ''
    const fullToken = quote?.token || token || ''
    const shortToken = fullToken.slice(-8)

    // Build the WhatsApp message - clean and natural
    const whatsappMessage = `Hi Events District Team,

I would like to reactivate my expired quote.

Quote Token: ${fullToken}.
Customer Name: ${customerName}.
${customerEmail ? `Customer Email: ${customerEmail}.\n` : ''}Original Total: KES ${totalAmount.toLocaleString()}.
Expired On: ${expiryDate}.

Thank you!`

    // Build the email subject and body - clean and natural
    const emailSubject = `Reactivate My Expired Quote. ${shortToken}`
    const emailBody = `Hi Events District Team,

I would like to reactivate my expired quote.

Quote Token: ${fullToken}.
Customer Name: ${customerName}.
${customerEmail ? `Customer Email: ${customerEmail}.\n` : ''}Original Total: KES ${totalAmount.toLocaleString()}.
Expired On: ${expiryDate}.

Thank you!`

    // Build the share via email (for sharing quote with others)
    const shareSubject = `My Event Quote. ${shortToken}`
    const shareBody = `I've received a quote for KES ${totalAmount.toLocaleString()} from Events District.

View my quote here: ${window.location.origin}/quote/build/${fullToken}

Quote Token: ${fullToken}`

    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full rounded-2xl p-8 text-center border"
          style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.03)' }}
        >
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
            <Clock size={36} className="text-red-500" />
          </div>
          <h1 className="text-2xl font-light text-foreground mb-2">Your Quote Has Expired</h1>
          <p className="text-foreground/60 text-sm mb-1">
            This quote was valid until <strong className="text-foreground">{expiryDate}</strong>
          </p>
          {totalAmount > 0 && (
            <p className="text-foreground/50 text-sm mb-6">
              Original total:{' '}
              <span className="text-foreground font-medium">
                KES {totalAmount.toLocaleString()}
              </span>
            </p>
          )}

          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6">
            <p className="text-sm text-foreground/80">
              Good news! We&apos;ve saved your selections. Contact us to reactivate your quote with
              updated pricing.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {/* WhatsApp - Primary Action */}
            <a
              href={`https://wa.me/254768842000?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105 flex items-center justify-center gap-2"
              style={{ background: gold.metallic }}
            >
              <MessageCircle size={14} className="inline" /> Reactivate via WhatsApp
            </a>

            {/* Email - Secondary Action */}
            <a
              href={`mailto:hello@eventsdistrict.co.ke?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
              className="py-3 rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5 flex items-center justify-center gap-2"
              style={{ borderColor: gold.border }}
            >
              <Mail size={14} className="inline" /> Reactivate via Email
            </a>

            {/* Divider with "OR" */}
            <div className="flex items-center gap-3 my-1">
              <div className="flex-1 h-px" style={{ background: gold.border }} />
              <span className="text-[8px] uppercase tracking-widest text-foreground/30">or</span>
              <div className="flex-1 h-px" style={{ background: gold.border }} />
            </div>

            {/* Start New Quote - Alternative */}
            <Link
              href="/quote/wedding"
              className="py-3 rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5 flex items-center justify-center gap-2"
              style={{ borderColor: gold.border }}
            >
              Start a New Quote
            </Link>
          </div>

          {/* Quote Reference Info */}
          <div className="mt-6 pt-4 border-t" style={{ borderColor: gold.border }}>
            <p className="text-[8px] text-foreground/30 font-mono">Quote Token: {fullToken}</p>
            <p className="text-[9px] text-foreground/30 mt-2">
              We&apos;ll respond within 24 hours. No pressure. We&apos;re here to help.
            </p>
          </div>
        </motion.div>
      </div>
    )
  }

  // Guaranteed non-null past this point: the earlier guard already returns
  // for (!quote && !expired), and the expired branch above always returns -
  // so reaching here with quote still null would already have been a runtime
  // crash on quote.items_snapshot below under the old (implicitly-any) code.
  if (!quote) return null

  // Parse items from snapshot
  const items = quote.items_snapshot || quote.items || []
  const total = quote.total_price ?? quote.total ?? 0
  const guestCount =
    quote.guest_count != null
      ? quote.guest_count
      : quote.guestCount != null
        ? quote.guestCount
        : undefined
  const customerName = quote.customer_name || quote.customerName
  const customerEmail = quote.customer_email || quote.customerEmail
  const customerPhone = quote.customer_phone || null
  const eventDate = quote.event_date
  const eventType = quote.event_type?.trim()
  const clientNote = quote.client_note
  const preparedByName = quote.prepared_by_name || 'Events District'
  const transportStatus = quote.transport_status || 'not_included'
  const transportAmount = Number(quote.transport_amount || 0)
  const transportNote = quote.transport_note || ''
  const extraServices = quote.extra_services || []
  const isAdminPrepared = quote.created_by_type === 'admin'
  const createdAt = quote.created_at || quote.createdAt
  const expiresAt = quote.expires_at || quote.expiresAt
  const fullToken = quote.token || token || ''
  const clientEditIsOpen =
    quote.client_edit_status === 'open' && Boolean(quote.client_edit_expires_at)
  const clientEditIsPending = quote.client_edit_status === 'pending_review'

  return (
    <div className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <Link
            href="/quote"
            className="text-xs text-foreground/40 hover:text-foreground flex items-center gap-1"
          >
            <ArrowLeft size={12} /> Back to Quote Builder
          </Link>
          <div className="flex items-center gap-4">
            {expiresAt && (
              <div className="flex items-center gap-2 text-[10px] text-foreground/40">
                <Calendar size={10} />
                Expires: {new Date(expiresAt).toLocaleDateString()}
              </div>
            )}
            {expiresAt && <ExpirationTimer expiresAt={expiresAt} className="text-[10px]" />}
            <div className="flex items-center gap-2 text-[10px] text-foreground/40">
              <Eye size={10} />
              Quote ID: {fullToken.slice(-8) || 'N/A'}
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border p-6 md:p-8"
          style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.03)' }}
        >
          <div className="mb-7 border-b pb-7" style={{ borderColor: gold.border }}>
            <p
              className="mb-3 text-[10px] uppercase tracking-[0.3em]"
              style={{ color: gold.light }}
            >
              Your Events District plan
            </p>
            <h1 className="max-w-2xl text-4xl font-light leading-tight text-foreground md:text-5xl">
              {customerName ? `${customerName}, this is your event.` : 'This is your event plan.'}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-foreground/60">
              {isAdminPrepared
                ? `${preparedByName} prepared these details around your vision. Everything here is yours to review, refine, and make real.`
                : 'Your selections, your priorities, and your way of bringing the day together, saved in one place.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-foreground/45">
              <span className="inline-flex items-center gap-2">
                <Package size={13} style={{ color: gold.light }} />
                Personal proposal
              </span>
              {eventType && <span>{eventType}</span>}
              {eventDate && (
                <span className="inline-flex items-center gap-2">
                  <Calendar size={13} style={{ color: gold.light }} />
                  {new Date(`${eventDate}T12:00:00`).toLocaleDateString()}
                </span>
              )}
              {createdAt && <span>Created {new Date(createdAt).toLocaleDateString()}</span>}
            </div>
          </div>

          <div
            className="mb-6 rounded-xl border p-4"
            style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.05)' }}
          >
            <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: gold.light }}>
              Made for your moment
            </p>
            <p className="mt-2 text-sm leading-6 text-foreground/60">
              {isAdminPrepared
                ? 'Take your time with the details. Your plan can be shaped around your budget and priorities in conversation with our team.'
                : 'You can return to this plan whenever you are ready. Your selections will be waiting for you, and our team can discuss the plan around your budget and priorities.'}
            </p>
            <p className="mt-3 text-xs leading-5 text-foreground/55">{BUDGET_CONVERSATION_COPY}</p>
            {eventDate && (
              <p className="mt-3 flex items-center gap-2 text-xs text-foreground/60">
                <Calendar size={13} style={{ color: gold.light }} />
                Event date: {new Date(`${eventDate}T12:00:00`).toLocaleDateString()}
              </p>
            )}
            {clientNote && (
              <p
                className="mt-3 border-t pt-3 text-sm leading-6 text-foreground/70"
                style={{ borderColor: gold.border }}
              >
                {clientNote}
              </p>
            )}
          </div>

          {(clientEditIsOpen || clientEditIsPending) && (
            <div
              className="mb-6 rounded-xl border p-4"
              style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.05)' }}
            >
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: gold.light }}>
                {clientEditIsPending
                  ? 'Your requested changes are under review'
                  : 'You can shape this plan with us'}
              </p>
              <p className="mt-2 text-sm leading-6 text-foreground/60">
                {clientEditIsPending
                  ? 'The Events District team is reviewing your requested changes. Your current approved quote remains the active version until we confirm and send an update.'
                  : 'You can adjust the items, quantities, guest count, event date, and note before the window closes. We will review the request and send any updated price only after confirmation.'}
              </p>
              {clientEditIsOpen && quote.client_edit_expires_at && (
                <p className="mt-3 text-xs text-foreground/50">
                  Editing closes {new Date(quote.client_edit_expires_at).toLocaleString()}.
                  Submitting changes does not send an email automatically.
                </p>
              )}
              {clientEditIsOpen && (
                <Link
                  href={`/quote/build/${fullToken}/edit`}
                  className="mt-4 inline-flex rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-black"
                  style={{ background: gold.metallic }}
                >
                  Edit this plan
                </Link>
              )}
            </div>
          )}

          <div className="mb-6 rounded-xl border p-4" style={{ borderColor: gold.border }}>
            <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: gold.light }}>
              Prefer a personal hand?
            </p>
            <p className="mt-2 text-sm leading-6 text-foreground/60">
              Share your budget and priorities. Ask Events District to review these selections and
              discuss the next version with you.
            </p>
            <div className="mt-4">
              <AssistedQuoteRequest
                eventType={eventType || 'Saved quote'}
                serviceId={quote.service_id ?? undefined}
                guestCount={guestCount}
                quoteToken={fullToken}
                requestedItems={items}
                buttonLabel="Ask us to build this with you"
                compact
              />
            </div>
          </div>

          {/* Items List */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-foreground mb-3">Items in your quote</h3>
            <div className="space-y-3">
              {items.map((item, idx: number) => {
                const itemTotal = Number(item.total || item.unitPrice * item.quantity || 0)
                const itemPrice = Number(
                  item.negotiatedPrice ?? item.basePrice ?? item.unitPrice ?? 0
                )

                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-2 border-b border-foreground/10"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="group relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 border border-transparent transition-colors hover:border-amber-400/40"
                        aria-label={`Preview ${item.name}`}
                      >
                        <ItemThumbnail
                          src={item.imageUrl || undefined}
                          alt={item.name}
                          category={item.categoryName}
                          iconClassName="w-1/2 h-1/2"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                          <Eye size={14} className="text-white" />
                        </div>
                      </button>

                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="text-left text-sm text-foreground transition-colors hover:text-foreground/80"
                        >
                          {item.name}
                        </button>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-foreground/40">
                          {quote.service_id == null && item.serviceName && (
                            <span>{item.serviceName}</span>
                          )}
                          <span>
                            ×{' '}
                            {getItemPriceQuantityLabel(
                              item.quantity,
                              item.quantityRule,
                              item.unitType
                            )}
                          </span>
                          {itemPrice > 0 && (
                            <span>
                              • KES {itemPrice.toLocaleString()} per{' '}
                              {getItemPriceUnitLabel(item.quantityRule, item.unitType)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="text-sm font-medium" style={{ color: gold.light }}>
                      KES {itemTotal.toLocaleString()}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Total */}
          {(transportStatus === 'quoted' || transportStatus === 'included') && (
            <div
              className="mt-4 rounded-xl border p-3"
              style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.04)' }}
            >
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: gold.light }}>
                Transport
              </p>
              <div className="mt-2 flex items-center justify-between text-sm text-foreground/70">
                <span>{transportStatus === 'quoted' ? 'Quoted separately' : 'Included'}</span>
                <strong style={{ color: gold.light }}>
                  KES {transportAmount.toLocaleString()}
                </strong>
              </div>
              {transportNote && <p className="mt-2 text-xs text-foreground/50">{transportNote}</p>}
            </div>
          )}
          {extraServices.length > 0 && (
            <div
              className="mt-4 rounded-xl border p-3"
              style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.04)' }}
            >
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: gold.light }}>
                Additional services
              </p>
              <div className="mt-2 space-y-2">
                {extraServices.map((service, index) => (
                  <div
                    key={`${service.name}-${index}`}
                    className="flex items-center justify-between gap-3 text-sm text-foreground/70"
                  >
                    <span className="min-w-0 break-words">
                      {service.name}{' '}
                      <span className="text-xs text-foreground/40">× {service.quantity}</span>
                    </span>
                    <strong className="shrink-0" style={{ color: gold.light }}>
                      KES{' '}
                      {Number(
                        service.total || service.unitPrice * service.quantity
                      ).toLocaleString()}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
          {transportStatus === 'not_included' && (
            <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-400">
              Transport is not included in this quote. A separate transport quote will be prepared
              after venue confirmation.
            </div>
          )}
          <div
            className="flex justify-between items-center pt-4 border-t"
            style={{ borderColor: gold.border }}
          >
            <span className="text-lg font-medium text-foreground">Total</span>
            <span className="text-2xl font-light" style={{ color: gold.light }}>
              KES {total?.toLocaleString()}
            </span>
          </div>

          {/* Guest Count */}
          {guestCount && (
            <div className="mt-3 text-center text-xs text-foreground/40">
              Based on {guestCount} guests
            </div>
          )}

          {/* Quick Actions */}
          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            <Link
              href="/quote"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              Build Another Quote
            </Link>

            {/* WhatsApp Inquiry with full context */}
            <a
              href={`https://wa.me/+254768842000?text=${encodeURIComponent(
                `Hi Events District Team,

I'm interested in my quote.

Quote Token: ${fullToken}.
Name: ${customerName || 'N/A'}.
Total: KES ${total?.toLocaleString() || '0'}.
Guests: ${guestCount || 'N/A'}.

Please get back to me.

Thank you!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105"
              style={{ background: gold.metallic }}
            >
              <MessageCircle size={12} className="inline mr-1" /> Inquire on WhatsApp
            </a>
          </div>

          {/* Contact Options */}
          <div
            className="flex items-center justify-center gap-4 mt-6 pt-4 border-t"
            style={{ borderColor: gold.border }}
          >
            {/* Share via Email - with quote link */}
            <a
              href={`mailto:?subject=My%20Event%20Quote%20${fullToken.slice(-8)}&body=I've%20received%20a%20quote%20for%20KES%20${total?.toLocaleString()}%20from%20Events%20District.%0A%0AView%20my%20quote%20here%3A%20${window.location.origin}/quote/build/${fullToken}%0A%0AQuote%20Token%3A%20${fullToken}`}
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Mail size={12} /> Share via Email
            </a>
            <span className="text-foreground/20">•</span>

            {/* Copy Quote Link */}
            <button
              onClick={() => {
                const link = `${window.location.origin}/quote/build/${fullToken}`
                navigator.clipboard.writeText(link)
                alert('✅ Quote link copied to clipboard!')
              }}
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Copy size={12} /> Copy Link
            </button>
            <span className="text-foreground/20">•</span>

            {/* Call Us */}
            <a
              href="tel:+254768842000"
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Phone size={12} /> Call Us
            </a>
          </div>

          {/* Quote Token Reference */}
          <div className="mt-4 text-center">
            <p className="text-[8px] text-foreground/30 font-mono">Token: {fullToken}</p>
          </div>

          {/* Reassurance Message */}
          <div className="mt-4 text-center">
            <p className="text-[9px] text-foreground/30">
              We&apos;ll follow up within 24 hours · No hidden fees · Customization available
            </p>
          </div>

          {quote.floor_plan_url && (
            <section
              className="mt-8 border-t pt-7"
              style={{ borderColor: gold.border }}
              aria-labelledby="quote-floor-plan-title"
            >
              <div className="mb-4">
                <p className="text-[9px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
                  Space plan
                </p>
                <h2
                  id="quote-floor-plan-title"
                  className="mt-1 text-xl font-light text-foreground sm:text-2xl"
                >
                  Your floor plan
                </h2>
              </div>
              <div
                className="relative aspect-video overflow-hidden rounded-xl border bg-foreground/5"
                style={{ borderColor: gold.border }}
              >
                <Image
                  src={quote.floor_plan_url}
                  alt="Floor plan prepared for this event"
                  fill
                  sizes="(max-width: 768px) 100vw, 768px"
                  className="select-none object-contain"
                  draggable={false}
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/70 px-3 py-2 text-[9px] uppercase tracking-wider text-white sm:px-4 sm:text-[10px]">
                  <Copyright size={13} className="shrink-0" />
                  <span>Events District · Confidential · No external sharing</span>
                </div>
              </div>
              <p className="mt-3 rounded-lg border p-3 text-xs leading-5 text-foreground/60 sm:p-4">
                {FLOOR_PLAN_COPYRIGHT_NOTICE}
              </p>
            </section>
          )}
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 px-3 py-4 backdrop-blur-sm sm:px-4 sm:py-20"
            onClick={() => setSelectedItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="relative max-h-[calc(100dvh-2rem)] w-[min(92vw,22rem)] overflow-hidden rounded-2xl border bg-background shadow-2xl sm:max-h-[calc(100dvh-9rem)] sm:w-[min(94vw,42rem)] lg:w-[min(92vw,64rem)]"
              style={{ borderColor: gold.border }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex max-h-[calc(100dvh-2rem)] flex-col md:max-h-none md:flex-row sm:max-h-[calc(100dvh-9rem)]">
                <div
                  className="relative mx-0 w-full shrink-0 overflow-hidden border-b bg-foreground/5 sm:mx-0 sm:w-full sm:max-w-none md:mx-0 md:w-[18rem] md:min-w-[18rem] md:max-w-none md:border-b-0 md:border-r lg:w-[24rem] lg:min-w-[24rem]"
                  style={{ borderColor: gold.border }}
                >
                  <div className="relative aspect-square w-full md:h-full md:aspect-auto lg:h-auto lg:aspect-square">
                    <ItemThumbnail
                      src={selectedItem.imageUrl || undefined}
                      alt={selectedItem.name}
                      category={selectedItem.categoryName}
                      iconClassName="w-1/4 h-1/4"
                      className="block h-full w-full object-cover scale-[1.12] md:scale-[1.06] lg:object-contain lg:scale-100"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 md:hidden"
                    aria-label="Close item preview"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="min-w-0 flex-1 p-3 pb-6 sm:p-4 sm:pb-6 md:p-5 md:pb-6 lg:p-6">
                  <div className="mb-2 flex items-start justify-between gap-3 lg:mb-4 lg:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="text-[8px] uppercase tracking-[0.24em] text-foreground/40 md:text-[9px]">
                        {selectedItem.categoryName || 'Item'}
                      </p>
                      <h3 className="mt-1 text-base font-light text-foreground sm:text-lg md:text-xl">
                        {selectedItem.name}
                      </h3>
                    </div>
                    <div className="flex shrink-0 items-start gap-2 lg:items-center lg:gap-4">
                      <div className="text-right">
                        <p className="text-[8px] uppercase tracking-[0.2em] text-foreground/40 md:text-[9px]">
                          total
                        </p>
                        <p
                          className="mt-1 text-sm font-medium sm:text-base md:text-lg"
                          style={{ color: gold.light }}
                        >
                          KES{' '}
                          {Number(
                            selectedItem.total ||
                              selectedItem.unitPrice * selectedItem.quantity ||
                              0
                          ).toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedItem(null)}
                        className="hidden h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 md:flex"
                        aria-label="Close item preview"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="mb-3 flex flex-wrap gap-1.5 text-[9px] text-foreground/55 md:text-[10px]">
                    <span
                      className="rounded-full border px-1.5 py-1"
                      style={{ borderColor: gold.border }}
                    >
                      Qty:{' '}
                      {getItemPriceQuantityLabel(
                        selectedItem.quantity,
                        selectedItem.quantityRule,
                        selectedItem.unitType
                      )}
                    </span>
                    <span
                      className="rounded-full border px-1.5 py-1"
                      style={{ borderColor: gold.border }}
                    >
                      KES{' '}
                      {Number(
                        selectedItem.negotiatedPrice ??
                          selectedItem.basePrice ??
                          selectedItem.unitPrice ??
                          0
                      ).toLocaleString()}{' '}
                      per {getItemPriceUnitLabel(selectedItem.quantityRule, selectedItem.unitType)}
                    </span>
                  </div>

                  <p className="text-xs leading-5 text-foreground/70 md:text-sm md:leading-6 lg:leading-7">
                    {selectedItem.description ||
                      'No additional description was provided for this item.'}
                  </p>

                  <div
                    className="mt-3 rounded-xl border p-2.5 md:p-3 lg:mt-4 lg:p-4"
                    style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.04)' }}
                  >
                    <p
                      className="text-[8px] uppercase tracking-[0.25em] md:text-[9px]"
                      style={{ color: gold.light }}
                    >
                      What you need
                    </p>
                    <div className="mt-2 space-y-1.5 text-xs text-foreground/70 md:text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span>Unit price</span>
                        <strong>
                          KES{' '}
                          {Number(
                            selectedItem.negotiatedPrice ??
                              selectedItem.basePrice ??
                              selectedItem.unitPrice ??
                              0
                          ).toLocaleString()}{' '}
                          per{' '}
                          {getItemPriceUnitLabel(selectedItem.quantityRule, selectedItem.unitType)}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Quantity</span>
                        <strong>
                          {getItemPriceQuantityLabel(
                            selectedItem.quantity,
                            selectedItem.quantityRule,
                            selectedItem.unitType
                          )}
                        </strong>
                      </div>
                      <div
                        className="flex items-center justify-between gap-3 border-t pt-1.5"
                        style={{ borderColor: gold.border }}
                      >
                        <span>Subtotal</span>
                        <strong style={{ color: gold.light }}>
                          KES{' '}
                          {Number(
                            selectedItem.total ||
                              selectedItem.unitPrice * selectedItem.quantity ||
                              0
                          ).toLocaleString()}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="hidden mt-3 w-full rounded-full border px-3 py-2 text-[9px] uppercase tracking-[0.2em] text-foreground/70 transition-colors hover:bg-foreground/5 md:mt-4 md:text-[10px] lg:block"
                    style={{ borderColor: gold.border }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
