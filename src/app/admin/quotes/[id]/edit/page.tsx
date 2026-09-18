'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Download, Loader2, Mail, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { useGold } from '@/hooks/useGold'
import { calculateItemQuantity } from '@/lib/quoteCalculations'
import { useParams } from 'next/navigation'
import type { CartItem } from '@/types/quote'

interface QuoteRow {
  id: number
  token: string
  client_id: string | null
  customer_name: string | null
  customer_email: string
  customer_phone: string | null
  service_id: number
  guest_count: number
  total_price: number
  items_snapshot: CartItem[]
  event_date: string | null
  client_note: string | null
  prepared_by_name: string | null
  expires_at: string
  automation_profile: 'one_time' | 'assisted' | 'full_nurture'
}

interface CatalogItem {
  id: number
  name: string
  base_price: number
  unit_type: string
  source_tier: string
  quantity_rule: string
  max_capacity: number
  default_auto_calculate: boolean
  image_url?: string | null
  category_id?: number | null
  description?: string | null
  category_name?: string
}

interface PendingRevision {
  id: number
  status: 'draft' | 'pending_review' | 'approved' | 'sent' | 'rejected' | 'superseded'
  items_snapshot: CartItem[]
  guest_count: number
  event_date: string | null
  client_note: string | null
}

interface DraftItem extends CartItem {
  catalogAvailable: boolean
  originalUnitPrice: number
}

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

function formatCurrency(value: number) {
  return `KES ${value.toLocaleString('en-KE')}`
}

function stripDraftMetadata(item: DraftItem): CartItem {
  return {
    itemId: item.itemId,
    name: item.name,
    quantity: item.quantity,
    manualQuantity: item.manualQuantity,
    isManual: item.isManual,
    unitPrice: item.unitPrice,
    total: item.total,
    sourceTier: item.sourceTier,
    unitType: item.unitType,
    categoryName: item.categoryName,
    description: item.description || null,
    basePrice: item.basePrice ?? item.originalUnitPrice ?? item.unitPrice,
    negotiatedPrice: item.negotiatedPrice,
    discountAmount: item.discountAmount ?? 0,
    discountReason: item.discountReason || '',
    imageUrl: item.imageUrl || null,
  }
}

export default function EditAdminQuotePage() {
  const params = useParams()
  const quoteId = Number(params.id)
  const goldTheme = useGold()
  const [quote, setQuote] = useState<QuoteRow | null>(null)
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [items, setItems] = useState<DraftItem[]>([])
  const [guestCount, setGuestCount] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [clientNote, setClientNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)

  const goldColors = { light: goldTheme.colors.light, border: goldTheme.colors.border }
  const total = items.reduce((sum, item) => sum + item.total, 0)
  const priceDifference = total - (quote?.total_price || 0)
  const availableToAdd = catalog.filter(
    (item) => !items.some((selected) => selected.itemId === item.id)
  )

  useEffect(() => {
    async function load() {
      if (!Number.isInteger(quoteId)) return
      const { data, error } = await supabase
        .from('quotes')
        .select(
          'id, token, client_id, customer_name, customer_email, customer_phone, service_id, guest_count, total_price, items_snapshot, event_date, client_note, prepared_by_name, expires_at, automation_profile'
        )
        .eq('id', quoteId)
        .single()
      if (error || !data) {
        toast.error('Unable to load this quote')
        setLoading(false)
        return
      }
      const row = data as QuoteRow
      const { data: pendingRevision } = await supabase
        .from('quote_revisions')
        .select('id, status, items_snapshot, guest_count, event_date, client_note')
        .eq('quote_id', row.id)
        .eq('status', 'pending_review')
        .order('revision_number', { ascending: false })
        .limit(1)
        .maybeSingle()
      const [catalogResult, categoryResult] = await Promise.all([
        supabase
          .from('items')
          .select(
            'id, name, base_price, unit_type, source_tier, quantity_rule, max_capacity, default_auto_calculate, image_url, category_id, description'
          )
          .eq('service_id', row.service_id)
          .eq('is_active', true)
          .order('name'),
        supabase
          .from('categories')
          .select('id, name')
          .eq('service_id', row.service_id)
          .eq('is_active', true)
          .order('display_order'),
      ])
      if (catalogResult.error || categoryResult.error) {
        toast.error('Unable to load the current catalog')
        setLoading(false)
        return
      }
      const currentCatalog = (catalogResult.data || []) as CatalogItem[]
      const categoryNames = new Map(
        (categoryResult.data || []).map((category) => [category.id, category.name])
      )
      const byId = new Map(
        currentCatalog.map((item) => [
          item.id,
          { ...item, category_name: categoryNames.get(item.category_id || 0) || 'Uncategorised' },
        ])
      )
      const sourceRevision = pendingRevision as PendingRevision | null
      const sourceItems = sourceRevision?.items_snapshot || row.items_snapshot || []
      const draftItems = sourceItems.map((savedItem) => {
        const current = byId.get(savedItem.itemId)
        const unitPrice = current?.base_price ?? savedItem.unitPrice
        return {
          ...savedItem,
          name: current?.name || savedItem.name,
          unitPrice,
          total: unitPrice * savedItem.quantity,
          catalogAvailable: Boolean(current),
          originalUnitPrice: savedItem.unitPrice,
          imageUrl: current?.image_url || savedItem.imageUrl || null,
          categoryName: current?.category_name || savedItem.categoryName || 'Uncategorised',
          description: current?.description || savedItem.description || null,
          basePrice: current?.base_price ?? savedItem.basePrice ?? savedItem.unitPrice,
          discountAmount: savedItem.discountAmount ?? 0,
          discountReason: savedItem.discountReason || '',
          negotiatedPrice: savedItem.negotiatedPrice,
        }
      })
      setQuote(row)
      setCatalog(currentCatalog)
      setItems(draftItems)
      setGuestCount(String(sourceRevision?.guest_count || row.guest_count))
      setEventDate(sourceRevision?.event_date || row.event_date || '')
      setClientNote(sourceRevision?.client_note || row.client_note || '')
      setLoading(false)
    }
    void load()
  }, [quoteId])

  function updateQuantity(itemId: number, value: string) {
    const quantity = Math.max(1, Math.min(1000, Number(value) || 1))
    setItems((previous) =>
      previous.map((item) =>
        item.itemId === itemId
          ? {
              ...item,
              quantity,
              manualQuantity: quantity,
              isManual: true,
              total: (item.negotiatedPrice ?? item.unitPrice) * quantity,
            }
          : item
      )
    )
  }

  function updateNegotiatedPrice(itemId: number, value: string) {
    const numericValue = Number(value)
    const safeValue = Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0
    setItems((previous) =>
      previous.map((item) => {
        if (item.itemId !== itemId) return item
        const resolvedBase = item.originalUnitPrice || item.unitPrice
        const negotiatedPrice = safeValue > 0 ? safeValue : undefined
        const effectivePrice = negotiatedPrice ?? resolvedBase
        return {
          ...item,
          negotiatedPrice,
          unitPrice: effectivePrice,
          total: effectivePrice * item.quantity,
          originalUnitPrice: resolvedBase,
        }
      })
    )
  }

  function removeItem(itemId: number) {
    setItems((previous) => previous.filter((item) => item.itemId !== itemId))
  }

  async function addCatalogItem(item: CatalogItem) {
    const guests = Math.max(1, Number(guestCount) || 1)
    const quantity = await calculateItemQuantity({
      guestCount: guests,
      tableCount: Math.ceil(guests / 9),
      item: {
        id: item.id,
        name: item.name,
        quantity_rule: item.quantity_rule,
        max_capacity: item.max_capacity,
        default_auto_calculate: item.default_auto_calculate,
      },
    })
    setItems((previous) => [
      ...previous,
      {
        itemId: item.id,
        name: item.name,
        quantity,
        manualQuantity: quantity,
        isManual: false,
        unitPrice: item.base_price,
        total: item.base_price * quantity,
        sourceTier: item.source_tier,
        unitType: item.unit_type,
        catalogAvailable: true,
        originalUnitPrice: item.base_price,
        imageUrl: item.image_url || null,
        categoryName: item.category_name || 'Uncategorised',
        description: item.description || null,
        basePrice: item.base_price,
        discountAmount: 0,
        discountReason: '',
      },
    ])
  }

  async function exportQuote(format: 'pdf' | 'doc' | 'xlsx') {
    if (!quote) return
    const response = await adminFetch(
      `/api/admin/quotes/export?format=${format}&quoteId=${quote.id}`,
      {
        method: 'GET',
      }
    )

    if (!response.ok) {
      const result = (await response.json().catch(() => ({ error: 'Unable to export quote' }))) as {
        error?: string
      }
      toast.error(result.error || 'Unable to export quote')
      return
    }

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `quote-${quote.id}.${format === 'pdf' ? 'pdf' : format === 'doc' ? 'doc' : 'xlsx'}`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.URL.revokeObjectURL(url)
    toast.success(`Quote exported as ${format.toUpperCase()}`)
  }

  async function saveRevision(status: 'draft' | 'approved'): Promise<string | null> {
    if (!quote) return null
    const guests = Number(guestCount)
    if (!Number.isInteger(guests) || guests < 1 || guests > 500 || items.length === 0) {
      toast.error('Enter a valid guest count and keep at least one item')
      return null
    }
    setSaving(true)
    try {
      const { data: latest, error: latestError } = await supabase
        .from('quote_revisions')
        .select('revision_number')
        .eq('quote_id', quote.id)
        .order('revision_number', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (latestError) throw latestError
      const revisionNumber = (latest?.revision_number || 0) + 1
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 15)
      const { data: revision, error: revisionError } = await supabase
        .from('quote_revisions')
        .insert({
          quote_id: quote.id,
          revision_number: revisionNumber,
          revision_source: 'admin',
          status,
          items_snapshot: items.map(stripDraftMetadata),
          guest_count: guests,
          total_price: total,
          event_date: eventDate || null,
          client_note: clientNote.trim() || null,
          expires_at: expiresAt.toISOString(),
        })
        .select('id')
        .single()
      if (revisionError || !revision)
        throw revisionError || new Error('Revision could not be saved')

      await supabase
        .from('quote_revisions')
        .update({ status: 'superseded' })
        .eq('quote_id', quote.id)
        .eq('status', 'pending_review')
        .neq('id', revision.id)

      const quoteUpdate: Record<string, unknown> = {
        automation_status: 'paused',
        client_edit_status: 'closed',
        client_edit_expires_at: null,
      }
      if (status === 'approved') {
        quoteUpdate.current_revision_id = revision.id
        quoteUpdate.items_snapshot = items.map(stripDraftMetadata)
        quoteUpdate.guest_count = guests
        quoteUpdate.total_price = total
        quoteUpdate.event_date = eventDate || null
        quoteUpdate.client_note = clientNote.trim() || null
        quoteUpdate.expires_at = expiresAt.toISOString()
        quoteUpdate.status = 'active'
      }
      const { error: quoteError } = await supabase
        .from('quotes')
        .update(quoteUpdate)
        .eq('id', quote.id)
      if (quoteError) throw quoteError
      await supabase
        .from('email_queue')
        .update({ status: 'cancelled' })
        .eq('quote_id', quote.id)
        .in('status', ['pending', 'paused'])
      await supabase.from('quote_activity').insert({
        quote_id: quote.id,
        client_id: quote.client_id,
        activity_type: status === 'approved' ? 'quote_revision_approved' : 'quote_revision_saved',
        metadata: { revision_id: revision.id, revision_number: revisionNumber, total_price: total },
      })
      setQuote({
        ...quote,
        total_price: total,
        guest_count: guests,
        expires_at: expiresAt.toISOString(),
      })
      toast.success(
        status === 'approved'
          ? 'Revision approved. Send it when you are ready.'
          : 'Draft revision saved'
      )
      return expiresAt.toISOString()
    } catch (error) {
      console.error('[AdminQuoteEdit] Failed to save revision:', error)
      toast.error('Unable to save revision. Apply the quote revision migration first.')
      return null
    } finally {
      setSaving(false)
    }
  }

  async function sendUpdatedQuote() {
    if (!quote) return
    const approvedExpiry = await saveRevision('approved')
    if (!approvedExpiry) return
    setSending(true)
    try {
      const response = await adminFetch('/api/admin/quotes/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: quote.token,
          quoteId: quote.id,
          clientId: quote.client_id,
          customerName: quote.customer_name || 'there',
          customerEmail: quote.customer_email,
          quoteTotal: total,
          expiresAt: approvedExpiry,
          eventDate: eventDate || null,
          clientNote: clientNote.trim() || null,
          preparedByName: quote.prepared_by_name || 'Events District',
          automationProfile: 'one_time',
        }),
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error || 'Updated quote delivery failed')
      await supabase.from('quote_activity').insert({
        quote_id: quote.id,
        client_id: quote.client_id,
        activity_type: 'quote_revision_sent',
        metadata: { delivery: 'one_time' },
      })
      toast.success('Updated quote sent. Follow-up remains paused.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Updated quote delivery failed')
    } finally {
      setSending(false)
    }
  }

  if (loading)
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin" style={{ color: goldColors.light }} />
      </div>
    )
  if (!quote) return <div className="p-8 text-sm text-foreground/50">Quote not found.</div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/admin/clients"
            className="mb-3 inline-flex items-center gap-2 text-xs text-foreground/50"
          >
            <ArrowLeft size={13} /> Back to client history
          </Link>
          <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: goldColors.light }}>
            Quote revision
          </p>
          <h1 className="mt-1 text-2xl font-light text-foreground">
            Edit {quote.customer_name || 'client'}&apos;s plan
          </h1>
          <p className="mt-1 text-sm text-foreground/40">
            Catalog prices are refreshed intentionally here. Nothing is sent until you choose an
            action.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 text-right text-xs text-foreground/50">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void exportQuote('pdf')}
              className="inline-flex items-center gap-2 rounded-full border border-foreground/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] hover:bg-foreground/5"
            >
              <Download size={12} /> PDF
            </button>
            <button
              type="button"
              onClick={() => void exportQuote('doc')}
              className="inline-flex items-center gap-2 rounded-full border border-foreground/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] hover:bg-foreground/5"
            >
              <Download size={12} /> Word
            </button>
            <button
              type="button"
              onClick={() => void exportQuote('xlsx')}
              className="inline-flex items-center gap-2 rounded-full border border-foreground/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] hover:bg-foreground/5"
            >
              <Download size={12} /> Excel
            </button>
          </div>
          <div>
            <p>Original: {formatCurrency(quote.total_price)}</p>
            <p
              className={
                priceDifference === 0 ? '' : priceDifference > 0 ? 'text-danger' : 'text-green-600'
              }
            >
              Current: {formatCurrency(total)} ({priceDifference >= 0 ? '+' : ''}
              {formatCurrency(priceDifference)})
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-xl border p-5" style={{ borderColor: goldColors.border }}>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-foreground/50">
              Guests
              <input
                type="number"
                min="1"
                max="500"
                value={guestCount}
                onChange={(event) => setGuestCount(event.target.value)}
                className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
              />
            </label>
            <label className="text-xs text-foreground/50">
              Event date
              <input
                type="date"
                value={eventDate}
                onChange={(event) => setEventDate(event.target.value)}
                className="mt-1 w-full border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
              />
            </label>
          </div>
          <label className="mb-5 block text-xs text-foreground/50">
            Client-facing note
            <textarea
              value={clientNote}
              onChange={(event) => setClientNote(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-foreground/20 bg-transparent p-3 text-sm text-foreground outline-none"
            />
          </label>
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.itemId}
                className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
                style={{ borderColor: goldColors.border }}
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-foreground/5"
                  style={{ borderColor: goldColors.border }}
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-[9px] uppercase tracking-[0.2em] text-foreground/30">
                      {item.categoryName?.slice(0, 2) || 'IT'}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 overflow-hidden">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/40">
                    {item.categoryName || 'Uncategorised'} · {item.sourceTier || 'standalone'}
                  </p>
                  <p
                    title={item.name}
                    className="mt-1 min-w-0 max-w-[14rem] truncate text-sm text-foreground"
                  >
                    {item.name}
                  </p>
                  <p className="text-xs text-foreground/40">
                    Base {formatCurrency(item.basePrice ?? item.originalUnitPrice)} · Effective{' '}
                    {formatCurrency(item.unitPrice)}
                    {item.catalogAvailable ? '' : ' · no longer active'}
                  </p>
                  {item.description && (
                    <p
                      title={item.description}
                      className="mt-1 max-w-[24rem] truncate text-[11px] text-foreground/45"
                    >
                      {item.description}
                    </p>
                  )}
                </div>
                <input
                  aria-label={`Quantity for ${item.name}`}
                  type="number"
                  min="1"
                  max="1000"
                  value={item.quantity}
                  onChange={(event) => updateQuantity(item.itemId, event.target.value)}
                  className="w-20 shrink-0 border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                />
                <span
                  className="w-28 shrink-0 text-right text-sm"
                  style={{ color: goldColors.light }}
                >
                  {formatCurrency(item.total)}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(item.itemId)}
                  className="text-foreground/40 hover:text-danger"
                  aria-label={`Remove ${item.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </section>
        <aside className="space-y-4">
          <section className="rounded-xl border p-5" style={{ borderColor: goldColors.border }}>
            <h2 className="mb-3 text-sm font-medium text-foreground">Add current catalog items</h2>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {availableToAdd.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => void addCatalogItem(item)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border p-2 text-left transition-colors hover:bg-foreground/5"
                  style={{ borderColor: goldColors.border }}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-foreground/5"
                      style={{ borderColor: goldColors.border }}
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[9px] uppercase tracking-[0.2em] text-foreground/30">
                          {item.category_name?.slice(0, 2) || 'IT'}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        title={item.name}
                        className="block min-w-0 max-w-[11rem] truncate text-sm text-foreground"
                      >
                        {item.name}
                      </span>
                      <span className="block text-[10px] text-foreground/40">
                        {item.category_name || 'Uncategorised'} · {item.source_tier}
                      </span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-foreground/70">
                    {formatCurrency(item.base_price)}
                    <Plus size={13} style={{ color: goldColors.light }} />
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section className="rounded-xl border p-5" style={{ borderColor: goldColors.border }}>
            <p className="text-[10px] uppercase tracking-widest text-foreground/40">
              Revision total
            </p>
            <p className="mt-2 text-3xl font-light" style={{ color: goldColors.light }}>
              {formatCurrency(total)}
            </p>
            <p className="mt-3 text-xs leading-5 text-foreground/50">
              The client sees this only after approval. Approval updates the private token page;
              sending is a separate one-time email action.
            </p>
            <div className="mt-5 space-y-2">
              <button
                type="button"
                disabled={saving || sending}
                onClick={() => void saveRevision('draft')}
                className="flex w-full items-center justify-center gap-2 rounded-full border py-3 text-[10px] uppercase tracking-widest text-foreground disabled:opacity-50"
                style={{ borderColor: goldColors.border }}
              >
                <Save size={13} /> Save draft revision
              </button>
              <button
                type="button"
                disabled={saving || sending}
                onClick={() => void saveRevision('approved')}
                className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
                style={{ background: gold.metallic }}
              >
                <Check size={13} /> Approve revision
              </button>
              <button
                type="button"
                disabled={saving || sending}
                onClick={() => void sendUpdatedQuote()}
                className="flex w-full items-center justify-center gap-2 rounded-full border py-3 text-[10px] uppercase tracking-widest text-foreground disabled:opacity-50"
                style={{ borderColor: goldColors.border }}
              >
                <Mail size={13} /> Send updated quote
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
