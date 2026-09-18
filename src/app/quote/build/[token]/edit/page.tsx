'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, Send, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import type { CartItem } from '@/types/quote'

interface QuoteData {
  token: string
  customer_name?: string | null
  guest_count?: number
  items_snapshot?: CartItem[]
  event_date?: string | null
  client_note?: string | null
  client_edit_status?: 'closed' | 'open' | 'pending_review'
  client_edit_expires_at?: string | null
  service_id?: number | null
}

interface CatalogItem {
  id: number
  name: string
  base_price: number
  unit_type: string
  source_tier: string
}

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

export default function ClientQuoteEditPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string
  const goldTheme = useGold()
  const [quote, setQuote] = useState<QuoteData | null>(null)
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [items, setItems] = useState<CartItem[]>([])
  const [guestCount, setGuestCount] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [clientNote, setClientNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase.rpc('get_quote_by_token', { p_token: token }).single()
      if (error || !data) {
        toast.error('This quote could not be loaded')
        setLoading(false)
        return
      }
      const baseQuote = data as QuoteData
      const { data: editState, error: editError } = await supabase.rpc('get_quote_edit_state', {
        p_token: token,
      })
      if (editError || editState?.client_edit_status !== 'open') {
        toast.error('Client editing is not currently open for this quote')
        router.replace(`/quote/build/${token}`)
        return
      }
      const serviceId = Number(editState.service_id || baseQuote.service_id || 0)
      const catalogResult = serviceId
        ? await supabase
            .from('items')
            .select('id, name, base_price, unit_type, source_tier')
            .eq('service_id', serviceId)
            .eq('is_active', true)
            .order('name')
        : { data: [], error: null }
      setQuote({ ...baseQuote, ...editState })
      setCatalog((catalogResult.data || []) as CatalogItem[])
      setItems(baseQuote.items_snapshot || [])
      setGuestCount(String(baseQuote.guest_count || 1))
      setEventDate(baseQuote.event_date || '')
      setClientNote(baseQuote.client_note || '')
      setLoading(false)
    }
    if (token) void load()
  }, [router, token])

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
              total: item.unitPrice * quantity,
            }
          : item
      )
    )
  }

  function addItem(item: CatalogItem) {
    if (items.some((selected) => selected.itemId === item.id)) return
    setItems((previous) => [
      ...previous,
      {
        itemId: item.id,
        name: item.name,
        quantity: 1,
        manualQuantity: 1,
        isManual: true,
        unitPrice: item.base_price,
        total: item.base_price,
        sourceTier: item.source_tier,
        unitType: item.unit_type,
      },
    ])
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!quote || items.length === 0) return
    setSubmitting(true)
    const { error } = await supabase.rpc('submit_client_quote_revision', {
      p_token: token,
      p_items_snapshot: items,
      p_guest_count: Number(guestCount),
      p_event_date: eventDate || null,
      p_client_note: clientNote.trim() || null,
    })
    setSubmitting(false)
    if (error) {
      toast.error(
        error.message === 'Client editing is not open'
          ? error.message
          : 'We could not submit your changes'
      )
      return
    }
    toast.success('Your requested changes are now under review')
    router.push(`/quote/build/${token}`)
  }

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin" style={{ color: goldTheme.colors.light }} />
      </div>
    )
  if (!quote) return null

  return (
    <form onSubmit={submit} className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href={`/quote/build/${token}`}
          className="mb-8 inline-flex items-center gap-2 text-xs text-foreground/50"
        >
          <ArrowLeft size={13} /> Back to your plan
        </Link>
        <div className="mb-8">
          <p
            className="text-[10px] uppercase tracking-[0.3em]"
            style={{ color: goldTheme.colors.light }}
          >
            Shape your plan
          </p>
          <h1 className="mt-2 text-4xl font-light text-foreground">
            Make the changes you would like us to review.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-foreground/60">
            This is a request for review, not an automatic price change. We will check the current
            catalog, confirm the updated total with you, and send a new version only after approval.
          </p>
          {quote.client_edit_expires_at && (
            <p className="mt-3 text-xs text-foreground/50">
              This editing window closes {new Date(quote.client_edit_expires_at).toLocaleString()}.
            </p>
          )}
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-foreground/50">
                Guests
                <input
                  required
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
              Note for Events District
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
                  className="flex items-center gap-3 border-b pb-3"
                  style={{ borderColor: gold.border }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground">{item.name}</p>
                    <p className="text-xs text-foreground/40">
                      Current saved price: KES {item.unitPrice.toLocaleString()}
                    </p>
                  </div>
                  <input
                    aria-label={`Quantity for ${item.name}`}
                    type="number"
                    min="1"
                    max="1000"
                    value={item.quantity}
                    onChange={(event) => updateQuantity(item.itemId, event.target.value)}
                    className="w-16 border-b border-foreground/20 bg-transparent py-2 text-sm text-foreground outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setItems((previous) =>
                        previous.filter((selected) => selected.itemId !== item.itemId)
                      )
                    }
                    className="text-foreground/40 hover:text-danger"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
          <aside className="rounded-xl border p-5" style={{ borderColor: gold.border }}>
            <h2 className="text-sm font-medium text-foreground">Add something else</h2>
            <p className="mt-2 text-xs leading-5 text-foreground/50">
              Available items are shown from the current catalog. The team will confirm the final
              price.
            </p>
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {catalog
                .filter((item) => !items.some((selected) => selected.itemId === item.id))
                .map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => addItem(item)}
                    className="block w-full border-b py-2 text-left text-xs text-foreground/70"
                    style={{ borderColor: gold.border }}
                  >
                    {item.name}
                    <span className="mt-1 block text-[10px] text-foreground/40">Add to review</span>
                  </button>
                ))}
            </div>
            <button
              disabled={submitting || items.length === 0}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
              style={{ background: gold.metallic }}
            >
              {submitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}{' '}
              Submit changes for review
            </button>
          </aside>
        </div>
      </div>
    </form>
  )
}
